#!/usr/bin/env node
// Usage: node check.mjs [base, such as origin/main]
// Lists the files changed since base with the pages that mention them, and what is broken in the README and docs.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
process.chdir(git('rev-parse', '--show-toplevel'));
const base = process.argv[2] ?? 'origin/main';
const lines = text => text.split('\n').filter(Boolean);
const files = lines(git('ls-files', '--cached', '--others', '--exclude-standard')).filter(f => existsSync(f));
const pages = files.filter(f => /^(README|CLAUDE|AGENTS)\.md$|^docs\/.*\.md$/.test(f)).map(path => ({ path, text: readFileSync(path, 'utf8') }));
const broken = [];
if (!pages.some(p => p.path === 'README.md')) broken.push('README.md: missing');

// A folder that git ignores only matches with a slash at the end.
const ignored = path => { try { git('check-ignore', path, `${path.replace(/\/$/, '')}/`); return true; } catch { return false; } };
const there = path => existsSync(path) || ignored(path);
// `skills/x/SKILL.md` may also be the end of a longer path.
const known = path => there(path) || files.some(f => f.endsWith(`/${path}`));
const folders = new Set(files.filter(f => f.includes('/')).map(f => f.split('/')[0]));
const scripts = existsSync('package.json') ? JSON.parse(readFileSync('package.json', 'utf8')).scripts ?? {} : null;

for (const { path, text } of pages) {
  const prose = text.replace(/```[\s\S]*?```/g, '');
  for (const [, to] of prose.matchAll(/\]\(<?([^)\s>]+)/g)) {
    if (/^([a-z]+:|#|\/)/i.test(to)) continue;
    const file = normalize(join(dirname(path), decodeURI(to.split('#')[0])));
    if (!there(file)) broken.push(`${path}: the link ${to} goes nowhere`);
  }
  // Only paths that start with a folder of this repo. Others belong to another repo or are examples.
  for (const [, code] of prose.matchAll(/`([\w.@-]+(?:\/[\w.@-]+)+\/?)`/g)) {
    if (folders.has(code.split('/')[0]) && !known(code)) broken.push(`${path}: ${code} does not exist`);
  }
  if (scripts) for (const [, name] of text.matchAll(/npm run ([\w:-]+)/g)) if (!scripts[name]) broken.push(`${path}: there is no "npm run ${name}"`);
}

const index = pages.find(p => p.path === 'docs/README.md');
const topics = pages.filter(p => p.path.startsWith('docs/') && p !== index);
if (topics.length && !index) broken.push('docs/README.md: missing, so nobody finds the pages');
if (index) for (const p of topics) if (!index.text.includes(`(${p.path.slice(5)}`)) broken.push(`docs/README.md: does not list ${p.path}`);

if (existsSync('.claude-plugin/marketplace.json')) {
  const readme = pages.find(p => p.path === 'README.md')?.text ?? '';
  const skills = [];
  for (const { name, source } of JSON.parse(readFileSync('.claude-plugin/marketplace.json', 'utf8')).plugins) {
    const dir = join(source, 'skills');
    if (existsSync(dir)) for (const s of readdirSync(dir)) if (existsSync(join(dir, s, 'SKILL.md'))) skills.push(`${name}:${s}`);
  }
  for (const s of skills) if (!readme.includes(`\`${s}\``)) broken.push(`README.md: does not list \`${s}\``);
  for (const [, s] of readme.matchAll(/^\|\s*`([\w-]+:[\w-]+)`/gm)) if (!skills.includes(s)) broken.push(`README.md: lists \`${s}\`, which does not exist`);
}

let changed;
try { changed = [...new Set([...lines(git('diff', '--name-only', base)), ...lines(git('ls-files', '--others', '--exclude-standard'))])]; }
catch { console.error(`Cannot compare with ${base}. Run git fetch, or give another base.`); process.exit(2); }
console.log(`Changed since ${base}: ${changed.length || 'nothing'}`);
for (const f of changed) {
  if (pages.some(p => p.path === f)) continue;
  const by = pages.filter(p => p.text.includes(f)).map(p => p.path);
  console.log(`  ${f}${by.length ? `  <- ${by.join(', ')}` : ''}`);
}
console.log(broken.length ? `\nBroken:\n${broken.map(b => `  ${b}`).join('\n')}` : '\nNothing broken.');
process.exit(broken.length ? 1 : 0);
