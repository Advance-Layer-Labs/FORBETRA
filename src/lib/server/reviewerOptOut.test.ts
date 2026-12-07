/**
 * Tests for reviewer opt-out utilities and skip logic.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('$lib/server/prisma', () => ({
	default: {
		token: {
			create: vi.fn(),
			findFirst: vi.fn()
		},
		reviewer: {
			update: vi.fn()
		}
	}
}));
vi.mock('$lib/server/tokenHash', () => ({
	hashToken: vi.fn((v: string) => `hashed:${v}`)
}));

import prisma from '$lib/server/prisma';
import { createOptOutToken, processOptOut } from './reviewerOptOut';

const mockPrisma = prisma as unknown as {
	token: { create: ReturnType<typeof vi.fn>; findFirst: ReturnType<typeof vi.fn> };
	reviewer: { update: ReturnType<typeof vi.fn> };
};

beforeEach(() => {
	vi.clearAllMocks();
});

describe('createOptOutToken', () => {
	it('creates a REVIEWER_OPT_OUT token and returns a raw string', async () => {
		mockPrisma.token.create.mockResolvedValue({ id: 'tok1' });

		const rawToken = await createOptOutToken('rev1');

		expect(typeof rawToken).toBe('string');
		expect(rawToken.length).toBeGreaterThan(0);
		const createCall = mockPrisma.token.create.mock.calls[0][0] as {
			data: { type: string; reviewerId: string };
		};
		expect(createCall.data.type).toBe('REVIEWER_OPT_OUT');
		expect(createCall.data.reviewerId).toBe('rev1');
	});
});

describe('processOptOut', () => {
	it('returns null for an invalid or expired token', async () => {
		mockPrisma.token.findFirst.mockResolvedValue(null);

		const result = await processOptOut('badtoken');

		expect(result).toBeNull();
		expect(mockPrisma.reviewer.update).not.toHaveBeenCalled();
	});

	it('sets optedOutAt on the reviewer for a valid token', async () => {
		mockPrisma.token.findFirst.mockResolvedValue({
			id: 'tok1',
			reviewer: { id: 'rev1', name: 'Bob', optedOutAt: null }
		});
		mockPrisma.reviewer.update.mockResolvedValue({});

		const result = await processOptOut('validtoken');

		expect(result).toEqual({ reviewerName: 'Bob' });
		expect(mockPrisma.reviewer.update).toHaveBeenCalledOnce();
		const updateCall = mockPrisma.reviewer.update.mock.calls[0][0] as {
			where: { id: string };
			data: { optedOutAt: Date };
		};
		expect(updateCall.where.id).toBe('rev1');
		expect(updateCall.data.optedOutAt).toBeInstanceOf(Date);
	});

	it('is idempotent: does not update if already opted out', async () => {
		mockPrisma.token.findFirst.mockResolvedValue({
			id: 'tok1',
			reviewer: { id: 'rev1', name: 'Bob', optedOutAt: new Date() }
		});

		const result = await processOptOut('validtoken');

		expect(result).toEqual({ reviewerName: 'Bob' });
		// No update needed — already opted out
		expect(mockPrisma.reviewer.update).not.toHaveBeenCalled();
	});
});
