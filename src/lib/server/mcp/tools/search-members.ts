import { rolesOf } from '$lib/roles';
import { USER_FILTERS, countUsers, listUsers } from '$lib/server/admin';
import type { InferSchema, ToolMetadata } from 'xmcp';
import { z } from 'zod';
import { ok } from '../result';

export const schema = {
	query: z.string().optional().describe('Text to find. Leave it out to list all members.'),
	filter: z.enum(USER_FILTERS).optional()
};

export const metadata = {
	name: 'search_members',
	tags: ['admin'],
	description:
		'Find members by username, name, email or phone. Returns at most 50 members, newest first, ' +
		'with the total counts for the search.',
	annotations: { title: 'Search members', readOnlyHint: true, openWorldHint: false }
} satisfies ToolMetadata;

export default async function run({ query = '', filter }: InferSchema<typeof schema>) {
	const [people, counts] = await Promise.all([listUsers(query, filter ?? null), countUsers(query)]);
	return ok({
		counts,
		members: people.map((person) => ({
			id: person.id,
			username: person.username,
			name: person.name,
			email: person.email,
			email_verified: person.emailVerified,
			phone_number: person.phone,
			roles: rolesOf(person),
			banned: person.banned ?? false,
			ban_reason: person.banReason,
			connections: person.connections,
			passkeys: person.passkeys,
			has_password: person.hasPassword,
			created_at: person.createdAt
		}))
	});
}
