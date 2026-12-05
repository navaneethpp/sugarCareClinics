# Condition-Based Waiting

Use when tests or async flows rely on arbitrary sleeps/timeouts.

## Principle

Wait for the actual condition you care about, not a guessed duration.

Prefer:

```text
wait until state/event/result exists
```

over:

```text
sleep 500ms and hope
```

Use a real timeout as a safety ceiling, with a clear error message. Arbitrary timing is acceptable only when timing itself is the behavior under test and the reason is documented.

For DM Pro tests, wait for observable API/state/database outcomes rather than fixed delays wherever practical.

---
Adapted from obra/superpowers v6.3.0 (MIT), commit b36e0829c6d0140e93cfef2ca599b1b07d4a7797.
