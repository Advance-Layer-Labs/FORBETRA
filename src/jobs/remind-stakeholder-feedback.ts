import prisma from '$lib/server/prisma';
import { currentWeekNumber, isReviewerDue } from '$lib/server/domain/week';
import { getAppUrl } from '$lib/server/appUrl';
import { randomBytes } from 'node:crypto';
import { hashToken } from '$lib/server/tokenHash';
import { sendEmail } from '$lib/notifications/email';
import { emailTemplates } from '$lib/notifications/emailTemplates';
import { trySendSms } from '$lib/notifications/sms';
import { smsTemplates } from '$lib/notifications/smsTemplates';
import { getActiveGoalWithJourney } from '$lib/server/individualContext';
import { FEEDBACK_TOKEN_EXPIRY_DAYS } from '$lib/server/coachUtils';
import { createOptOutToken } from '$lib/server/reviewerOptOut';

const MIN_TOKEN_AGE_MS = 48 * 60 * 60 * 1000; // 48 hours

/**
 * Select reviewers that are eligible for a single reminder:
 *  - Has at least one FEEDBACK_INVITE token that is open (unused + unexpired)
 *  - That token is NOT already a reminder (metadata.isReminder !== true)
 *  - That token was created >= 48 hours ago
 *  - The associated journey is ACTIVE
 *  - The reviewer is not opted out and not removed
 */
export const remindReviewerFeedback = async (now = new Date()) => {
	const cutoff = new Date(now.getTime() - MIN_TOKEN_AGE_MS);

	const reviewers = await prisma.reviewer.findMany({
		where: {
			optedOutAt: null,
			removedAt: null,
			tokens: {
				some: {
					type: 'FEEDBACK_INVITE',
					usedAt: null,
					expiresAt: { gt: now },
					createdAt: { lte: cutoff },
					journey: { status: 'ACTIVE' }
				}
			}
		},
		include: {
			individual: {
				select: {
					id: true,
					name: true,
					timezone: true
				}
			},
			tokens: {
				where: {
					type: 'FEEDBACK_INVITE',
					usedAt: null,
					expiresAt: { gt: now },
					createdAt: { lte: cutoff },
					journey: { status: 'ACTIVE' }
				},
				orderBy: { createdAt: 'desc' },
				include: { journey: { select: { startDate: true } } }
			}
		}
	});

	const baseUrl = getAppUrl();

	for (const reviewer of reviewers) {
		// Pick the most-recent qualifying token
		const originalToken = reviewer.tokens[0];
		if (!originalToken?.journey) continue;

		// Skip if this token is already a reminder — reminder tokens must not trigger another
		const meta = originalToken.metadata as Record<string, unknown> | null;
		if (meta?.isReminder === true) continue;

		const currentWeek = currentWeekNumber(
			originalToken.journey.startDate,
			now,
			reviewer.individual.timezone
		);
		if (!isReviewerDue(reviewer.cadence, currentWeek)) continue;

		// Mint a replacement token
		const context = await getActiveGoalWithJourney(reviewer.individual.id);
		if (!context?.journey || context.journey.status !== 'ACTIVE') continue;

		const tokenValue = randomBytes(32).toString('hex');

		// Replacement must NOT extend the original expiry
		const expiresAt = new Date(
			Math.min(
				originalToken.expiresAt.getTime(),
				now.getTime() + FEEDBACK_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000
			)
		);

		// Invalidate the original token so only one live link exists
		await prisma.token.update({
			where: { id: originalToken.id },
			data: { expiresAt: new Date(now.getTime() - 1000) }
		});

		// Create the replacement reminder token
		await prisma.token.create({
			data: {
				tokenHash: hashToken(tokenValue),
				type: 'FEEDBACK_INVITE',
				expiresAt,
				reviewerId: reviewer.id,
				journeyId: originalToken.journeyId,
				weekNumber: originalToken.weekNumber,
				userId: reviewer.individual.id,
				metadata: { isReminder: true, replacedTokenId: originalToken.id }
			}
		});

		const feedbackLink = `${baseUrl}/stakeholder/feedback/${tokenValue}`;

		let optOutLink: string | undefined;
		try {
			const optOutRaw = await createOptOutToken(reviewer.id);
			optOutLink = `${baseUrl}/stakeholder/opt-out/${optOutRaw}`;
		} catch (err) {
			console.warn('[remind:opt-out] Failed to create opt-out token', err);
		}

		const emailTemplate = emailTemplates.reminderReviewerFeedback({
			individualName: reviewer.individual.name || undefined,
			feedbackLink,
			optOutLink
		});
		const smsBody = smsTemplates.reminderReviewerFeedback({
			individualName: reviewer.individual.name || undefined,
			feedbackLink
		});

		try {
			await sendEmail({ to: reviewer.email, ...emailTemplate });
		} catch (error) {
			console.error(
				'[job:remind-reviewer-feedback] Failed to send reminder email',
				reviewer.email,
				error
			);
		}

		await trySendSms(reviewer.phone, smsBody);

		console.info('[job:remind-reviewer-feedback] Sent reminder to', reviewer.email);
	}
};
