<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/stores';
	import { afterNavigate } from '$app/navigation';
	import { Home, TrendingUp, Users, Settings, Sparkles, BarChart2, Clock } from 'lucide-svelte';

	afterNavigate(() => {
		const main = document.getElementById('main-content');
		if (main) {
			main.setAttribute('tabindex', '-1');
			main.focus({ preventScroll: true });
		}
	});

	const { children }: { children: Snippet } = $props();

	// Desktop sidebar shows all destinations
	const desktopNavItems = [
		{ href: '/individual/today', label: 'Home', icon: Home },
		{ href: '/individual/progress', label: 'Progress', icon: TrendingUp },
		{ href: '/individual/scorecard', label: 'Scorecard', icon: BarChart2 },
		{ href: '/individual/history', label: 'History', icon: Clock },
		{ href: '/individual/insights', label: 'Insights', icon: Sparkles },
		{ href: '/individual/feedback', label: 'Feedback', icon: Users }
	];

	// Mobile bottom bar: Home, Progress (covers scorecard/history), Insights, Feedback, Settings
	const mobileNavItems = [
		{ href: '/individual/today', label: 'Home', icon: Home },
		{ href: '/individual/progress', label: 'Progress', icon: TrendingUp },
		{ href: '/individual/insights', label: 'Insights', icon: Sparkles },
		{ href: '/individual/feedback', label: 'Feedback', icon: Users }
	];

	// Sub-tabs shown on mobile when in the Progress group
	const progressSubTabs = [
		{ href: '/individual/progress', label: 'Progress' },
		{ href: '/individual/scorecard', label: 'Scorecard' },
		{ href: '/individual/history', label: 'History' }
	];

	const progressPaths = ['/individual/progress', '/individual/scorecard', '/individual/history'];

	const isDesktopActive = (href: string) => {
		const pathname = $page.url.pathname;
		if (href === '/individual/today') {
			return pathname === '/individual/today' || pathname === '/individual/checkin';
		}
		return pathname === href || pathname.startsWith(href + '/');
	};

	const isMobileActive = (href: string) => {
		const pathname = $page.url.pathname;
		if (href === '/individual/today') {
			return pathname === '/individual/today' || pathname === '/individual/checkin';
		}
		// Progress tab covers scorecard and history on mobile
		if (href === '/individual/progress') {
			return progressPaths.some((p) => pathname === p || pathname.startsWith(p + '/'));
		}
		return pathname === href || pathname.startsWith(href + '/');
	};

	const showProgressSubTabs = $derived(
		progressPaths.some((p) => $page.url.pathname === p || $page.url.pathname.startsWith(p + '/'))
	);
</script>

<a
	href="#main-content"
	class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
	>Skip to content</a
>
<div class="flex min-h-screen bg-surface-base">
	<!-- Desktop Sidebar -->
	<aside class="hidden w-20 shrink-0 border-r border-border-default bg-surface-raised lg:block">
		<div class="sticky top-0 flex h-screen flex-col items-center gap-1 px-1 py-4">
			<nav class="flex w-full flex-col items-center gap-1" aria-label="Navigation">
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				{#each desktopNavItems as item (item.href)}
					<a
						href={item.href}
						class="flex w-full flex-col items-center gap-0.5 rounded-lg px-1 py-2 text-[10px] font-semibold transition-colors
							{isDesktopActive(item.href)
							? 'bg-accent-muted text-accent'
							: 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'}"
						aria-current={isDesktopActive(item.href) ? 'page' : undefined}
						aria-label={item.label}
					>
						<item.icon class="h-4 w-4 shrink-0" />
						<span>{item.label}</span>
					</a>
				{/each}
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			</nav>
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<a
				href="/individual/settings"
				class="mt-auto flex w-full flex-col items-center gap-0.5 rounded-lg px-1 py-2 text-[10px] font-semibold text-text-muted transition-colors hover:bg-surface-subtle hover:text-text-primary
					{$page.url.pathname === '/individual/settings' ? 'bg-accent-muted !text-accent' : ''}"
				aria-label="Settings"
				aria-current={$page.url.pathname === '/individual/settings' ? 'page' : undefined}
			>
				<Settings class="h-4 w-4" />
				<span>Settings</span>
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		</div>
	</aside>

	<!-- Main Content -->
	<div class="flex flex-1 flex-col overflow-x-hidden">
		<!-- Mobile Progress sub-tabs (Progress / Scorecard / History) -->
		{#if showProgressSubTabs}
			<nav
				class="sticky top-0 z-30 flex items-center gap-1 border-b border-border-default bg-surface-raised px-4 pt-2 lg:hidden"
				aria-label="Progress section"
			>
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				{#each progressSubTabs as tab (tab.href)}
					<a
						href={tab.href}
						class="relative px-3 pb-2 text-sm font-semibold transition-colors
							{$page.url.pathname === tab.href || $page.url.pathname.startsWith(tab.href + '/')
							? "text-accent after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:rounded-t after:bg-accent after:content-['']"
							: 'text-text-muted hover:text-text-primary'}"
						aria-current={$page.url.pathname === tab.href ? 'page' : undefined}
					>
						{tab.label}
					</a>
				{/each}
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
			</nav>
		{/if}

		<div id="main-content" class="flex-1 pb-20 lg:pb-0">
			{@render children()}
		</div>

		<!-- Mobile Bottom Tab Bar -->
		<nav
			class="fixed right-0 bottom-0 left-0 z-40 flex items-center justify-around border-t border-border-default bg-surface-raised px-2 pt-1.5 lg:hidden"
			style="padding-bottom: max(0.375rem, env(safe-area-inset-bottom));"
			aria-label="Navigation"
		>
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			{#each mobileNavItems as item (item.href)}
				<a
					href={item.href}
					class="flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold transition-colors
						{isMobileActive(item.href) ? 'text-accent' : 'text-text-muted'}"
					aria-current={isMobileActive(item.href) ? 'page' : undefined}
				>
					<item.icon class="h-5 w-5" />
					<span>{item.label}</span>
				</a>
			{/each}
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<a
				href="/individual/settings"
				class="flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold transition-colors
					{$page.url.pathname === '/individual/settings' ? 'text-accent' : 'text-text-muted'}"
				aria-current={$page.url.pathname === '/individual/settings' ? 'page' : undefined}
			>
				<Settings class="h-5 w-5" />
				<span>Settings</span>
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		</nav>
	</div>
</div>
