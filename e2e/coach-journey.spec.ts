import { expect, test, type Page } from '@playwright/test';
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
const clientEmail = testEmail('client');

test.beforeAll(async () => {
	coach = await createTestUser('coach');
});

test.afterAll(async () => {
	if (client) await deleteTestUser(client);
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
