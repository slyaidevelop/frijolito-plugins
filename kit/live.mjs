// Asks every live Frijolito server the same questions an AI app would, and opens
// every page and picture a listing points to. Reads only: it signs in to nothing
// and changes nothing. Used by kit/release.mjs.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const RPC = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };

async function get(url, init = {}, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { ...init, signal: AbortSignal.timeout(20000) });
      if (r.status < 500 && r.status !== 429) return r;
      last = new Error(`answered ${r.status}`);
    } catch (e) { last = e; }
    await new Promise((s) => setTimeout(s, 1500 * (i + 1)));
  }
  throw new Error(last?.name === 'TimeoutError' ? 'took too long' : last?.message || 'no answer');
}
async function rpc(url, method, params = {}) {
  const r = await get(url, { method: 'POST', headers: RPC, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  if (!r.ok) throw new Error(`answered ${r.status}`);
  const text = await r.text();
  const body = JSON.parse(/^\s*[{[]/.test(text) ? text : text.split('\n').filter((l) => l.startsWith('data:')).pop().slice(5));
  if (body.error) throw new Error(body.error.message || 'refused');
  return body.result;
}
const hello = (url) => rpc(url, 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'frijolito-release', version: '1' } });
const say = (r) => (r?.content || []).map((c) => c.text || '').join(' ') + JSON.stringify(r?.structuredContent || {});
const need = (ok, why) => { if (!ok) throw new Error(why); };
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });

/** Returns { checks: [{name, ok, why}], behind: [text] }. A failed check stops a release; "behind" never does. */
export async function liveCheck(KIT, repo) {
  const C = KIT.connectors, L = KIT.listing, checks = [], behind = [];
  const test = async (name, run) => {
    try { await run(); checks.push({ name, ok: true }); } catch (e) { checks.push({ name, ok: false, why: String(e.message || e).slice(0, 160) }); }
  };
  const says = [KIT.receipts.use, KIT.receipts.verdict, KIT.receipts.kinds];
  const served = {};
  const words = (who, text) => { if (!says.every((s) => text.includes(s))) behind.push(who); };

  await Promise.all([
    test('Receipt checker answers', async () => { const r = await hello(C.verify.url); need(r.instructions, 'sent no instructions'); words('frijolito.app', r.instructions); }),
    test('Receipt checker shows its tool', async () => { served.verify = (await rpc(C.verify.url, 'tools/list')).tools.map((t) => t.name); need(served.verify.includes(L.tool), `${L.tool} is missing`); }),
    test('A real receipt checks out', async () => { const t = say(await rpc(C.verify.url, 'tools/call', { name: L.tool, arguments: { receipt_id: L.demoReceipt } })); need(/\bVALID\b/.test(t) && !/\bINVALID\b/.test(t), 'the demo receipt did not come back VALID'); }),
    test('A made-up receipt is not accepted', async () => { const t = say(await rpc(C.verify.url, 'tools/call', { name: L.tool, arguments: { receipt_id: L.unknownReceipt } })); need(/\bUNKNOWN\b/.test(t), 'expected UNKNOWN'); }),
    test('App gallery answers', async () => { const r = await hello(KIT.galleryUrl); if (r.instructions && !says.every((s) => r.instructions.includes(s))) behind.push('frijolito.app'); served.gallery = (await rpc(KIT.galleryUrl, 'tools/list')).tools.map((t) => t.name); for (const t of KIT.doorFolds) need(served.gallery.includes(t), `${t} is missing`); }),
    ...['door', 'ops'].map((k) => test(`${C[k].title} asks people to sign in`, async () => {
      const r = await get(C[k].url, { method: 'POST', headers: RPC, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) });
      need(r.status === 401, `answered ${r.status} without a sign-in`);
      const meta = /resource_metadata="([^"]+)"/.exec(r.headers.get('www-authenticate') || '')?.[1];
      need(meta && new URL(meta).host === new URL(C[k].url).host, 'does not say where to sign in');
      const m = await (await get(meta)).json();
      need(m.authorization_servers?.length, 'its sign-in page is not set');
    })),
    ...[['Icon', KIT.brand.icon], ['Check a receipt page', KIT.brand.verifyPage], ['Documentation page', L.docs], ['Privacy page', L.privacy], ['Website', KIT.brand.site]]
      .map(([n, u]) => test(`${n} opens`, async () => { const r = await get(u); need(r.ok, `answered ${r.status}`); })),
  ]);

  await test('Plugins only name tools that exist', async () => {
    const open = new Set([...(served.verify || []), ...(served.gallery || [])]);
    const text = ['plugins/frijolito', 'claude-app/frijolito', 'commands'].flatMap((d) => walk(join(repo, d))).filter((p) => /\.(md|toml)$/.test(p)).map((p) => readFileSync(p, 'utf8')).join('\n');
    const named = new Set([...text.matchAll(/`((?:verify|show|start|frijolito)_[a-z_]+)`/g)].map((m) => m[1]));
    need(named.size, 'found no tool names to check');
    for (const n of named) need(open.has(n), `${n} is not on any live server`);
  });
  return { checks, behind: [...new Set(behind)] };
}

/** What the public MCP Registry shows now: name -> {version, url}. */
export async function registryNow(name) {
  const r = await get(`https://registry.modelcontextprotocol.io/v0.1/servers?search=${encodeURIComponent(name)}&version=latest`);
  const s = (await r.json()).servers?.find((x) => x.server.name === name)?.server;
  return s ? { version: s.version, url: s.remotes?.[0]?.url, description: s.description } : null;
}
