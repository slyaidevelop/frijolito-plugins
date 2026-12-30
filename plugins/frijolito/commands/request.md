---
description: File a request with the Frijolito team (asks before sending)
argument-hint: <what you need>
---

File this with Frijolito: $ARGUMENTS

1. Turn it into a short `title` (a few words) and a plain `summary` of the outcome wanted. Ask if the outcome is unclear.
2. Call `invoke_file_frijolito_request` with a new `client_ref` and without `confirm`. Nothing is filed yet: it returns a preview. Show the user that preview and wait for a clear yes.
3. After the yes, call it again with the same details, the same `client_ref` and `confirm: true`. On a retry, reuse the same `client_ref`.
4. Confirm it landed and say they can follow it with `/frijolito:status`. Filing does not approve, build or charge anything.

If the tool is missing or answers 401, follow "Signing in" in the frijolito skill. If the user has no Frijolito account, say that accounts are by invite and point them to https://frijolito.app/join.
