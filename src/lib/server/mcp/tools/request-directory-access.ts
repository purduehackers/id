import { requestAccess } from '$lib/server/directory';
import { DIRECTORY_SCOPES } from '$lib/server/scopes';
import type { InferSchema, ToolMetadata } from 'xmcp';
import { z } from 'zod';
import { APP_ID, withApp } from '../apps';
import { getCaller } from '../caller';
import { ok } from '../result';

export const schema = {
	app_id: APP_ID,
	scopes: z.array(z.enum(DIRECTORY_SCOPES as [string, ...string[]])).min(1)
};

export const metadata = {
	name: 'request_directory_access',
	tags: ['apps'],
	description:
		'Ask an admin to let a confidential application read the member directory. ' +
		'An admin approves the request on the Access page.',
	annotations: {
		title: 'Request directory access',
		readOnlyHint: false,
		destructiveHint: false,
		idempotentHint: true
	}
} satisfies ToolMetadata;

export default async function run({ app_id, scopes }: InferSchema<typeof schema>) {
	const caller = getCaller();

	return withApp(caller.userId, app_id, async () => {
		const requested = await requestAccess(caller.userId, app_id, scopes);
		return ok({ requested, status: 'waiting for an admin' });
	});
}
