import { expect, test } from '@playwright/test';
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
