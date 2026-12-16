# Connection troubleshooting

Use only the branch supported by observed evidence. Ask for the failing stage
and visible error, not credentials. Screenshots should hide tokens, codes,
account details, and full callback URLs containing authorization parameters.

| Observed state | Meaning | Next step |
| --- | --- | --- |
| Skills appear; no Frijolito tools | Package guidance is available; authenticated MCP access is unverified | Open the existing plugin's Connect/Reconnect flow |
| Sign-in does not open | Host connection flow or browser navigation may have failed | Identify the displayed error; ask which control was clicked |
| Login rejects credentials | Frijolito sign-in failed | User resolves sign-in directly on Frijolito's own sign-in page; never collect credentials |
| Consent appears | Authentication reached consent, but access is not yet verified | User reviews the actual requested access and decides whether to grant it |
| Login succeeds but the chat app does not resume | Callback/resume may have failed | Capture a redacted error or description; reconnect through the original client, not a copied stale consent URL |
| Tools appear but first read is denied | Token, grant, account binding, or Core authorization may be missing | Report the actual safe error; reconnect or request owner support, without guessing account linkage |
| HTTP 200 with an error result | Transport responded; operation failed | Inspect the tool result; do not mark connected |
| Proxy CONNECT 403 | The test environment denied network access before reaching the server | Inspect the active environment policy; do not attribute this to Frijolito's sign-in |
| Server 401 | Server requires or rejected authentication | Use the supported OAuth connection flow; do not paste bearer tokens |
| Server 403 | Server denied access | Stop dependent operations; inspect the authorized permission/binding path |

Network testing from an engineering environment and ChatGPT's own OAuth
connection are separate paths. A network restriction in one does not prove
the other is broken. Adding a hostname to a draft configuration does not prove
the running environment applied it; verify active policy before retesting.

For engineering diagnosis, record endpoint, method, status, failure stage,
and a redacted error. Never print authorization headers, token responses,
cookies, authorization codes, secrets, or complete sensitive callback URLs.
OAuth metadata must be observed from the real server; do not invent issuer,
registration endpoint, scopes, or client IDs. Do not change live permissions,
publish software, or deploy as a troubleshooting shortcut.
