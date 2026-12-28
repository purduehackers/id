import { removeWebhook } from '$lib/server/apps';
import type { InferSchema, ToolMetadata } from 'xmcp';
import { APP_ID, withApp } from '../apps';
import { getCaller } from '../caller';
import { ok } from '../result';

export const schema = { app_id: APP_ID };

export const metadata = {
	name: 'remove_app_webhook',
	tags: ['apps'],
	description: 'Remove the webhook of an application. It stops getting events.',
	annotations: {
		title: 'Remove the webhook',
		readOnlyHint: false,
		destructiveHint: true,
		idempotentHint: true
	}
} satisfies ToolMetadata;

export default async function run({ app_id }: InferSchema<typeof schema>) {
	const caller = getCaller();

	return withApp(caller.userId, app_id, async (app) => {
		await removeWebhook(app);
		return ok({ removed: true });
	});
}
