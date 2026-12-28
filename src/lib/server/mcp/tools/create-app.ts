import {
	AppError,
	clientErrorMessage,
	describeClient,
	registrationBody,
	type Client
} from '$lib/server/apps';
import { MEMBER_CLIENT_SCOPES } from '$lib/server/scopes';
import type { InferSchema, ToolMetadata } from 'xmcp';
import { z } from 'zod';
import { getCaller } from '../caller';
import { fail, ok } from '../result';

export const schema = {
	name: z.string(),
	redirect_uris: z
		.array(z.string())
		.default([])
		.describe('Callback URLs. Leave empty for device sign-in or server-only apps.'),
	confidential: z
		.boolean()
		.describe('True for a server that can keep a client secret. False for browser or native apps.'),
	device: z.boolean().default(false).describe('Allow device sign-in, for CLIs and TVs.'),
	scopes: z.array(z.enum(MEMBER_CLIENT_SCOPES as [string, ...string[]]))
};

export const metadata = {
	name: 'create_app',
	tags: ['apps'],
	description:
		'Create an OAuth application that signs members in with Purdue Hackers ID. ' +
		'The result shows a confidential client secret one time only.',
	annotations: {
		title: 'Create an application',
		readOnlyHint: false,
		destructiveHint: false,
		idempotentHint: false
	}
} satisfies ToolMetadata;

export default async function run(input: InferSchema<typeof schema>) {
	const caller = getCaller();

	let body;
	try {
		body = registrationBody({
			name: input.name,
			redirectUris: input.redirect_uris,
			confidential: input.confidential,
			device: input.device,
			scopes: input.scopes
		});
	} catch (error) {
		if (error instanceof AppError) return fail(error.message);
		throw error;
	}
	try {
		const created = await caller.member.client<Client & { client_secret?: string }>(
			'createOAuthClient',
			{ body }
		);
		return ok({
			...describeClient(created),
			clientSecret: created.client_secret,
			issuer: caller.issuer,
			discovery: `${caller.issuer}/.well-known/openid-configuration`,
			applicationUrl: new URL(
				`/applications/${encodeURIComponent(created.client_id)}`,
				caller.issuer
			).href
		});
	} catch (error) {
		return fail(clientErrorMessage(error, 'Could not create it.'));
	}
}
