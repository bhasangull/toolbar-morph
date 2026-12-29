import assert from 'node:assert/strict';
import test from 'node:test';
import { morph,trace } from '../src/components/lab/glyph-morph.ts';

test('Glyph outlines preserve counters and interpolate the actual boundary', () => {
	const pixels = new Uint8ClampedArray(9 * 9 * 4);
	for (let y = 1; y < 8; y++)
		for (let x = 1; x < 8; x++) {
			if (x < 3 || x > 5 || y < 3 || y > 5) pixels[(y * 9 + x) * 4 + 3] = 255;
		}
	const loops = trace(pixels, 9, 9);
	assert.equal(loops.length, 2);
	const move = morph(
		loops,
		loops.map((loop) => loop.map((p) => ({ x: p.x + 6, y: p.y }))),
	);
	const mid = move(0.5);
	assert.equal(mid.length, 2);
	for (const [i, ring] of move(0).entries()) {
		for (const [j, p] of ring.entries()) assert.ok(Math.abs(mid[i][j].x - p.x - 3) < 0.0001);
	}
	assert.deepEqual(morph([], [])(0.5), []);
});
