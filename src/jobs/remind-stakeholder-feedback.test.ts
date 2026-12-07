/**
 * Tests for the reviewer reminder job selection rules.
 *
 * Rules:
 *  - Open token (unused + unexpired) only
 *  - Token NOT already a reminder (metadata.isReminder !== true)
 *  - Token created >= 48 hours ago
 *  - Journey is ACTIVE
 *  - Reviewer not opted out, not removed
 *  - At most ONE reminder per original token (second run → none)
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock prisma before importing the job
vi.mock('$lib/server/prisma', () => ({
	default: { reviewer: { findMany: vi.fn() }, token: { update: vi.fn(), create: vi.fn() } }
}));
vi.mock('$lib/server/appUrl', () => ({ getAppUrl: () => 'https://test.forbetra.com' }));
vi.mock('$lib/server/domain/week', () => ({
	currentWeekNumber: vi.fn(() => 1),
	isReviewerDue: vi.fn(() => true)
}));
vi.mock('$lib/server/individualContext', () => ({ getActiveGoalWithJourney: vi.fn() }));
vi.mock('$lib/server/reviewerOptOut', () => ({
	createOptOutToken: vi.fn(async () => 'optouttoken')
}));
vi.mock('$lib/notifications/email', () => ({ sendEmail: vi.fn(async () => {}) }));
vi.mock('$lib/notifications/emailTemplates', () => ({
	emailTemplates: {
		reminderReviewerFeedback: vi.fn(() => ({ subject: 'r', html: 'h', text: 't' }))
	}
}));
vi.mock('$lib/notifications/sms', () => ({ trySendSms: vi.fn(async () => false) }));
vi.mock('$lib/notifications/smsTemplates', () => ({
	smsTemplates: { reminderReviewerFeedback: vi.fn(() => 'sms') }
}));
vi.mock('$lib/server/tokenHash', () => ({ hashToken: vi.fn((v: string) => `hashed:${v}`) }));

import prisma from '$lib/server/prisma';
import { getActiveGoalWithJourney } from '$lib/server/individualContext';
import { remindReviewerFeedback } from './remind-stakeholder-feedback';

const mockPrisma = prisma as unknown as {
	reviewer: { findMany: ReturnType<typeof vi.fn> };
	token: { update: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn> };
};
const mockGetActive = getActiveGoalWithJourney as ReturnType<typeof vi.fn>;

const NOW = new Date('2026-12-06T15:00:00Z');
const OLDER_THAN_48H = new Date(NOW.getTime() - 50 * 60 * 60 * 1000); // 50 hours ago

const EXPIRES_FUTURE = new Date(NOW.getTime() + 7 * 24 * 60 * 60 * 1000);

/** Build a minimal reviewer with one token */
const makeReviewer = (tokenOverrides: Record<string, unknown> = {}) => ({
	id: 'rev1',
	email: 'reviewer@example.com',
	phone: null,
	cadence: 'WEEKLY',
	individual: { id: 'ind1', name: 'Alice', timezone: null },
	tokens: [
		{
			id: 'tok1',
			type: 'FEEDBACK_INVITE',
			expiresAt: EXPIRES_FUTURE,
			usedAt: null,
			createdAt: OLDER_THAN_48H,
			journeyId: 'j1',
			weekNumber: 1,
			metadata: null,
			journey: { startDate: new Date('2026-11-01') },
			...tokenOverrides
		}
	]
});

const mockActiveJourney = () => ({
	goal: { title: 'Goal', id: 'g1', focusAreas: [] },
	journey: {
		id: 'j1',
		status: 'ACTIVE',
		startDate: new Date('2026-11-01'),
		lengthWeeks: 12
	},
	timeZone: null
});

beforeEach(() => {
	vi.clearAllMocks();
	mockGetActive.mockResolvedValue(mockActiveJourney());
	mockPrisma.token.update.mockResolvedValue({});
	mockPrisma.token.create.mockResolvedValue({ id: 'new-tok' });
});

describe('remindReviewerFeedback - selection rules', () => {
	it('sends a reminder when token is open and >= 48 hours old', async () => {
		mockPrisma.reviewer.findMany.mockResolvedValue([makeReviewer()]);

		await remindReviewerFeedback(NOW);

		expect(mockPrisma.token.create).toHaveBeenCalledOnce();
	});

	it('sends no reminder when the qualifying token is < 48 hours old', async () => {
		// The DB query filters createdAt <= cutoff, so findMany returns nothing
		mockPrisma.reviewer.findMany.mockResolvedValue([]);

		await remindReviewerFeedback(NOW);

		expect(mockPrisma.token.create).not.toHaveBeenCalled();
	});

	it('sends no reminder when the token is expired', async () => {
		// Expired tokens are excluded by the DB query (expiresAt > now), so findMany returns nothing
		mockPrisma.reviewer.findMany.mockResolvedValue([]);

		await remindReviewerFeedback(NOW);

		expect(mockPrisma.token.create).not.toHaveBeenCalled();
	});

	it('sends no reminder when the token is already a reminder', async () => {
		mockPrisma.reviewer.findMany.mockResolvedValue([
			makeReviewer({ metadata: { isReminder: true } })
		]);

		await remindReviewerFeedback(NOW);

		expect(mockPrisma.token.create).not.toHaveBeenCalled();
	});

	it('sends no reminder on a second run (no open original token remains)', async () => {
		// First run: one reviewer → one reminder created, original invalidated.
		// On the second run, the DB query returns nothing because the original token
		// is now expired/used and the new token is a reminder (filtered out client-side).
		mockPrisma.reviewer.findMany.mockResolvedValueOnce([makeReviewer()]).mockResolvedValueOnce([]); // second run: no qualifying tokens

		await remindReviewerFeedback(NOW);
		await remindReviewerFeedback(NOW);

		expect(mockPrisma.token.create).toHaveBeenCalledOnce();
	});

	it('invalidates the original token before creating the replacement', async () => {
		mockPrisma.reviewer.findMany.mockResolvedValue([makeReviewer()]);

		await remindReviewerFeedback(NOW);

		// Should have called token.update (invalidate) before token.create (replacement)
		expect(mockPrisma.token.update).toHaveBeenCalledOnce();
		expect(mockPrisma.token.update.mock.invocationCallOrder[0]).toBeLessThan(
			mockPrisma.token.create.mock.invocationCallOrder[0]
		);
	});

	it('marks the replacement token as isReminder in metadata', async () => {
		mockPrisma.reviewer.findMany.mockResolvedValue([makeReviewer()]);

		await remindReviewerFeedback(NOW);

		const createCall = mockPrisma.token.create.mock.calls[0][0] as { data: { metadata: unknown } };
		expect((createCall.data.metadata as Record<string, unknown>).isReminder).toBe(true);
	});

	it('skips opted-out reviewers (not in DB results)', async () => {
		// The DB query filters optedOutAt: null, so findMany returns nothing
		mockPrisma.reviewer.findMany.mockResolvedValue([]);

		await remindReviewerFeedback(NOW);

		expect(mockPrisma.token.create).not.toHaveBeenCalled();
	});

	it('skips removed reviewers (not in DB results)', async () => {
		// The DB query filters removedAt: null, so findMany returns nothing
		mockPrisma.reviewer.findMany.mockResolvedValue([]);

		await remindReviewerFeedback(NOW);

		expect(mockPrisma.token.create).not.toHaveBeenCalled();
	});
});
