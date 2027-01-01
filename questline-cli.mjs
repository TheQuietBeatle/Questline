#!/usr/bin/env node
// Add items to Questline from a terminal, or let Claude do it.
// Items wait in .questline/inbox until the signed-in Questline window saves them,
// so this file needs no password, token or key.
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '.questline');
const DIRS = ['inbox', 'saving', 'done', 'failed'];
const WAIT_MS = 15000;

const text = (key, max) => ({ key, max });
const date = (key, required = false) => ({ key, date: true, required });
const number = (key, max) => ({ key, number: true, max });
const choice = (key, values) => ({ key, values });
const same = (...names) => Object.fromEntries(names.map((n) => [n, n]));

const KINDS = {
  event: {
    date: date('startDate', true),
    end: date('endDate'),
    time: text('timeLabel', 60),
    location: text('location', 160),
    type: choice('type', { event: 'larp', ...same('workshop', 'social', 'prep') }),
    status: choice('status', { ...same('planned', 'confirmed', 'done'), ready: 'packed' }),
    notes: text('notes', 1500),
  },
  assignment: {
    due: date('dueDate', true),
    course: text('courseOrProject', 100),
    scope: choice('scope', same('class', 'personal')),
    priority: choice('priority', same('low', 'medium', 'high')),
    status: choice('status', same('todo', 'in_progress', 'done')),
    notes: text('notes', 1500),
  },
  certificate: {
    provider: text('provider', 100),
    category: text('category', 60),
    status: choice('status', same('wishlist', 'studying', 'scheduled', 'earned')),
    target: date('targetDate'),
    cost: text('costNote', 80),
    url: { ...text('url', 500), url: true },
    notes: text('notes', 1500),
  },
  book: {
    author: text('author', 120),
    genre: text('genre', 60),
    pages: number('totalPages', 10000),
    status: choice('status', same('to_read', 'reading', 'finished')),
    target: date('targetDate'),
    notes: text('notes', 1500),
  },
  project: {
    category: text('category', 60),
    stack: text('stack', 140),
    difficulty: choice('difficulty', same('beginner', 'intermediate', 'advanced')),
    status: choice('status', same('idea', 'building', 'built')),
    url: { ...text('url', 500), url: true },
    notes: text('notes', 1500),
  },
};

function fail(message) {
  console.error(`Not added: ${message}`);
  process.exit(1);
}

function toDateStr(d) {
  const two = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

function readDate(name, value) {
  if (value === 'today' || value === 'tomorrow') {
    const d = new Date();
    return toDateStr(
      new Date(d.getFullYear(), d.getMonth(), d.getDate() + (value === 'tomorrow' ? 1 : 0)),
    );
  }
  const [y, m, d] = value.split('-').map(Number);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || toDateStr(new Date(y, m - 1, d)) !== value) {
    fail(`--${name} must be a real date like 2027-01-20, or today or tomorrow.`);
  }
  return value;
}

function readField(name, field, value) {
  if (field.date) return readDate(name, value);
  if (field.values) {
    if (!Object.hasOwn(field.values, value)) {
      fail(`--${name} must be one of: ${Object.keys(field.values).join(', ')}.`);
    }
    return field.values[value];
  }
  if (field.number) {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1 || n > field.max) {
      fail(`--${name} must be a whole number from 1 to ${field.max}.`);
    }
    return n;
  }
  if (value.length > field.max) fail(`--${name} can be at most ${field.max} characters.`);
  if (field.url && !value.startsWith('https://')) fail(`--${name} must start with https://`);
  return value;
}

function help() {
  console.log(`Add items to Questline from the terminal.

  node questline-cli.mjs add <kind> "Title" [options]
  node questline-cli.mjs status

Dates are YYYY-MM-DD, today or tomorrow.
`);
  for (const [kind, fields] of Object.entries(KINDS)) {
    console.log(kind);
    for (const [name, f] of Object.entries(fields)) {
      const what = f.date
        ? 'date'
        : f.values
          ? Object.keys(f.values).join(' | ')
          : f.number
            ? 'number'
            : 'text';
      console.log(`  --${name.padEnd(11)}${what}${f.required ? '  (required)' : ''}`);
    }
  }
}

const fileIn = (dir, id) => path.join(ROOT, dir, `${id}.json`);
const readEntry = (dir, id) => JSON.parse(fs.readFileSync(fileIn(dir, id), 'utf8'));

async function add([kind, title, ...rest]) {
  const fields = Object.hasOwn(KINDS, kind ?? '') ? KINDS[kind] : null;
  if (!fields) fail(`choose what to add: ${Object.keys(KINDS).join(', ')}.`);
  if (!title?.trim() || title.startsWith('--')) fail('put the title in quotes after the kind.');
  if (title.trim().length > 140) fail('the title can be at most 140 characters.');

  const data = { title: title.trim() };
  for (let i = 0; i < rest.length; i += 2) {
    const name = rest[i].replace(/^--/, '');
    if (!rest[i].startsWith('--') || !Object.hasOwn(fields, name)) {
      fail(`"${rest[i]}" isn't an option for ${kind}. Use: --${Object.keys(fields).join(', --')}.`);
    }
    if (rest[i + 1] === undefined) fail(`--${name} needs a value.`);
    data[fields[name].key] = readField(name, fields[name], rest[i + 1]);
  }
  for (const [name, f] of Object.entries(fields)) {
    if (f.required && !data[f.key]) fail(`${kind} needs --${name}.`);
  }
  if (data.endDate && data.endDate < data.startDate) fail('--end is before --date.');
  if (kind === 'certificate' && data.status === 'earned') data.progress = 100;
  if (kind === 'assignment' && data.status === 'done') data.progress = 100;
  if (kind === 'project' && data.status === 'built') data.progress = 100;
  if (kind === 'book' && data.status === 'finished') data.pagesRead = data.totalPages ?? 250;

  for (const dir of DIRS) fs.mkdirSync(path.join(ROOT, dir), { recursive: true });
  const id = `${Date.now()}-${randomUUID().slice(0, 8)}`;
  const entry = { id, kind, data, createdAt: new Date().toISOString() };
  // Written under another name first, so the app never reads half a file.
  fs.writeFileSync(`${fileIn('inbox', id)}.tmp`, JSON.stringify(entry, null, 2));
  fs.renameSync(`${fileIn('inbox', id)}.tmp`, fileIn('inbox', id));

  const until = Date.now() + WAIT_MS;
  while (Date.now() < until) {
    if (fs.existsSync(fileIn('done', id))) {
      console.log(`Saved to Questline: ${kind} "${data.title}".`);
      return;
    }
    if (fs.existsSync(fileIn('failed', id))) {
      fail(readEntry('failed', id).error || 'Questline could not save it.');
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  console.log(
    `Waiting, not saved yet: ${kind} "${data.title}". It will be saved when Questline is open and signed in. Don't add it again.`,
  );
}

function status() {
  const labels = { inbox: 'Waiting', saving: 'Being saved', failed: 'Failed', done: 'Saved' };
  for (const [dir, label] of Object.entries(labels)) {
    const folder = path.join(ROOT, dir);
    const ids = fs.existsSync(folder)
      ? fs
          .readdirSync(folder)
          .filter((f) => f.endsWith('.json'))
          .sort()
          .map((f) => f.slice(0, -5))
      : [];
    console.log(`${label}: ${ids.length}`);
    for (const id of ids.slice(-10)) {
      const e = readEntry(dir, id);
      console.log(`  ${e.kind} "${e.data.title}"${e.error ? ` (${e.error})` : ''}`);
    }
  }
}

const [command, ...args] = process.argv.slice(2);
if (command === 'add') await add(args);
else if (command === 'status') status();
else help();
