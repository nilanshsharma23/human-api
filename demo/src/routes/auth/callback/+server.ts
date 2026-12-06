// src/routes/auth/callback/+server.ts
import { error, redirect } from '@sveltejs/kit';
import {
	HACKCLUB_CLIENT_ID,
	HACKCLUB_CLIENT_SECRET,
	HACKCLUB_REDIRECT_URI
} from '$app/env/private';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, cookies, fetch }) => {
	const code = url.searchParams.get('code');
	const state = url.searchParams.get('state');
	const savedState = cookies.get('oauth_state');
	cookies.delete('oauth_state', { path: '/' });

	if (!code || !state || state !== savedState) error(400, 'Invalid OAuth state');

	const res = await fetch('https://auth.hackclub.com/oauth/token', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			client_id: HACKCLUB_CLIENT_ID,
			client_secret: HACKCLUB_CLIENT_SECRET,
			redirect_uri: HACKCLUB_REDIRECT_URI,
			code,
			grant_type: 'authorization_code'
		})
	});

	if (!res.ok) error(502, 'Token exchange failed');
	const { access_token } = await res.json();

	// Tokens last ~6 months
	cookies.set('hc_access_token', access_token, {
		path: '/',
		httpOnly: true,
		secure: url.protocol === 'https:',
		sameSite: 'lax',
		maxAge: 60 * 60 * 24 * 180
	});

	redirect(302, '/');
};
