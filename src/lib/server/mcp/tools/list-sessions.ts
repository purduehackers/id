import { activeSessions } from '$lib/server/sessions';
import type { ToolMetadata } from 'xmcp';
import { getCaller } from '../caller';
import { ok } from '../result';

export const metadata = {
	name: 'list_sessions',
	tags: ['user:read'],
	description: 'List the devices where the member is signed in to Purdue Hackers ID.',
	annotations: { title: 'List signed-in devices', readOnlyHint: true, openWorldHint: false }
} satisfies ToolMetadata;

export default async function run() {
	const caller = getCaller();

	return ok(await activeSessions(caller.userId));
}
