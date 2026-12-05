---
name: verification-before-completion
description: Use before claiming work is complete, fixed, passing, or ready to ship; requires fresh evidence from verification commands
---

# Verification Before Completion

## Core Principle

**Evidence before claims, always.**

```text
NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE
```

If you have not run the command that proves the claim in the current work session, you cannot claim success.

## Gate Function

Before saying something is fixed, passing, complete, ready, or safe to deploy:

1. **IDENTIFY** — what exact command or check proves the claim?
2. **RUN** — execute the complete verification now.
3. **READ** — inspect the full output and exit status.
4. **VERIFY** — does the evidence actually support the claim?
5. **REPORT** — state the real status with the evidence.

If evidence is incomplete, say what remains unverified.

## Claims and Required Evidence

| Claim | Required evidence |
|---|---|
| Tests pass | Fresh test run with zero unexpected failures |
| Build succeeds | Fresh build command exits successfully |
| Bug is fixed | Original reproduction no longer fails + regression test passes |
| Regression test works | Demonstrated fail-before / pass-after behavior |
| Lint is clean | Fresh lint run with no relevant errors |
| Agent completed correctly | Inspect actual diff/output; never trust the agent's own success message |
| Requirements are complete | Re-read requirements and verify each one |
| Safe to deploy | Relevant tests/build/data/migration checks completed for that change |

## DM Pro / AgentQ Rule

For DM Pro production work:
- Local success is evidence for the local build, not proof production will work.
- Before turning a local fix into an AgentQ production prompt, verify the local diff and tests.
- After AgentQ changes production, independently verify the deployed behavior.
- Never equate "AgentQ said done" with "production verified".
- Database/data/migration differences between local and production require their own pre-deploy checks.

## Red Flags

Stop if you are about to say:
- "should work"
- "probably fixed"
- "looks good"
- "done"
- "all set"
- "ready to deploy"

...without fresh evidence.

Also stop if:
- only part of the test suite ran but you imply all tests pass
- lint passed and you infer the build passes
- code changed and you infer the bug is fixed
- another agent reports success and you do not inspect its output
- an old successful run is being reused after code changed

## Regression Verification

For bug fixes, preferred evidence chain:

```text
reproduce bug → failing test → fix → passing test → related suite → actual symptom check
```

When feasible, additionally prove the regression test is meaningful by temporarily reverting/neutralizing the fix and confirming the test fails, then restoring the fix and confirming it passes.

## Completion Report

A useful completion statement includes:
- what was verified
- exact command/check used
- result
- anything still unverified

No evidence = no completion claim.

---

Source: obra/superpowers v6.3.0, commit b36e0829c6d0140e93cfef2ca599b1b07d4a7797. MIT License, Copyright (c) 2025 Jesse Vincent. SugarCARE adaptation adds the DM Pro AgentQ verification boundary while preserving the upstream evidence-before-assertion rule.
