<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { sliderSound } from './slider-sound';

	let { locale, autoplay = false }: { locale: 'tr' | 'en'; autoplay?: boolean } = $props();
	const tr = $derived(locale === 'tr');
	const tools = $derived(
		tr ? ['Yazı tipi', 'Renk', 'Simge', 'Hareket'] : ['Typeface', 'Color', 'Symbol', 'Motion'],
	);
	const options = $derived(
		tr
			? [
					['Klasik', 'Modern', 'İtalik', 'Daktilo', 'Kalın'],
					['Varsayılan', 'Mercan', 'Yeşil', 'Mavi', 'Mor', 'Bal'],
					['Yıldız', 'Kalp', 'Çiçek', 'Gülümseme', 'Ay', 'Simgesiz'],
					['Durgun', 'Dalga', 'Sıçrama', 'Salınım', 'Nabız'],
				]
			: [
					['Classic', 'Modern', 'Italic', 'Mono', 'Heavy'],
					['Default', 'Coral', 'Green', 'Blue', 'Purple', 'Honey'],
					['Star', 'Heart', 'Flower', 'Smile', 'Moon', 'No symbol'],
					['Still', 'Wave', 'Bounce', 'Swing', 'Pulse'],
				],
	);
	const colors = ['var(--fg)', '#ed775b', '#41ac89', '#5897e9', '#ab83ec', '#dc9a35'];
	const sound = sliderSound();
	onDestroy(sound.dispose);
	let active = $state(-1);
	let selected = $state([2, 0, 0, 1]);
	let hover = $state(-1);
	let replay = $state(0);
	const shown = $derived(
		selected.map((value, index) => (index === active && hover >= 0 ? hover : value)),
	);
	const motions = [
		'M5 5v14M19 5v14',
		'M2 12Q7 0 12 12T22 12',
		'M4 19h16M6 14q6-21 12 0',
		'M3 13Q12 24 21 13M12 3v12',
		'M2 12h5l3-8 4 16 3-8h5',
	];
	let message = $state('');
	const greeting = $derived(tr ? 'Merhaba' : 'Hello');
	const text = $derived(message || greeting);
	const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
	const letters = $derived(Array.from(segmenter.segment(text), (item) => item.segment));
	let dock: HTMLDivElement;
	let opener: HTMLButtonElement;
	function clickTone(n: number) {
		if (autoplay) return;
		sound.unlock();
		sound.tick(34, n < 0, 20 + n * 14);
	}
	async function toggle(index: number, button?: HTMLButtonElement) {
		hover = -1;
		if (button) opener = button;
		active = active === index ? -1 : index;
		clickTone(active);
		await tick();
		if (active === -1) opener?.focus({ preventScroll: true });
	}
	function pick(i: number) {
		if (active < 0) return;
		if (active === 3 && shown[3] === i) replay++;
		selected[active] = i;
		hover = -1;
		clickTone(i);
	}
	onMount(() => {
		if (autoplay) {
			if (prefersReducedMotion.current) return;
			const sequence = [1, 3, 2, 0];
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
		{:else if n === 4}
			<path d="M20 15A9 9 0 0 1 9 3a9.6 9.6 0 1 0 11 12Z" />
		{:else if n === 5}
			<path d="M5 19 19 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
		{:else}
			<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
				><circle cx="12" cy="12" r="10" /><path d="M8.7 9v1m6.6-1v1M8 14q4 5 8 0" /></g
			>
		{/if}
	</svg>
{/snippet}

{#snippet motion(n: number)}
	<svg
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"><path d={motions[n]} /></svg
	>
{/snippet}
<div class="maker" class:preview={autoplay} style:--tone={colors[shown[1]]}>
	<div class="sample">
		<div
			class="word"
			data-face={shown[0]}
			style:font-size={Math.min(2.95, 18 / Math.max(1, letters.length)) + 'em'}
		>
			{#key shown[0]}
				<div class="render" aria-hidden="true" data-motion={shown[3]}>
					{#key shown[3] + ':' + replay}
						{#each letters as letter, j (j)}<span style:--j={j}>{letter}</span>{/each}
					{/key}
				</div>
			{/key}
			<input
				type="text"
				maxlength="12"
				bind:value={message}
				placeholder={greeting}
				aria-label={tr ? 'Metin' : 'Text'}
			/>
			{#if shown[2] !== 5}
				{#key shown[2]}<span class="stamp">{@render symbol(shown[2])}</span>{/key}
			{/if}
		</div>
	</div>
	<div
		class="dock"
		bind:this={dock}
		class:open={active >= 0}
		role="group"
		aria-label={tr ? 'Araçlar' : 'Tools'}
		style:--size={active >= 0 ? 8 + options[active].length * 2.5 : 14.15}
	>
		{#each tools as tool, i (tool)}
			<button
				type="button"
				class="tool"
				style:--i={i}
				class:chosen={active === i}
				inert={active >= 0 && active !== i}
				aria-label={tool}
				title={tool}
				aria-expanded={active === i}
				onclick={(event) => toggle(i, event.currentTarget)}
			>
				{#if i === 0}<span class="letters">Aa</span>
				{:else if i === 1}<span class="wheel"></span>
				{:else if i === 2}{@render symbol(
						selected[2] === 5 ? 0 : selected[2],
					)}{:else}{@render motion(1)}{/if}
			</button>
		{/each}
		{#each options as choices, group (group)}
			<div
				class="choices"
				style:--index={selected[group]}
				class:shown={active === group}
				inert={active !== group}
			>
				{#each choices as name, i (name)}
					<button
						type="button"
						aria-label={name}
						title={name}
						style:--order={i}
						onpointerleave={() => {
							if (active === group) hover = -1;
						}}
						onpointermove={(e) => {
							if (active === group && e.pointerType === 'mouse') hover = i;
						}}
						aria-pressed={selected[group] === i}
						onclick={() => pick(i)}
					>
						{#if group === 0}<span data-face={i}>Aa</span>
						{:else if group === 1}<span class="swatch" style:background={colors[i]}></span>
						{:else if group === 2}{@render symbol(i)}{:else}{@render motion(i)}{/if}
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
		font-size: clamp(11px, 3.75vw, 17px);
		grid-template-columns: minmax(0, 1fr);
		color: var(--fg);
		--ease: cubic-bezier(0.2, 0.84, 0.22, 1.08);
		--wash: color-mix(in srgb, var(--fg) 7%, transparent);
	}
	.preview {
		font-size: 3.85cqw;
	}

	.sample {
		display: grid;
		place-items: center;
		height: 4.4em;
		width: 100%;
		color: var(--tone);
		transition: color 0.2s;
	}
	.word {
		position: relative;
		font: 600 1em/1.35 system-ui;
		letter-spacing: -0.055em;
		min-width: 2em;
		text-align: center;
	}
	.render {
		white-space: pre;
		animation: enter 0.32s var(--ease);
		pointer-events: none;
	}
	.render span {
		display: inline-block;
		animation-duration: 3.6s;
		animation-iteration-count: infinite;
		animation-delay: calc(var(--j) * 55ms);
		transform-origin: center bottom;
	}
	[data-motion='1'] span {
		animation-name: wave;
	}
	[data-motion='2'] span {
		animation-name: bounce;
	}
	[data-motion='3'] span {
		animation-name: swing;
	}
	[data-motion='4'] span {
		animation-name: pulse;
	}
	@keyframes enter {
		from {
			opacity: 0;
			transform: translateY(0.12em) scale(0.96);
		}
	}
	@keyframes wave {
		0%,
		22%,
		100% {
			transform: none;
		}
		9% {
			transform: translateY(-0.16em);
		}
		16% {
			transform: translateY(0.035em);
		}
	}
	@keyframes bounce {
		0%,
		27%,
		100% {
			transform: none;
		}
		4%,
		18% {
			transform: scale(1.08, 0.87);
		}
		11% {
			transform: translateY(-0.3em) scale(0.96, 1.05);
		}
		22% {
			transform: translateY(-0.045em);
		}
	}
	@keyframes swing {
		0%,
		28%,
		100% {
			transform: none;
		}
		7% {
			transform: rotate(-10deg);
		}
		15% {
			transform: rotate(9deg);
		}
		22% {
			transform: rotate(-3deg);
		}
	}
	@keyframes pulse {
		0%,
		25%,
		100% {
			transform: none;
		}
		6%,
		17% {
			transform: scale(1.14);
		}
		11% {
			transform: scale(0.98);
		}
	}
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		font: inherit;
		letter-spacing: inherit;
		text-align: center;
		border: 0;
		background: none;
		color: inherit;
		padding: 0;
		opacity: 0;
	}
	input:focus {
		opacity: 1;
		outline: none;
		box-shadow: 0 1px var(--tone);
	}
	.word:focus-within .render {
		visibility: hidden;
	}
	input::placeholder {
		color: inherit;
		opacity: 0.5;
	}
	[data-face='4'] {
		font-family: Arial, sans-serif;
		font-weight: 900;
		letter-spacing: -0.06em;
	}
	[data-face='1'] {
		font-family: system-ui;
		font-weight: 600;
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
		font-size: 0.34em;
		top: -0.65em;
		right: -1em;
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
			opacity 0.17s,
			transform 0.48s var(--ease),
			scale 0.15s,
			background 0.2s;
	}
	.tool {
		left: 0.55em;
		transform: translateX(calc(var(--i) * 3.35em));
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
		transform: scale(0.45) rotate(-45deg);
	}
	.open .done {
		opacity: 1;
		transform: none;
		transition-delay: 0.07s;
	}
	.open .tool {
		opacity: 0;
		transform: translateX(calc(var(--i) * 1em)) scale(0.55);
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

	.choices::before {
		content: '';
		position: absolute;
		inset: 0 auto auto 0;
		width: 2.5em;
		height: 2.5em;
		border-radius: 50%;
		background: var(--wash);
		transform: translateX(calc(var(--index) * 100%));
		transition: transform 0.35s var(--ease);
	}
	.choices button {
		position: relative;
		transform: translateY(0.55em) scale(0.7);
		opacity: 0;
		transition:
			transform 0.2s,
			opacity 0.12s,
			scale 0.18s,
			background 0.18s;
	}
	.shown button {
		opacity: 1;
		transform: none;
		transition:
			transform 0.38s var(--ease) calc(65ms + var(--order) * 25ms),
			opacity 0.17s ease calc(65ms + var(--order) * 25ms),
			scale 0.18s,
			background 0.18s;
	}
	.swatch {
		transition: transform 0.24s var(--ease);
	}
	[aria-pressed='true'] .swatch {
		transform: scale(1.14);
	}
	.chosen .wheel {
		transform: rotate(150deg);
	}
	.wheel {
		transition: transform 0.55s var(--ease);
	}
	@media (hover: hover) {
		.tool:hover,
		.choices button:hover {
			scale: 1.07;
		}
	}
	.choices svg {
		width: 1.1em;
	}
	@media (prefers-reduced-motion: reduce) {
		.maker *,
		.maker *::before {
			animation: none !important;
			transition: none !important;
		}
	}
</style>
