import { rotateWebhookSecret } from '$lib/server/apps';
import type { InferSchema, ToolMetadata } from 'xmcp';
import { APP_ID, withApp } from '../apps';
import { getCaller } from '../caller';
import { ok } from '../result';

export const schema = { app_id: APP_ID };

export const metadata = {
	name: 'rotate_webhook_secret',
	tags: ['apps'],
	description: 'Issue a new webhook signing secret. The old secret stops working at once.',
	annotations: {
		title: 'Rotate the webhook secret',
		readOnlyHint: false,
		destructiveHint: true,
		idempotentHint: false
	}
} satisfies ToolMetadata;

export default async function run({ app_id }: InferSchema<typeof schema>) {
	const caller = getCaller();

	return withApp(caller.userId, app_id, async (app) =>
		ok({ secret: await rotateWebhookSecret(app) })
	);
}
