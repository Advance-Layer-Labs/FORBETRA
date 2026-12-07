import { expect, test } from '@playwright/test';

// Signed-out pages. These need no test user.

test('signed-out visitor is sent to sign-in from the app', async ({ page }) => {
	await page.goto('/individual/today');
	await expect(page).toHaveURL(/\/sign-in/);
});

test('privacy and terms pages load', async ({ page }) => {
	for (const path of ['/privacy', '/terms']) {
		const res = await page.goto(path);
		expect(res?.status(), path).toBeLessThan(400);
		await expect(page.locator('h1').first()).toBeVisible();
	}
});

test('a bad reviewer link goes to the invalid-link page', async ({ page }) => {
	await page.goto('/stakeholder/feedback/not-a-real-token');
	await expect(page).toHaveURL(/\/stakeholder\/invalid/);
});

test('reviewer form preview can be filled in @mobile', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(String(e)));

	await page.goto('/stakeholder/feedback/preview?preview=true');
	// Wait for the page's JavaScript; the form's steps are client-side.
	await page.waitForLoadState('networkidle');
	await expect(page.getByRole('heading', { name: /Welcome, Sample Reviewer/ })).toBeVisible();
	await page.getByRole('button', { name: /Rate now/ }).click();
	const effort = page.getByRole('radio', { name: 'Effort score 7 out of 10' });
	const performance = page.getByRole('radio', { name: 'Performance score 6 out of 10' });
	await effort.click();
	await performance.click();
	await expect(effort).toHaveAttribute('aria-checked', 'true');
	await expect(performance).toHaveAttribute('aria-checked', 'true');
	// Preview mode disables submit on purpose.
	await expect(page.getByRole('button', { name: 'Submit Feedback' })).toBeVisible();

	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth > document.documentElement.clientWidth
	);
	expect(overflow, 'page scrolls sideways').toBe(false);
	expect(errors).toEqual([]);
});
