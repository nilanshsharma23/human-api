// src/routes/auth/login/+server.ts
import { redirect } from '@sveltejs/kit';
import { HACKCLUB_CLIENT_ID, HACKCLUB_REDIRECT_URI } from '$app/env/private';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ cookies, url }) => {
	const state = crypto.randomUUID();

	cookies.set('oauth_state', state, {
		path: '/',
		httpOnly: true,
		secure: url.protocol === 'https:',
		sameSite: 'lax',
		maxAge: 60 * 10
	});

	const params = new URLSearchParams({
		client_id: HACKCLUB_CLIENT_ID,
		redirect_uri: HACKCLUB_REDIRECT_URI,
		response_type: 'code',
		scope: 'openid slack_id',
		state
	});

	redirect(302, `https://auth.hackclub.com/oauth/authorize?${params}`, { external: true });
};
