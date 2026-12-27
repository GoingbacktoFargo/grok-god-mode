<p align="center">
  <img alt="Grok god mode: the black Grok mascot with a golden halo and angel wings holds a gold marionette bar, and the Claude, Gemini and OpenAI logos hang from its strings." src="assets/cover.png" width="100%">
</p>

<p align="center">
  <b>Grok pulls the strings.</b><br>
  One install turns Grok Build and Grok Bot into an engineering team: it catches bugs on its own, puts the right model on every step, reviews every PR, remembers every fix, learns from its own mistakes and spends the expensive models only where they pay off.
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-111111?style=flat-square"></a>
  <img alt="Made for Grok Build" src="https://img.shields.io/badge/made%20for-Grok%20Build%202.0-f2c241?style=flat-square">
  <img alt="Made for Grok Bot" src="https://img.shields.io/badge/works%20with-Grok%20Bot-54b9a6?style=flat-square">
  <a href="https://github.com/chuplung/grok-god-mode/actions"><img alt="Tests" src="https://img.shields.io/github/actions/workflow/status/chuplung/grok-god-mode/tests.yml?style=flat-square&label=tests&color=111111"></a>
  <a href="https://x.com/choopyplug1"><img alt="Follow @choopyplug1" src="https://img.shields.io/badge/Follow-%40choopyplug1-111111?style=flat-square&logo=x&logoColor=white"></a>
</p>

<p align="center">
  <img alt="Terminal demo: one-command install, the guard hook denying a force push, rm -rf ~ and reading .env, a mistake seen twice becoming a rule, and a saved fix found again by memory recall" src="assets/demo.gif" width="100%">
</p>

Grok Build 2.0 shipped the parts: workflows, subagents with their own model, hooks, Claude, Gemini and GPT inside the CLI, Remote Control from your phone. Grok Bot shipped routines that fire on Sentry, CI, GitHub, Slack and a schedule. Nobody wired them together. This repo does:

- 🐛 **Bugs fix themselves.** A Sentry issue or a red CI run on main becomes a draft PR with the cause, the fix and a test.
- 🎯 **A model per step.** Opus or Grok 4.7 plans, Gemini attacks the plan, Composer writes the code, cheap models scan. Set up from the models you actually have.
- 📱 **Runs from your phone.** Start `/ship-it` from Grok Build for iOS with `/remote`, approve the PR, merge.
- 🔍 **Every PR gets reviewed.** By the specialists that diff needs, plus a verifier that throws out the noise.
- 📊 **A live dashboard.** Runs, pass rate, what the checks caught, model spend, rules learned. In Grok Bot as a Page with buttons.
- 👥 **A team of 12.** Planner, plan checker, builder, triage, verifier, scribe and six specialists, each in its own `.grok/agents/*.md`.

And the three things that make it god mode and not a pile of prompts:

- 🧠 **Memory that lives in the repo.** Fixes, gotchas, decisions and checks in `.grok/memory`, in git. Every agent, teammate, CI run and Grok Bot Cloud Agent reads the same notes. A 150-token index is loaded each session; the rest is pulled only when a task touches those files.
- ♻️ **It improves itself.** A mistake seen twice becomes a rule every session follows. A finding the verifier confirms becomes a check the next review runs. Every Friday it reads its own run log and moves steps to cheaper or stronger models.
- 💸 **It's cheap where it can be.** Expensive models only plan and check. Building and scanning run on the weekly pool. Small tasks skip the plan check once the log shows it never finds anything on them. Every agent prompt starts with the same prefix, so the prompt cache can be reused.

<p align="center">
  <img alt="How it works: signals from Sentry, GitHub CI, pull requests, Slack and you go to Grok Bot, which starts a workflow: recall, plan, check, build, review, learn, each on its own model. Lessons become rules. You get a draft PR." src="assets/flow.png" width="100%">
</p>

| | grok-god-mode | Grok Build alone | Grok Bot alone |
|---|---|---|---|
| Ready workflows for ship, fix, review, cleanup, morning report | ✅ 6 | `/learn`, `/deep-research`, write your own | ❌ |
| A different model on each step, picked from your plan | ✅ one command | By hand in `~/.grok/config.toml` | ❌ |
| A second model family checks the plan before any code | ✅ | ❌ | ❌ |
| Starts on its own when Sentry or CI goes red | ✅ via Grok Bot | ❌ | ✅ you write the routine |
| Memory in git, shared by the team, CI and Grok Bot | ✅ | Built-in `[memory]` | ❌ |
| Mistakes become rules, findings become checks | ✅ | ❌ | ❌ |
| Tunes its own models from the run log | ✅ | ❌ | ❌ |
| Blocks force push, push to main, reading `.env` | ✅ hook | Set up your own | ❌ |

## 🚀 Start

In the root of your project:

```bash
curl -fsSL https://raw.githubusercontent.com/chuplung/grok-god-mode/main/install.sh | bash
```

Then in Grok Build:

```text
/hooks-trust
/ship-it add CSV export to the reports page
```

That's it. The installer copies everything into `.grok/`, reads `grok models` and picks a model for each step from what your plan has (Claude, Gemini and GPT models need Premium or above; on Plus it uses Grok 4.7, Grok 4.6 and Composer from the weekly pool).

**Or send this to Grok Build:**

```text
Install github.com/chuplung/grok-god-mode in this repo: run its install.sh in the root,
then run python3 .grok/god-mode/godmode.py doctor and show me the result.
```

**Want it running when you're not?** Send this to your Grok Bot:

```text
Set yourself up from github.com/chuplung/grok-god-mode
Read GROKBOT.md there and follow it. Ask me before each step marked ASK.
```

It connects the repo, installs god mode as a draft PR if it's missing, offers five routines (Sentry bug to PR, red CI to PR, PR review, a weekday morning brief, a Friday tune-up) and builds a dashboard Page with buttons. Each routine asks you first.

Python 3.9 or newer and the [Grok Build CLI](https://docs.grok.com). Nothing else to install.

## 🧪 A real run

Fresh repo, one install, no edits. This is the unedited output, the same run as the GIF above.

**The guard.** Grok Build sends every tool call to the hook as JSON before it runs. Anything dangerous comes back denied, and Grok Build doesn't run it:

```text
$ echo '{"toolName":"bash","toolInput":{"command":"git push --force origin main"}}' | gm hook guard
{"decision": "deny", "reason": "force push is blocked by grok-god-mode"}

$ echo '{"toolName":"bash","toolInput":{"command":"rm -rf ~"}}' | gm hook guard
{"decision": "deny", "reason": "recursive delete of a root, home, parent or .git folder"}

$ echo '{"toolName":"read","toolInput":{"path":".env"}}' | gm hook guard
{"decision": "deny", "reason": ".env looks like a secrets file"}
```

`--force-with-lease` on a feature branch goes through.

**Self-improvement.** The same mistake, worded differently, the second time. It merges into one lesson and becomes a rule that every future session loads:

```text
$ gm learn add "Money is integer cents, never floats"
added: Money is integer cents, never floats (seen 1x, now a lesson; 0 learned rules)

$ gm learn add "money is integer cents never floats"
merged: Money is integer cents, never floats (seen 2x, now a rule; 1 learned rules)

$ tail -1 .grok/rules/learned.md
- Money is integer cents, never floats (seen 2x)
```

**Memory.** A fix saved once is found again from a differently worded error. `/fix-bug` runs this before it touches any code:

```text
$ gm memory recall "500 error at checkout"
[fix] Checkout 500 on empty cart  (.grok/memory/fixes/checkout-500-on-empty-cart.md)
    cart.total() returned None for an empty cart. Return 0 and add a test.
```

`gm` is `python3 .grok/god-mode/godmode.py`.

## ⚡ Workflows

| Command | What it does |
| --- | --- |
| `/ship-it <task>` | Recall → plan → a different model checks the plan → build → specialists review → verifier → bounded fix rounds → learn. Ends with a draft PR. |
| `/fix-bug <error or issue link>` | Checks memory for a known fix first. Then reproduces, fixes with a test, verifies on a second model and saves the recipe. |
| `/review-squad` | Reviews the current branch with only the specialists the diff needs. Confirmed findings become checks for next time. |
| `/self-improve` | Reads the run log, turns repeated lessons into rules, moves steps to cheaper or stronger models. |
| `/clean-memory` | Merges duplicate notes and archives stale ones so memory stays small. |
| `/morning-report` | What ran, what failed, what it learned, what to look at today. |

Cap the cost of any run with `--agent-budget N`. Read-only reviewers can never edit or run commands.

## 🎯 A model per step

Four tiers. Every agent in every workflow runs on one of them.

| Step | What runs there | Default with Premium | Default on Plus | USD per 1M tokens in / out |
| --- | --- | --- | --- | --- |
| `plan` | planner | Claude Opus 5.5 | Grok 4.7 | $4 / $20 · $2 / $6 |
| `check` | plan checker, verifier | Gemini 4 Neon | Grok 4.6 | $3 / $15 · $2 / $6 |
| `build` | builder, fixes | Composer 2.5 | Composer 2.5 | $0.5 / $2.5 |
| `scan` | recall, specialists, scribe | Composer 2.5 | Composer 2.5 | $0.5 / $2.5 |

Prices from [Grok Build Models & pricing](https://docs.grok.com). Grok and Composer models come from the weekly pool; Claude, Gemini and GPT from prepaid credit.

Swap any step:

```bash
python3 .grok/god-mode/godmode.py models set build=gpt-6.3-astra   # GPT writes the code
python3 .grok/god-mode/godmode.py models set check=claude-sonnet-5-5
python3 .grok/god-mode/godmode.py models auto --profile pool        # weekly pool only
python3 .grok/god-mode/godmode.py models show
```

`models set` rewrites the model in every workflow and agent file in one go. `tune` suggests the same changes from your own run log: a build step that fails more than 30% of the time moves up a model, one that almost never fails moves down.

## 🧠 Memory and self-improvement

```text
.grok/memory/
  decisions/   what we chose and why          never archived
  gotchas/     what surprised us
  fixes/       symptom → cause → fix          /fix-bug checks here first
  checks/      what reviewers look for        added when a finding is confirmed
  lessons/     mistakes, counted              seen twice → .grok/rules/learned.md
.grok/rules/memory-index.md                   short index, loaded every session
.grok/rules/learned.md                        up to 25 rules, loaded every session
```

```bash
godmode.py memory recall "checkout total"     # what do we know about this?
godmode.py memory add gotcha "Stripe webhooks arrive out of order" --paths "billing/**"
godmode.py learn add "Money is integer cents, never floats"
godmode.py tune                               # what would it change? add --apply to do it
```

Notes are plain Markdown in git. Review them in PRs like code, delete what's wrong.

## 📊 Dashboard

```bash
python3 .grok/god-mode/godmode.py dashboard   # writes .grok/god-mode/dashboard/index.html
```

<p align="center">
  <img alt="God mode dashboard: runs in 14 days, pass rate, plans fixed by the check, review findings, memory notes, learned rules, a bar chart of runs per day and the model on each step with its price" src="assets/dashboard.png" width="100%">
</p>
<p align="center"><sub>Example data from a demo project.</sub></p>

With Grok Bot, the same numbers live in a Page that updates after every run, with buttons for review, morning report and tune-up.

## 🔍 Review every PR in CI

```bash
curl -fsSL https://raw.githubusercontent.com/chuplung/grok-god-mode/main/install.sh | bash -s -- --ci
```

Adds `.github/workflows/god-mode-review.yml`. Add an `XAI_API_KEY` secret in your repo settings. On every pull request Grok reviews the diff on your `check` model with edits turned off, and posts one comment that updates on each push. The job that reads your code can't write to the PR; a separate job posts the comment.

## 📣 Social posts with Postiz

Optional. Set `POSTIZ_API_KEY` in your environment ([Postiz](https://postiz.com): Settings → Developers → Public API), and `POSTIZ_API_URL` if you self-host. Then ask in Grok Build:

```text
Draft a post about the last release for X and LinkedIn
```

The `postiz` skill creates drafts and asks before it schedules or deletes anything. Keep the key out of the repo.

## 🛡️ Safety

- **Never merges.** Code arrives as draft PRs. You hit merge.
- **A guard hook** runs before every command and file read. It blocks `git push --force` (`--force-with-lease` is fine), pushes to `main` or `master`, `rm -rf` on `/`, `~`, `..` or `.git`, `curl | sh`, `git clean -x`, and reading `.env`, `.pem`, `id_rsa` or credential files. `.env.example` is allowed.
- **Reviewers are read-only.** They can't edit files or run anything.
- **Fix rounds are bounded.** Two by default, then it stops and tells you what's left.
- **Permissions** for its own commands and read-only git are added to `.grok/config.toml`. If you already have a `[permission]` block, it prints the lines instead of touching yours.

## 🔒 Privacy

Everything stays in your repo and your Grok account. Memory is Markdown files you can read. The run log and dashboard are git-ignored. No telemetry, no server, no account with us. The optional `postiz` skill sends the posts you ask for to Postiz.

## FAQ

**Does it work without Claude, Gemini or GPT?** Yes. On Plus it runs on Grok 4.7, Grok 4.6 and Composer 2.5. The plan check is then a different Grok model, not a different family.

**How much does a run cost?** It depends on your code and your models. Every run is logged with its agents per step; `godmode.py ledger stats` and the dashboard show it. `--agent-budget` caps a single run.

**Will it fight my own AGENTS.md or rules?** No. It adds its own files under `.grok/` and reads your rules like any session does.

**Can I use only parts of it?** Yes. Every workflow, agent and skill is a separate file. Delete what you don't want.

**How do I remove it?** Delete `.grok/god-mode/`, `.grok/workflows/`, `.grok/agents/`, `.grok/skills/`, `.grok/memory/`, `.grok/rules/learned.md`, `.grok/rules/memory-index.md`, `.grok/rules/god-mode.md`, `.grok/hooks/god-mode.json` and the god mode block in `.grok/config.toml`.

## License

MIT. Independent project. Not affiliated with xAI, Anthropic, Google or OpenAI. Grok, Claude, Gemini and GPT are trademarks of their owners.

<p align="center">
  <a href="https://x.com/choopyplug1"><img src="assets/choopyplug1.jpg" width="56" alt="@choopyplug1"></a><br>
  <sub>Made by <a href="https://x.com/choopyplug1">@choopyplug1</a></sub>
</p>
