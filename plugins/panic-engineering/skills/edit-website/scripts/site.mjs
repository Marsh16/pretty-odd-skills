#!/usr/bin/env node
// Usage, inside the website's repository:
//   site.mjs check <main>                       is this branch's change safe to publish?
//   site.mjs preview                            wait for the preview of the pushed commit, print its address
//   site.mjs publish <main> <live address>      squash merge the pushed commit, wait for the deploy, open the page
//   site.mjs ticket <who> <website> <request> <why>
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const run = (cmd, ...args) => execFileSync(cmd, args, { encoding: 'utf8', maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const git = (...a) => run('git', ...a);
const stop = message => { console.error(message); process.exit(1); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const api = (path, ...a) => { const out = run('gh', 'api', path, ...a); return out ? JSON.parse(out) : null; };
const repo = () => run('gh', 'repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner');

const TEXT = /\.(html?|css|scss|mdx?|json|txt|jsx?|tsx?|vue|svelte|astro|ya?ml)$/i;
const NEVER = [
  /(^|\/)\./, // .github, .env and other hidden files
  /(^|\/)(node_modules|dist|build|out|vendor|scripts?|migrations|tests?|__tests__|api|server|functions)\//i,
  /(^|\/)(package(-lock)?|tsconfig[^/]*|composer|vercel|wrangler[^/]*|deno|firebase)\.jsonc?$/i,
  /(^|\/)(pnpm-lock|docker-compose[^/]*)\.ya?ml$/i,
  /\.config\.\w+$/i,
  /(^|\/)(middleware|proxy|instrumentation|route|actions?)\.[jt]sx?$/i,
  /\.(d|test|spec)\.[jt]sx?$/i,
];
const RISKY = [
  [/\bprocess\??\.\w|\bprocess\s*\[|=\s*process\b|\bimport\.meta\.env|\bglobalThis\b/g, 'server settings'],
  [/\beval\s*\(|\bFunction\s*\(|\brequire\s*\(|\bimport\s*\(|^\s*import\b[^\n]*['"]|^\s*export\b[^\n]*\bfrom\s*['"]|['"]use server['"]/gm, 'loading other code'],
  [/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|document\.cookie|localStorage/g, 'sending or storing data'],
  [/<\s*(script|iframe|object|embed|form|input|base|meta)\b|javascript:|\son\w+\s*=\s*["']/gi, 'scripts, embeds or forms'],
  [/dangerouslySetInnerHTML|innerHTML|set:html|v-html|\{@html/g, 'raw HTML'],
];

/** Pictures may be added or replaced. Everything else follows the rules above. */
const PICTURE = /\.(png|jpe?g|webp|avif|gif)$/i;

function check(main) {
  const base = git('merge-base', `origin/${main}`, 'HEAD'), problems = [];
  if (git('status', '--porcelain')) problems.push('there are changes that are not committed');
  const changed = git('diff', '--name-status', '--no-renames', base, 'HEAD').split('\n').filter(Boolean).map(l => l.split('\t'));
  if (!changed.length) problems.push('nothing changes');
  if (changed.length > 12) problems.push(`changes ${changed.length} files at once`);
  for (const [kind, path] of changed) {
    if (PICTURE.test(path) && kind !== 'D' && !NEVER.some(r => r.test(path))) continue;
    if (!TEXT.test(path) || NEVER.some(r => r.test(path))) { problems.push(`${path} is not a page file`); continue; }
    if (kind !== 'M') { problems.push(`${path} is ${kind === 'D' ? 'deleted' : 'new'}: a developer should look`); continue; }
    const before = git('show', `${base}:${path}`), now = git('show', `HEAD:${path}`);
    if (path.endsWith('.json')) try { JSON.parse(now); } catch { problems.push(`${path} is no longer valid JSON`); }
    for (const [pattern, name] of RISKY) if ((now.match(pattern)?.length ?? 0) > (before.match(pattern)?.length ?? 0)) problems.push(`${path}: adds ${name}`);
  }
  return problems;
}

/** What the host reports to GitHub for one commit. */
function deploy(name, sha, live) {
  const isLive = d => /prod/i.test(d.environment), all = api(`repos/${name}/deployments?sha=${sha}&per_page=30`);
  const wanted = live && all.some(isLive) ? all.filter(isLive) : live ? all : all.filter(d => !isLive(d));
  const states = wanted.map(d => api(`repos/${name}/deployments/${d.id}/statuses?per_page=1`)[0]);
  const done = states.find(s => s?.state === 'success');
  if (done) return { state: 'ready', url: done.environment_url || done.target_url };
  if (states.length) return { state: states.every(s => s && ['failure', 'error'].includes(s.state)) ? 'failed' : 'building' };
  if (!live) return { state: 'none' };
  const { workflow_runs: runs } = api(`repos/${name}/actions/runs?head_sha=${sha}&per_page=30`);
  if (!runs.length) return { state: 'none' };
  if (runs.some(r => r.status !== 'completed')) return { state: 'building' };
  return { state: runs.every(r => ['success', 'skipped', 'neutral'].includes(r.conclusion)) ? 'ready' : 'failed' };
}
async function wait(name, sha, live) {
  const began = Date.now(); let last = '';
  for (;;) {
    const d = deploy(name, sha, live), minutes = (Date.now() - began) / 60_000;
    if (d.state !== last) console.log(last = d.state);
    if (d.state === 'ready' || d.state === 'failed') return d;
    if (d.state === 'none' && minutes > 4) stop('The host reported nothing for this commit in 4 minutes. Does the CI deploy this branch, with a GitHub environment?');
    if (minutes > 12) stop('Not finished after 12 minutes. Look at the CI.');
    await sleep(8000);
  }
}
async function look(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(15_000) }).catch(() => null);
  return { ok: !!r?.ok, locked: r?.status === 401 || /(^|\.)vercel\.com$/.test(new URL(r?.url || url).hostname) };
}
/** The commit on GitHub must be the one that is here, or the person would approve something else. */
function pushed() {
  const branch = git('branch', '--show-current'), sha = git('rev-parse', 'HEAD');
  if (!branch.startsWith('website-edit/')) stop(`This is ${branch || 'no branch'}. Work on a website-edit/ branch.`);
  if (git('ls-remote', 'origin', `refs/heads/${branch}`).split('\t')[0] !== sha) stop('Push this branch first.');
  return { branch, sha };
}

/** Puts the previewed commit on main as one commit, through a pull request. Gives that commit. */
async function squash(name, main, branch, sha) {
  const at = `repos/${name}/pulls`, title = git('log', '-1', '--format=%s'), body = git('log', '-1', '--format=%b');
  try {
    const all = api(`${at}?state=all&base=${encodeURIComponent(main)}&head=${encodeURIComponent(`${name.split('/')[0]}:${branch}`)}`), done = all.find(p => p.merged_at && p.head.sha === sha);
    if (done) return done.merge_commit_sha; // from an earlier try
    let pull = all.find(p => p.state === 'open') ?? api(at, '-f', `title=${title}`, '-f', `head=${branch}`, '-f', `base=${main}`, '-f', `body=${body}`);
    // GitHub needs a moment to find out if the change fits.
    for (let i = 0; i < 15; i++) { pull = api(`${at}/${pull.number}`); if (pull.mergeable !== null) break; await sleep(2000); }
    if (pull.mergeable === false) stop('The website changed in the meantime and this does not fit. Bring the branch up to date and preview again.');
    return api(`${at}/${pull.number}/merge`, '-X', 'PUT', '-f', 'merge_method=squash', '-f', `sha=${sha}`, '-f', `commit_title=${pull.title} (#${pull.number})`, '-f', `commit_message=${body}`).sha;
  } catch (e) { stop(`GitHub refused the merge: ${e.stderr || e.message}`); }
}

const [command, ...args] = process.argv.slice(2);
if (command === 'check' && args.length === 1) {
  git('fetch', '-q', 'origin', args[0]);
  const problems = check(args[0]);
  if (problems.length) stop(`Do not publish this:\n- ${problems.join('\n- ')}`);
  console.log('ok');
} else if (command === 'preview') {
  const { sha } = pushed(), d = await wait(repo(), sha, false);
  if (d.state === 'failed') stop('The preview build failed.');
  if (!d.url) stop('The host gave no address for the preview.');
  if ((await look(d.url)).locked) stop(`The preview asks for a login, so the person cannot see it. Turn off preview protection at the host.\n${d.url}`);
  console.log(d.url);
} else if (command === 'publish' && args.length === 2) {
  const [main, live] = args, { branch, sha } = pushed(), name = repo();
  git('fetch', '-q', 'origin', main);
  const problems = check(main);
  if (problems.length) stop(`Do not publish this:\n- ${problems.join('\n- ')}`);
  const merged = await squash(name, main, branch, sha);
  console.log('uploaded');
  const d = await wait(name, merged, true);
  if (d.state === 'failed') stop('The change is merged, but the deploy failed. The live page may still show the old version.');
  for (let i = 0; !(await look(live)).ok; i++) { if (i === 3) stop(`The deploy is done, but ${live} does not open.`); await sleep(5000); }
  try { git('push', '-q', 'origin', '--delete', branch); } catch { /* the host may have removed it */ }
  console.log(`live: ${live}`);
} else if (command === 'ticket' && args.length === 4) {
  let url = process.env.TICKET_WEBHOOK_URL;
  try { url ||= readFileSync(join(homedir(), '.config/panic/ticket-webhook'), 'utf8').trim(); } catch { /* not set */ }
  if (!url) stop('No webhook. Set TICKET_WEBHOOK_URL or write it in ~/.config/panic/ticket-webhook.');
  const [who, site, request, why] = args;
  const content = `🎫 Website ticket from ${who}\n${site}\n\nRequest: ${request.slice(0, 1000)}\n\nWhy: ${why.slice(0, 500)}`;
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content, text: content, allowed_mentions: { parse: [] } }) }).catch(() => null);
  if (!r?.ok) stop(`The ticket was not sent: ${r ? r.status : 'no connection'}`);
  console.log('sent');
} else stop(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 6).map(l => l.slice(3)).join('\n'));
