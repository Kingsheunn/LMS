# Lessons

## 2026-06-09

- Failure mode: PowerShell in this environment rejected `&&` as a command separator.
- Detection signal: dependency install command failed before running either install step.
- Prevention rule: run sequential PowerShell commands as separate tool calls, or use PowerShell-native separators only when already verified in this shell.

## 2026-06-22

- Failure mode: A JavaScript stdin script used SQL-style doubled quotes inside a JavaScript string.
- Detection signal: Node failed with `SyntaxError: Unexpected string` before any database statement executed.
- Prevention rule: When embedding SQL in JavaScript snippets, use template strings or escaped quotes and confirm the failure happened before database side effects.
