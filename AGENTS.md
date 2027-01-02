# LMS engineering checks

Preserve the existing stack and visual design. Keep changes small and verify affected callers and access controls. Never commit environment files or credentials.

Before completing a substantive change, review the actual diff and connected code for correctness, security, test coverage, and unnecessary complexity. Use Ponytail review and anti-slop guidance when installed; otherwise perform the same scoped review manually and report that limitation.

Run `npm run verify` and `npm audit`. CI runs the same checks with isolated placeholder configuration; it does not establish live provider delivery or authenticated production behavior. Record those checks separately. A workflow does not establish required branch protection.

New or modified source-comment deferrals must state their limit, revisit condition, and upgrade path:

```text
ponytail: ceiling=<limit>; revisit=<condition>; upgrade=<action>
```

The incremental Vitest gate checks comment structure. Review the meaning manually; do not add deferrals merely to satisfy the gate.
