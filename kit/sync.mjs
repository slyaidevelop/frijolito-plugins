#!/usr/bin/env node
// Frijolito kit sync: one source (kit/kit.json) for every plugin and connector.
//
//   node kit/sync.mjs                 write every target in this repo
//   node kit/sync.mjs --check         change nothing; exit 1 and list what drifted
//   --core <path> --studio <path>     also write (or check) the generated module
//                                     inside a Core or Studio checkout
//
// kit/release.mjs calls this for a release; you rarely need to run it by hand.
//
// Targets: kit blocks in Markdown (<!-- kit:name --> ... <!-- /kit:name -->),
// the version in every manifest, the icons, the Claude app plugin's .mcp.json and
// ZIP, the Chrome ZIP, the MCP Registry entries (kit/registry/*.json),
// and frijolitoKit.ts (Core) / frijolitoKit.js (Studio). No dependencies.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const KIT = JSON.parse(readFileSync(join(REPO, 'kit', 'kit.json'), 'utf8'));
const R = KIT.release;
const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };

// ---- Blocks ------------------------------------------------------------------
const rc = KIT.receipts;
const kinds = `- ${rc.fj}\n- ${rc.fj2}`;
const table = ['| Verdict | Meaning | What to tell the user |', '|---|---|---|',
  ...rc.table.map(([v, m, t]) => `| \`${v}\` | ${m} | ${t} |`)].join('\n');
const C = KIT.connectors;
const BLOCKS = {
  release: `**${R}**`,
  'receipt-kinds': kinds,
  receipts: ['Two kinds of receipt prove different things. Never blur them:', '', kinds, '', 'Report the verdict plainly:', '', table, '',
    `${rc.demo} ${rc.root}`, '', rc.words].join('\n'),
  connectors: ['door', 'verify', 'ops'].map((k) => `- **${C[k].title}** (\`${C[k].url}\`): ${C[k].what}`).join('\n'),
};

// ---- Generated app modules ------------------------------------------------------
const q = (s) => JSON.stringify(s);
function moduleSource(lang) {
  const ts = lang === 'ts';
  const body = [
    `export const KIT_RELEASE = ${q(R)};`,
    `export const BRAND = Object.freeze(${JSON.stringify({ name: KIT.brand.name, agent: KIT.brand.agent, site: KIT.brand.site, support: KIT.brand.support, icon: KIT.brand.icon, verifyPage: KIT.brand.verifyPage, colors: KIT.brand.colors })})${ts ? ' as const' : ''};`,
    `export const RULES = Object.freeze(${JSON.stringify(KIT.rules)})${ts ? ' as const' : ''};`,
    `export const RECEIPT_LINES = Object.freeze(${JSON.stringify({ use: rc.use, verdict: rc.verdict, kinds: rc.kinds, kindsShort: rc.kindsShort, demo: rc.demo, readOnly: rc.readOnly })})${ts ? ' as const' : ''};`,
    `/** The receipt rules every connector gives the AI, in one order. */`,
    `export const RECEIPT_INSTRUCTIONS = [RECEIPT_LINES.use, RECEIPT_LINES.verdict, RECEIPT_LINES.kinds, RECEIPT_LINES.demo].join(' ');`,
    `export const CONNECTORS = Object.freeze(${JSON.stringify({ door: C.door.url, verify: C.verify.url, ops: C.ops.url, gallery: KIT.galleryUrl })})${ts ? ' as const' : ''};`,
    `export const DOOR_FOLDS = Object.freeze(${JSON.stringify(KIT.doorFolds)});`,
    '',
  ].join('\n');
  const hash = createHash('sha256').update(body).digest('hex');
  return `// GENERATED from frijolito-plugins/kit/kit.json by kit/sync.mjs. Do not edit by hand:\n// change the kit and run \`node kit/sync.mjs --core <core> --studio <studio>\`.\n// kit-release: ${R}\n// kit-hash: ${hash}\n${body}`;
}

// ---- ZIP (deterministic: fixed time, sorted names) ------------------------------
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(entries) {
  const parts = [], central = []; let off = 0;
  for (const [name, data] of entries) {
    const n = Buffer.from(name), z = deflateRawSync(data, { level: 9 }), crc = crc32(data);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(8, 8);
    h.writeUInt16LE(0, 10); h.writeUInt16LE(0x5a21, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10);
    c.writeUInt16LE(0, 12); c.writeUInt16LE(0x5a21, 14); c.writeUInt32LE(crc, 16); c.writeUInt32LE(z.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(off, 42);
    parts.push(h, n, z); central.push(c, n); off += 30 + n.length + z.length;
  }
  const cd = Buffer.concat(central), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(entries.length, 8); e.writeUInt16LE(entries.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cd, e]);
}
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });

// ---- Plan every target -----------------------------------------------------------
const out = new Map(); // absolute path -> Buffer|string
const read = (p) => readFileSync(p, 'utf8');
const json = (p, edit) => { const v = JSON.parse(read(p)); edit(v); out.set(p, JSON.stringify(v, null, 2) + '\n'); };

for (const p of walk(REPO).filter((p) => p.endsWith('.md') && !p.includes('/node_modules/') && !p.includes('/.git/'))) {
  const s = out.get(p) ?? read(p);
  const next = s.replace(/<!-- kit:([a-z-]+) -->[\s\S]*?<!-- \/kit:\1 -->/g, (m, name) => {
    if (!(name in BLOCKS)) throw new Error(`${relative(REPO, p)}: unknown kit block "${name}"`);
    return `<!-- kit:${name} -->\n${BLOCKS[name]}\n<!-- /kit:${name} -->`;
  });
  if (next !== s || s.includes("<!-- kit:")) out.set(p, next);
}

json(join(REPO, '.claude-plugin/marketplace.json'), (v) => { for (const p of v.plugins) p.version = R; });
for (const id of ['frijolito', 'frijolito-receipts']) json(join(REPO, 'plugins', id, '.claude-plugin/plugin.json'), (v) => { v.version = R; v.author.email = KIT.brand.support; });
json(join(REPO, 'plugins/frijolito/.mcp.json'), (v) => { v.mcpServers.frijolito.url = C.ops.url; v.mcpServers['frijolito-verify'].url = C.verify.url; });
json(join(REPO, 'gemini-extension.json'), (v) => { v.version = R; v.mcpServers.frijolito.httpUrl = C.ops.url; });
json(join(REPO, 'chrome/manifest.json'), (v) => { v.version = R; });
{ const p = join(REPO, 'plugins/frijolito-receipts/server/frijolito_receipts_mcp.py');
  out.set(p, read(p).replace(/^SERVER_VERSION = "[^"]*"$/m, `SERVER_VERSION = "${R}"`)); }

for (const [from, places] of Object.entries(KIT.icons)) if (from !== '$comment') for (const to of places) out.set(join(REPO, to), readFileSync(join(REPO, from)));

for (const [id, r] of Object.entries(KIT.registry)) if (id !== '$comment') out.set(join(REPO, 'kit/registry', `${id}.json`), JSON.stringify({
  $schema: 'https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json',
  name: r.name, title: r.title, description: r.description, version: R,
  repository: { url: KIT.brand.repo, source: 'github' }, websiteUrl: r.website,
  remotes: [{ type: 'streamable-http', url: C[r.connector].url }],
}, null, 2) + '\n');

const APP = join(REPO, 'claude-app/frijolito');
json(join(APP, '.claude-plugin/plugin.json'), (v) => { v.version = R; v.author = { name: KIT.brand.name, email: KIT.brand.support, url: KIT.brand.site }; });
const extras = KIT.claudeAppExtras || {};
out.set(join(APP, '.mcp.json'), JSON.stringify({ mcpServers: {
  ...Object.fromEntries(['door', 'verify', 'ops'].map((k) => [C[k].name, { type: 'http', url: C[k].url }])), ...extras } }, null, 2) + '\n');

const pack = (dir) => zip(walk(dir).filter((p) => !p.includes('/.in_use/')).sort()
  .map((p) => [relative(dir, p), Buffer.from(out.has(p) ? out.get(p) : readFileSync(p))]));
out.set(join(REPO, 'dist/frijolito-claude-plugin.zip'), pack(APP));
out.set(join(REPO, 'dist/frijolito-chrome.zip'), pack(join(REPO, 'chrome')));

const core = opt('--core'), studio = opt('--studio');
if (core) out.set(join(resolve(core), 'base44/shared/frijolitoKit.ts'), moduleSource('ts'));
if (studio) out.set(join(resolve(studio), 'src/studio/frijolitoKit.js'), moduleSource('js'));
out.set(join(REPO, 'kit/out/frijolitoKit.ts'), moduleSource('ts'));
out.set(join(REPO, 'kit/out/frijolitoKit.js'), moduleSource('js'));

// ---- Write or check ------------------------------------------------------------------
const drift = [];
for (const [p, v] of out) {
  const want = Buffer.isBuffer(v) ? v : Buffer.from(v);
  const have = existsSync(p) ? readFileSync(p) : null;
  if (have && have.equals(want)) continue;
  drift.push(relative(process.cwd(), p));
  if (!CHECK) { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, want); }
}
if (CHECK) {
  if (drift.length) { console.error(`Frijolito kit ${R}: ${drift.length} target(s) drifted from kit/kit.json:\n  ${drift.join('\n  ')}\nRun: node kit/sync.mjs`); process.exit(1); }
  console.log(`Frijolito kit ${R}: all ${out.size} targets match.`);
} else console.log(`Frijolito kit ${R}: ${drift.length} of ${out.size} targets updated.${drift.length ? '\n  ' + drift.join('\n  ') : ''}`);
