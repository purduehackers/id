import type { McpAuthorize } from 'xmcp';
import type { Caller } from '$lib/server/mcp/result';

export const authorize: McpAuthorize = (context, component) => {
	const caller = context.authInfo?.extra?.caller as Caller | undefined;
	if (!caller || component.type !== 'tool') return false;

	const [scope] = component.metadata.tags ?? [];
	switch (scope) {
		case 'apps':
		case 'user':
			return caller.scopes.has(scope);
		case 'user:read':
			return caller.scopes.has('user:read') || caller.scopes.has('user');
		case 'admin':
			return !!caller.admin && caller.scopes.has('admin');
		default:
			return false;
	}
};
