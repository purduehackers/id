import type { XmcpConfig } from 'xmcp';

const origin = process.env.ORIGIN
	? new URL(process.env.ORIGIN).origin
	: 'https://id.purduehackers.com';

export default {
	http: { endpoint: '/mcp' },
	experimental: { adapter: 'sveltekit' },
	paths: {
		tools: './src/lib/server/mcp/tools',
		prompts: false,
		resources: false,
		skills: false,
		events: false
	},
	template: {
		name: 'com.purduehackers/id',
		description: 'Manage your Purdue Hackers ID profile, devices, and OAuth applications.',
		homePage: origin,
		instructions:
			`Read ${origin}/install.md to add ID sign-in to a project. ` +
			'Use list_my_apps to find an existing application before creating one. ' +
			'Confirm the name, callback URLs, client type and scopes with the member before creating an application. ' +
			'Confirm other write operations with the member as well.'
	},
	typescript: { skipTypeCheck: true }
} satisfies XmcpConfig;
