import 'dotenv/config';
import { E2E_CRON_SECRET } from './e2e/support/cron';
import { defineConfig, devices } from '@playwright/test';

// Browser tests for the main user paths. See e2e/README.md.
const PORT = Number(process.env.E2E_PORT ?? 5174);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
	testDir: 'e2e',
	// The flows share one database and build on each other, so run them in order.
	fullyParallel: false,
	workers: 1,
	retries: process.env.CI ? 1 : 0,
	// The dev server compiles each route on first visit, which can take a while.
	timeout: 90_000,
	expect: { timeout: 15_000 },
	reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
	use: {
		baseURL,
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
		video: 'retain-on-failure'
	},
	projects: [
		{ name: 'desktop', use: { ...devices['Desktop Chrome'] } },
		{ name: 'mobile', use: { ...devices['Pixel 7'] }, grep: /@mobile/ }
	],
	webServer: process.env.E2E_BASE_URL
		? undefined
		: {
				command: `npx vite dev --port ${PORT} --strictPort`,
				url: baseURL,
				reuseExistingServer: !process.env.CI,
				timeout: 180_000,
				// Never send real email or SMS from a test run.
				// CRON_SECRET is a throwaway value so tests can trigger job routes.
				env: { EMAIL_MODE: 'mock', SMS_MODE: 'mock', CRON_SECRET: E2E_CRON_SECRET }
			}
});
