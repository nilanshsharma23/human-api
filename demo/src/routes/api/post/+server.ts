import { type RequestHandler } from '@sveltejs/kit';
import { API_KEY } from '$app/env/private';

export const POST: RequestHandler = async ({ request, fetch }) => {
	const body = await request.json();
	const headers = {
		Authorization: `Bearer ${API_KEY}`,
		'Content-Type': 'application/json'
	};

	const response = await fetch('https://api.human-api.hackclub.app/ask', {
		method: 'POST',
		headers,
		body: JSON.stringify(body)
	});

	if (!response.ok) {
		return { error: 'request failed', status: response.status };
	}

	return response;
};
