// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		interface Locals {
			user: {
				id: string;
				primary_email?: string;
				first_name?: string;
				last_name?: string;
				slack_id?: string;
				[key: string]: unknown;
			} | null;
		}
	}
}

export {};
