import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateTextStats, sanitizeFilename, getTemplateContent } from './workspace.js';

test('calculateTextStats handles empty or whitespace text', () => {
  const empty = calculateTextStats('');
  assert.equal(empty.words, 0);
  assert.equal(empty.characters, 0);
  assert.equal(empty.readingTimeMinutes, 0);

  const spaces = calculateTextStats('   \n\t  ');
  assert.equal(spaces.words, 0);
  assert.equal(spaces.characters, 7);
  assert.equal(spaces.charactersWithoutSpaces, 0);
});

test('calculateTextStats correctly calculates counts and reading time', () => {
  const sample = calculateTextStats('The quick brown fox jumps over the lazy dog.');
  assert.equal(sample.words, 9);
  assert.equal(sample.characters, 44);
  assert.equal(sample.charactersWithoutSpaces, 36);
  assert.equal(sample.readingTimeMinutes, 1);
});

test('sanitizeFilename formats clean filenames safe for download', () => {
  assert.equal(sanitizeFilename(''), 'blank-canvas');
  assert.equal(sanitizeFilename('  My Cool Project! @2026 '), 'my-cool-project-2026');
  assert.equal(sanitizeFilename('---'), 'blank-canvas');
});

test('getTemplateContent returns valid template structures', () => {
  const blank = getTemplateContent('blank');
  assert.equal(blank.title, 'Untitled Canvas');
  assert.equal(blank.content, '');

  const todo = getTemplateContent('todo');
  assert.ok(todo.content.includes('[ ]'));
});
