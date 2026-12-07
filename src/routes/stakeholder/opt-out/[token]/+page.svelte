<script lang="ts">
	import type { PageData } from './$types';

	const { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Opt Out | Forbetra</title>
</svelte:head>

<section
	class="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center gap-6 px-4 py-16 text-center"
>
	{#if data.status === 'success'}
		<div class="space-y-4">
			<div class="text-5xl">✓</div>
			<h1 class="text-2xl font-semibold text-text-primary">You've been removed</h1>
			<p class="text-text-secondary">
				{data.reviewerName ? `${data.reviewerName}, you` : 'You'} will no longer receive feedback requests
				from Forbetra. If you change your mind, ask the person you were supporting to add you again.
			</p>
			<p class="text-sm text-text-muted">
				If you received a text message, reply START to resume SMS messages at any time.
			</p>
		</div>
	{:else}
		<div class="space-y-4">
			<div class="text-5xl">?</div>
			<h1 class="text-2xl font-semibold text-text-primary">Link not found</h1>
			<p class="text-text-secondary">
				This opt-out link is invalid or has expired. If you are still receiving unwanted messages,
				reply STOP to any Forbetra text message, or contact us at support@forbetra.com.
			</p>
		</div>
	{/if}
</section>
