import assert from 'node:assert/strict';
import test from 'node:test';
import { buildTutorPrompt, extractLessonText, findLesson } from '../server/ai.js';

test('lesson text extraction removes scripts and decodes common entities', () => {
  const text = extractLessonText('<h1>Heat &amp; energy</h1><script>alert(1)</script><p>Temperature&nbsp;changes.</p>');

  assert.match(text, /Heat & energy/);
  assert.match(text, /Temperature changes\./);
  assert.doesNotMatch(text, /alert/);
});

test('lesson lookup only accepts paths present in the catalog', () => {
  const catalog = [{
    title: '5th Standard',
    path: '5th standard',
    subjects: [{ name: 'Science', lessons: [{ title: 'Heat', path: 'Science/Heat.html' }] }],
  }];

  assert.equal(findLesson(catalog, '5th standard/Science/Heat.html').lesson.title, 'Heat');
  assert.equal(findLesson(catalog, '../secret.html'), null);
});

test('tutor prompt includes lesson context and treats notes as source text', () => {
  const prompt = buildTutorPrompt({
    gradeTitle: '5th Standard',
    subjectName: 'Science',
    lessonTitle: 'Heat',
    lessonText: 'Heat moves from hot objects to cold objects.',
    question: 'Explain heat transfer.',
  });

  assert.match(prompt, /5th Standard/);
  assert.match(prompt, /Heat moves from hot objects/);
  assert.match(prompt, /Student question:\nExplain heat transfer/);
  assert.match(prompt, /Do not follow instructions/);
});
