export type Scope =
	| 'openid'
	| 'profile'
	| 'email'
	| 'phone'
	| 'offline_access'
	| 'roles'
	| 'user:read'
	| 'user'
	| 'apps'
	| 'admin'
	| DirectoryScope
	| PassportScope;

export type DirectoryScope =
	| 'directory:organizer-email'
	| 'directory:roles'
	| 'directory:contact'
	| 'directory:discord'
	| 'directory:github';
export const DIRECTORY_SCOPES: DirectoryScope[] = [
	'directory:roles',
	'directory:organizer-email',
	'directory:contact',
	'directory:discord',
	'directory:github'
];
export const DIRECTORY_RESOURCE = 'https://id.purduehackers.com/api/directory';

export type PassportScope = 'passports:issue';
export const PASSPORT_SCOPES: PassportScope[] = ['passports:issue'];
export const PASSPORT_RESOURCE = 'https://id.purduehackers.com/api/passports';

export const MCP_CONNECT_SCOPES = ['apps', 'offline_access'] as const;

export const MCP_SCOPES: Scope[] = [
	'openid',
	'profile',
	'email',
	'offline_access',
	'user:read',
	'user',
	'apps',
	'admin'
];

export const MEMBER_CLIENT_SCOPES: Scope[] = [
	'openid',
	'profile',
	'email',
	'phone',
	'offline_access',
	'roles',
	'user:read',
	'user',
	'apps'
];

export const SCOPES: Scope[] = [
	...MEMBER_CLIENT_SCOPES,
	'admin',
	...DIRECTORY_SCOPES,
	...PASSPORT_SCOPES
];

export const SCOPE_DESCRIPTIONS: Record<string, string> = {
	openid: 'Confirm who you are',
	profile: 'See your name, username, avatar and graduation year',
	email: 'See your email address',
	phone: 'See your phone number',
	offline_access: 'Stay signed in when you are away',
	roles: 'See your roles at Purdue Hackers, like organizer',
	'user:read': 'Read your user data',
	user: 'Change your user data',
	apps: 'See and manage the applications you made',
	admin: 'If you are an admin, find members and decide directory access',
	'directory:roles': "See every member's username, name, roles and public information",
	'directory:organizer-email': 'Read verified primary email addresses for active organizers',
	'directory:contact': "See every member's email address and phone number",
	'directory:discord': "See every member's linked Discord account",
	'directory:github': "See every member's linked GitHub accounts",
	'passports:issue': 'Issue new passports and program their chips'
};

export function isDirectoryScope(scope: string): scope is DirectoryScope {
	return (DIRECTORY_SCOPES as string[]).includes(scope);
}

export function isPassportScope(scope: string): scope is PassportScope {
	return (PASSPORT_SCOPES as string[]).includes(scope);
}

export function isAdminGrantedScope(scope: string) {
	return isDirectoryScope(scope) || isPassportScope(scope);
}
