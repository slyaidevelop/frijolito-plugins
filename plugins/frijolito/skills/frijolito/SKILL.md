---
name: frijolito
description: Use when the user wants to talk to Frijolito, file or follow a request with the Frijolito team, read their Frijolito context or projects, check or verify a Frijolito receipt ID (FJ-… or FJ2-…) or receipt hash, or asks how to sign in to the Frijolito plugin.
---

# Frijolito

Frijolito is a build companion and a notary. This plugin connects to two Frijolito servers:

- `frijolito` is the signed-in person's own Frijolito account: the concierge, their requests, their context. Accounts are by invite.
- `frijolito-verify` checks receipts. It is public and read-only, with no sign-in and no key.

## First run

Keep it to one line: verifying a receipt works right away, and everything else needs an invited Frijolito account, which opens a browser once to sign in. Do not walk through settings unless asked.

## Signing in

The first call to a `frijolito` tool opens a browser to sign in. If the tools are missing or answer 401, tell the user to reconnect **frijolito** (in Claude Code: run `/mcp`, choose **frijolito** and authenticate), then try again. Never ask for a password, a code or a token in the conversation.

Frijolito is invite-only. If the person has no account, or a tool refuses them, say so plainly, point them to https://frijolito.app/join to ask for one, and offer to check a receipt instead. Do not keep retrying.

## Account tools

| Tool | What it does | Writes? |
|---|---|---|
| `invoke_frijolito_guide` | Public facts about Frijolito and each place | No |
| `invoke_my_frijolito_context` | The person's approved profile, priorities, constraints and open projects | No |
| `invoke_my_frijolito_requests` | Their recent requests and each one's state | No |
| `invoke_file_frijolito_request` | Files new work on the request queue | Yes |
| `message_frijolito` | Talks to Frijolito, the concierge | Yes |

The server also offers tools to add a build note, ask for a specialist review, make or edit a public website, seal a receipt and read a shared prompt. Use one only when the person asks for that. Read its description first, and tell them what can't be taken back: a sealed receipt is permanent, and a new site and its code are public.

Tools marked for operators, admins or the owner belong to Frijolito's own team. Do not call or offer them to anyone else.

## Rules

- Before any tool that writes, show exactly what will be sent and wait for a clear yes.
- Where a tool takes `confirm`, call it first without `confirm`. Nothing is written, and it returns a preview. Show that preview, and call again with `confirm: true` only after a yes to it. If a detail changes, preview again.
- When filing a request, pass a `client_ref` and reuse it on a retry, so a retry never files twice.
- Filing a request does not approve, build or charge anything. Say so if asked.
- When drafting for the person, use the voice in `invoke_my_frijolito_context` and avoid their listed phrases.
- Answer in short, plain sentences. No hype.

## Receipts

Frijolito keeps **signed receipts, not payments**. No money moves through these tools.

Verify with `verify_frijolito_receipt` on the `frijolito-verify` server. Pass exactly one of `receipt_id` (`FJ-…` or `FJ2-…`) or `receipt_hash` (64 lowercase hex).

<!-- kit:receipts -->
Two kinds of receipt prove different things. Never blur them:

- `FJ-` receipts are **self-reported**: an app told Frijolito what happened and Frijolito signed that record. A valid one proves what was reported, by whom and when, and that the record is unchanged. It does not prove the event happened, so never call it independently witnessed.
- `FJ2-` receipts come from an **outside system reporting the event**, such as a Shopify order. The prefix alone does not make a receipt independently witnessed. Describe how a particular receipt was observed only from what its own fields show, and keep that apart from the signature check, which proves integrity only.

Report the verdict plainly:

| Verdict | Meaning | What to tell the user |
|---|---|---|
| `VALID` | Registry hit, hash and signatures check out | The record is intact and Frijolito issued it. Say what was recorded (parties, moment, date, status) and which kind it is. If it is expired or revoked, it was issued but no longer stands. |
| `INVALID` | The receipt fails a check | Do **not** trust it. Treat it as tampered or malformed and quote the detail. |
| `UNKNOWN` | Well-formed, but Frijolito never minted it (or it was deleted) | It cannot be confirmed. Not the same as fake, and not proof either. |

A demo receipt is a test, not a real business event. Each UTC day Frijolito signs one root over that day's receipts. If the answer says the receipt is in a daily root, mention it. A receipt from today may not be sealed yet, which is normal.

Say "post-quantum signatures", never "quantum-proof". Anyone can also check at https://frijolito.app/verify.
<!-- /kit:receipts -->

Nothing in this plugin records a receipt by itself. Seal one only when the person asks, and only after a yes to its preview.
