#!/usr/bin/env node
// One release for every Frijolito plugin. The button in Actions > "Update every
// plugin" runs this; so can anyone with push access:
//
//   node kit/release.mjs look      change nothing: test what's live, list what a release would do
//   node kit/release.mjs release   take in the duet branch, raise the version, write, test, publish
//   node kit/release.mjs undo      put back what the release before this one held, under a new version
//   node kit/release.mjs sent      the stores on the list were updated: clear the list
//   look --extra <file> [--mark]   also look at places kept in a file outside this repo, in the
//                                  shape of kit/stores.json; --mark notes in that file that they are up to date
//   --no-live                      skip the live tests (local rehearsal only; ignored on GitHub)
//
// Nothing leaves this machine until every test has passed, and it never submits to
// a store: those stay a short list for the owner.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { liveCheck, registryNow } from './live.mjs';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), MODE = args[0] || 'look';
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const CI = process.env.GITHUB_ACTIONS === 'true', LIVE = CI || !args.includes('--no-live');
const NOTE = (process.env.RELEASE_NOTE || '').replace(/\s+/g, ' ').trim().slice(0, 200);
const PREP = 'duet';
const file = (p) => join(REPO, p);
const readJson = (p) => JSON.parse(readFileSync(file(p), 'utf8'));
const writeJson = (p, v) => writeFileSync(file(p), JSON.stringify(v, null, 2) + '\n');
const git = (...a) => execFileSync('git', a, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const tryGit = (...a) => { try { return git(...a); } catch { return null; } };
const run = (cmd, a, cwd = REPO) => execFileSync(cmd, a, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
class Stop extends Error {}

// Everything a release can change and an undo puts back. The button itself stays.
const CONTENT = ['.claude-plugin', 'plugins', 'claude-app', 'chrome', 'commands', 'GEMINI.md', 'gemini-extension.json', 'README.md', 'kit/kit.json', 'kit/icon', 'tests/test_frijolito_plugin.py'];

// ---- What a place depends on -----------------------------------------------------
const walk = (p) => statSync(p).isDirectory() ? readdirSync(p).sort().flatMap((f) => walk(join(p, f))) : [p];
const pick = (kit, path) => path.split('.').reduce((v, k) => v?.[k], kit);
// A version number alone is not a change, so it is blanked before hashing.
const plain = (p, release) => {
  const b = readFileSync(p);
  return /\.(json|md|py|toml|js|html|css|mjs)$/.test(p) ? b.toString('utf8').replaceAll(`"${release}"`, '"-"').replaceAll(`**${release}**`, '**-**') : b;
};
function fingerprint(place, kit) {
  const h = createHash('sha256');
  for (const w of place.watches) {
    h.update(`\n${w}\n`);
    if (w.startsWith('file:')) for (const p of walk(file(w.slice(5))).filter((p) => !/__pycache__|\.pyc$/.test(p))) h.update(relative(REPO, p)).update(plain(p, kit.release));
    else { const v = pick(kit, w); if (v === undefined) throw new Stop(`${place.id} watches ${w}, which is not in kit.json`); h.update(JSON.stringify(v)); }
  }
  return h.digest('hex').slice(0, 16);
}
const extra = opt('--extra');
const more = extra ? JSON.parse(readFileSync(resolve(extra), 'utf8')) : { places: [] };
if (extra && MODE !== 'look') throw new Error('--extra only works with look, so nothing from that file can reach this public repo.');
const places = () => [...readJson('kit/stores.json').places, ...more.places];
function standing(kit, state) {
  return places().map((p) => {
    const now = fingerprint(p, kit), was = state.places[p.id] || (p.hash && p);
    const changed = now !== was?.hash, first = p.how === 'person' && p.thenSelf && !was?.sent;
    const self = p.how === 'person' && p.thenSelf && was?.sent;
    return { ...p, now, changed, how: self ? 'self' : p.how, says: self ? p.after : p.says, waiting: p.how === 'person' && !p.hold && !self && (changed || first) };
  });
}

// ---- The page the button ends on ---------------------------------------------------
const out = [];
const line = (s = '') => out.push(s);
function report(list, kit, { head, live, sent = [] }) {
  line(`# ${head}`); line();
  const wait = list.filter((p) => p.waiting);
  if (live) {
    const bad = live.checks.filter((c) => !c.ok);
    line(bad.length ? `**${bad.length} of ${live.checks.length} live tests did not pass:**` : `All ${live.checks.length} live tests passed.`); line();
    for (const c of bad) line(`- **${c.name}:** ${c.why}`);
    if (bad.length) line();
    if (live.behind.length) { line(`The wording on ${live.behind.join(' and ')} is older than this kit. It catches up with the next publish there.`); line(); }
  }
  for (const s of sent) line(`- ${s}`);
  if (sent.length) line();
  line(wait.length ? `## ${wait.length} ${wait.length === 1 ? 'store needs' : 'stores need'} you` : '## No store needs you'); line();
  wait.forEach((p, i) => {
    line(`${i + 1}. **[${p.name}](${p.page})**`);
    for (const s of p.steps) line(`   - ${s}`);
    if (p.paste) { line(); line('   ```text'); for (const [k, v] of Object.entries(p.paste)) line(`   ${k}: ${pick(kit, v)}`); line('   ```'); }
    for (const u of p.upload || []) line(`   - Picture: [${u.split('/').pop()}](${kit.brand.repo}/raw/main/${u})`);
    if (p.after) line(`   - ${p.after}`);
    line();
  });
  if (wait.length) { line('When you have done them, press the button again and choose **I updated the stores**. The list clears.'); line(); }
  line('## Everything else'); line(); line('| Place | How it updates |'); line('|---|---|');
  for (const p of list.filter((p) => !p.waiting)) line(`| **${p.name}** | ${p.hold ? p.hold + (p.changed ? ' Something it shows has changed since you last sent it.' : '') : p.says || 'Nothing in its listing changed.'} |`);
  line();
}

// ---- Steps ---------------------------------------------------------------------------
const bump = (v) => { const [a, b, c] = v.split('.').map(Number); return `${a}.${b}.${c + 1}`; };
function takeInPrep() {
  if (!tryGit('rev-parse', '--verify', `origin/${PREP}`) || !Number(git('rev-list', '--count', `HEAD..origin/${PREP}`))) return false;
  const touched = git('diff', '--name-only', `HEAD...origin/${PREP}`).split('\n');
  if (touched.some((f) => f.startsWith('.github/'))) throw new Stop('The prepared changes include the button itself, and GitHub does not let a button change itself. Ask Claude to merge this one.');
  try { git('merge', '--no-edit', `origin/${PREP}`); } catch { tryGit('merge', '--abort'); throw new Stop('The prepared changes clash with what is on main. Ask Claude to sort that out.'); }
  return true;
}
function writeAndTest() {
  const step = (name, f) => { try { return f(); } catch (e) { throw new Stop(`${name} did not pass, so nothing went out.\n\n\`\`\`\n${String(e.stderr || e.stdout || e.message).trim().slice(-1200)}\n\`\`\``); } };
  step('Writing every plugin', () => run('node', ['kit/sync.mjs']));
  step('The match check', () => run('node', ['kit/sync.mjs', '--check']));
  step('The plugin tests', () => run('python3', ['-m', 'unittest', 'discover', '-s', 'tests']));
  step('The receipts plugin tests', () => run('python3', ['-m', 'unittest', 'discover', '-s', 'tests'], file('plugins/frijolito-receipts')));
}
async function testLive(kit) {
  const live = LIVE ? await liveCheck(kit, REPO) : null;
  const bad = live?.checks.filter((c) => !c.ok) || [];
  if (bad.length) throw new Stop(`${bad.length} live ${bad.length === 1 ? 'test' : 'tests'} did not pass, so nothing went out:\n\n${bad.map((c) => `- **${c.name}:** ${c.why}`).join('\n')}`);
  return live;
}
/** Commit, tag and push main, the prep branch and the tags together: all of it lands or none. */
let pushed = false;
function push(message, tag, tags = []) {
  git('add', '-A'); git('commit', '-m', message);
  if (tag) { git('tag', tag); tags.push(tag); }
  try { git('push', '--atomic', 'origin', 'HEAD:refs/heads/main', `HEAD:refs/heads/${PREP}`, ...tags.map((t) => `refs/tags/${t}`)); pushed = true; }
  catch (e) { throw new Stop(`GitHub did not take the update, so nothing went out. Someone may have changed main at the same moment: press again.\n\n\`\`\`\n${String(e.stderr).slice(-600)}\n\`\`\``); }
}
async function githubRelease(tag, notes) {
  const api = `${process.env.GITHUB_API_URL}/repos/${process.env.GITHUB_REPOSITORY}`, auth = { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json' };
  const r = await fetch(`${api}/releases`, { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify({ tag_name: tag, name: `Frijolito plugins ${tag.slice(1)}`, body: notes }) });
  if (!r.ok) throw new Error(`answered ${r.status}`);
  const up = (await r.json()).upload_url.replace(/\{.*$/, '');
  for (const f of ['frijolito-claude-plugin.zip', 'frijolito-chrome.zip']) {
    const u = await fetch(`${up}?name=${f}`, { method: 'POST', headers: { ...auth, 'content-type': 'application/zip' }, body: readFileSync(file(`dist/${f}`)) });
    if (!u.ok) throw new Error(`${f} answered ${u.status}`);
  }
}
async function sendRegistry() {
  const host = 'https://registry.modelcontextprotocol.io', base = `${host}/v0.1`;
  // The registry only takes a sign-in made out to its own address.
  const id = await fetch(`${process.env.ACTIONS_ID_TOKEN_REQUEST_URL}&audience=${encodeURIComponent(host)}`, { headers: { authorization: `Bearer ${process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}` } });
  const s = await fetch(`${base}/auth/github-oidc`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ oidc_token: (await id.json()).value }) });
  if (!s.ok) throw new Error(`sign-in answered ${s.status}: ${(await s.text()).slice(0, 200)}`);
  const { registry_token } = await s.json();
  for (const f of ['verify', 'ops']) {
    const entry = readJson(`kit/registry/${f}.json`);
    const now = await registryNow(entry.name).catch(() => null);
    if (now?.version === entry.version) continue;
    const p = await fetch(`${base}/publish`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${registry_token}` }, body: JSON.stringify(entry) });
    if (!p.ok) throw new Error(`${entry.name} answered ${p.status}: ${(await p.text()).slice(0, 200)}`);
  }
}
async function after(tag, notes) {
  const sent = [], late = [];
  const go = async (name, f, ok) => { try { await f(); sent.push(ok); } catch (e) { late.push(`**${name} did not go through** (${String(e.message).slice(0, 160)}). Everything else is out. The next update sends it again.`); } };
  if (!CI) return { sent: ['Rehearsal: the GitHub release and the MCP Registry were not contacted.'], late };
  await go('The GitHub release', () => githubRelease(tag, notes), `Files for ${tag.slice(1)} are on the release page.`);
  await go('The MCP Registry', sendRegistry, 'Both MCP Registry entries are updated.');
  return { sent, late };
}
/** What an earlier press could not deliver goes out on the next one, without a new version. */
async function catchUp(kit) {
  const sent = [], late = [];
  if (!CI) return { sent, late };
  const go = async (name, f, ok) => { try { if (await f()) sent.push(ok); } catch (e) { late.push(`**${name} did not go through** (${String(e.message).slice(0, 160)}). Press again to send it once more.`); } };
  const tag = `v${kit.release}`;
  await go('The GitHub release', async () => {
    const r = await fetch(`${process.env.GITHUB_API_URL}/repos/${process.env.GITHUB_REPOSITORY}/releases/tags/${tag}`, { headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json' } });
    if (r.status !== 404) return false;
    await githubRelease(tag, 'Every Frijolito plugin, in one update.'); return true;
  }, `Files for ${kit.release} are on the release page.`);
  await go('The MCP Registry', async () => {
    const entries = ['verify', 'ops'].map((f) => readJson(`kit/registry/${f}.json`));
    const now = await Promise.all(entries.map((e) => registryNow(e.name)));
    if (entries.every((e, i) => now[i]?.version === e.version)) return false;
    await sendRegistry(); return true;
  }, 'Both MCP Registry entries are updated.');
  return { sent, late };
}
function settle(state, kit, next, previous) {
  for (const p of places()) {
    const was = state.places[p.id];
    if (p.how !== 'person') state.places[p.id] = { hash: fingerprint(p, kit) };
    else if (!was) state.places[p.id] = {};
  }
  state.release = next; state.previous = previous;
}

// ---- Modes -----------------------------------------------------------------------------
async function look() {
  const kit = readJson('kit/kit.json'), state = readJson('kit/released.json');
  const live = LIVE ? await liveCheck(kit, REPO) : null;
  const list = standing(kit, state), moved = list.filter((p) => p.changed && p.how !== 'person');
  const ready = tryGit('rev-parse', '--verify', `origin/${PREP}`) ? Number(git('rev-list', '--count', `HEAD..origin/${PREP}`)) : 0;
  if (extra && args.includes('--mark')) {
    for (const p of more.places) p.hash = list.find((x) => x.id === p.id).now;
    writeFileSync(resolve(extra), JSON.stringify(more, null, 2) + '\n');
  }
  report(list, kit, { head: ready || moved.length ? `An update is ready to go out (now ${state.release})` : `Everything is in step at ${state.release}`, live });
  if (moved.length) line(`An update would reach: ${moved.map((p) => p.name).join(', ')}.`);
  return live?.checks.some((c) => !c.ok) ? 1 : 0;
}
async function release(undo) {
  const before = readJson('kit/released.json'), base = `v${before.release}`;
  const tags = [];
  if (!tryGit('rev-parse', '--verify', `refs/tags/${base}`)) { git('tag', base); tags.push(base); }
  let head;
  if (undo) {
    const back = before.previous && tryGit('rev-parse', '--verify', `refs/tags/v${before.previous}`);
    if (!back) throw new Stop('There is no earlier update to go back to yet.');
    git('rm', '-rq', '--', ...CONTENT.filter((p) => existsSync(file(p)))); git('checkout', back, '--', ...CONTENT);
    head = `Back to what ${before.previous} held`;
  } else {
    const took = takeInPrep(), kit = readJson('kit/kit.json'), state = readJson('kit/released.json');
    const same = !standing(kit, state).some((p) => p.changed && p.how !== 'person');
    if (same && !took) {
      const live = await testLive(kit), { sent, late } = await catchUp(kit);
      report(standing(kit, state), kit, { head: sent.length || late.length ? `Finishing the last update: ${state.release}` : `Nothing to update. Everything is in step at ${state.release}`, live, sent: [...sent, ...late] });
      return late.length ? 1 : 0;
    }
    head = 'Every plugin is updated';
  }
  const next = bump(before.release), kit = readJson('kit/kit.json');
  kit.release = next; writeJson('kit/kit.json', kit);
  writeAndTest();
  const live = await testLive(kit);
  const state = readJson('kit/released.json');
  settle(state, kit, next, before.release); writeJson('kit/released.json', state);
  const notes = NOTE || (undo ? `Goes back to what ${before.previous} held.` : 'Every Frijolito plugin, in one update.');
  push(`Frijolito plugins ${next}\n\n${notes}`, `v${next}`, tags);
  const { sent, late } = await after(`v${next}`, notes);
  report(standing(kit, state), kit, { head: `${head}: ${next}`, live, sent: [...sent, ...late] });
  line(`To take this back, press the button again and choose **Undo the last update**.`);
  return late.length ? 1 : 0;
}
async function sent() {
  const kit = readJson('kit/kit.json'), state = readJson('kit/released.json');
  const done = standing(kit, state).filter((p) => p.waiting);
  if (done.length) {
    for (const p of done) state.places[p.id] = { hash: p.now, sent: kit.release };
    writeJson('kit/released.json', state); push(`Stores updated: ${done.map((p) => p.name).join(', ')}`);
  }
  report(standing(kit, state), kit, { head: done.length ? 'Noted. The list is clear' : 'The list was already clear' });
  return 0;
}

let code;
try {
  const modes = { look, release: () => release(false), undo: () => release(true), sent };
  if (!modes[MODE]) throw new Stop(`Unknown choice "${MODE}". Use look, release, undo or sent.`);
  code = await modes[MODE]();
} catch (e) {
  out.length = 0; line(pushed ? '# The update is out, but the last step stopped' : '# Stopped. Nothing went out'); line();
  line(e instanceof Stop ? e.message : `Something unexpected happened. Show this to Claude:\n\n\`\`\`\n${String(e.stack || e).slice(0, 1200)}\n\`\`\``); code = 1;
}
console.log(out.join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, out.join('\n') + '\n');
process.exit(code);
