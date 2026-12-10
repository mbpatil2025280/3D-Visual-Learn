import assert from 'node:assert/strict';
import test from 'node:test';
import { getCourseGrade, hashPassword, verifyPassword } from '../server/auth.js';

test('new passwords are hashed and only the original password verifies', async () => {
  const hash = await hashPassword('correct horse battery');

  assert.notEqual(hash, 'correct horse battery');
  assert.equal(await verifyPassword('correct horse battery', hash), true);
  assert.equal(await verifyPassword('wrong password', hash), false);
});

test('legacy plaintext passwords can be checked for upgrade on successful login', async () => {
  assert.equal(await verifyPassword('legacy password', 'legacy password'), true);
  assert.equal(await verifyPassword('wrong password', 'legacy password'), false);
});

test('only supported standard subscriptions are accepted', () => {
  assert.equal(getCourseGrade('5th_standard'), 5);
  assert.equal(getCourseGrade('12th_standard'), 12);
  assert.equal(getCourseGrade('1th_standard'), null);
  assert.equal(getCourseGrade('../10th_standard'), null);
});
