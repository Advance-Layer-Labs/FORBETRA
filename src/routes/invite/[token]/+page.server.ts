import prisma from '$lib/server/prisma';
import { getOptionalAuth } from '$lib/server/auth';
import { fail } from '@sveltejs/kit';
import { createHash } from 'crypto';
import { clerkClient } from 'svelte-clerk/server';
import { notifyCoachClientAccepted } from '$lib/notifications/notifyCoach';
import type { Actions, PageServerLoad } from './$types';

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

const sanitizeToken = (value: string | null | undefined) => {
	if (!value) return null;
	const token = value.trim();
	if (token.length === 0 || token.length > 128) return null;
	if (!/^[a-f0-9]+$/i.test(token)) return null;
	return token;
};

type InviteStatus = 'invalid' | 'expired' | 'cancelled' | 'accepted' | 'valid';

const resolveInviteStatus = (
	expiresAt: Date,
	acceptedAt: Date | null,
	cancelledAt: Date | null
): InviteStatus => {
	if (cancelledAt) return 'cancelled';
	if (acceptedAt) return 'accepted';
	if (expiresAt < new Date()) return 'expired';
	return 'valid';
};

export const load: PageServerLoad = async (event) => {
	const { dbUser } = getOptionalAuth(event);
	const tokenParam = sanitizeToken(event.params.token);

	if (!tokenParam) {
		return {
			status: 'invalid' as InviteStatus,
			invite: null,
			user: dbUser
				? {
						id: dbUser.id,
						email: dbUser.email,
						role: dbUser.role,
						name: dbUser.name
					}
				: null
		};
	}

	const tokenHash = hashToken(tokenParam);

	const invite = await prisma.coachInvite.findFirst({
		where: { tokenHash },
		select: {
			id: true,
			email: true,
			name: true,
			message: true,
			coachId: true,
			expiresAt: true,
			acceptedAt: true,
			cancelledAt: true,
			individualId: true,
			createdAt: true,
			coach: {
				select: {
					id: true,
					name: true,
					email: true,
					practiceName: true
				}
			}
		}
	});

	if (!invite) {
		return {
			status: 'invalid' as InviteStatus,
			invite: null,
			user: dbUser
				? {
						id: dbUser.id,
						email: dbUser.email,
						role: dbUser.role,
						name: dbUser.name
					}
				: null
		};
	}

	const status = resolveInviteStatus(invite.expiresAt, invite.acceptedAt, invite.cancelledAt);

	return {
		status,
		token: tokenParam,
		invite: {
			id: invite.id,
			email: invite.email,
			name: invite.name,
			message: invite.message,
			coach: {
				id: invite.coach.id,
				name: invite.coach.name ?? invite.coach.email,
				email: invite.coach.email,
				practiceName: invite.coach.practiceName ?? null
			},
			expiresAt: invite.expiresAt.toISOString(),
			acceptedAt: invite.acceptedAt?.toISOString() ?? null,
			cancelledAt: invite.cancelledAt?.toISOString() ?? null,
			createdAt: invite.createdAt.toISOString(),
			individualId: invite.individualId
		},
		user: dbUser
			? {
					id: dbUser.id,
					email: dbUser.email,
					role: dbUser.role,
					name: dbUser.name
				}
			: null
	};
};

export const actions: Actions = {
	accept: async (event) => {
		const formData = await event.request.formData();
		const rawToken = sanitizeToken(formData.get('token')?.toString());

		if (!rawToken) {
			return fail(400, { error: 'Invalid invitation token.' });
		}

		const { dbUser } = getOptionalAuth(event);

		if (!dbUser) {
			return fail(401, { error: 'Please sign in or create an account to accept this invitation.' });
		}

		if (dbUser.role === 'COACH') {
			return fail(403, {
				error:
					'You are signed in as a coach. This invitation is for your client — send the link to them directly.'
			});
		}

		const tokenHash = hashToken(rawToken);

		const invite = await prisma.coachInvite.findFirst({
			where: { tokenHash },
			select: {
				id: true,
				email: true,
				coachId: true,
				expiresAt: true,
				acceptedAt: true,
				cancelledAt: true,
				individualId: true,
				tokenHash: true
			}
		});

		if (!invite) {
			return fail(400, { error: 'This invitation is no longer valid.' });
		}

		const status = resolveInviteStatus(invite.expiresAt, invite.acceptedAt, invite.cancelledAt);

		if (status === 'expired') {
			return fail(400, { error: 'This invitation has expired. Ask your coach to send a new one.' });
		}

		if (status === 'cancelled') {
			return fail(400, { error: 'This invitation has been cancelled.' });
		}

		if (status === 'accepted' && invite.individualId === dbUser.id) {
			// Already accepted by this user — idempotent success
			return { success: true };
		}

		if (status === 'accepted' && invite.individualId && invite.individualId !== dbUser.id) {
			return fail(400, { error: 'This invitation has already been accepted by another account.' });
		}

		// Accept: link the invite to this user, set role to INDIVIDUAL if not already set
		await prisma.$transaction(async (tx) => {
			// If the user is a new INDIVIDUAL with no goals (default role), that is fine.
			// If they had no role set somehow, assign INDIVIDUAL now.
			if (dbUser.role !== 'INDIVIDUAL') {
				await tx.user.update({
					where: { id: dbUser.id },
					data: { role: 'INDIVIDUAL' }
				});
				if (dbUser.clerkUserId) {
					try {
						await clerkClient.users.updateUser(dbUser.clerkUserId, {
							publicMetadata: { role: 'INDIVIDUAL' }
						});
					} catch {
						// Non-critical — Clerk metadata sync, don't fail the accept
					}
				}
			}

			await tx.coachInvite.update({
				where: { id: invite.id },
				data: {
					acceptedAt: new Date(),
					individualId: dbUser.id,
					cancelledAt: null
				}
			});

			await tx.coachClient.upsert({
				where: {
					coachId_individualId: {
						coachId: invite.coachId,
						individualId: dbUser.id
					}
				},
				update: {
					archivedAt: null
				},
				create: {
					coachId: invite.coachId,
					individualId: dbUser.id
				}
			});

			await tx.token.updateMany({
				where: {
					tokenHash: invite.tokenHash,
					type: 'COACH_INVITE'
				},
				data: {
					usedAt: new Date()
				}
			});
		});

		await notifyCoachClientAccepted({
			coachId: invite.coachId,
			clientName: dbUser.name ?? dbUser.email,
			clientEmail: dbUser.email
		});

		return { success: true };
	}
};
