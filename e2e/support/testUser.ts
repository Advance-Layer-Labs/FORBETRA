import { randomBytes } from 'node:crypto';
import { createClerkClient } from '@clerk/backend';
import { PrismaClient } from '@prisma/client';
import type { Page } from '@playwright/test';

/**
 * Throwaway test users for the browser tests.
 *
 * Each test run makes a fresh Clerk user with an @example.com address, signs in
 * with a one-time Clerk sign-in token (no password, no Turnstile), and deletes the
 * user and all their data afterwards. The app's own sign-in hook creates the
 * database user on first visit, the same as a real sign-up.
 */

const secretKey = process.env.CLERK_SECRET_KEY ?? '';
const databaseUrl = process.env.DATABASE_URL ?? '';

/** Why signed-in tests cannot run here, or null if they can. */
export function signedInSkipReason(): string | null {
	if (!secretKey) return 'CLERK_SECRET_KEY is not set';
	// Safety: production Clerk uses sk_live_. Never create users there.
	if (!secretKey.startsWith('sk_test_')) return 'CLERK_SECRET_KEY is not a Clerk test key';
	if (!databaseUrl || databaseUrl.includes('placeholder')) return 'DATABASE_URL is not set';
	return null;
}

export type TestUser = { email: string; clerkUserId: string };

const clerk = () => createClerkClient({ secretKey });

/** A unique e2e address. Pass it to createTestUser to sign up as someone you already invited. */
export function testEmail(label: string): string {
	const runId = `${Date.now().toString(36)}${randomBytes(3).toString('hex')}`;
	return `e2e-${label}-${runId}@example.com`;
}

export async function createTestUser(label: string, email = testEmail(label)): Promise<TestUser> {
	const runId = email.split('@')[0].split('-').pop() ?? randomBytes(4).toString('hex');
	const user = await clerk().users.createUser({
		emailAddress: [email],
		username: `e2e${label}${runId}`.replace(/[^a-z0-9]/gi, '').slice(0, 30),
		skipPasswordRequirement: true,
		firstName: 'E2E',
		lastName: label
	});
	return { email, clerkUserId: user.id };
}

export async function signIn(page: Page, user: TestUser, redirect = '/') {
	const token = await clerk().signInTokens.createSignInToken({
		userId: user.clerkUserId,
		expiresInSeconds: 600
	});
	await page.goto(
		`/sign-in?__clerk_ticket=${encodeURIComponent(token.token)}&redirect=${encodeURIComponent(redirect)}`
	);
	await page.waitForURL((url) => !url.pathname.startsWith('/sign-in'), { timeout: 60_000 });
}

/** Removes the user from Clerk and the database. Mirrors the admin "delete user" action. */
export async function deleteTestUser(user: TestUser) {
	const prisma = new PrismaClient();
	try {
		const dbUser = await prisma.user.findUnique({
			where: { clerkUserId: user.clerkUserId },
			include: { goals: { select: { id: true } } }
		});
		if (dbUser) {
			const userId = dbUser.id;
			const goalIds = dbUser.goals.map((g) => g.id);
			await prisma.$transaction(async (tx) => {
				await tx.journey.deleteMany({ where: { OR: [{ userId }, { goalId: { in: goalIds } }] } });
				await tx.focusArea.deleteMany({ where: { goalId: { in: goalIds } } });
				await tx.goal.deleteMany({ where: { userId } });
				await tx.coachNote.deleteMany({
					where: { OR: [{ coachId: userId }, { individualId: userId }] }
				});
				await tx.coachClient.deleteMany({
					where: { OR: [{ coachId: userId }, { individualId: userId }] }
				});
				await tx.coachInvite.deleteMany({
					where: { OR: [{ coachId: userId }, { individualId: userId }] }
				});
				await tx.reviewer.deleteMany({
					where: { OR: [{ individualId: userId }, { invitedById: userId }] }
				});
				await tx.insight.deleteMany({ where: { userId } });
				await tx.token.deleteMany({ where: { userId } });
				await tx.user.delete({ where: { id: userId } });
			});
		}
	} finally {
		await prisma.$disconnect();
		await clerk()
			.users.deleteUser(user.clerkUserId)
			.catch(() => {});
	}
}
