<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ActionData, PageData } from './$types';

	const { data, form }: { data: PageData; form: ActionData } = $props();

	const done = $derived(data.status === 'done' || form?.done === true);
	let submitting = $state(false);
</script>

<svelte:head>
	<title>Stop feedback requests | Forbetra</title>
</svelte:head>

<section
	class="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center gap-6 px-4 py-16 text-center"
>
	{#if data.status === 'invalid'}
		<div class="space-y-4">
			<h1 class="text-2xl font-semibold text-text-primary">Link not found</h1>
			<p class="text-text-secondary">
				This link is invalid or has expired. If you are still receiving unwanted messages, reply
				STOP to any Forbetra text message, or contact us at support@forbetra.com.
			</p>
		</div>
	{:else if done}
		<div class="space-y-4">
			<h1 class="text-2xl font-semibold text-text-primary">You won't get more requests</h1>
			<p class="text-text-secondary">
				{data.reviewerName ? `${data.reviewerName}, you` : 'You'} won't receive any more feedback requests
				from Forbetra for this person. If you change your mind, ask them to add you again.
			</p>
			<p class="text-sm text-text-muted">
				If you replied STOP to a text, reply START to get texts again.
			</p>
		</div>
	{:else}
		<div class="space-y-4">
			<h1 class="text-2xl font-semibold text-text-primary">Stop feedback requests?</h1>
			<p class="text-text-secondary">
				{data.reviewerName ? `${data.reviewerName}, you` : 'You'} won't receive any more feedback requests
				or reminders from Forbetra for this person.
			</p>
			{#if form?.error}
				<p class="text-sm text-error">{form.error}</p>
			{/if}
			<form
				method="post"
				use:enhance={() => {
					submitting = true;
					return async ({ update }) => {
						await update();
						submitting = false;
					};
				}}
			>
				<button
					type="submit"
					disabled={submitting}
					class="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:opacity-50"
				>
					{submitting ? 'Stopping…' : 'Stop feedback requests'}
				</button>
			</form>
		</div>
	{/if}
</section>
