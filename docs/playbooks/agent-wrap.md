# Playbook — a build agent wraps after every work item

**Phil, 2026-12-11:** *"Let's also make sure we're not going to run into compression issues with
token utilization for the worker teammates. We should have them wrap-session after each work
item."*

**Why.** A long-lived agent's context fills and is compressed; what it was told early — a rule, a
decision, a file it must not touch — is the first thing to go, and it does not know what it lost.
The repo is the memory. An agent that writes down what it did after each item can be replaced by a
fresh one at any item boundary with nothing lost.

## The rule

1. **One work item, then wrap.** A work item is one `W…` id from `plan.md` (or one lettered part of
   a brief). When it is built and its gates have run, the agent wraps before starting anything else.
2. **A fresh agent for the next item.** The lead does not hand a second work item to an agent that
   has already wrapped one: it starts a new agent, briefed from `plan.md` and the wrap entry. Small
   follow-ups to the item just wrapped (a wording fix, a re-take of a picture) may go back to the
   same agent.
3. **An agent that suspects it has lost context stops at the next item boundary**, wraps, writes
   `handoff: <why>` in its `done.txt`, and says so. Signs: it cannot say what the brief forbade, it
   is re-reading files it has already changed, or the harness has told it the conversation was
   summarized.

## What the agent's wrap is

On its own branch, in its own worktree:

1. `git status` — nothing uncommitted that belongs to the item; scratch files are not committed.
2. **Append an entry to the END of `docs/worklog.md`** (this repo's journals run oldest-first):

   ```markdown
   ## YYYY-MM-DD — <agent name>, <W id>: <what it is, in one line>
   - **Changed:** <what was built, files, the branch and tip>
   - **Gates:** <each gate run on that tip: exit code and count, and where its output is>
   - **Not verified:** <what was not run or not checked — the replay, a merge with another branch>
   - **Tests changed:** <each expectation repointed or path rewritten, and why>
   - **Next:** <the one instruction a fresh agent needs to carry on or to merge this>
   - **Held/blocked:** <or "none">
   ```
3. **Append to `docs/decisions.md`** any choice the agent made that the brief did not make for it —
   one entry, with why and what was rejected. No entry if there was none.
4. **Do not edit `plan.md`.** The lead edits it on `main` all day; a second copy edited on a branch
   conflicts at the merge. The lead updates the plan from the wrap entry.
5. Commit as `Wrap <W id>: <one line>`. Never push.
6. Write the finish marker in `done.txt` and send the report.

## Commands that stall an agent

On 2026-12-11 two agents sat "running" for 35 and 50 minutes on a shell command that never
returned — `mv … && rm -f … && rmdir …` to tidy pictures, and an inline `python3 - <<EOF`. Most
likely each was waiting on an approval nobody was at the screen to give. A `done.txt` waiter
cannot see that. So, in every brief and for every agent:

- No `rm`, no `rmdir`, no `mv` over an existing file. Scratch is never tidied; it is left as it is.
- No heredocs and no inline `python3 -c` / `bun -e` programs. Write the script with the Write tool
  into the agent's scratch folder and run the file with bun.
- The lead, when a waiter times out: `ListAgents`, then the modified time of each agent's
  transcript. A "running" agent whose transcript ends on a tool call minutes ago is stuck — stop
  it, then resume it by message on the same item or brief a fresh agent. An idle agent beside a
  finished background run needs a message to pick it up.
- A Chrome command waits its turn behind other agents' runs, and the lock is not
  first-come-first-served. An agent's shell moves a foreground command to the background at 10
  minutes, queued time included (2026-12-13: with three agents sharing Chrome this happened to
  every one of them). When it does: start no other Chrome command, do not stop the queued one,
  check for its exit file between other steps and go on when it appears. The lead keeps to two
  Chrome-using agents at a time where it can; a third costs more waiting than it saves.

## Why the journals do not conflict

Several branches each append to the end of the same two files. `.gitattributes` sets
`merge=union` on `docs/worklog.md` and `docs/decisions.md`, so a merge keeps every branch's
entries. Entries from different branches then sit in merge order, not strictly by time — every
heading carries its date and the agent's name, which is what makes that readable.

## What the lead does with a wrap

Reads the entry and the gate files it names (not the agent's summary), updates `plan.md` on
`main`, and either sends a small follow-up to the same agent or starts a fresh one for the next
item with a brief that points at the entry.
