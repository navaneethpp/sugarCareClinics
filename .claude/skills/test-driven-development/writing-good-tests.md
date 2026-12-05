# Writing Good Tests

Use when writing or changing tests, especially when mocks/helpers are involved.

## Two Rules

1. **Every test names the break it catches.**
2. **Every test exercises the real thing as far as practical.**

Before writing the body, answer:
- What production change would make this test fail?
- Would that change be a bug, not merely an intentional redesign?

## Expectations

Derive expected values independently of the code under test. Prefer literals or hand-checked fixtures over calling the same helper on both sides of the assertion.

## Test Behavior, Not Text

Do not use source-text checks as proof a behavior works. Run the artifact and assert its observable result, side effect, response, or exit code.

## Mocks

- Mock the slow/external boundary, not the behavior you are trying to prove.
- Understand the real dependency's side effects before mocking it.
- Do not assert that a mock exists as proof the product works.
- If mock setup becomes larger than the test logic, prefer a more integrated test.

## Data Shapes

Mocks/fixtures should reflect the real data shape, not a tiny subset that accidentally hides integration bugs.

## Mutation Check

Before finishing, mentally break the production code:
- wrong branch
- missing authorization
- wrong argument
- missing side effect
- malformed/empty input accepted
- default/empty return

At least one meaningful test should fail for each realistic break in the behavior you changed.

---
Adapted from obra/superpowers v6.3.0 (MIT), commit b36e0829c6d0140e93cfef2ca599b1b07d4a7797.
