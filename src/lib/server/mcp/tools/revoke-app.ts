import { revokeApp } from '$lib/server/grants';
import type { InferSchema, ToolMetadata } from 'xmcp';
import { z } from 'zod';
import { getCaller } from '../caller';
import { fail, ok } from '../result';

export const schema = { app_id: z.string() };

export const metadata = {
	name: 'revoke_app',
	tags: ['user'],
	description:
		'Remove the access of an application to the Purdue Hackers ID of the member. Get the app ID from list_authorized_apps.',
	annotations: {
		title: 'Revoke an app',
		readOnlyHint: false,
		destructiveHint: true,
		idempotentHint: true
	}
} satisfies ToolMetadata;

export default async function run({ app_id }: InferSchema<typeof schema>) {
	const caller = getCaller();

	if (app_id === caller.clientId) {
		return fail('This app is the one you use now. Revoke it on the Authorized apps page.');
	}
	const removed = await revokeApp(caller.userId, app_id);
	return removed ? ok({ revoked: app_id }) : fail('That app is not on your list.');
}
