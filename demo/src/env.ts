import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	HACKCLUB_CLIENT_ID: {},
	HACKCLUB_CLIENT_SECRET: {},
	HACKCLUB_REDIRECT_URI: {},
	API_KEY: {}
});
