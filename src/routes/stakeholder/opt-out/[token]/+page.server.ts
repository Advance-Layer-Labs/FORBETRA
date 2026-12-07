import { processOptOut } from '$lib/server/reviewerOptOut';
import type { PageServerLoad } from './$types';

/**
 * One-click opt-out for reviewers. No account required.
 * The token was generated when a feedback email was sent and is valid for 365 days.
 */
export const load: PageServerLoad = async (event) => {
	const rawToken = event.params.token?.trim();

	if (!rawToken || rawToken.length > 128 || !/^[a-f0-9]+$/i.test(rawToken)) {
		return { status: 'invalid' as const, reviewerName: null };
	}

	const result = await processOptOut(rawToken);

	if (!result) {
		return { status: 'invalid' as const, reviewerName: null };
	}

	return { status: 'success' as const, reviewerName: result.reviewerName };
};
