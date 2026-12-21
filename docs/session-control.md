# Session control

What the deck can see and do in a Claude Code session, depending on where the session runs. Based on the
Claude Code documentation (code.claude.com) as of December 2026, Claude Code 2.1.353, and on how this laptop is
set up.

## The finding

Claude Code has **no official way for another program to attach to a session that is already running** and take
over its chat. Full two-way control is therefore possible only for sessions started in a way the deck can reach.
For terminal sessions that is easy, because my terminal sessions already run in tmux.

## Building blocks

| Block | What it gives | Works in |
|---|---|---|
| Transcripts | Every session writes its conversation to `~/.claude/projects/<project>/<session>.jsonl`. Reading these gives a live, read-only view of every session. The format is internal and can change between versions. | Terminal, VS Code, background |
| Hooks | Commands Claude Code runs on events, set in `~/.claude/settings.json`. The docs state hooks run in the terminal and the IDE extensions. | Terminal, VS Code |
| `PermissionRequest` hook | Returns allow or deny for a permission prompt. Whichever answer comes first, deck or terminal, wins. | Terminal, VS Code |
| `PostToolUse`, `UserPromptSubmit`, `Stop` hooks | Live state: what the session is doing, when a turn starts and ends | Terminal, VS Code |
| `Stop` hook with `decision: block` | When a turn ends, the deck's reply becomes the next instruction instead of the turn ending | Terminal, VS Code |
| tmux | Another program can type into a tmux pane exactly as if I typed: messages, Enter, Esc to interrupt, option keys for questions, `/` commands. It can also read the pane. | Sessions inside tmux |
| Channels (research preview) | An MCP server loaded at session start that can push messages into the session and relay permission prompts. Needs a launch flag for custom channels; the docs list it for the CLI only. | Terminal (CLI), when launched with it |
| Background sessions | `claude --bg` sessions run under Claude Code's supervisor; `claude --resume <id> --bg "prompt"` continues one | Background |

## What the deck can do, by where the session runs

| | Terminal in tmux | VS Code in terminal mode, inside tmux | VS Code chat panel | Started from the deck |
|---|---|---|---|---|
| See the conversation live | Yes | Yes | Yes | Yes |
| Live state | Yes | Yes | Yes | Yes |
| Approve or deny | Yes | Yes | Yes | Yes |
| Reply when a turn ends | Yes | Yes | Yes | Yes |
| Send a message at any time | Yes | Yes | **No** | Yes |
| Answer questions | Yes | Yes | Unconfirmed | Yes |
| Interrupt | Yes | Yes | **No** | Yes |

**VS Code:** the chat panel accepts no input from outside. Setting `claudeCode.useTerminal` to `true` runs Claude
Code in VS Code's terminal instead, and with that terminal starting inside tmux, VS Code sessions get full
control too.

**Terminals outside tmux:** a plain kitty window can be reached through kitty's remote control, as a fallback.
The simpler rule is to start every Claude Code session inside tmux, which `dev` already does.

## Chosen approach for v1

1. **View:** read transcripts for all sessions.
2. **State and approvals:** a small set of hooks (`PermissionRequest`, `PostToolUse`, `UserPromptSubmit`, `Stop`)
   that report to the deck's laptop service. Each hook gives up after a short time, so Claude Code is never held
   up when the deck is closed or the phone is away.
3. **Input:** type into the session's tmux pane.
4. **New sessions from the deck:** start them in a new tmux window, so they behave like any terminal session and
   can be continued at the desk.
5. **Later:** a channel plugin as a cleaner input path once channels leave research preview.

## Risks

- **Transcript format.** It is internal to Claude Code. The reader must be isolated in one place and tested
  against real files after each Claude Code update.
- **Typing into a pane.** Text typed into tmux lands wherever the session's cursor is. The deck must check that
  the session is at its prompt (from hook state and the pane) before sending, and must send long or multi-line
  text as a paste, not keystrokes.
- **Hooks in shared settings.** The hooks go into `~/.claude/settings.json`, used by every session and by other
  tools. Installing must keep existing hooks and a backup; removing must take out only CodeDeck's entries.
  Ultron and CodeDeck must not overwrite each other's hooks.
- **Multiple accounts.** Each Claude config directory has its own `settings.json`; hooks go into each one in use.
