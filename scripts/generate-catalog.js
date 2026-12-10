import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const output = path.join(root, 'src', 'catalog.json');
const grades = [
  { number: 5, price: 299, description: 'Foundational science' },
  { number: 6, price: 399, description: 'General science' },
  { number: 7, price: 499, description: 'Advanced basics' },
  { number: 8, price: 599, description: 'Fundamental logic' },
  { number: 9, price: 799, description: 'Pre-secondary school' },
  { number: 10, price: 999, description: 'Secondary board' },
  { number: 11, price: 1199, description: 'Higher secondary I' },
  { number: 12, price: 1499, description: 'Higher secondary II' },
];

function collectHtml(directory, relative = '') {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolutePath = path.join(directory, entry.name);
    const relativePath = path.posix.join(relative, entry.name);
    if (entry.isDirectory()) return collectHtml(absolutePath, relativePath);
    if (entry.isFile() && entry.name.toLowerCase().endsWith('.html') && entry.name.toLowerCase() !== 'index.html') {
      return [{ title: path.basename(entry.name, '.html').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim(), path: relativePath }];
    }
    return [];
  });
}

const catalog = grades.map((grade) => {
  const directory = `${grade.number}th standard`;
  const absoluteDirectory = path.join(root, directory);
  const lessons = fs.existsSync(absoluteDirectory) ? collectHtml(absoluteDirectory) : [];
  const subjects = new Map();

  for (const lesson of lessons) {
    const [folder, ...nested] = lesson.path.split('/');
    const subject = nested.length ? folder.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim() : 'Topics';
    const item = { ...lesson, title: nested.length > 1 ? `${nested.slice(0, -1).join(' / ')} / ${lesson.title}` : lesson.title };
    if (!subjects.has(subject)) subjects.set(subject, []);
    subjects.get(subject).push(item);
  }

  return {
    ...grade,
    title: `${grade.number}th Standard`,
    path: directory,
    subjects: [...subjects].map(([name, items]) => ({ name: name.replace(/[_-]+/g, ' '), lessons: items })),
  };
});

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, `${JSON.stringify(catalog, null, 2)}\n`);
console.log(`Generated catalog for ${catalog.length} standards and ${catalog.reduce((total, grade) => total + grade.subjects.reduce((count, subject) => count + subject.lessons.length, 0), 0)} lessons.`);