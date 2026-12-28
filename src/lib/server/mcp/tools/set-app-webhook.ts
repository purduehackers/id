import { saveWebhook } from '$lib/server/apps';
import type { InferSchema, ToolMetadata } from 'xmcp';
import { z } from 'zod';
import { APP_ID, EVENTS, withApp } from '../apps';
import { getCaller } from '../caller';
import { ok } from '../result';

export const schema = {
	app_id: APP_ID,
	url: z.string().describe('The HTTPS URL that receives the events.'),
	events: z.array(z.enum(EVENTS)).min(1)
};

export const metadata = {
	name: 'set_app_webhook',
	tags: ['apps'],
	description:
		'Create or change the webhook of an application. A new webhook gets a signing secret, shown one time only. ' +
		'get_app shows the events that the application can get.',
	annotations: {
		title: 'Set the webhook',
		readOnlyHint: false,
		destructiveHint: false,
		idempotentHint: true
	}
} satisfies ToolMetadata;

export default async function run({ app_id, url, events }: InferSchema<typeof schema>) {
	const caller = getCaller();

	return withApp(caller.userId, app_id, async (app) => {
		const saved = await saveWebhook(app, url.trim(), events);
		const skipped = events.filter((type) => !saved.events.includes(type));
		return ok({
			url: url.trim(),
			events: saved.events,
			...(skipped.length > 0 && { unavailable_events: skipped }),
			...(saved.secret && { secret: saved.secret })
		});
	});
}
