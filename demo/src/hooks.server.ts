// src/hooks.server.ts
import type { Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.user = null;
	const token = event.cookies.get('hc_access_token');

	if (token) {
		const res = await fetch('https://auth.hackclub.com/api/v1/me', {
			headers: { Authorization: `Bearer ${token}` }
		});
		if (res.ok) {
			const { identity } = await res.json();
			event.locals.user = identity;
		} else if (res.status === 401) {
			event.cookies.delete('hc_access_token', { path: '/' });
		}
	}

	return resolve(event);
};
