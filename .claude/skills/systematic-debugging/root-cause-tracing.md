# Root Cause Tracing

Use when the visible error is downstream from the real source.

## Principle

Trace backward through the call chain until you find where the bad state/value first entered the system. Fix there, not where the symptom finally appears.

## Process

1. Observe the exact symptom and capture stack/error context.
2. Identify the immediate failing operation.
3. Ask what called it and with what values.
4. Keep tracing upward one caller at a time.
5. Find where the invalid value/state originated.
6. Fix the source.
7. Add defensive validation at important boundaries when appropriate.

## Useful Instrumentation

Before the dangerous operation, log:
- inputs
- current state
- relevant environment/config
- caller/stack trace

For multi-layer systems, capture evidence at each boundary so you can see where valid data becomes invalid.

## DM Pro Example Pattern

For a permission bug:

```text
UI 403
→ route authorization
→ shared access helper
→ role/centre/assignment resolution
→ source record/query producing the wrong access decision
```

Do not patch the UI 403 if the access decision itself is wrong.

---
Adapted from obra/superpowers v6.3.0 (MIT), commit b36e0829c6d0140e93cfef2ca599b1b07d4a7797.
