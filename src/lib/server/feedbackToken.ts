import { randomBytes } from 'node:crypto';
import prisma from '$lib/server/prisma';
import { sendEmail } from '$lib/notifications/email';
import { emailTemplates } from '$lib/notifications/emailTemplates';
import { trySendSms } from '$lib/notifications/sms';
import { smsTemplates } from '$lib/notifications/smsTemplates';
import { FEEDBACK_TOKEN_EXPIRY_DAYS } from '$lib/server/coachUtils';
import { hashToken } from '$lib/server/tokenHash';
import { currentWeekNumber, isReviewerDue } from '$lib/server/domain/week';
import { getActiveGoalWithJourney } from '$lib/server/individualContext';
import { createOptOutToken } from '$lib/server/reviewerOptOut';

export type FeedbackNotice = 'invite' | 'reminder';

export async function createFeedbackToken(
	dbUser: { id: string; name: string | null },
	reviewerId: string,
	origin: string,
	notice: FeedbackNotice = 'invite',
	{ replaceOpen = false }: { replaceOpen?: boolean } = {}
): Promise<
	| { ok: true; feedbackLink: string; expiresAt: string; smsSent: boolean }
	| { ok: false; status: number; error: string }
> {
	const reviewer = await prisma.reviewer.findFirst({
		where: { id: reviewerId, individualId: dbUser.id }
	});
	if (!reviewer) return { ok: false, status: 404, error: 'Reviewer not found.' };

	if (reviewer.removedAt) {
		return { ok: false, status: 400, error: `${reviewer.name} has been removed.` };
	}
	if (reviewer.optedOutAt) {
		return {
			ok: false,
			status: 400,
			error: `${reviewer.name} has opted out of feedback requests.`
		};
	}

	const context = await getActiveGoalWithJourney(dbUser.id);
	if (!context) return { ok: false, status: 400, error: 'No active goal available.' };

	const journey = context.journey;
	if (!journey || journey.status !== 'ACTIVE') {
		return { ok: false, status: 400, error: 'No active journey found.' };
	}

	const weekNumber = currentWeekNumber(journey.startDate, new Date(), context.timeZone);
	if (!isReviewerDue(reviewer.cadence, weekNumber)) {
		return {
			ok: false,
			status: 400,
			error: `${reviewer.name} is on a biweekly cadence and is not due this week.`
		};
	}

	const existing = await prisma.feedback.findUnique({
		where: {
			reviewerId_journeyId_weekNumber: {
				reviewerId: reviewer.id,
				journeyId: journey.id,
				weekNumber
			}
		}
	});
	if (existing) {
		return {
			ok: false,
			status: 400,
			error: `Feedback already recorded from ${reviewer.name} this week.`
		};
	}

	const openToken = await prisma.token.findFirst({
		where: {
			type: 'FEEDBACK_INVITE',
			reviewerId: reviewer.id,
			journeyId: journey.id,
			weekNumber,
			usedAt: null,
			expiresAt: { gt: new Date() }
		}
	});
	// A reminder adds another live link. The earlier one stays valid.
	if (openToken && notice !== 'reminder' && !replaceOpen) {
		return {
			ok: false,
			status: 400,
			error: `Feedback already requested from ${reviewer.name} this week.`
		};
	}

	// Reissue: retire the reviewer's live links only now that a new one is allowed,
	// so a refused reissue never leaves the reviewer with no working link.
	if (replaceOpen) {
		await prisma.token.updateMany({
			where: {
				type: 'FEEDBACK_INVITE',
				reviewerId: reviewer.id,
				usedAt: null,
				expiresAt: { gt: new Date() }
			},
			data: { expiresAt: new Date(Date.now() - 1000) }
		});
	}

	const tokenValue = randomBytes(32).toString('hex');
	const expiresAt = new Date();
	expiresAt.setDate(expiresAt.getDate() + FEEDBACK_TOKEN_EXPIRY_DAYS);

	await prisma.token.create({
		data: {
			tokenHash: hashToken(tokenValue),
			type: 'FEEDBACK_INVITE',
			expiresAt,
			reviewerId: reviewer.id,
			journeyId: journey.id,
			weekNumber,
			userId: dbUser.id,
			metadata: { generatedBy: dbUser.id }
		}
	});

	const feedbackLink = `${origin}/stakeholder/feedback/${tokenValue}`;

	// Mint a long-lived opt-out token so every feedback email has a working
	// "Stop receiving these requests" link. Failure is non-critical.
	let optOutLink: string | undefined;
	try {
		const optOutRaw = await createOptOutToken(reviewer.id);
		optOutLink = `${origin}/stakeholder/opt-out/${optOutRaw}`;
	} catch (err) {
		console.warn('[feedback:opt-out] Failed to create opt-out token', err);
	}

	const emailTemplate =
		notice === 'reminder'
			? emailTemplates.reminderReviewerFeedback({
					individualName: dbUser.name || undefined,
					feedbackLink,
					optOutLink
				})
			: emailTemplates.feedbackInvite({
					individualName: dbUser.name || undefined,
					reviewerName: reviewer.name || undefined,
					goalTitle: context.goal.title || undefined,
					feedbackLink,
					optOutLink
				});
	const smsBody =
		notice === 'reminder'
			? smsTemplates.reminderReviewerFeedback({
					individualName: dbUser.name || undefined,
					feedbackLink
				})
			: smsTemplates.feedbackInvite({
					individualName: dbUser.name || undefined,
					feedbackLink
				});

	try {
		await sendEmail({ to: reviewer.email, ...emailTemplate });
	} catch (error) {
		console.error('[email:error] Failed to send feedback invite', error);
	}

	const smsSent = await trySendSms(reviewer.phone, smsBody);

	return { ok: true, feedbackLink, expiresAt: expiresAt.toISOString(), smsSent };
}

/** Retire the reviewer's live invite links and send a new one. The raw value is never stored. */
export async function reissueFeedbackToken(
	dbUser: { id: string; name: string | null },
	reviewerId: string,
	origin: string,
	notice: FeedbackNotice = 'invite'
) {
	return createFeedbackToken(dbUser, reviewerId, origin, notice, { replaceOpen: true });
}
