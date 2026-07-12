---
name: gsd:remove-workspace
description: Remove a GSD workspace and clean up worktrees
argument-hint: "<workspace-name>"
allowed-tools:
  - Bash
  - Read
  - AskUserQuestion
---
<context>
**Arguments:**
- `<workspace-name>` (required) — Name of the workspace to remove
</context>

<objective>
Remove a workspace directory after confirmation. For worktree strategy, runs `git worktree remove` for each member repo first. Refuses if any repo has uncommitted changes.
</objective>

<execution_context>
@E:/TakeTech Devs/Work/Projects/fwc/.claude/get-shit-done/workflows/remove-workspace.md
@E:/TakeTech Devs/Work/Projects/fwc/.claude/get-shit-done/references/ui-brand.md
</execution_context>

<process>
Execute the remove-workspace workflow from @E:/TakeTech Devs/Work/Projects/fwc/.claude/get-shit-done/workflows/remove-workspace.md end-to-end.
</process>
