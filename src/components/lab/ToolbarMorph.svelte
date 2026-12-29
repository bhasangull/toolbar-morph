<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { sliderSound } from './slider-sound';

	let { locale, autoplay = false }: { locale: 'tr' | 'en'; autoplay?: boolean } = $props();
	const tr = $derived(locale === 'tr');
	const tools = $derived(tr ? ['Yazı tipi', 'Renk', 'Simge'] : ['Typeface', 'Color', 'Symbol']);
	const options = $derived(
		tr
			? [
					['Klasik', 'Modern', 'İtalik', 'Daktilo'],
					['Varsayılan', 'Mercan', 'Yeşil', 'Mavi', 'Mor'],
					['Yıldız', 'Kalp', 'Çiçek', 'Gülümseme'],
				]
			: [
					['Classic', 'Modern', 'Italic', 'Mono'],
					['Default', 'Coral', 'Green', 'Blue', 'Purple'],
					['Star', 'Heart', 'Flower', 'Smile'],
				],
	);
	const colors = ['var(--fg)', '#ed775b', '#41ac89', '#5897e9', '#ab83ec'];
	const sound = sliderSound();
	onDestroy(sound.dispose);
	let active = $state(-1);
	let selected = $state([2, 0, 0]);
	let message = $state('');
	let dock: HTMLDivElement;
	let opener: HTMLButtonElement;
	function clickTone(n: number) {
		if (autoplay) return;
		sound.unlock();
		sound.tick(34, n < 0, 20 + n * 14);
	}
	async function toggle(index: number, button?: HTMLButtonElement) {
		if (button) opener = button;
		active = active === index ? -1 : index;
		clickTone(active);
		await tick();
		if (active === -1) opener?.focus({ preventScroll: true });
	}
	function pick(i: number) {
		if (active < 0) return;
		selected[active] = i;
		clickTone(i);
	}
	onMount(() => {
		if (autoplay) {
			if (prefersReducedMotion.current) return;
			const sequence = [1, 0, 2, 1, 2, 0];
			let step = 0;
			const timer = setInterval(() => {
				const phase = step % 4;
				const cycle = Math.floor(step / 4) % sequence.length;
				switch (phase) {
				case 0: {
				active = sequence[cycle];
				break;
				}
				case 1: {
				pick((selected[active] + 1) % options[active].length);
				break;
				}
				case 3: {
				active = -1;
				break;
				}
				// No default
				}
				step++;
			}, 830);
			return () => clearInterval(timer);
		}
		function escape(event: KeyboardEvent) {
			if (event.key === 'Escape' && active >= 0 && dock.contains(document.activeElement))
				void toggle(-1);
		}
		document.addEventListener('keydown', escape);
		return () => document.removeEventListener('keydown', escape);
	});
</script>

{#snippet symbol(n: number)}
	<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
		{#if n === 0}
			<path d="M12 0Q13 11 24 12Q13 13 12 24Q11 13 0 12Q11 11 12 0" />
		{:else if n === 1}
			<path d="M12 21C9 18 1 13 1 7.8 1 1.6 8 0 12 5 16 0 23 1.6 23 7.8 23 13 15 18 12 21" />
		{:else if n === 2}
			{#each [0, 60, 120, 180, 240, 300] as angle (angle)}
				<ellipse cx="12" cy="5.7" rx="3.6" ry="5.3" transform={'rotate(' + angle + ' 12 12)'} />
			{/each}
		{:else}
			<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
				><circle cx="12" cy="12" r="10" /><path d="M8.7 9v1m6.6-1v1M8 14q4 5 8 0" /></g
			>
		{/if}
	</svg>
{/snippet}

<div class="maker" class:preview={autoplay} style:--tone={colors[selected[1]]}>
	<div class="sample">
		<input
			type="text"
			maxlength="12"
			bind:value={message}
			placeholder={tr ? 'Merhaba' : 'Hello'}
			aria-label={tr ? 'Metin' : 'Text'}
			data-face={selected[0]}
			style:width={Math.max(3, (message.length || (tr ? 7 : 5)) * 0.7) + 'em'}
		/>
		{#key selected[2]}<span class="stamp">{@render symbol(selected[2])}</span>{/key}
	</div>
	<div
		class="dock"
		bind:this={dock}
		class:open={active >= 0}
		role="group"
		aria-label={tr ? 'Araçlar' : 'Tools'}
		style:--size={active === 1 ? 20.5 : active >= 0 ? 18 : 10.8}
	>
		{#each tools as tool, i (tool)}
			<button
				type="button"
				class="tool"
				style:--i={i}
				class:chosen={active === i}
				inert={active >= 0 && active !== i}
				aria-label={tool}
				aria-expanded={active === i}
				onclick={(event) => toggle(i, event.currentTarget)}
			>
				{#if i === 0}<span class="letters">Aa</span>
				{:else if i === 1}<span class="wheel"></span>
				{:else}{@render symbol(selected[2])}{/if}
			</button>
		{/each}
		{#each options as choices, group (group)}
			<div class="choices" class:shown={active === group} inert={active !== group}>
				{#each choices as name, i (name)}
					<button
						type="button"
						aria-label={name}
						aria-pressed={selected[group] === i}
						onclick={() => pick(i)}
					>
						{#if group === 0}<span data-face={i}>Aa</span>
						{:else if group === 1}<span class="swatch" style:background={colors[i]}></span>
						{:else}{@render symbol(i)}{/if}
					</button>
				{/each}
			</div>
		{/each}
		<button
			class="done"
			type="button"
			aria-label={tr ? 'Tamam' : 'Done'}
			inert={active < 0}
			onclick={() => toggle(-1)}
		>
			<svg
				viewBox="0 0 24 24"
				width="24"
				height="24"
				fill="none"
				stroke="currentColor"
				stroke-width="2.3"
				stroke-linecap="round"
				stroke-linejoin="round"
				aria-hidden="true"><path d="M5 12.5 10 17.5 19 7" /></svg
			>
		</button>
	</div>
</div>

<style>
	.maker {
		display: grid;
		justify-items: center;
		align-content: center;
		gap: 2.2em;
		width: 100%;
		margin: auto;
		font-size: clamp(12px, 4.35vw, 17px);
		color: var(--fg);
		--ease: cubic-bezier(0.2, 0.84, 0.22, 1.08);
		--wash: color-mix(in srgb, var(--fg) 7%, transparent);
	}
	.preview {
		font-size: 4.2cqw;
	}
	.sample {
		display: flex;
		align-items: center;
		justify-content: center;
		position: relative;
		max-width: 98%;
		height: 4.4em;
	}
	input {
		background: none;
		border: none;
		min-width: 0;
		max-width: 90%;
		padding: 0;
		text-align: center;
		font: 600 2.95em/1.35 system-ui;
		letter-spacing: -0.055em;
		color: var(--tone);
		transition: color 0.2s;
	}
	input::placeholder {
		color: inherit;
		opacity: 1;
	}
	input:focus-visible {
		outline: none;
		box-shadow: 0 1px var(--tone);
	}
	[data-face='0'],
	.letters {
		font-family: Georgia, serif;
		font-weight: 500;
	}
	[data-face='2'] {
		font-family: Georgia, serif;
		font-style: italic;
		font-weight: 500;
	}
	[data-face='3'] {
		font-family: monospace;
		font-weight: 500;
	}
	.stamp {
		position: absolute;
		top: -0.65em;
		right: 0;
		color: var(--tone);
		animation: pop 0.36s var(--ease);
		transition: color 0.25s;
	}
	@keyframes pop {
		from {
			transform: scale(0.4) rotate(-30deg);
		}
	}
	.dock {
		position: relative;
		width: calc(var(--size) * 1em);
		height: 4.1em;
		border-radius: 3em;
		background: color-mix(in srgb, var(--bg) 96%, var(--fg));
		box-shadow:
			inset 0 0 0 1px var(--wash),
			0 0.35em 0.9em #0001,
			0 0.06em 0.12em #0001;
		transition: width 0.45s var(--ease);
		overflow: hidden;
	}
	button {
		padding: 0;
		display: grid;
		place-items: center;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		width: 2.5em;
		height: 2.5em;
		border-radius: 50%;
		transition:
			background 0.18s,
			scale 0.18s;
	}
	button:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: -2px;
	}
	button:active {
		scale: 0.9;
	}
	button[aria-pressed='true'],
	button:hover {
		background: var(--wash);
	}
	svg {
		width: 1.33em;
		height: 1.33em;
	}
	.tool,
	.done {
		position: absolute;
		top: 0.55em;
		width: 3em;
		height: 3em;
		background: var(--wash);
		transition:
			left 0.45s var(--ease),
			opacity 0.17s,
			transform 0.28s var(--ease),
			scale 0.15s,
			background 0.2s;
	}
	.tool {
		left: calc((0.55 + var(--i) * 3.35) * 1em);
	}
	.tool:hover {
		background: color-mix(in srgb, var(--fg) 13%, transparent);
	}
	.letters {
		font-size: 1.38em;
		letter-spacing: -0.06em;
	}
	.wheel,
	.swatch {
		width: 1.22em;
		height: 1.22em;
		border-radius: 50%;
	}
	.wheel {
		background: conic-gradient(#ed775b, #f6c963, #41ac89, #5897e9, #ab83ec, #ed775b);
		mask: radial-gradient(circle, transparent 29%, black 32%);
	}
	.done {
		right: 0.55em;
		background: var(--fg);
		color: var(--bg);
		opacity: 0;
		transform: scale(0.45);
	}
	.open .done {
		opacity: 1;
		transform: none;
		transition-delay: 0.07s;
	}
	.open .tool {
		left: 0.55em;
		opacity: 0;
		transform: scale(0.55);
	}
	.open .chosen {
		opacity: 1;
		transform: none;
		z-index: 1;
	}
	.choices {
		display: flex;
		position: absolute;
		left: 4em;
		top: 0.8em;
		opacity: 0;
		transform: translateX(-0.9em) scale(0.88);
		transition:
			opacity 0.12s,
			transform 0.25s var(--ease);
	}
	.shown {
		opacity: 1;
		transform: none;
		transition:
			opacity 0.2s 0.1s,
			transform 0.36s var(--ease) 0.08s;
	}
	.choices svg {
		width: 1.1em;
	}
	@media (prefers-reduced-motion: reduce) {
		.maker * {
			animation: none;
			transition: none;
		}
	}
</style>
