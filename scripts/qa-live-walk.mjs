// Live-walk QA helper (headless Chromium). Run from the repo root with the dev server up.
// Sign in once by passing a ticket URL from scripts/qa-clerk-signin.ts; the session is saved per profile.
// usage: node scripts/qa-live-walk.mjs <profile> <url> [actionsJSON] [--mobile] [--full]
import { chromium } from 'playwright';
import fs from 'node:fs';
const S = process.env.QA_SHOTS_DIR ?? './screenshots/_live';
fs.mkdirSync(`${S}/shots`, { recursive: true });
const [profile, url, actionsArg, ...flags] = process.argv.slice(2);
const mobile = flags.includes('--mobile') || actionsArg === '--mobile';
const full = flags.includes('--full') || actionsArg === '--full';
const actions = actionsArg && !actionsArg.startsWith('--') ? JSON.parse(actionsArg) : [];
const statePath = `${S}/state-${profile}.json`;
const browser = await chromium.launch();
const ctx = await browser.newContext({
	viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 },
	storageState: fs.existsSync(statePath) ? statePath : undefined
});
const page = await ctx.newPage();
const consoleErrors = [];
page.on('console', (m) => {
	if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200));
});
page.on('pageerror', (e) => consoleErrors.push('PAGEERROR ' + String(e).slice(0, 200)));
const t0 = Date.now();
try {
	await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
} catch (e) {
	console.log('GOTO ERROR', String(e).slice(0, 200));
}
for (const a of actions) {
	const [op, sel, val] = a;
	try {
		if (op === 'click') await page.locator(sel).first().click({ timeout: 8000 });
		else if (op === 'fill') await page.locator(sel).first().fill(val, { timeout: 8000 });
		else if (op === 'select') await page.locator(sel).first().selectOption(val, { timeout: 8000 });
		else if (op === 'check') await page.locator(sel).first().check({ timeout: 8000 });
		else if (op === 'press') await page.locator(sel).first().press(val, { timeout: 8000 });
		else if (op === 'wait') await page.waitForTimeout(Number(sel));
		else if (op === 'waiturl') await page.waitForURL(sel, { timeout: 15000 });
		else if (op === 'goto') await page.goto(sel, { waitUntil: 'networkidle', timeout: 60000 });
		else if (op === 'eval') console.log('EVAL', JSON.stringify(await page.evaluate(sel)));
		else if (op === 'shot')
			await page.screenshot({ path: `${S}/shots/${sel}.png`, fullPage: true });
		else if (op === 'dialog') page.once('dialog', (d) => d.accept());
		await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
	} catch (e) {
		console.log('ACTION ERROR', JSON.stringify(a), String(e).slice(0, 160));
	}
}
await page.waitForTimeout(600);
const name = `${profile}_${mobile ? 'm_' : ''}${new URL(page.url()).pathname.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'root'}`;
await page.screenshot({ path: `${S}/shots/${name}.png`, fullPage: true });
await ctx.storageState({ path: statePath });
const info = await page.evaluate((full) => {
	const vis = (el) => {
		const r = el.getBoundingClientRect();
		return r.width > 0 && r.height > 0;
	};
	const els = [
		...document.querySelectorAll(
			'a[href],button,input,select,textarea,[role=button],[role=radio],[role=tab]'
		)
	]
		.filter(vis)
		.map((el) => {
			const tag = el.tagName.toLowerCase();
			const txt = (
				el.innerText ||
				el.value ||
				el.getAttribute('aria-label') ||
				el.placeholder ||
				''
			)
				.replace(/\s+/g, ' ')
				.trim()
				.slice(0, 60);
			const extra =
				tag === 'a'
					? el.getAttribute('href')
					: tag === 'input'
						? `${el.type}${el.name ? ' name=' + el.name : ''}${el.id ? ' #' + el.id : ''}${el.required ? ' req' : ''}`
						: tag === 'select'
							? `name=${el.name} opts=${[...el.options].map((o) => o.text).join('/')}`
							: el.getAttribute('role') || el.type || '';
			return `${tag}[${extra}] ${txt}`;
		});
	return {
		title: document.title,
		text: document.body.innerText
			.replace(/[ \t]+/g, ' ')
			.replace(/\n{2,}/g, '\n')
			.slice(0, full ? 12000 : 3500),
		els: els.slice(0, full ? 200 : 90),
		hScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth,
		h1: [...document.querySelectorAll('h1,h2')]
			.map((h) => h.innerText.trim())
			.filter(Boolean)
			.slice(0, 12)
	};
}, full);
console.log(`URL ${page.url()}  (${Date.now() - t0}ms)  shot=${name}.png  hScroll=${info.hScroll}`);
console.log('TITLE', info.title);
console.log('HEADINGS', info.h1.join(' | '));
console.log('--- TEXT ---\n' + info.text);
console.log('--- ELEMENTS ---\n' + info.els.join('\n'));
if (consoleErrors.length)
	console.log('--- CONSOLE ERRORS ---\n' + [...new Set(consoleErrors)].slice(0, 10).join('\n'));
await browser.close();
