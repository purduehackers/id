import { getRequestContext } from 'xmcp';
import type { Caller } from './result';

export function getCaller(): Caller {
	const caller = getRequestContext().authInfo?.extra?.caller as Caller | undefined;
	if (!caller) throw new Error('Sign in with your Purdue Hackers ID.');
	return caller;
}
