/**
 * Reviewer opt-out token utilities.
 *
 * Reviewers who click "Stop receiving these requests" in an email land on
 * /stakeholder/opt-out/[token], which calls setOptedOut(). No account required.
 */

import { randomBytes } from 'node:crypto';
import prisma from '$lib/server/prisma';
import { hashToken } from '$lib/server/tokenHash';

/** How long an opt-out link stays valid (days). Long-lived by design. */
const OPT_OUT_TOKEN_EXPIRY_DAYS = 365;

/**
 * Mint a new REVIEWER_OPT_OUT token for a reviewer and return the raw token value.
 * The URL the caller builds is: `${baseUrl}/stakeholder/opt-out/${rawToken}`.
 */
export async function createOptOutToken(reviewerId: string): Promise<string> {
	const rawToken = randomBytes(32).toString('hex');
	const expiresAt = new Date();
	expiresAt.setDate(expiresAt.getDate() + OPT_OUT_TOKEN_EXPIRY_DAYS);

	await prisma.token.create({
		data: {
			tokenHash: hashToken(rawToken),
			type: 'REVIEWER_OPT_OUT',
			expiresAt,
			reviewerId
		}
	});

	return rawToken;
}

/**
 * Build a full opt-out URL for a reviewer email, or undefined if the token
 * could not be created. Failure is non-critical: the email still goes out.
 */
export async function buildOptOutLink(
	reviewerId: string,
	origin: string
): Promise<string | undefined> {
	try {
		const raw = await createOptOutToken(reviewerId);
		return `${origin}/stakeholder/opt-out/${raw}`;
	} catch (err) {
		console.warn('[opt-out] Failed to create opt-out token', err);
		return undefined;
	}
}

/**
 * Look up an opt-out token without changing anything. Used to render the
 * confirm screen: a GET must not opt anyone out, because mail scanners
 * (e.g. Outlook Safe Links) open every link in an email.
 */
export async function findOptOutReviewer(
	rawToken: string
): Promise<{ reviewerName: string | null; alreadyOptedOut: boolean } | null> {
	const token = await prisma.token.findFirst({
		where: {
			tokenHash: hashToken(rawToken),
			type: 'REVIEWER_OPT_OUT',
			expiresAt: { gt: new Date() }
		},
		include: { reviewer: { select: { name: true, optedOutAt: true } } }
	});
	if (!token?.reviewer) return null;
	return { reviewerName: token.reviewer.name, alreadyOptedOut: !!token.reviewer.optedOutAt };
}

/**
 * Process an opt-out token: validate it and set optedOutAt on the Reviewer.
 * Returns the reviewer's name on success, or null if the token is invalid/expired.
 */
export async function processOptOut(
	rawToken: string
): Promise<{ reviewerName: string | null } | null> {
	const tHash = hashToken(rawToken);

	const token = await prisma.token.findFirst({
		where: {
			tokenHash: tHash,
			type: 'REVIEWER_OPT_OUT',
			expiresAt: { gt: new Date() }
		},
		include: {
			reviewer: {
				select: { id: true, name: true, optedOutAt: true }
			}
		}
	});

	if (!token?.reviewer) return null;

	// Idempotent: if already opted out, return success
	if (!token.reviewer.optedOutAt) {
		await prisma.reviewer.update({
			where: { id: token.reviewer.id },
			data: { optedOutAt: new Date() }
		});
	}

	return { reviewerName: token.reviewer.name };
}
