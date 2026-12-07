import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

/**
 * Legacy invite URL — kept so links in already-sent emails still work.
 * Redirects immediately to the public /invite/[token] route which does not
 * require a COACH/ADMIN session and shows a proper accept screen.
 */
export const load: PageServerLoad = async (event) => {
	throw redirect(302, `/invite/${event.params.token}`);
};
