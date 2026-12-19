---
name: frijolito-setup
description: Securely connect a member's Frijolito account, verify authorization, and explain the available features without claiming unverified access.
---

# Connect Frijolito

Use this skill for first use, sign-in trouble, reconnection, or questions about
what Frijolito can currently access. Core is authoritative for identity,
authorization, execution, and receipts; Studio's front door provides the
signed-in member connection. Follow the user's existing objective through setup.

## Establish the connection

1. Inspect the Frijolito tools actually exposed in the current session. Loading
   these skills or installing the package does not prove authentication.
2. If tools are unavailable, say: "Frijolito's guidance is loaded, but I haven't
   verified your account connection yet." Direct the user to the existing
   Frijolito plugin's Connect/Reconnect control, sign-in, and consent screen.
   UI labels vary; never pretend to see a screen you cannot inspect.
3. Ask the user to complete sign-in themselves. Never request a password,
   authorization code, token, API key, or verification code in chat. Do not
   register a new account, create a duplicate plugin, or replace OAuth with a
   shared service credential.
4. After connection, inspect the available tools again and pick the narrowest
   read that only returns the signed-in member's own data. On Frijolito Ops,
   `invoke_my_frijolito_context` (host-prefixed, e.g. `frijolito-ops__...`) is
   a good first check. Portal's `invoke_frijolito_connection_status` belongs to
   a retired connector: if it is the only status tool exposed, the member is on
   the old setup (see the last section). Inspect discovery rather than assuming
   the exact host-prefixed name. Never fabricate a tool call.
5. Make the read. A successful connection requires a successful authorized
   result for the signed-in user, not just a tool listing or HTTP 200 envelope.
   Do not query arbitrary identities or raw entities to guess an account link.
6. Report what that read proved and only the tool families observed. A status
   check does not establish access to projects, requests, or receipts. On a
   denial, expired grant, or revocation, stop dependent calls and explain the
   next connection step.
7. End with one short status card: which connectors answered, read-only or
   not, and anything the read could not show (for example which email the
   member signed in with, if no tool returns it). If the read comes back empty
   (no profile, no projects), do not stop there: offer one next step, such as
   starting their app with Lito or filling in their profile.

## Keep setup understandable

Give one next step at a time. If sign-in fails, identify where it stopped:
opening sign-in, submitting login, granting consent, returning to the chat app, or
making the first read. Read [connection troubleshooting](references/connection.md)
for the relevant failure. Do not tell a user to publish an app, merge a PR,
change permissions, or weaken network policy as a generic login fix.

Use precise status language: "Guidance loaded", "Sign-in needed", "Read
verified", or "Blocked: <observed reason>". Never label the account connected
until the authorized read succeeds. Keep sensitive records out of onboarding.

## The three Frijolito connectors

<!-- kit:connectors -->
- **Frijolito** (`https://client.frijolito.app/api/frijolito`): Your app, Lito, signed changes, and the finished-app gallery. Sign in once.
- **Frijolito Verify** (`https://frijolito.app/api/functions/frijolitoVerifyMcp`): Check any receipt. Public, read-only, no sign-in.
- **Frijolito Ops** (`https://frijolito.app/api/mcp`): Core: concierge, Mind, requests, Roll Call. Owner sign-in.
<!-- /kit:connectors -->

Older Frijolito connectors (Portal, Receipt Card, Master Kit, frijolito-apps,
frijolito-studio) fold into these three. If the session shows the same tools
twice (for example an old "Frijolito" next to Frijolito Ops), use the one listed
above and tell the member which old one to remove. Removing an old one in the chat app's
settings is the member's own step: name it, never do it for them. Prepare an
unsubmitted brief when an action isn't offered. Do not request a new credential
or access grant as a workaround.
