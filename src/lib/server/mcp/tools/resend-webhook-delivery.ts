import { resend } from '$lib/server/webhooks';
import type { InferSchema, ToolMetadata } from 'xmcp';
import { z } from 'zod';
import { APP_ID, withApp } from '../apps';
import { getCaller } from '../caller';
import { fail, ok } from '../result';

export const schema = { app_id: APP_ID, delivery_id: z.string() };

export const metadata = {
	name: 'resend_webhook_delivery',
	tags: ['apps'],
	description: 'Send one webhook delivery again. Get the delivery ID from get_app.',
	annotations: {
		title: 'Resend a webhook delivery',
		readOnlyHint: false,
		destructiveHint: false,
		openWorldHint: true
	}
} satisfies ToolMetadata;

export default async function run({ app_id, delivery_id }: InferSchema<typeof schema>) {
	const caller = getCaller();

	return withApp(caller.userId, app_id, async (app) => {
		if (!app.endpoint) return fail('There is no webhook yet.');
		const state = await resend(delivery_id, app.endpoint.id);
		if (!state) {
			return fail('This webhook has no delivery with that ID. Get the IDs from get_app.');
		}
		if (state.deliveredAt) return ok({ delivered: delivery_id });
		if (state.failedAt) return fail(`Not sent: ${state.lastError}.`);
		return state.lastError
			? fail(`Sending failed: ${state.lastError}. It will be sent again later.`)
			: ok({ queued: delivery_id });
	});
}
