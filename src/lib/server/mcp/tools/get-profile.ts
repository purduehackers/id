import type { ToolMetadata } from 'xmcp';
import { getCaller } from '../caller';
import { profileOf } from '../member';
import { ok } from '../result';

export const metadata = {
	name: 'get_profile',
	tags: ['user:read'],
	description:
		'Get the profile of the signed-in member: name, username, emails, phone, graduation, roles and linked accounts.',
	annotations: { title: 'Get profile', readOnlyHint: true, openWorldHint: false }
} satisfies ToolMetadata;

export default async function run() {
	const caller = getCaller();

	return ok(await profileOf(caller.userId));
}
