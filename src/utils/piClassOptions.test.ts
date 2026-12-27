import test from 'node:test';
import assert from 'node:assert/strict';
import { FH6_CLASS_PI_CAPS } from '../data/cars';
import { PI_CLASS_OPTIONS, formatClassCapsLabel } from './piClassOptions';

test('PI class options are derived from the canonical cap map and include X', () => {
  assert.deepEqual(PI_CLASS_OPTIONS, ['D', 'C', 'B', 'A', 'S1', 'S2', 'R', 'X']);
  assert.ok(PI_CLASS_OPTIONS.every((piClass) => Object.hasOwn(FH6_CLASS_PI_CAPS, piClass)));
});

test('footer class-cap label includes every canonical class and current cap', () => {
  assert.equal(
    formatClassCapsLabel(),
    'D 400 · C 500 · B 600 · A 700 · S1 800 · S2 900 · R 998 · X 999'
  );
});

test('footer class-cap label changes automatically when canonical cap values change', () => {
  const descriptor = Object.getOwnPropertyDescriptor(FH6_CLASS_PI_CAPS, 'X');
  assert.ok(descriptor);
  Object.defineProperty(FH6_CLASS_PI_CAPS, 'X', { ...descriptor, value: 997 });
  try {
    assert.ok(formatClassCapsLabel().endsWith('X 997'));
  } finally {
    Object.defineProperty(FH6_CLASS_PI_CAPS, 'X', descriptor);
  }
});
