/**
 * Programmatic QA sign-in via Clerk sign-in tokens.
 *
 * Creates or finds a Clerk user by email, mints a sign-in token, and prints
 * a ticket URL. Visiting that URL in a browser establishes a Clerk session
 * cookie — bypasses Turnstile and the UI sign-up form.
 *
 * Usage:  npx tsx scripts/qa-clerk-signin.ts <email> [role]
 *   role: ADMIN | INDIVIDUAL | COACH (default INDIVIDUAL)
 *   also syncs the dbUser.role to the given role once the Clerk user exists
 */

import { createClerkClient } from '@clerk/backend';
import { PrismaClient, UserRole } from '@prisma/client';
import 'dotenv/config';

const prisma = new PrismaClient();

const email = process.argv[2];
const role = (process.argv[3] ?? 'INDIVIDUAL').toUpperCase() as UserRole;
if (!email) {
	console.error('usage: qa-clerk-signin.ts <email> [role]');
	process.exit(1);
}

async function main() {
	const secretKey = process.env.CLERK_SECRET_KEY;
	if (!secretKey) throw new Error('CLERK_SECRET_KEY not in env');

	const clerk = createClerkClient({ secretKey });

	// Find or create the Clerk user
	let clerkUser;
	const existing = await clerk.users.getUserList({ emailAddress: [email] });
	if (existing.data.length > 0) {
		clerkUser = existing.data[0];
	} else {
		const localPart = email.split('@')[0].replace(/[^A-Za-z0-9]/g, '');
		clerkUser = await clerk.users.createUser({
			emailAddress: [email],
			username: `qa${localPart}`.slice(0, 30),
			skipPasswordRequirement: true,
			firstName: 'QA',
			lastName: localPart
		});
	}

	// Sync local DB user — create if missing, update role either way
	const existingDbUser = await prisma.user.findUnique({ where: { email } });
	if (existingDbUser) {
		await prisma.user.update({
			where: { email },
			data: { clerkUserId: clerkUser.id, role, deliveryMethod: 'sms', phone: null }
		});
	} else {
		await prisma.user.create({
			data: {
				email,
				clerkUserId: clerkUser.id,
				role,
				name: 'QA ' + email.split('@')[0],
				deliveryMethod: 'sms',
				phone: null
			}
		});
	}

	// Mint a one-time sign-in token
	const token = await clerk.signInTokens.createSignInToken({
		userId: clerkUser.id,
		expiresInSeconds: 3600
	});

	const base = process.env.QA_BASE_URL ?? 'http://localhost:5173';
	const url = `${base}/sign-in?__clerk_ticket=${token.token}&redirect=/`;
	console.log(url);
}

main()
	.then(() => prisma.$disconnect())
	.catch((err) => {
		console.error(err);
		prisma.$disconnect().finally(() => process.exit(1));
	});
