import type { RequestHandler } from '@sveltejs/kit';
import { API_KEY } from '$app/env/private';

export const GET: RequestHandler = async ({ url, fetch }) => {
	const id = url.searchParams.get('id');

	const headers = {
		Authorization: `Bearer ${API_KEY}`,
		'Content-Type': 'application/json'
	};

	const response = await fetch(`https://api.human-api.hackclub.app/ask/${id}?wait=30`, {
		headers
	});

	if (!response.ok) {
		return { error: 'request failed', status: response.status };
	}

	return response;
};
