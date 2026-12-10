<script lang="ts">
	import type { ActionData, PageData } from './$types';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { ArrowRight } from 'lucide-svelte';
	import RatingBar from '$lib/components/RatingBar.svelte';
	import { renderMarkdown } from '$lib/utils/markdown';

	const { data, form }: { data: PageData; form: ActionData | null } = $props();

	// Inline check-in state
	let effortScore: number | null = $state(null);
	let performanceScore: number | null = $state(null);
	let notes = $state('');
	let isSubmitting = $state(false);
	let justSaved = $state(false);

	const bothScoresSelected = $derived(effortScore !== null && performanceScore !== null);

	// After successful form submission, switch to caught-up state
	$effect(() => {
		if (form?.success) {
			justSaved = true;
			isSubmitting = false;
		}
	});

	// `?another=1` reopens the form after this week's check-in is in (hub, reminders).
	const wantsAnother = $derived(page.url.searchParams.get('another') === '1');

	function startAnother() {
		justSaved = false;
		effortScore = null;
		performanceScore = null;
		notes = '';
	}

	// Determine screen state
	const screenState = $derived.by(() => {
		if (!data.isOnboardingComplete) return 'welcome' as const;
		if (data.journey?.isCycleCompleted) return 'complete' as const;
		if (justSaved) return 'caught-up' as const;
		if (data.isCheckInDue || wantsAnother) return 'check-in' as const;
		return 'caught-up' as const;
	});
</script>

<svelte:head>
	<title>Today | Forbetra</title>
</svelte:head>

<section class="mx-auto max-w-lg px-6 pb-24">
	{#if screenState === 'welcome'}
		<!-- ═══ Welcome — no journey yet ═══ -->
		<div class="anim-fade-in py-20 text-center">
			<div
				class="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-border-strong"
			>
				<span class="text-3xl font-extralight text-accent">/</span>
			</div>
			<h1 class="text-3xl font-bold tracking-tight text-text-primary">Start your growth journey</h1>
			<p class="mx-auto mt-4 max-w-xs text-base leading-relaxed text-text-secondary">
				Set a goal, invite your reviewers, and begin tracking your progress.
			</p>
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<a
				href="/onboarding"
				class="mt-10 inline-flex items-center gap-2.5 rounded-full bg-accent px-8 py-3.5 text-sm font-semibold text-surface-base shadow-[0_0_24px_rgba(224,181,128,0.2)] transition-all duration-350 hover:bg-accent-hover hover:shadow-[0_0_32px_rgba(224,181,128,0.3)] active:scale-[0.98]"
			>
				Get Started <ArrowRight class="h-4 w-4" />
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		</div>
	{:else if screenState === 'complete'}
		<!-- ═══ Journey complete — celebration ═══ -->
		<div class="anim-fade-in py-16">
			<div class="text-center">
				<div
					class="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-border-strong"
				>
					<span class="text-3xl font-extralight text-accent">&#10003;</span>
				</div>
				<h1 class="text-3xl font-bold tracking-tight text-text-primary">Journey complete</h1>
				{#if data.cycleSummary}
					<p class="mx-auto mt-4 max-w-sm text-base leading-relaxed text-text-secondary">
						{data.cycleSummary.durationWeeks} weeks, {data.cycleSummary.totalCheckIns} check-ins,
						{data.cycleSummary.totalFeedbacks}
						{data.cycleSummary.totalFeedbacks === 1 ? 'response' : 'responses'} from your reviewers. You
						did the work.
					</p>
				{:else}
					<p class="mx-auto mt-4 max-w-xs text-base leading-relaxed text-text-secondary">
						You did the work. See what the data says.
					</p>
				{/if}
			</div>

			{#if data.cycleSummary}
				{@const s = data.cycleSummary}
				{@const delta = s.biggestDelta}

				<!-- Headline movement -->
				{#if delta && delta.magnitude >= 0.3}
					{@const isGapMetric = delta.label.toLowerCase().includes('gap')}
					{@const isWin = isGapMetric ? delta.direction === 'down' : delta.direction === 'up'}
					<div class="mt-10 border-l-2 border-accent/30 py-3 pr-4 pl-5">
						<p class="text-[11px] font-semibold tracking-[0.08em] text-text-tertiary uppercase">
							The biggest move
						</p>
						<p class="mt-2 text-[15px] leading-relaxed text-text-secondary">
							<span class="font-semibold text-text-primary">{delta.label}</span>
							{#if isGapMetric}
								{delta.direction === 'down'
									? `closed by ${delta.magnitude.toFixed(1)} points`
									: delta.direction === 'up'
										? `widened by ${delta.magnitude.toFixed(1)} points`
										: 'held steady'}
							{:else}
								{delta.direction === 'up'
									? `climbed ${delta.magnitude.toFixed(1)} points`
									: delta.direction === 'down'
										? `dropped ${delta.magnitude.toFixed(1)} points`
										: 'held steady'}
							{/if}
							{#if isWin}
								<span class="text-accent">— the kind of shift this is built for.</span>
							{:else if delta.direction !== 'flat'}
								<span class="text-text-tertiary"
									>— a real signal to bring to your next journey.</span
								>
							{/if}
						</p>
					</div>
				{/if}

				<!-- Stats grid -->
				<dl class="mt-10 grid grid-cols-2 gap-x-6 gap-y-6">
					{#if s.selfEffortStart != null && s.selfEffortEnd != null}
						<div>
							<dt class="text-[11px] tracking-[0.06em] text-text-muted uppercase">Your effort</dt>
							<dd class="mt-1 font-mono text-[15px] text-text-primary">
								{s.selfEffortStart.toFixed(1)} → {s.selfEffortEnd.toFixed(1)}
							</dd>
						</div>
					{/if}
					{#if s.selfPerfStart != null && s.selfPerfEnd != null}
						<div>
							<dt class="text-[11px] tracking-[0.06em] text-text-muted uppercase">
								Your performance
							</dt>
							<dd class="mt-1 font-mono text-[15px] text-text-primary">
								{s.selfPerfStart.toFixed(1)} → {s.selfPerfEnd.toFixed(1)}
							</dd>
						</div>
					{/if}
					{#if s.effortGapStart != null && s.effortGapEnd != null}
						<div>
							<dt class="text-[11px] tracking-[0.06em] text-text-muted uppercase">Effort gap</dt>
							<dd class="mt-1 font-mono text-[15px] text-text-primary">
								{s.effortGapStart.toFixed(1)} → {s.effortGapEnd.toFixed(1)}
							</dd>
						</div>
					{/if}
					{#if s.perfGapStart != null && s.perfGapEnd != null}
						<div>
							<dt class="text-[11px] tracking-[0.06em] text-text-muted uppercase">Perf gap</dt>
							<dd class="mt-1 font-mono text-[15px] text-text-primary">
								{s.perfGapStart.toFixed(1)} → {s.perfGapEnd.toFixed(1)}
							</dd>
						</div>
					{/if}
				</dl>
			{/if}

			<div class="mt-12 flex flex-wrap justify-center gap-3">
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					href="/individual/progress"
					class="inline-flex items-center gap-2 rounded-full bg-accent px-7 py-3.5 text-sm font-semibold text-surface-base shadow-[0_0_24px_rgba(224,181,128,0.2)] transition-all duration-350 hover:bg-accent-hover active:scale-[0.98]"
				>
					View Report <ArrowRight class="h-4 w-4" />
				</a>
				<a
					href="/individual/new-cycle"
					class="rounded-full border border-border-strong px-7 py-3.5 text-sm font-semibold text-text-primary transition-all duration-350 hover:bg-surface-raised active:scale-[0.98]"
				>
					Start New
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			</div>
		</div>
	{:else}
		<!-- ═══ Active journey — Today screen ═══ -->
		<div class="pt-10">
			<!-- First-journey orientation banner: hidden on the baseline check-in,
			     then decays after Week 2 OR once the user has 4+ check-ins. -->
			{#if !data.isBaseline && data.maturityStage === 'new' && data.currentWeek !== null && data.currentWeek <= 2}
				<div
					class="mb-6 rounded-lg border border-accent/20 bg-accent-muted/30 px-4 py-3 text-[12px] leading-relaxed text-text-secondary"
				>
					<p>
						<span class="font-semibold text-accent">You're early</span> — Insights, Scorecard, and Feedback
						views fill in once you have ~2 weeks of check-ins and reviewer responses. Just keep showing
						up here each week.
					</p>
				</div>
			{/if}

			<!-- Identity anchor -->
			{#if data.identityAnchor}
				<p class="mb-1 text-[11px] font-semibold tracking-[0.08em] text-text-tertiary uppercase">
					Week 1 note
				</p>
				<p class="mb-2 text-[13px] leading-relaxed text-text-secondary">
					{data.identityAnchor.length > 160
						? data.identityAnchor.slice(0, 160) + '...'
						: data.identityAnchor}
				</p>
			{/if}

			{#if data.goal?.title}
				<h2 class="text-lg font-semibold text-text-primary">{data.goal.title}</h2>
				{#if data.goal.description}
					<p class="mt-1 mb-4 text-sm leading-relaxed text-text-secondary">
						{data.goal.description}
					</p>
				{/if}
			{/if}

			<!-- Week indicator -->
			{#if data.currentWeek && data.totalWeeks}
				<p class="mb-2 font-mono text-[11px] tracking-[0.06em] text-text-muted">
					Week {data.currentWeek} of {data.totalWeeks}
				</p>
			{/if}
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<a
				href="/individual"
				class="mb-8 inline-block text-[11px] font-semibold text-text-tertiary hover:text-text-secondary"
			>
				Your journeys
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->

			{#if screenState === 'check-in'}
				<!-- ═══ Check-in due — inline form ═══ -->
				<div class="pt-8">
					<!-- Prompt -->
					<p class="mb-8 text-[13px] text-text-tertiary">
						{#if data.isBaseline}
							This first check-in is your baseline. Rate where you are right now.
						{:else}
							How would you describe your week?
						{/if}
					</p>

					<!-- Rating bars -->
					<form
						method="POST"
						action="?/checkin"
						use:enhance={() => {
							isSubmitting = true;
							return async ({
								update
							}: {
								update: (opts?: { reset?: boolean }) => Promise<void>;
							}) => {
								await update({ reset: false });
								isSubmitting = false;
							};
						}}
					>
						<input type="hidden" name="effortScore" value={effortScore ?? ''} />
						<input type="hidden" name="performanceScore" value={performanceScore ?? ''} />

						<div class="mb-5 flex justify-center gap-12">
							<RatingBar
								dimension="effort"
								bind:value={effortScore}
								lastValue={data.lastEffortScore}
							/>
							<RatingBar
								dimension="performance"
								bind:value={performanceScore}
								lastValue={data.lastPerformanceScore}
							/>
						</div>

						<!-- Note prompt (always visible) -->
						<div class="mt-8">
							<p class="mb-3 text-sm text-text-secondary">
								What shaped your week? <span class="text-text-tertiary"
									>— even one sentence helps your coach</span
								>
							</p>
							<textarea
								name="notes"
								rows="3"
								maxlength="500"
								bind:value={notes}
								class="w-full rounded-[10px] border border-border-default bg-surface-raised px-4 py-3.5 text-sm leading-relaxed text-text-primary placeholder:text-text-muted focus:border-border-accent focus:outline-none"
								placeholder="A specific moment, a challenge, something you noticed..."
							></textarea>
						</div>

						<!-- Error display -->
						{#if form?.error}
							<div
								class="mt-4 rounded-lg border border-signal-attention/30 bg-signal-attention-muted px-4 py-3 text-sm text-signal-attention"
							>
								{form.error}
							</div>
						{/if}

						<!-- Submit button -->
						<button
							type="submit"
							disabled={!bothScoresSelected || isSubmitting}
							class="mt-6 w-full rounded-lg bg-accent px-6 py-3.5 text-sm font-semibold text-surface-base transition-all duration-350 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
						>
							{#if isSubmitting}
								Saving...
							{:else if data.isBaseline}
								Save baseline
							{:else}
								Save check-in
							{/if}
						</button>
						{#if !bothScoresSelected}
							<p class="mt-2 text-center text-xs text-text-tertiary">
								Set an effort and performance rating to save.
							</p>
						{/if}
					</form>
				</div>
			{:else}
				<!-- ═══ Caught up ═══ -->
				<div class="py-12 text-center">
					<p class="text-[15px] leading-relaxed text-text-secondary">
						{#if justSaved}
							Check-in saved. You can add another any time this week.
						{:else}
							You're checked in this week. You can add another any time.
						{/if}
					</p>
					<!-- eslint-disable svelte/no-navigation-without-resolve -->
					<a
						href="/individual/today?another=1"
						onclick={startAnother}
						class="mt-4 inline-block text-sm font-semibold text-accent hover:text-accent-hover"
					>
						Add another check-in
					</a>
					<!-- eslint-enable svelte/no-navigation-without-resolve -->
				</div>
			{/if}

			{#if data.latestInsight?.content}
				<div class="mt-8 border-l-2 border-accent/25 py-3 pr-4 pl-4">
					<p class="text-[11px] font-semibold tracking-[0.08em] text-text-tertiary uppercase">
						Weekly insight
					</p>
					<div class="mt-2 line-clamp-6 text-[13px] leading-relaxed text-text-secondary">
						<!-- eslint-disable-next-line svelte/no-at-html-tags -- renderMarkdown escapes and sanitizes -->
						{@html renderMarkdown(data.latestInsight.content)}
					</div>
				</div>
			{/if}

			<!-- One ambient nudge at a time, in priority order: new feedback >
			     scorecard ready > need more reviewers. -->
			{#if data.hasNewFeedback}
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					href="/individual/feedback"
					class="group mt-8 block border-l-2 border-accent/25 py-3 pr-4 pl-4 transition-colors hover:border-accent"
				>
					<p class="text-[13px] text-text-secondary">
						{data.newFeedbackRaterName ?? 'A reviewer'} shared their perspective.
						<span class="font-semibold text-accent transition-colors group-hover:text-accent-hover"
							>View scores</span
						>
					</p>
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			{:else if data.signals?.scorecardReady}
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					href="/individual/scorecard"
					class="group mt-8 block border-l-2 border-accent/25 py-3 pr-4 pl-4 transition-colors hover:border-accent"
				>
					<p class="text-[13px] text-text-secondary">
						Your blind-spot view is ready — see how your self-rating compares to your reviewers'.
						<span class="font-semibold text-accent transition-colors group-hover:text-accent-hover"
							>Open scorecard</span
						>
					</p>
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			{:else if data.signals?.needsFirstReviewer}
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					href="/individual/reviewers"
					class="group mt-8 block border-l-2 border-accent/25 py-3 pr-4 pl-4 transition-colors hover:border-accent"
				>
					<p class="text-[13px] text-text-secondary">
						Add a reviewer so you can see the gap between your view and theirs.
						<span class="font-semibold text-accent transition-colors group-hover:text-accent-hover"
							>Add a reviewer</span
						>
					</p>
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			{:else if data.signals?.needsMoreReviewers}
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					href="/individual/reviewers"
					class="group mt-8 block border-l-2 border-accent/25 py-3 pr-4 pl-4 transition-colors hover:border-accent"
				>
					<p class="text-[13px] text-text-secondary">
						Add another reviewer to sharpen your blind-spot data. 2–3 perspectives is the sweet
						spot.
						<span class="font-semibold text-accent transition-colors group-hover:text-accent-hover"
							>Manage reviewers</span
						>
					</p>
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			{/if}
		</div>
	{/if}
</section>
