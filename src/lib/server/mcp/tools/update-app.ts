import { clientErrorMessage, describeClient, updateBody, type Client } from '$lib/server/apps';
import { MEMBER_CLIENT_SCOPES } from '$lib/server/scopes';
import type { InferSchema, ToolMetadata } from 'xmcp';
import { z } from 'zod';
import { APP_ID, withApp } from '../apps';
import { getCaller } from '../caller';
import { fail, ok } from '../result';

export const schema = {
	app_id: APP_ID,
	name: z.string().optional(),
	redirect_uris: z
		.array(z.string())
		.optional()
		.describe('The full new list. It replaces the old list.'),
	device: z.boolean().optional(),
	scopes: z
		.array(z.enum(MEMBER_CLIENT_SCOPES as [string, ...string[]]))
		.optional()
		.describe('The full new list. It replaces the old list.')
};

export const metadata = {
	name: 'update_app',
	tags: ['apps'],
	description:
		'Change the name, redirect URLs, device sign-in or scopes of an application. ' +
		'Omit a field to keep it. The type, public or confidential, cannot change.',
	annotations: {
		title: 'Update an application',
		readOnlyHint: false,
		destructiveHint: false,
		idempotentHint: true
	}
} satisfies ToolMetadata;

export default async function run({ app_id, ...changes }: InferSchema<typeof schema>) {
	const caller = getCaller();

	return withApp(caller.userId, app_id, async () => {
		const client = await caller.member.client<Client>('getOAuthClient', {
			query: { client_id: app_id }
		});
		const current = describeClient(client);
		const update = updateBody(client, {
			name: changes.name ?? current.name,
			redirectUris: changes.redirect_uris ?? current.redirectUris,
			device: changes.device ?? current.device,
			scopes: changes.scopes ?? current.scopes
		});
		try {
			const updated = await caller.member.client<Client>('updateOAuthClient', {
				body: { client_id: app_id, update }
			});
			return ok(describeClient(updated));
		} catch (error) {
			return fail(clientErrorMessage(error, 'Could not save it.'));
		}
	});
}
