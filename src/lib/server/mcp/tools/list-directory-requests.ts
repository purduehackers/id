import { listAccess } from '$lib/server/directory';
import type { InferSchema, ToolMetadata } from 'xmcp';
import { z } from 'zod';
import { isPending } from '../admin';
import { ok } from '../result';

export const schema = {
	pending_only: z.boolean().default(true).describe('Show only requests that wait for an admin.')
};

export const metadata = {
	name: 'list_directory_requests',
	tags: ['admin'],
	description:
		'List applications that asked to read the member directory, with the scopes they asked for ' +
		'and the scopes they have.',
	annotations: { title: 'List directory requests', readOnlyHint: true, openWorldHint: false }
} satisfies ToolMetadata;

export default async function run({ pending_only }: InferSchema<typeof schema>) {
	const rows = await listAccess();
	return ok(
		rows
			.filter((row) => !pending_only || isPending(row))
			.map((row) => ({
				app_id: row.clientId,
				name: row.name,
				owner: row.ownerUsername,
				requested_scopes: row.requestedScopes,
				granted_scopes: row.grantedScopes,
				pending: isPending(row),
				requested_at: row.requestedAt,
				decided_at: row.decidedAt
			}))
	);
}
