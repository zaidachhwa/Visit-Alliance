import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slugify, slugShapeError } from './slug.ts';

test('slugify', () => {
  assert.equal(slugify('Adv. Shivani Gogale'), 'shivani-gogale');
  assert.equal(slugify('  Deepakbani  Singh '), 'deepakbani-singh');
  assert.equal(slugify('Hatim Nasikwala (BNI)'), 'hatim-nasikwala-bni');
  assert.equal(slugify('Jhanvi'), 'jhanvi');
});

test('slugShapeError', () => {
  assert.equal(slugShapeError('amit-padwal'), null);
  assert.ok(slugShapeError('admin'));
  assert.ok(slugShapeError('Amit'));
  assert.ok(slugShapeError('a--b'));
  assert.ok(slugShapeError('-a'));
  assert.ok(slugShapeError(''));
});
