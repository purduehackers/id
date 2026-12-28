import { clientErrorMessage } from '$lib/server/apps';
import type { InferSchema, ToolMetadata } from 'xmcp';
import { APP_ID, withApp } from '../apps';
import { getCaller } from '../caller';
import { fail, ok } from '../result';

export const schema = { app_id: APP_ID };

export const metadata = {
	name: 'rotate_app_secret',
	tags: ['apps'],
	description:
		'Issue a new client secret for a confidential application. The old secret stops working at once.',
	annotations: {
		title: 'Rotate the client secret',
		readOnlyHint: false,
		destructiveHint: true,
		idempotentHint: false
	}
} satisfies ToolMetadata;

export default async function run({ app_id }: InferSchema<typeof schema>) {
	const caller = getCaller();

	return withApp(caller.userId, app_id, async () => {
		try {
			const rotated = await caller.member.client<{ client_secret?: string }>('rotateClientSecret', {
				body: { client_id: app_id }
			});
			return ok({ clientId: app_id, clientSecret: rotated.client_secret });
		} catch (error) {
			return fail(clientErrorMessage(error, 'Could not rotate the secret.'));
		}
	});
}
