type Point = { x: number; y: number };
type Loop = Point[];
type Shape = { loops: Loop[]; advance: number };
const em = 200;
const width = em * 2;
const height = em * 1.5;
const samples = 160;
const fonts = [
	'500 200px Georgia, serif',
	'600 200px system-ui',
	'italic 500 200px Georgia, serif',
	'500 200px monospace',
	'900 200px Arial, sans-serif',
];

function mix(a: Point, b: Point, t: number): Point {
	return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
function cost(a: Point, b: Point) {
	return (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
}

// Walk the perimeter of the ink. Outer outlines and counters have opposite winding.
export function trace(alpha: Uint8ClampedArray, w: number, h: number) {
	const edges = new Map<number, number[]>();
	const stride = w + 1;
	function edge(a: number, b: number) {
		const list = edges.get(a);
		if (list) list.push(b);
		else edges.set(a, [b]);
	}
	for (let y = 0; y < h; y++)
		for (let x = 0; x < w; x++) {
			const i = (y * w + x) * 4 + 3;
			if (alpha[i] < 128) continue;
			const v = y * stride + x;
			if (!y || alpha[i - w * 4] < 128) edge(v, v + 1);
			if (x === w - 1 || alpha[i + 4] < 128) edge(v + 1, v + stride + 1);
			if (y === h - 1 || alpha[i + w * 4] < 128) edge(v + stride + 1, v + stride);
			if (!x || alpha[i - 4] < 128) edge(v + stride, v);
		}
	const loops: Loop[] = [];
	while (edges.size > 0) {
		const start = edges.keys().next().value!;
		let v = start;
		const ring: Loop = [];
		do {
			ring.push({ x: v % stride, y: Math.floor(v / stride) });
			const list = edges.get(v)!;
			const next = list.pop()!;
			if (list.length === 0) edges.delete(v);
			v = next;
		} while (v !== start);
		if (ring.length > 6) loops.push(ring);
	}
	return loops;
}

function sample(ring: Loop) {
	// Smooth the pixel staircase before redistributing points along the outline.
	const points = ring.map((p, i) => {
		const n = ring.length;
		return mix(p, mix(ring[(i + n - 2) % n], ring[(i + 2) % n], 0.5), 0.6);
	});
	let length = 0;
	const ends = points.map((p, i) => {
		length += Math.sqrt(cost(p, points[(i + 1) % points.length]));
		return length;
	});
	let k = 0;
	return Array.from({ length: samples }, (_, i) => {
		const d = (i * length) / samples;
		while (ends[k] < d) k++;
		const before = k ? ends[k - 1] : 0;
		return mix(points[k], points[(k + 1) % points.length], (d - before) / (ends[k] - before || 1));
	});
}
function area(loop: Loop) {
	let sum = 0;
	for (const [i, p] of loop.entries()) {
		const q = loop[(i + 1) % loop.length];
		sum += p.x * q.y - p.y * q.x;
	}
	return sum / 2;
}
function center(loop: Loop) {
	let p = loop[0];
	for (let i = 1; i < loop.length; i++) p = mix(p, loop[i], 1 / (i + 1));
	return p;
}
function collapse(loop: Loop) {
	const p = center(loop);
	return Array.from({ length: samples }, () => p);
}
function align(a: Loop, b: Loop) {
	// The start of a closed contour is arbitrary. Find the rotation with least travel.
	let best = Infinity,
		offset = 0;
	for (let j = 0; j < samples; j++) {
		let distance = 0;
		for (let i = 0; i < samples; i += 4) distance += cost(a[i], b[(i + j) % samples]);
		if (distance < best) {
			best = distance;
			offset = j;
		}
	}
	return [...b.slice(offset), ...b.slice(0, offset)];
}
export function morph(from: Loop[], to: Loop[]) {
	const remaining = to.map((loop) => sample(loop));
	const pairs = from
		.map((loop) => (loop.length === samples ? loop : sample(loop)))
		.map((a) => {
			const size = area(a);
			const c = center(a);
			let best = Infinity,
				index = -1;
			for (const [i, b] of remaining.entries()) {
				const other = area(b);
				if (size * other < 0) continue;
				const score = cost(c, center(b)) + Math.abs(size - other);
				if (score < best) {
					best = score;
					index = i;
				}
			}
			const b = index < 0 ? collapse(a) : align(a, remaining.splice(index, 1)[0]);
			return { a, b };
		});
	for (const b of remaining) pairs.push({ a: collapse(b), b });
	return (t: number) => pairs.map(({ a, b }) => a.map((p, i) => mix(p, b[i], t)));
}

let context: CanvasRenderingContext2D | undefined;
const cache = new Map<string, Shape>();
function glyph(text: string, face: number) {
	const key = face + ':' + text;
	const hit = cache.get(key);
	if (hit) return hit;
	if (!context) {
		const canvas = document.createElement('canvas');
		canvas.width = width;
		canvas.height = height;
		context = canvas.getContext('2d', { willReadFrequently: true })!;
	}
	context.clearRect(0, 0, width, height);
	context.font = fonts[face];
	context.textAlign = 'center';
	context.fillText(text, width / 2, em * 1.1);
	const advance = context.measureText(text).width / em - (face === 4 ? 0.018 : 0.025);
	const loops = trace(context.getImageData(0, 0, width, height).data, width, height);
	loops.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
	const result = { loops, advance };
	if (cache.size >= 128) cache.delete(cache.keys().next().value!);
	cache.set(key, result);
	return result;
}

type Letter = { text: string; face: number; reduced: boolean };
export function outline(node: SVGPathElement, initial: Letter) {
	const slot = node.parentElement!.parentElement!;
	let current = glyph(initial.text, initial.face);
	let last = initial;
	let frame = 0;
	function draw(shape: Shape) {
		current = shape;
		slot.style.width = shape.advance + 'em';
		node.setAttribute(
			'd',
			shape.loops
				.map((loop) => 'M' + loop.map((p) => p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join('L') + 'Z')
				.join(''),
		);
	}
	function settle(target: Shape) {
		draw({ advance: target.advance, loops: target.loops.map((loop) => sample(loop)) });
	}
	settle(current);
	return {
		update(next: Letter) {
			if (next.text === last.text && next.face === last.face && next.reduced === last.reduced)
				return;
			cancelAnimationFrame(frame);
			const target = glyph(next.text, next.face);
			const instant = next.reduced || next.text !== last.text;
			last = next;
			if (instant) {
				settle(target);
				return;
			}
			const start = current;
			const interpolate = morph(start.loops, target.loops);
			const time = performance.now();
			function animate(now: number) {
				const progress = Math.max(0, (now - time) / 260);
				if (progress >= 1) {
					settle(target);
					return;
				}
				const t = progress * progress * (3 - 2 * progress);
				draw({
					advance: start.advance + (target.advance - start.advance) * t,
					loops: interpolate(t),
				});
				frame = requestAnimationFrame(animate);
			}
			frame = requestAnimationFrame(animate);
		},
		destroy() {
			cancelAnimationFrame(frame);
		},
	};
}
