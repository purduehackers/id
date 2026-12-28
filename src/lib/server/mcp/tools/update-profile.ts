import { SEMESTERS } from '$lib/graduation';
import { DEFAULT_PHONE_COUNTRY } from '$lib/profile';
import { ProfileError, updateProfile } from '$lib/server/profile';
import type { InferSchema, ToolMetadata } from 'xmcp';
import { z } from 'zod';
import { getCaller } from '../caller';
import { profileOf } from '../member';
import { fail, ok } from '../result';

export const schema = {
	first_name: z.string().optional(),
	last_name: z.string().optional(),
	phone: z
		.string()
		.nullable()
		.optional()
		.describe('International format, like +1 765 555 0100, or national format.'),
	phone_country: z
		.string()
		.length(2)
		.optional()
		.describe('Two-letter country code for a national phone number. Default: US.'),
	graduation_semester: z.enum(SEMESTERS).nullable().optional(),
	graduation_year: z.number().int().nullable().optional()
};

export const metadata = {
	name: 'update_profile',
	tags: ['user'],
	description:
		'Change the profile of the signed-in member. Omit a field to keep it. ' +
		'Set phone to null to remove it. Set graduation_semester or graduation_year to null to remove the graduation.',
	annotations: {
		title: 'Update profile',
		readOnlyHint: false,
		destructiveHint: false,
		idempotentHint: true
	}
} satisfies ToolMetadata;

export default async function run(input: InferSchema<typeof schema>) {
	const caller = getCaller();

	const current = await profileOf(caller.userId);
	const clearGraduation = input.graduation_semester === null || input.graduation_year === null;
	try {
		await updateProfile(caller.userId, {
			firstName: input.first_name ?? current.given_name ?? '',
			lastName: input.last_name ?? current.family_name ?? '',
			phoneCountry: input.phone_country?.toUpperCase() ?? DEFAULT_PHONE_COUNTRY,
			phone: input.phone === undefined ? (current.phone_number ?? '') : (input.phone ?? ''),
			graduationSemester: clearGraduation
				? ''
				: (input.graduation_semester ?? current.graduation?.semester ?? ''),
			graduationYear: clearGraduation
				? ''
				: String(input.graduation_year ?? current.graduation?.year ?? '')
		});
	} catch (error) {
		if (error instanceof ProfileError) return fail(error.message);
		throw error;
	}
	return ok(await profileOf(caller.userId));
}
