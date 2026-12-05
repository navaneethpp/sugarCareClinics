---
name: requesting-code-review
description: Use after a completed engineering task or before merge/deploy to independently review the actual diff against requirements.
---

# Requesting Code Review — SugarCARE

## Core Principle

Review early. Review independently. Review the actual diff, not the implementer's success claim.

## When to Use

Mandatory for:
- DM Pro P0/P1 fixes
- shared authorization or RBAC changes
- schema/migration/data-write changes
- complex bug fixes
- major features
- before merge/deploy when a diff exists

Optional but useful for:
- refactors
- architecture changes
- a fix after repeated failed attempts

## Review Input

Provide only the work product and requirements needed for review:
- description of what was implemented
- plan/requirements
- base SHA
- head SHA
- relevant test/build/verification evidence

Do not give the reviewer the implementation session's reasoning and do not ask it to trust another agent's summary.

## Read-Only Review

The reviewer must not mutate:
- working tree
- index
- HEAD
- branch state
- database
- deployment

Inspect with read-only tools such as `git diff`, `git show`, `git log`, and source reads.

## What to Check

### Requirements alignment
- Does the implementation satisfy every stated requirement?
- Were any requirements silently dropped?
- Did scope expand beyond the approved plan?

### Security / access control
- Does the change fail closed?
- Are role and patient/centre scopes consistent with the approved policy?
- Does a shared helper change widen access through inherited call sites?
- Are IDOR/data-leak paths introduced?

### Data integrity
- Could rows be lost, duplicated, orphaned, or reassigned?
- Are FK, unique, nullability, and migration implications handled?
- Is rollback possible for data-changing operations where appropriate?

### Code quality
- Correct types and error handling
- No unnecessary abstraction
- Existing codebase patterns respected
- No unrelated refactor bundled into a security fix

### Testing / verification
- Did available tests run?
- Do tests prove the relevant behavior rather than just execute code?
- If tests cannot run, is that clearly stated rather than hidden?
- Does manual/static evidence actually prove the claim being made?

### Production readiness
- Local success is not described as production verification
- Deployment/migration assumptions are explicit
- Pre-existing git changes are separated from this change

## Output Format

```markdown
### Strengths
- specific strengths with file:line references

### Critical — Must Fix
1. `file:line` — issue
   - Why it matters
   - Required correction

### Important — Should Fix
...

### Minor
...

### Scope / Requirement Deviations
- explicit deviations or `None`

### Verification Assessment
- evidence inspected
- evidence missing

### Verdict
**Ready for next gate:** Yes | No | With fixes
**Reason:** 1–2 sentences
```

## DM Pro / AgentQ Gate

For DM Pro production work:
1. Review the local or AgentQ-produced diff independently.
2. Critical issues block progression.
3. Important issues must be fixed or explicitly accepted by the human owner.
4. After AgentQ deployment, use `verification-before-completion` to verify production behavior independently.
5. Never equate “review passed” with “production fixed.”

## Anti-Patterns

Never:
- say “looks good” without reading the diff
- mark style nits as Critical
- review code you did not inspect
- assume tests passed because the implementer said so
- approve a broad access-policy change without checking its downstream consumers
- silently introduce a new product/privacy policy during review

---

Source: adapted from `obra/superpowers` `requesting-code-review`, pinned to commit `b36e0829c6d0140e93cfef2ca599b1b07d4a7797`. MIT License, Copyright (c) 2025 Jesse Vincent. SugarCARE adaptation adds DM Pro RBAC, AgentQ, data-integrity, and production-boundary review gates.