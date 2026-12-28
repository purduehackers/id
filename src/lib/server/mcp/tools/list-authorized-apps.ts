import { authorizedApps } from '$lib/server/grants';
import type { ToolMetadata } from 'xmcp';
import { getCaller } from '../caller';
import { ok } from '../result';

export const metadata = {
	name: 'list_authorized_apps',
	tags: ['user:read'],
	description: 'List the applications that the member let use their Purdue Hackers ID.',
	annotations: { title: 'List authorized apps', readOnlyHint: true, openWorldHint: false }
} satisfies ToolMetadata;

export default async function run() {
	const caller = getCaller();

	const apps = await authorizedApps(caller.userId);
	return ok(apps.map((app) => ({ ...app, current: app.id === caller.clientId })));
}
