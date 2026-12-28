import { clientErrorMessage } from '$lib/server/apps';
import type { InferSchema, ToolMetadata } from 'xmcp';
import { APP_ID, withApp } from '../apps';
import { getCaller } from '../caller';
import { fail, ok } from '../result';

export const schema = { app_id: APP_ID };

export const metadata = {
	name: 'delete_app',
	tags: ['apps'],
	description:
		'Delete an application. Members can no longer sign in with it. You cannot undo this.',
	annotations: {
		title: 'Delete an application',
		readOnlyHint: false,
		destructiveHint: true,
		idempotentHint: true
	}
} satisfies ToolMetadata;

export default async function run({ app_id }: InferSchema<typeof schema>) {
	const caller = getCaller();

	return withApp(caller.userId, app_id, async () => {
		if (app_id === caller.clientId) {
			return fail('This app is the one you use now. Delete it on the Applications page.');
		}
		try {
			await caller.member.client('deleteOAuthClient', { body: { client_id: app_id } });
			return ok({ deleted: app_id });
		} catch (error) {
			return fail(clientErrorMessage(error, 'Could not delete it.'));
		}
	});
}
