import test from 'node:test';
import assert from 'node:assert/strict';
import { detectTouchInput } from './useInputMode';

test('detectTouchInput detects coarse pointer devices as touch regardless of viewport width', () => {
  assert.equal(
    detectTouchInput({ coarsePointer: true, hasTouch: true, innerWidth: 1280 }),
    true
  );
  assert.equal(
    detectTouchInput({ coarsePointer: true, hasTouch: false, innerWidth: 390 }),
    true
  );
});

test('detectTouchInput treats narrow touch viewports (<1024px) as touch and desktop fine-pointer viewports as keyboard', () => {
  assert.equal(
    detectTouchInput({ coarsePointer: false, hasTouch: true, innerWidth: 390 }),
    true
  );
  assert.equal(
    detectTouchInput({ coarsePointer: false, hasTouch: true, innerWidth: 1440 }),
    false
  );
  assert.equal(
    detectTouchInput({ coarsePointer: false, hasTouch: false, innerWidth: 1440 }),
    false
  );
  assert.equal(
    detectTouchInput({ coarsePointer: false, hasTouch: false, innerWidth: 390 }),
    false
  );
});
