<!-- src/routes/+page.svelte -->
<script lang="ts">
	import WaveSpinner from '../components/WaveSpinner.svelte';
	import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from 'obscenity';

	let { data } = $props();

	let message = $state('');
	let loading = $state(false);
	let answer = $state('');
	let status = $state('');

	const matcher = new RegExpMatcher({
		...englishDataset.build(),
		...englishRecommendedTransformers
	});

	const submit = async () => {
		if (matcher.hasMatch(message)) {
			status = 'profane';
			return;
		}

		if (message.length > 280) {
			status = 'error';
			return;
		}

		answer = '';
		status = '';

		try {
			loading = true;

			const res = await fetch('/api/post', {
				method: 'POST',
				headers: { 'Conntent-Type': 'application/json' },
				body: JSON.stringify({ question: `<@${data.user.slack_id}> asks: ${message}`, timeout: 30 })
			});

			if (!res.ok) {
				throw new Error(`Response status: ${res.status}`);
			}

			const questionData = await res.json();

			const answerResponse = await fetch(`/api/get?id=${questionData['id']}`);

			if (!answerResponse.ok) {
				throw new Error(`Response status: ${res.status}`);
			}

			const answerData = await answerResponse.json();

			answer = answerData['answer'];
			status = answerData['status'];
		} catch (error) {
			console.error(error);
		} finally {
			loading = false;
		}
	};

	const capitalize = (t: string) => {
		return t[0].toUpperCase() + t.slice(1);
	};
</script>

<nav class="flex w-full flex-row items-center justify-between">
	<a href="https://hackclub.com/" target="_blank" rel="noopener noreferrer">
		<img
			style="border: 0; width: 128px; z-index: 999"
			src="https://assets.hackclub.com/flag-orpheus-left.svg"
			alt="Hack Club"
		/>
	</a>
	<div class="flex flex-row items-center justify-center gap-8 pr-4">
		<a
			href="https://github.com/nilanshsharma23/human-api"
			target="_blank"
			rel="noopener noreferrer"
			class="text-xl hover:underline"
		>
			GitHub
		</a>
		{#if data.user}
			<form action="/auth/logout" method="post">
				<button class="text-xl hover:underline">Log Out</button>
			</form>
		{/if}
	</div>
</nav>

<div class="flex w-screen flex-col items-center justify-center gap-8 p-4">
	<div class="flex flex-col items-center justify-center">
		<a
			href="https://github.com/nilanshsharma23/human-api"
			target="_blank"
			rel="noopener noreferrer"
			class="font-title text-5xl hover:underline"
		>
			Human API
		</a>
		<div class="flex flex-row gap-2 text-2xl">
			An API where a
			<div class="font-bold text-hc-red">Hack Clubber</div>
			is the backend!
		</div>
	</div>
	{#if data.user}
		<form onsubmit={submit}>
			<div
				class="flex w-full flex-col items-start justify-center gap-2 px-4 sm:px-8 md:px-16 xl:px-64"
			>
				<div class="text-center text-lg">
					Ask a yes/no question, and a Hack Clubber will provide you with the answer!
				</div>
				<textarea
					bind:value={message}
					class="w-full rounded-xl border-2 border-hc-border bg-hc-surface p-4 text-lg"
					placeholder="Is a hotdog a sandwich?"></textarea>
				<div class="flex w-full flex-row items-center justify-between">
					<div class="text-lg text-hc-muted">{message.length} / 280</div>
					<button
						class="w-32 cursor-pointer rounded-lg bg-hc-red py-2 text-lg font-bold hover:bg-hc-red-light"
					>
						Ask!
					</button>
				</div>
			</div>
		</form>
	{:else}
		<a
			href="/auth/login"
			class="flex flex-row items-center justify-between gap-4 rounded-xl border-2 border-hc-border bg-hc-surface p-4 hover:bg-hc-surface-hover"
		>
			<img src="https://assets.hackclub.com/icon-rounded.svg" class="w-8" alt="" />
			<div class="text-xl">Log In with Hack Club</div>
		</a>
	{/if}

	{#if loading}
		<div class="flex flex-row items-center justify-center gap-2 text-xl">
			<WaveSpinner /> Waiting for a response...
		</div>
	{/if}
	{#if answer !== '' && answer.length !== 0 && status == 'answered'}
		<div class="flex flex-row gap-2 text-xl">
			The answer to your question was
			<div class="font-bold">{capitalize(answer)},</div>
			answered by a real Hack Clubber!
		</div>
	{:else if status == 'expired'}
		<div class="text-xl">No one answered your question, sorry!</div>
	{:else if status == 'profane'}
		<div class="text-xl">Your text contains profanity, which isn't allowed in Hack Club.</div>
	{:else if status == 'error'}
		<div class="text-xl">Your question has more than 280 characters.</div>
	{/if}
</div>

<br />
<div class="w-screen px-4 sm:px-8 md:px-16 xl:px-64">
	<div
		class="flex flex-col items-start justify-start gap-6 rounded-xl border-2 border-hc-border bg-hc-surface px-4 py-6"
	>
		<div class="font-title text-3xl">How does it work?</div>
		<div class="flex w-full flex-col gap-2">
			<div class="inline gap-2 text-lg">
				<div class="font-title font-bold">Step 1:</div>
				An api request is sent to
				<code class="a?wait=6bg-hc-surface-hover">https://api.human-api.hackclub.com</code>
			</div>
			<code class="text-md rounded-md bg-hc-surface-hover px-3 py-4">
				curl -X POST https://api.human-api.hackclub.app/ask \ <br />
				-H "Authorization: Bearer YOUR_API_KEY" \ <br />
				-H "Content-Type: application/json" \ <br />
				-d '{'{'}"question":"Your Question Here"{'}'}'
			</code>
			<div class="text-lg">This returns an ID and a status, in the following format -</div>
			<code class="text-md rounded-md bg-hc-surface-hover px-3 py-4">
				{'{'} id: "a1b2c3d4", status: "pending" {'}'}
			</code>
		</div>
		<div class="flex w-full flex-col gap-2">
			<div class="inline gap-2 text-lg">
				<div class="font-title font-bold">Step 2:</div>
				An question is sent to
				<code class="bg-hc-surface-hover">#better-human-api</code> on the Hack Club slack.
			</div>
			<!-- <img src="image" class="rounded-md" alt="" /> -->
		</div>
		<div class="flex w-full flex-col gap-2">
			<div class="inline gap-2 text-lg">
				<div class="font-title font-bold">Step 3:</div>
				A Hack Clubber responds to the question by clicking either of the buttons, which is captured by
				another api request.
			</div>
			<code class="text-md rounded-md bg-hc-surface-hover px-3 py-4">
				curl -H "Authorization: Bearer YOUR_API_KEY"
				"https://api.human-api.hackclub.app/ask/a1b2c3d4?wait=60"
			</code>
			<div class="text-lg">This returns the response, answered by a human!!</div>
			<code class="text-md rounded-md bg-hc-surface-hover px-3 py-4">
				200 -> {'{'} id, question, status: "pending" | "answered" | "expired", answer: "yes" | "no" |
				null, answered_by {'}'} <br />
				404 -> {'{'} error: "not found" {'}'} <br />
				401 -> {'{'} error: "invalid api key" {'}'}
			</code>
		</div>
	</div>
</div>
<footer class="flex w-full flex-wrap items-center justify-center gap-1 p-4">
	Made with ❤️ by
	<a href="https://nilanshsharma.org" class="font-bold text-hc-red hover:underline">nilu</a>
</footer>
