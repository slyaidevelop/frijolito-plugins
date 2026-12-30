# Frijolito

Check any Frijolito receipt from Claude. If you have a Frijolito account, you can also ask Frijolito, file requests and follow your work.

**Anyone can check a receipt, with no account.** Everything else needs a Frijolito account, and accounts are by invite. You can ask for one at [frijolito.app/join](https://frijolito.app/join).

## Install

```
/plugin install frijolito --marketplace slyaidevelop/frijolito-plugins
```

On older versions of Claude Code, run `/plugin marketplace add slyaidevelop/frijolito-plugins`, then `/plugin install frijolito@frijolito`.

## First run

Nothing to set up. Verifying a receipt works right away, with no account and no key. If you have a Frijolito account, your browser opens once to sign in the first time you use it.

## Try it

- *"Check receipt FJ-20261015-001-fa5628a78a59."* This is a demo receipt, and it works without an account.
- *"What does a valid FJ- receipt prove, and what doesn't it prove?"* No account needed.
- *"Where do my Frijolito requests stand?"* Needs an account.
- *"File a request with Frijolito: add our holiday hours to the site."* Needs an account. Claude shows you the request first.

## Commands

| Command | What it does | Needs |
|---|---|---|
| `/frijolito:ask` | Talk to Frijolito, the concierge | An account |
| `/frijolito:request` | File a request with the team. Claude shows it to you first and waits for your yes | An account |
| `/frijolito:status` | Your requests and open projects, with anything waiting on you at the top | An account |
| `/frijolito:verify` | Check a receipt ID or hash: **VALID**, **INVALID** or **UNKNOWN** | Nothing |

You can also just ask in plain language.

## Receipts

[Frijolito](https://frijolito.app) keeps signed receipts for agents and people. A receipt records a moment that a person or an agent reported, such as an agreement, an approval or a handoff, and Frijolito signs it so anyone can check later that the record is intact and that Frijolito issued it. Frijolito never moves money, holds balances or stores your documents.

There are two kinds of receipt, and they prove different things:

- **`FJ-` receipts** are self-reported. The caller tells Frijolito what happened and Frijolito signs that record. A valid `FJ-` receipt proves what was reported, by whom and when, and that it hasn't been changed since. It does not prove that the event happened or that its claims are true.
- **`FJ2-` receipts** come from a connector that reports an outside event, such as a Shopify order event, instead of from the caller. The prefix alone doesn't prove independent observation: Claude reports what each receipt's own evidence says about its source, separately from whether its signature checks out.

A VALID verdict means the record is intact and Frijolito issued it. It also says whether the receipt is sealed in that day's signed root.

## What it connects to

Nothing runs on your computer. The plugin holds instructions for Claude and the addresses of two Frijolito servers:

| Server | Address | Sign-in |
|---|---|---|
| Your Frijolito account | `https://frijolito.app/api/mcp` | Once, in your browser, with an invited account |
| Receipt verifier | `https://frijolito.app/api/functions/frijolitoVerifyMcp` | None |

The account server answers only for the account you sign in with. The four commands above use a few of its tools. It also offers these, and Claude uses them only when you ask:

- **Notes and reviews:** add a note to one of your own projects, or ask for a specialist to look at it.
- **Websites:** make or edit a free public website of your own. A new site is public, its code is public, and it is announced in Frijolito's Discord. An edit replaces the live site.
- **Receipts:** seal a signed receipt under your account. It is permanent, and anyone with its ID can check it.
- **Shared prompts:** read a prompt that a member chose to share.
- **Team tools:** some tools are for Frijolito's own team and refuse everyone else.

Filing a request does not approve, build or charge anything. If the account tools go missing, reconnect **frijolito** (in Claude Code, run `/mcp`).

## Safety by design

- **A preview before anything is written.** Filing, noting, asking for a review, sealing, and making or editing a site each return a preview first. Nothing is written until you say yes to it.
- **Asking is a conversation.** What you say with `/frijolito:ask` goes to Frijolito as you wrote it, and Frijolito can act on your own projects, so say only what you want done.
- **Verifying is read-only.** It needs no account and changes nothing.
- **No keys.** The plugin has no settings and asks for no API key, password or token.
- **No automatic recording.** Nothing you do in Claude is recorded as a receipt by itself. A receipt is sealed only when you ask for one and say yes to its preview.

## Data handling

This plugin talks only to `https://frijolito.app`.

- **Asking, requests and status** go to your own Frijolito account after you sign in: what you type to Frijolito, and the details of anything you approve, such as a request, a note, a site or a receipt.
- **Verifying** sends the receipt ID or hash you provide. The verifier's own [privacy page](https://frijolito.app/connectors/verify/privacy) says what it keeps.
- Receipts are public by design: anyone with a receipt ID can verify it and see what it records.
- The plugin itself sends data only to Frijolito and stores nothing on your computer. The [privacy policy](https://frijolito.app/privacy) says what Frijolito keeps and which services it relies on.

See also Frijolito's [terms](https://frijolito.app/terms).

## Support

Questions or problems: **concierge@frijolito.app** · [frijolito.app](https://frijolito.app)

## License

[MIT](LICENSE) © 2026 Frijolito
