import { testWebhook } from '$lib/server/apps';
import type { InferSchema, ToolMetadata } from 'xmcp';
import { APP_ID, withApp } from '../apps';
import { getCaller } from '../caller';
import { fail, ok } from '../result';

export const schema = { app_id: APP_ID };

export const metadata = {
	name: 'test_app_webhook',
	tags: ['apps'],
	description: 'Send a test event to the webhook of an application now, and show the result.',
	annotations: {
		title: 'Send a test event',
		readOnlyHint: false,
		destructiveHint: false,
		openWorldHint: true
	}
} satisfies ToolMetadata;

export default async function run({ app_id }: InferSchema<typeof schema>) {
	const caller = getCaller();

	return withApp(caller.userId, app_id, async (app) => {
		const problem = await testWebhook(app);
		return problem
			? fail(`Test event failed: ${problem}. It will be sent again later.`)
			: ok({ delivered: true });
	});
}
