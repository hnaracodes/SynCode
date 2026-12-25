<div align="center">

# SynCode

### One coding agent, shared live with your whole team.

Everyone opens one link and sees the same agent working. You can edit the
same files together and take turns driving. When the agent wants to do
something risky, the room decides whether it may. Nobody shares a screen,
and nobody has to re-explain the context.

[![Live site](https://img.shields.io/badge/live-preview-2ea043?style=for-the-badge)](https://dltozz9cdhnjh.cloudfront.net/)
[![Release](https://img.shields.io/github/v/release/hnaracodes/Nexus?style=for-the-badge&label=desktop)](https://github.com/hnaracodes/Nexus/releases/latest)
[![CI](https://img.shields.io/github/actions/workflow/status/hnaracodes/Nexus/verify.yml?branch=main&style=for-the-badge&label=verify)](https://github.com/hnaracodes/Nexus/actions/workflows/verify.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)](#license)
[![Node](https://img.shields.io/badge/node-%3E%3D22-339933?style=for-the-badge&logo=node.js&logoColor=white)](package.json)

[Open the live site](https://dltozz9cdhnjh.cloudfront.net/) ·
[Download the app](https://github.com/hnaracodes/Nexus/releases/latest) ·
[Run it locally](#run-it-locally) ·
[Security model](#security-model-read-this-before-you-share-a-link) ·
[Architecture](#architecture)

</div>

> [!WARNING]
> SynCode is a preview. A shared room is a shared security boundary, so read
> the [security model](#security-model-read-this-before-you-share-a-link)
> before you send anyone a room link.

## Why it exists

Pairing on an AI coding session usually means one person drives while the
rest watch a shared screen. The context lives in that person's head and one
terminal's scrollback, someone keeps asking them to scroll up, and nobody
sees a risky command until it has already run.

SynCode puts the agent session behind a link instead. Each agent is one
process with one context window, and everyone in the room sees its output
live, as it types. Anyone can pick up the keyboard. And before the agent
writes a file, runs a shell command or opens a pull request, the people in
the room approve or deny it.

## What you get in a room

| | |
|---|---|
| A shared agent | Each agent is one Claude Agent SDK session. Joining a room never forks or restarts it. A room can run several agents at once, and their approval requests queue in one place. |
| An open floor | Anyone may type. The server admits, orders and attributes every prompt and batches them by turn, so a prompt sent mid-turn waits instead of interleaving. When instructions conflict, the driver's win, and the server enforces that, not a greyed-out input box. |
| Approval for risky actions | Read-only tools (`Read`, `Glob`, `Grep` and their equivalents) run without asking. Everything else pauses the agent and asks the whole room. The first answer wins and the decider's name is logged. After two minutes with no answer the call is denied, so the agent never hangs. |
| A sandbox under the vote | Paths outside the room's folder and secrets inside it (`.env`, `.ssh`, `id_rsa`, `.git/config` and others) are refused before the room is ever asked. The room cannot vote its way past them. |
| Edits you can watch | Agent edits stream into the editor as ghost text with the agent's caret. They land when the room approves and fade if it denies. |
| A real editor | A VS Code-style shell with tabs and a file explorer. Several people can type in one file at once (Automerge CRDT), with everyone's cursor labelled by name. |
| A log of everything | Prompts, messages, tool calls, decisions, joins and leaves are appended to a per-room JSONL log with a sequence number. Reconnecting, rejoining and a server restart all rebuild the room from that log. |
| A stop button for everyone | You don't need to be driving to stop the agent. |
| Auto mode | One room-wide switch that lets the gate approve requests itself, logged under the name of whoever turned it on. The sandbox still applies. |
| More than one provider | Anthropic, OpenAI and Gemini agents all sit behind the same gate, each with its own key. |
| Private repos | Through a GitHub App, a room can clone a private repo, and the agent can open a pull request, which goes through the same approval as any other risky action. |

## Three ways to use it

| | Web | Desktop: join a room | Desktop: host a folder |
|---|---|---|---|
| How you start | Open a room on the [live site](https://dltozz9cdhnjh.cloudfront.net/) | Paste a room link into the app | Pick a folder in the app |
| Where the agent runs | On the hosted server | Wherever the room is hosted | On your computer |
| Whose files it edits | A clone on the server | The host's | Your real folder |
| Shared terminal | No | Only in rooms the desktop app hosts | Yes |
| Who can join | Anyone you send the link to | You are the guest | People on your network, or anyone over the web through **Room → Share on the Web…** |

The desktop app is on the [releases page](https://github.com/hnaracodes/Nexus/releases/latest)
for macOS (Apple silicon and Intel), Windows and Linux (AppImage). The builds
are not signed yet, so macOS needs right-click → Open the first time and
Windows shows a SmartScreen warning. [`USING.md`](USING.md) walks through
installing it and getting past both.

Every path needs an Anthropic Console API key (`sk-ant-…`) from
[console.anthropic.com](https://console.anthropic.com). A Claude Free, Pro or
Max login won't work: Anthropic's terms don't allow third-party apps to send
requests on a subscription's credentials.

## Run it locally

```bash
npm install             # one install for the whole npm workspace
npm run build:client    # builds apps/web/dist, which the server serves
npm run dev             # the server on :8080, restarted on change
```

Open http://localhost:8080, paste your API key, and share the link it gives
you. The link carries the room token, which is the credential: anyone who has
it is in the room.

If port 8080 is taken, start the server with `PORT=8099 npm run dev`. The
hot-reload client below still expects 8080, though.

<details>
<summary><strong>Tests and checks</strong></summary>

```bash
npm run verify:clean    # deletes every dist/ and then runs verify; this is what CI runs
npm run verify          # typechecks, all builds, and every suite
npm test                # server suite (vitest)
npm run test:client     # web suite
npm run test:desktop    # desktop suite
npm run test:all        # every suite, without the builds
```

Run `verify:clean` before anything that matters. Vitest strips types without
checking them, so a green suite can still fail to compile, and `build:client`
is the only step that type-checks the TSX. A tree with leftover `dist/`
folders can also pass locally and fail on a fresh checkout. CI runs the same
command (`.github/workflows/verify.yml`).

</details>

<details>
<summary><strong>Hot-reload client development</strong></summary>

```bash
npm run dev -w @syncode/web   # Vite on :5173
```

Vite proxies `/api` and `/ws` to `localhost:8080` (`apps/web/vite.config.ts`),
so the server has to be on the default port for this.

If you change `packages/protocol`, run `npm run protocol:watch` alongside it.
Both apps resolve the protocol from its built `dist/`, so an unbuilt change
there never reaches a running dev server.

</details>

<details>
<summary><strong>Private repositories through a GitHub App (optional)</strong></summary>

Without a GitHub App a room can clone a public repo over HTTPS, or start
empty. With one, it can clone a private repo, and the agent gets a tool for
opening pull requests that goes through the room's approval like any other
risky action.

You authorize once. The server stores only
`{installationId, owner, repo, defaultBranch}`, none of it secret, and mints
each token itself with a one-hour lifetime, so a restart never asks you for a
GitHub credential again.

Three environment variables turn it on, and all three are required:

```env
GITHUB_APP_CLIENT_ID
GITHUB_APP_CLIENT_SECRET
GITHUB_APP_PRIVATE_KEY_B64
```

`curl localhost:8080/healthz` reports `githubConnectEnabled` so you can check
they were picked up. There is no numeric App ID variable, because the App JWT
is issued with the Client ID.

The App's private key is a deployment-wide secret that can mint tokens for
every installation. Keep it off any machine where people you don't trust can
run commands.

</details>

## Security model: read this before you share a link

> [!IMPORTANT]
> A shared room is a shared security boundary. Whatever the room can do,
> everyone in it can do. Approval makes risky actions visible and lets people
> veto them, but it doesn't contain them. Use rooms with people you trust,
> and don't post a room link publicly.

- **There is no isolation between rooms.** They share one server process and
  one filesystem, so SynCode is not multi-tenant.
- **Shell commands are the sandbox's weak edge.** The sandbox checks file
  paths properly, but it can only scan a shell command's text, and variables,
  globs, here-docs or a script the agent wrote first can get around that
  scan. To cover this, `run_command` and `Bash` always ask the room, unless
  auto mode is on.
- **A desktop room's terminal is a shell on the host's computer.** Anyone in
  the room who types in it can read whatever the host's account can, and the
  sandbox doesn't apply there. Terminals exist only in rooms hosted by the
  desktop app, and only the host can switch them off. The hosted server has
  no way to open one.
- **API keys never leave the server.** The key is sent once over HTTPS, held
  in memory, and used only to build the SDK client. It is never sent to a
  browser, written to the log or put in a URL. It isn't saved to disk either,
  so after a restart a room gets its history back but not its key, and it
  closes new connections with code `4409` until someone with the room token
  supplies the key again. The room id alone isn't enough.
- **After a restart, nobody is live until they reconnect.** The roster
  rebuilds as people rejoin, and whoever was driving loses the driver role,
  which is logged as `driver_released` with reason `server_restart`.

## Known limitations

- **Restarts bring back history, not memory.** The room and its transcript
  come back, but the agent's context window starts fresh.
- **Conflicting instructions are settled by the model.** Each prompt is
  labelled with its author and whether they were driving, and the agent is
  told to follow the driver and say what it set aside. No code detects a
  conflict, so the model can get it wrong.
- **Live typing isn't replayed.** People in the room watch the agent type,
  but the log only records completed messages, so someone who joins later
  sees each message once it's finished.
- **There are no accounts.** Identity survives a reconnect only in the same
  browser. A different browser, a private window or cleared storage makes you
  a new person.
- **The desktop builds are unsigned.** Signing, notarization and auto-update
  are wired into the release pipeline but stay off until certificates are
  added.

## Architecture

The server broadcasts the agent SDK's structured event stream instead of a
terminal byte stream. That removes resize arbitration between differently
sized windows, ANSI resync for late joiners, scrollback replay, and two
people's keystrokes interleaving in one stream. Every event can also be
logged, replayed and attributed to a person. The shared terminal is a
separate stream for humans, and no agent can reach it.

```
packages/protocol/         the event union and wire format (@syncode/protocol)
apps/server/src/server/    rooms, agents and providers, the approval gate, the sandbox,
                           CRDT documents, WebSocket transport, GitHub
apps/server/src/relay/     the relay that shares a desktop-hosted room over the web
apps/server/src/log/       append-only JSONL, redaction, replay
apps/web/                  the React app: landing page, room, editor, agent builder
apps/desktop/              the Electron app, which runs the server in-process
```

[`TUTORIAL.md`](TUTORIAL.md) is a guided tour of the codebase and the ideas
behind it, and [`INTERNALS.md`](INTERNALS.md) goes deeper on how the pieces
fit together.

## License

MIT, as declared in [`package.json`](package.json).

<div align="center">

Built on the [Claude Agent SDK](https://github.com/anthropics/claude-agent-sdk-typescript).

</div>
