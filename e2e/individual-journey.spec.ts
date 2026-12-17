import { createHash, randomBytes } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { PrismaClient } from '@prisma/client';
import { E2E_CRON_SECRET } from './support/cron';
import {
	createTestUser,
	deleteTestUser,
	signIn,
	signedInSkipReason,
	type TestUser
} from './support/testUser';

// The main individual path, start to finish, as one new user:
// sign in -> pick Individual -> name a goal -> baseline check-in ->
// add a reviewer -> reviewer opens the link signed out and submits.

const skipReason = signedInSkipReason();
test.skip(!!skipReason, `Signed-in tests skipped: ${skipReason}`);
test.describe.configure({ mode: 'serial' });

let user: TestUser;
let feedbackLink = '';
const goal = 'Run tighter weekly meetings';

test.beforeAll(async () => {
	user = await createTestUser('ind');
});

test.afterAll(async () => {
	if (user) await deleteTestUser(user);
});

test.beforeEach(async ({ page }) => {
	await signIn(page, user);
});

test('new user picks Individual and names a goal', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByText('how will you be using Forbetra?')).toBeVisible();
	await page.getByRole('button', { name: /^Individual/ }).click();

	await expect(page).toHaveURL(/\/onboarding/);
	await page.locator('#goalTitle').fill(goal);
	await page.getByRole('button', { name: 'Start journey' }).click();

	await expect(page).toHaveURL(/\/individual\/today/);
	await expect(page.getByRole('heading', { name: goal })).toBeVisible();
	await expect(page.getByText('Week 1 of 12')).toBeVisible();
});

test('baseline check-in saves', async ({ page }) => {
	await page.goto('/individual/today');
	const save = page.getByRole('button', { name: 'Save baseline' });
	await expect(save).toBeVisible();

	const effort = page.getByRole('slider', { name: 'Effort rating' });
	const performance = page.getByRole('slider', { name: 'Performance rating' });
	for (let i = 0; i < 6; i++) await effort.press('ArrowUp');
	for (let i = 0; i < 5; i++) await performance.press('ArrowUp');
	await page.getByPlaceholder(/A specific moment/).fill('Kept the Monday standup to 15 minutes.');
	await save.click();

	await expect(page.getByText('Check-in saved.')).toBeVisible();
	await expect(page.getByText('Kept the Monday standup to 15 minutes.')).toBeVisible();
});

test('individual adds a reviewer and gets a feedback link', async ({ page }) => {
	await page.goto('/individual/reviewers');
	await page.waitForLoadState('networkidle');
	await page.locator('#reviewer-name').fill('Riley Reviewer');
	await page.locator('#reviewer-email').fill(`reviewer-${user.email}`);
	await page.locator('select[name=relationship]').selectOption('Peer');
	await page.getByRole('button', { name: 'Add Reviewer' }).click();
	await expect(page.getByText('Reviewer added successfully!')).toBeVisible();

	await page.getByRole('button', { name: 'Generate Feedback Link' }).click();
	// No phone on file, so the app offers SMS first. Email is mocked in tests.
	await page.getByRole('button', { name: 'Send email only' }).click();
	await expect(page.getByText('Feedback link generated!')).toBeVisible();

	feedbackLink = (await page.locator('p.font-mono').first().textContent())?.trim() ?? '';
	expect(feedbackLink).toMatch(/\/stakeholder\/feedback\/[a-f0-9]{64}$/);
});

test('with a link already live, the reviewers page sends a new one and retires the old', async ({
	page,
	browser
}) => {
	expect(feedbackLink, 'previous step produced a link').not.toBe('');
	await page.goto('/individual/reviewers');
	await page.waitForLoadState('networkidle');
	await expect(page.getByRole('button', { name: 'Generate Feedback Link' })).toHaveCount(0);
	await page.getByRole('button', { name: 'Send a new link' }).click();
	await expect(page.getByText('Feedback link generated!')).toBeVisible();

	const newLink = (await page.locator('p.font-mono').first().textContent())?.trim() ?? '';
	expect(newLink).toMatch(/\/stakeholder\/feedback\/[a-f0-9]{64}$/);
	expect(newLink).not.toBe(feedbackLink);

	const reviewer = await browser.newContext();
	try {
		const old = await reviewer.newPage();
		await old.goto(new URL(feedbackLink).pathname);
		await expect(old).toHaveURL(/\/stakeholder\/invalid/);
	} finally {
		await reviewer.close();
	}
	feedbackLink = newLink;
});

test('reviewer submits feedback from the link while signed out', async ({ browser }) => {
	expect(feedbackLink, 'previous step produced a link').not.toBe('');
	const reviewer = await browser.newContext(); // fresh browser, not signed in
	const page = await reviewer.newPage();
	try {
		await page.goto(new URL(feedbackLink).pathname);
		// Wait for the page's JavaScript; the form's steps are client-side.
		await page.waitForLoadState('networkidle');
		await expect(page.getByRole('heading', { name: 'Welcome, Riley Reviewer' })).toBeVisible();
		await expect(page.getByText(goal).first()).toBeVisible();

		await page.getByRole('button', { name: /Rate now/ }).click();
		await page.getByRole('radio', { name: 'Effort score 7 out of 10' }).click();
		await page.getByRole('radio', { name: 'Performance score 6 out of 10' }).click();
		await page.getByRole('button', { name: 'Submit Feedback' }).click();

		await expect(page.getByText(/Contribution #1/)).toBeVisible();
	} finally {
		await reviewer.close();
	}
});

test('reviewer reminder: one reminder per request, original link retired', async ({ request }) => {
	const prisma = new PrismaClient();
	try {
		const reviewer = await prisma.reviewer.findFirstOrThrow({
			where: { email: `reviewer-${user.email}`.toLowerCase() },
			include: { individual: { select: { journeys: { where: { status: 'ACTIVE' } } } } }
		});
		const journey = reviewer.individual.journeys[0];
		const day = 24 * 60 * 60 * 1000;
		// An unanswered request sent three days ago.
		const original = await prisma.token.create({
			data: {
				type: 'FEEDBACK_INVITE',
				tokenHash: createHash('sha256').update(randomBytes(32)).digest('hex'),
				reviewerId: reviewer.id,
				journeyId: journey.id,
				weekNumber: 1,
				expiresAt: new Date(Date.now() + 7 * day),
				createdAt: new Date(Date.now() - 3 * day)
			}
		});

		const runJob = () =>
			request.get('/api/jobs/remind-feedback', {
				headers: { authorization: `Bearer ${E2E_CRON_SECRET}` }
			});
		expect((await runJob()).status()).toBe(200);
		expect((await runJob()).status()).toBe(200);

		const retired = await prisma.token.findUniqueOrThrow({ where: { id: original.id } });
		expect(retired.expiresAt.getTime()).toBeLessThan(Date.now());
		const reminders = await prisma.token.findMany({
			where: { reviewerId: reviewer.id, metadata: { path: ['isReminder'], equals: true } }
		});
		expect(reminders).toHaveLength(1);
		expect(reminders[0].expiresAt.getTime()).toBeLessThanOrEqual(original.expiresAt.getTime());
	} finally {
		await prisma.$disconnect();
	}
});

test('reviewer opts out: the link alone changes nothing, the button does', async ({
	page,
	browser
}) => {
	const prisma = new PrismaClient();
	try {
		const reviewer = await prisma.reviewer.findFirstOrThrow({
			where: { email: `reviewer-${user.email}`.toLowerCase() }
		});
		const raw = randomBytes(32).toString('hex');
		await prisma.token.create({
			data: {
				type: 'REVIEWER_OPT_OUT',
				tokenHash: createHash('sha256').update(raw).digest('hex'),
				reviewerId: reviewer.id,
				expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
			}
		});

		const anon = await browser.newContext();
		const reviewerPage = await anon.newPage();
		try {
			// Mail scanners open links; a GET must not opt anyone out.
			await reviewerPage.goto(`/stakeholder/opt-out/${raw}`);
			await reviewerPage.waitForLoadState('networkidle');
			await expect(
				reviewerPage.getByRole('heading', { name: 'Stop feedback requests?' })
			).toBeVisible();
			const before = await prisma.reviewer.findUniqueOrThrow({ where: { id: reviewer.id } });
			expect(before.optedOutAt).toBeNull();

			await reviewerPage.getByRole('button', { name: 'Stop feedback requests' }).click();
			await expect(
				reviewerPage.getByRole('heading', { name: "You won't get more requests" })
			).toBeVisible();
		} finally {
			await anon.close();
		}
		const after = await prisma.reviewer.findUniqueOrThrow({ where: { id: reviewer.id } });
		expect(after.optedOutAt).not.toBeNull();

		// The individual sees it, and is not offered a request button.
		await page.goto('/individual/feedback');
		await expect(page.getByText(/Stopped receiving requests/)).toBeVisible();
		await expect(page.getByRole('button', { name: 'Request Feedback' })).toHaveCount(0);
	} finally {
		await prisma.$disconnect();
	}
});
