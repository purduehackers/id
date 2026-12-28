import { db } from '$lib/server/db';
import { session } from '$lib/server/db/schema';
import { and, eq } from 'drizzle-orm';
import type { InferSchema, ToolMetadata } from 'xmcp';
import { z } from 'zod';
import { getCaller } from '../caller';
import { fail, ok } from '../result';

export const schema = { session_id: z.string() };

export const metadata = {
	name: 'sign_out_device',
	tags: ['user'],
	description: 'Sign out one device of the member. Get the session ID from list_sessions.',
	annotations: {
		title: 'Sign out a device',
		readOnlyHint: false,
		destructiveHint: true,
		idempotentHint: true
	}
} satisfies ToolMetadata;

export default async function run({ session_id }: InferSchema<typeof schema>) {
	const caller = getCaller();

	const [target] = await db
		.select({ token: session.token })
		.from(session)
		.where(and(eq(session.id, session_id), eq(session.userId, caller.userId)))
		.limit(1);
	if (!target) return fail('That session has already ended.');
	await caller.member.signOut(target.token);
	return ok({ signed_out: session_id });
}
