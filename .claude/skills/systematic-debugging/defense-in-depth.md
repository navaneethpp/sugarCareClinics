# Defense in Depth

Use after the root cause is known when one bad value/state can cross several layers.

## Principle

A single validation can be bypassed. Add appropriate checks at the boundaries where the data moves so the same class of bug becomes harder to recreate.

Typical layers:
1. Entry/API validation
2. Business/service validation
3. Persistence/environment guard
4. Diagnostic logging/observability

Do not add random duplicate checks before root cause is proven. Defense in depth follows investigation; it does not replace it.

For DM Pro authorization, this can mean validating role/assignment inputs at the route boundary, central access helper, and data resolution layer rather than scattering unrelated one-off permission checks throughout routes.

---
Adapted from obra/superpowers v6.3.0 (MIT), commit b36e0829c6d0140e93cfef2ca599b1b07d4a7797.
