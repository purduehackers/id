import { organizerEmail } from '$lib/server/organizer-email';
import { json } from '@sveltejs/kit';
import { and, asc, eq, gt, inArray, or, sql } from 'drizzle-orm';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { account, user, userEmail } from '$lib/server/db/schema';
import { authorizeDirectoryRequest } from '$lib/server/directory';
import { lastEndedTerm, termYear } from '$lib/graduation';
import { ROLES, isRole, rolesOf, type Role } from '$lib/roles';
import { pictureFor } from '$lib/server/avatar';
import { githubAccountsClaim } from '$lib/server/github-links';

export const GET: RequestHandler = async ({ request, url }) => {
	const authorized = await authorizeDirectoryRequest(request);
	if (authorized instanceof Response) return authorized;
	const { scopes } = authorized;
	const withContact = scopes.has('directory:contact');
	const withDiscord = scopes.has('directory:discord');
	const withGitHub = scopes.has('directory:github');

	const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 100, 1), 500);
	const cursor = url.searchParams.get('cursor');
	const discordId = url.searchParams.get('discord_id');
	if (discordId && !withDiscord) {
		return json(
			{
				error: 'insufficient_scope',
				error_description: 'Looking up by Discord needs directory:discord.'
			},
			{
				status: 403,
				headers: {
					'www-authenticate': 'Bearer error="insufficient_scope", scope="directory:discord"'
				}
			}
		);
	}

	const rawRoles = url.searchParams
		.getAll('role')
		.flatMap((value) => value.split(','))
		.map((value) => value.trim())
		.filter(Boolean);
	if (rawRoles.some((r) => !isRole(r))) {
		return json(
			{
				error: 'invalid_request',
				error_description: `Unknown role. Expected one of: ${ROLES.join(', ')}.`
			},
			{ status: 400 }
		);
	}
	const hasRole = (role: Role) =>
		role === 'alumni'
			? sql`${user.graduationTerm} <= ${lastEndedTerm()}`
			: sql`instr(',' || ${user.role} || ',', ${`,${role},`}) > 0`;
	const hasAnyRole = rawRoles.length ? or(...(rawRoles as Role[]).map(hasRole)) : undefined;

	const discord = db
		.select({ userId: account.userId, discordId: account.accountId })
		.from(account)
		.where(eq(account.providerId, 'discord'))
		.as('discord');

	const rows = await db
		.select({
			id: user.id,
			username: user.username,
			name: user.name,
			givenName: user.givenName,
			familyName: user.familyName,
			email: user.email,
			emailVerified: user.emailVerified,
			phone: user.phone,
			graduationTerm: user.graduationTerm,
			image: user.image,
			role: user.role,
			banned: user.banned,
			discordId: discord.discordId
		})
		.from(user)
		.leftJoin(discord, eq(discord.userId, user.id))
		.where(
			and(
				cursor ? gt(user.id, cursor) : undefined,
				discordId ? eq(discord.discordId, discordId) : undefined,
				hasAnyRole
			)
		)
		.orderBy(asc(user.id))
		.limit(limit + 1);

	const page = rows.slice(0, limit);
	const userIds = page.map((r) => r.id);
	// Query accounts after paging users so multiple provider links cannot duplicate
	// users or change the directory cursor. No provider credentials are selected.
	const githubAccounts =
		withGitHub && userIds.length > 0
			? await db
					.select({
						userId: account.userId,
						accountId: account.accountId,
						createdAt: account.createdAt,
						updatedAt: account.updatedAt
					})
					.from(account)
					.where(and(inArray(account.userId, userIds), eq(account.providerId, 'github')))
					.orderBy(asc(account.accountId), asc(account.id))
			: [];
	const secondaryEmails =
		withContact && userIds.length > 0
			? await db
					.select({
						userId: userEmail.userId,
						email: userEmail.email,
						verifiedAt: userEmail.verifiedAt
					})
					.from(userEmail)
					.where(inArray(userEmail.userId, userIds))
			: [];

	return json({
		users: page.map((row) => {
			const userSecondary = secondaryEmails.filter((e) => e.userId === row.id && e.verifiedAt);
			const allEmails = [
				{ email: row.email, primary: true, verified: row.emailVerified },
				...userSecondary.map((e) => ({ email: e.email, primary: false, verified: true }))
			];

			return {
				sub: row.id,
				preferred_username: row.username,
				name: row.name,
				given_name: row.givenName,
				family_name: row.familyName,
				picture: pictureFor(row),
				roles: rolesOf(row),
				graduation_year: row.graduationTerm === null ? null : termYear(row.graduationTerm),
				banned: row.banned,
				...organizerEmail(scopes, row),
				...(withContact && {
					email: row.email,
					email_verified: row.emailVerified,
					emails: allEmails,
					phone_number: row.phone
				}),
				...(withDiscord && { discord_id: row.discordId ?? null }),
				...githubAccountsClaim(
					scopes,
					githubAccounts.filter((account) => account.userId === row.id)
				)
			};
		}),
		next_cursor: rows.length > limit ? page.at(-1)!.id : null
	});
};
