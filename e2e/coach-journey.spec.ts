import { createHash, randomBytes } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { PrismaClient } from '@prisma/client';
import {
	createTestUser,
	deleteTestUser,
	signIn,
	signedInSkipReason,
	testEmail,
	type TestUser
} from './support/testUser';

// The main coach path:
// sign in -> pick Coach -> name the practice -> invite a client ->
// the client signs up with that email and is linked automatically ->
// the coach sees them as an active client.

const skipReason = signedInSkipReason();
test.skip(!!skipReason, `Signed-in tests skipped: ${skipReason}`);
test.describe.configure({ mode: 'serial' });

let coach: TestUser;
let client: TestUser | undefined;
let otherClient: TestUser | undefined;
const clientEmail = testEmail('client');

test.beforeAll(async () => {
	coach = await createTestUser('coach');
});

test.afterAll(async () => {
	if (client) await deleteTestUser(client);
	if (otherClient) await deleteTestUser(otherClient);
	if (coach) await deleteTestUser(coach);
});

/** Fail the test on any uncaught error in the page, such as a Svelte effect loop. */
function trackPageErrors(page: Page) {
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
	return errors;
}

test('new user picks Coach, names the practice and invites a client', async ({ page }) => {
	const errors = trackPageErrors(page);
	await signIn(page, coach);
	await page.goto('/');
	await page.waitForLoadState('networkidle');
	await page.getByRole('button', { name: /^Coach/ }).click();

	await expect(page).toHaveURL(/\/coach\/onboarding/);
	await page.waitForLoadState('networkidle');
	await page.getByRole('button', { name: /Set up your practice/ }).click();

	await expect(page.getByText('Step 2 of 3')).toBeVisible();
	await page.getByRole('button', { name: 'Operations' }).click();
	await page.locator('#practiceName').fill('E2E Coaching');
	await page.getByRole('button', { name: 'Continue' }).click();

	await expect(page.getByText('Step 3 of 3')).toBeVisible();
	await page.locator('#email').fill(clientEmail);
	await page.locator('#name').fill('Casey Client');
	await page.getByRole('button', { name: /Send Invitation/ }).click();

	await expect(page).toHaveURL(/\/coach$/);
	await expect(page.getByText('1 pending invite')).toBeVisible();
	await expect(page.getByText('Casey Client')).toBeVisible();
	expect(errors).toEqual([]);
});

test('invited client signs up and lands on the coach roster', async ({ page, browser }) => {
	client = await createTestUser('client', clientEmail);
	await signIn(page, client);
	// An invited client never sees the Individual / Coach role chooser.
	await expect(page).toHaveURL(/\/onboarding/);

	const coachContext = await browser.newContext();
	const coachPage = await coachContext.newPage();
	try {
		await signIn(coachPage, coach, '/coach');
		await coachPage.goto('/coach');
		await expect(coachPage.getByText(/1 active client/)).toBeVisible();
		await expect(coachPage.getByText(/pending invite/)).toHaveCount(0);
	} finally {
		await coachContext.close();
	}
});

test('a client signed up under a different email accepts from the invite link', async ({
	page,
	browser
}) => {
	// Seed an invite for an address the client will NOT sign up with. The token is the proof.
	const prisma = new PrismaClient();
	const rawToken = randomBytes(32).toString('hex');
	const tokenHash = createHash('sha256').update(rawToken).digest('hex');
	const coachRow = await prisma.user.findUniqueOrThrow({
		where: { clerkUserId: coach.clerkUserId },
		select: { id: true }
	});
	const invite = await prisma.coachInvite.create({
		data: {
			coachId: coachRow.id,
			email: testEmail('invited-elsewhere'),
			name: 'Jamie Elsewhere',
			tokenHash,
			expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
		}
	});

	try {
		// Signed out: old email links redirect to the public invite page, which offers sign-in.
		const anon = await browser.newContext();
		const anonPage = await anon.newPage();
		await anonPage.goto(`/coach/invite/${rawToken}`);
		await expect(anonPage).toHaveURL(new RegExp(`/invite/${rawToken}$`));
		await expect(anonPage.getByRole('heading', { name: 'Join your coach' })).toBeVisible();
		await expect(anonPage.getByRole('link', { name: 'Sign in' })).toBeVisible();
		await anon.close();

		// Signed in under a different address: Accept links them to the coach.
		otherClient = await createTestUser('other');
		const errors = trackPageErrors(page);
		await signIn(page, otherClient, `/invite/${rawToken}`);
		await expect(page).toHaveURL(new RegExp(`/invite/${rawToken}$`));
		await page.getByRole('button', { name: /Accept invitation/ }).click();
		await expect(page.getByText("You're connected!")).toBeVisible();
		expect(errors).toEqual([]);

		const accepted = await prisma.coachInvite.findUniqueOrThrow({ where: { id: invite.id } });
		expect(accepted.acceptedAt).not.toBeNull();
		const otherRow = await prisma.user.findUniqueOrThrow({
			where: { clerkUserId: otherClient.clerkUserId },
			select: { id: true, role: true }
		});
		expect(otherRow.role).toBe('INDIVIDUAL');
		expect(accepted.individualId).toBe(otherRow.id);
	} finally {
		await prisma.coachInvite.deleteMany({ where: { id: invite.id } });
		await prisma.$disconnect();
	}
});
