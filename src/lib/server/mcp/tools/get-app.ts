import { describeClient, type Client } from '$lib/server/apps';
import { WEBHOOK_EVENTS, availableEvents, recentDeliveries } from '$lib/server/webhooks';
import type { InferSchema, ToolMetadata } from 'xmcp';
import { APP_ID, withApp } from '../apps';
import { getCaller } from '../caller';
import { ok } from '../result';

export const schema = { app_id: APP_ID };

export const metadata = {
	name: 'get_app',
	tags: ['apps'],
	description:
		'Get one application: its settings, OAuth endpoints, webhook, recent webhook deliveries and directory access.',
	annotations: { title: 'Get an application', readOnlyHint: true, openWorldHint: false }
} satisfies ToolMetadata;

export default async function run({ app_id }: InferSchema<typeof schema>) {
	const caller = getCaller();

	return withApp(caller.userId, app_id, async (app) => {
		const [client, deliveries] = await Promise.all([
			caller.member.client<Client>('getOAuthClient', { query: { client_id: app_id } }),
			app.endpoint ? recentDeliveries(app.endpoint.id) : []
		]);
		return ok({
			...describeClient(client),
			discovery: `${caller.issuer}/.well-known/openid-configuration`,
			webhook: app.endpoint && { url: app.endpoint.url, events: app.endpoint.events },
			webhook_events: availableEvents(app.scopes).map((type) => ({
				type,
				description: WEBHOOK_EVENTS[type].description
			})),
			recent_deliveries: deliveries.map((d) => ({
				id: d.id,
				type: d.type,
				attempts: d.attempts,
				createdAt: d.createdAt,
				deliveredAt: d.deliveredAt,
				failedAt: d.failedAt,
				lastError: d.lastError
			})),
			directory: {
				requested: app.access?.requestedScopes ?? [],
				granted: app.access?.grantedScopes ?? [],
				decided: !!app.access?.decidedAt
			}
		});
	});
}
