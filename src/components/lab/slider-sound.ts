export function sliderSound() {
	let context: AudioContext | undefined;
	let last = -1;
	function unlock() {
		if (typeof AudioContext === 'undefined') return;
		context ??= new AudioContext();
		if (context.state === 'suspended') void context.resume();
	}
	function tick(value: number, isRelease = false, level = value) {
		if (!context || !value) return;
		const now = context.currentTime;
		if (!isRelease && now - last < 0.037 && level < 100) return;
		last = now;
		const accented = isRelease || level === 100;
		const length = accented ? 0.082 : 0.038;
		const pitch = (isRelease ? 410 : 740) + level * 3;
		const volume = (0.012 + 0.075 * (value / 100) ** 1.5) * (accented ? 1.18 : 1);
		// Two short, inharmonic resonances give the detent a soft wooden attack.
		for (const ratio of [1, 2.37]) {
			const source = context.createOscillator();
			const envelope = context.createGain();
			source.frequency.setValueAtTime(pitch * ratio, now);
			source.frequency.exponentialRampToValueAtTime(pitch * ratio * 0.69, now + length);
			envelope.gain.setValueAtTime(0, now);
			envelope.gain.linearRampToValueAtTime(volume / ratio, now + 0.0015);
			envelope.gain.exponentialRampToValueAtTime(0.00001, now + length / Math.sqrt(ratio));
			source.connect(envelope).connect(context.destination);
			source.start(now);
			source.stop(now + length);
		}
	}
	return {
		unlock,
		tick,
		dispose() {
			void context?.close();
			context = undefined;
		},
	};
}
