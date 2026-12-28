import { describeClient, type Client } from '$lib/server/apps';
import type { ToolMetadata } from 'xmcp';
import { getCaller } from '../caller';
import { ok } from '../result';

export const metadata = {
	name: 'list_my_apps',
	tags: ['apps'],
	description: 'List the OAuth applications that the member made.',
	annotations: { title: 'List my applications', readOnlyHint: true, openWorldHint: false }
} satisfies ToolMetadata;

export default async function run() {
	const caller = getCaller();

	const clients = await caller.member.client<Client[]>('getOAuthClients', {});
	return ok(clients.map(describeClient));
}
