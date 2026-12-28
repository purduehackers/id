import { DirectoryError, accessFor, decide } from '$lib/server/directory';
import { DIRECTORY_SCOPES } from '$lib/server/scopes';
import type { InferSchema, ToolMetadata } from 'xmcp';
import { z } from 'zod';
import { getCaller } from '../caller';
import { fail, ok } from '../result';

export const schema = {
	app_id: z.string(),
	scopes: z.array(z.enum(DIRECTORY_SCOPES as [string, ...string[]]))
};

export const metadata = {
	name: 'set_directory_access',
	tags: ['admin'],
	description:
		'Set the directory scopes of an application. This replaces the scopes it has now. ' +
		'You can only give scopes that the application asked for. An empty list removes all access. ' +
		'Get the app ID from list_directory_requests.',
	annotations: {
		title: 'Set directory access',
		readOnlyHint: false,
		destructiveHint: true,
		idempotentHint: true
	}
} satisfies ToolMetadata;

export default async function run({ app_id, scopes }: InferSchema<typeof schema>) {
	const admin = getCaller().admin;
	if (!admin) return fail('Admin access is required.');

	const current = await accessFor(app_id);
	if (!current) return fail('That application has not asked for access.');
	const ignored = scopes.filter((scope) => !current.requestedScopes.includes(scope));
	if (ignored.length) {
		return fail(
			`The application did not ask for ${ignored.join(', ')}. ` +
				`It asked for ${current.requestedScopes.join(', ')}.`
		);
	}
	try {
		const name = await decide(admin, app_id, scopes);
		const after = await accessFor(app_id);
		return ok({ app_id, name, granted_scopes: after?.grantedScopes ?? [] });
	} catch (error) {
		if (error instanceof DirectoryError) return fail(error.message);
		throw error;
	}
}
