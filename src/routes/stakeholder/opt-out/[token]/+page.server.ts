import { fail } from '@sveltejs/kit';
import { findOptOutReviewer, processOptOut } from '$lib/server/reviewerOptOut';
import type { Actions, PageServerLoad } from './$types';

/**
 * Reviewer opt-out. No account required. The token comes from a reviewer email
 * and is valid for 365 days.
 *
 * Loading the page only looks the token up. Opting out needs the button (POST),
 * because corporate mail scanners open every link in an email.
 */
const validToken = (raw: string | undefined): raw is string =>
	!!raw && raw.length <= 128 && /^[a-f0-9]+$/i.test(raw);

export const load: PageServerLoad = async (event) => {
	const rawToken = event.params.token?.trim();
	if (!validToken(rawToken)) return { status: 'invalid' as const, reviewerName: null };

	const found = await findOptOutReviewer(rawToken);
	if (!found) return { status: 'invalid' as const, reviewerName: null };

	return {
		status: found.alreadyOptedOut ? ('done' as const) : ('confirm' as const),
		reviewerName: found.reviewerName
	};
};

export const actions: Actions = {
	default: async (event) => {
		const rawToken = event.params.token?.trim();
		if (!validToken(rawToken)) return fail(400, { error: 'This link is not valid.' });

		const result = await processOptOut(rawToken);
		if (!result) return fail(400, { error: 'This link is not valid or has expired.' });

		return { done: true };
	}
};
