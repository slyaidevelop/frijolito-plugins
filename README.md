<p align="center">
  <img src="plugins/frijolito/.claude-plugin/icon.png" alt="Frijolito" width="120">
</p>

<h1 align="center">Frijolito plugins for Claude</h1>

<p align="center">
  <a href="https://frijolito.app">Frijolito</a> plugins for Claude Code, Gemini and Chrome: agent trust and signed action receipts, MIT License.
</p>

<p align="center">Open receipt skills and the independent checker: <a href="https://github.com/slyaidevelop/frijolito-skills">slyaidevelop/frijolito-skills</a></p>

---

## Plugins

| Plugin | What it does |
|---|---|
| [**Frijolito**](plugins/frijolito) | Claude. Ask Frijolito, file and follow requests with the team, and verify signed receipts. Nothing runs on your computer, and verifying needs no account and no key. |
| [**Frijolito, everything**](claude-app/frijolito) | Claude, with your own Frijolito account: Lito, your app and Studio, requests, Roll Call and receipts in one plugin. |
| [**Frijolito Receipts**](plugins/frijolito-receipts) | Claude Code, for developers. Record signed, self-reported receipts with an API key, and optionally leave a receipt for each tool call. Runs a small local program. |
| [**Frijolito for Chrome**](chrome) | Ask Frijolito anything and verify a receipt from any page, in Chrome's side panel. |
| [**frijolito** for Gemini](#gemini) | Verify receipts, read your Frijolito context, and file or follow requests with the team, from Gemini CLI. |

## Connectors

Everything Frijolito reaches a chat through three connectors:

<!-- kit:connectors -->
- **Frijolito** (`https://client.frijolito.app/api/frijolito`): Your app, Lito, signed changes, and the finished-app gallery. Sign in once.
- **Frijolito Verify** (`https://frijolito.app/api/functions/frijolitoVerifyMcp`): Check any receipt. Public, read-only, no sign-in.
- **Frijolito Ops** (`https://frijolito.app/api/mcp`): Core: concierge, Mind, requests, Roll Call. Owner sign-in.
<!-- /kit:connectors -->

## Install

In Claude (web, desktop or phone account): **Customize > Plugins > Add > Add marketplace**, enter `slyaidevelop/frijolito-plugins`, turn on **Sync automatically**, then add the plugin you want. New versions arrive by themselves.

In Claude Code:

```
/plugin install frijolito --marketplace slyaidevelop/frijolito-plugins
```

On older versions, run `/plugin marketplace add slyaidevelop/frijolito-plugins`, then `/plugin install frijolito@frijolito`.

| Command | What it does |
|---|---|
| `/frijolito:ask` | Talk to Frijolito, the concierge |
| `/frijolito:request` | File a request with the team (asks before sending) |
| `/frijolito:status` | Your requests and open projects |
| `/frijolito:verify` | Check a receipt by ID or hash, no account needed |

See the [plugin README](plugins/frijolito/README.md) for sign-in and data handling, and [Frijolito Receipts](plugins/frijolito-receipts/README.md) for recording receipts and hook receipts.

## Gemini

```
gemini extensions install https://github.com/slyaidevelop/frijolito-plugins
```

The first Frijolito call opens your browser to sign in. Then:

| Command | What it does |
|---|---|
| `/frijolito:ask` | Talk to Frijolito, the concierge |
| `/frijolito:request` | File a request with the team (asks before sending) |
| `/frijolito:status` | Your requests and open projects |
| `/frijolito:verify` | Check a receipt by ID or hash |

It connects to Frijolito's MCP server at `https://frijolito.app/api/mcp` and only ever sees your own account. Nothing is approved, built or charged by filing a request. If tools go missing, run `/mcp auth frijolito`.

## Chrome

Load the [`chrome`](chrome) folder unpacked from `chrome://extensions`, or install it from the Chrome Web Store once it is listed. See the [Chrome README](chrome/README.md).

## One kit, one button

Every plugin and connector reads its brand, icon, voice, receipt wording and version from [`kit/kit.json`](kit/kit.json).

To update them all: **Actions > [Update every plugin](https://github.com/slyaidevelop/frijolito-plugins/actions/workflows/release.yml) > Run workflow**.

| Choice | What it does |
|---|---|
| **Look first** | Changes nothing. Tests every live server and says what an update would send. |
| **Update everything** | Takes in the prepared changes from `duet`, raises the version, writes every plugin, tests them, then publishes the release and the MCP Registry entries. If one test fails, nothing goes out. |
| **Undo the last update** | Puts back what the version before held, under a new number. |
| **I updated the stores** | Clears the short list of stores that needed a person. |

It never submits to a store. It ends with the stores whose listing changed, each with its page and what to paste. By hand, the same thing is `node kit/release.mjs look`.

Release <!-- kit:release -->
**1.1.1**
<!-- /kit:release -->

## Support

concierge@frijolito.app · [frijolito.app](https://frijolito.app)

## License

[MIT](LICENSE) © 2026 Frijolito
