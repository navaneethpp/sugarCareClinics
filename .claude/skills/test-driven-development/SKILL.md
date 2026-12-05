---
name: test-driven-development
description: Use when implementing a feature, bugfix, refactor, or behavior change, before writing implementation code
---

# Test-Driven Development (TDD)

## Core Principle

Write the test first. Watch it fail for the expected reason. Write the smallest production change that makes it pass.

```text
NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST
```

If the local repository cannot execute tests, do not pretend TDD is happening. First make the test environment runnable or explicitly agree on a temporary non-TDD path with the human partner.

## Use For

- Bug fixes
- New behavior
- Refactors
- Permission/access changes
- API behavior changes
- Data validation changes

Possible exceptions require explicit human approval:
- throwaway prototypes
- generated output
- configuration-only edits

## Red → Green → Refactor

### 1. RED — Write One Failing Test

The test must describe one observable behavior.

Requirements:
- clear name
- one behavior
- exercise real code where practical
- expected result derived independently of the implementation
- identify the production break the test is meant to catch

### 2. Verify RED

Run the specific test.

Confirm:
- it **fails**, not merely errors
- it fails for the expected reason
- it fails because the desired behavior is missing/broken

If it passes immediately, the test does not prove the new behavior. Fix the test before touching production code.

### 3. GREEN — Minimal Fix

Write the smallest change that makes the failing test pass.

Do not:
- bundle unrelated refactors
- add speculative abstractions
- fix nearby problems "while here"
- change multiple hypotheses at once

### 4. Verify GREEN

Run:
1. the focused test
2. the relevant test group
3. the full suite when practical

Confirm zero unexpected failures.

### 5. REFACTOR

Only after green:
- remove duplication
- improve names
- simplify interfaces

Keep tests green throughout.

## Regression Bugs

For a reported bug:
1. reproduce it
2. write a test that reproduces it
3. observe the test fail
4. apply the smallest root-cause fix
5. observe the test pass
6. verify related tests

Never call something a regression test unless its failure-before / pass-after behavior was demonstrated.

## Good Test Rules

Before writing or changing tests, read `writing-good-tests.md`.

Key rules:
- Every test names the break it catches.
- Test observable behavior, not private implementation details.
- Derive expected values independently.
- Prefer real components over mocks.
- If mocking is necessary, mock the slow/external boundary, not the behavior under test.
- Never assert that a mock exists as proof the product works.
- Keep test-only helpers out of production classes.

## Warning Signs

Stop if you notice:
- implementation written before the test
- test added after the fix
- test passes on first run
- cannot explain why the test failed
- assertion mirrors the implementation logic
- test checks source text rather than behavior
- complex mock setup dominates the test
- test exists only for coverage numbers

## Completion Checklist

Before calling implementation complete:
- [ ] each changed behavior has meaningful test protection
- [ ] new regression tests were seen failing first
- [ ] failures were for the expected reason
- [ ] minimal implementation made them pass
- [ ] relevant tests pass
- [ ] no unexpected warnings/errors are being ignored
- [ ] edge/unauthorized/malformed cases are covered where relevant
- [ ] verification-before-completion is run before any success claim

---

Source: obra/superpowers v6.3.0, commit b36e0829c6d0140e93cfef2ca599b1b07d4a7797. MIT License, Copyright (c) 2025 Jesse Vincent. SugarCARE adaptation adds the explicit runnable-local-repo gate for the DM Pro workflow while preserving Red/Green/Refactor discipline.
