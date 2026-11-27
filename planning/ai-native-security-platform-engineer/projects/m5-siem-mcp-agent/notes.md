# M5 Project — Notes / Reflections

> One line per exercise as you go (E1–E14, `exercises/m5-mcp-ai-systems.md`). What worked, what broke, what you'd change.

| Ex | Reflection |
| -- | ---------- |
| E1 | |
| E2 | |
| E3 | |
| E4 | |
| E5 | |
| E6 | |
| E7 | |
| E8 | |
| E9 | |
| E10 | |
| E11 | |
| E12 | |
| E13 | |
| E14 | |

## Open questions

-

## Decisions

- Authorization enforced server-side in `authz.py` (fail-closed); destructive tools need scope + approval.
- Agent loop bounded by `LoopGuard` (step budget + repeat detection).
