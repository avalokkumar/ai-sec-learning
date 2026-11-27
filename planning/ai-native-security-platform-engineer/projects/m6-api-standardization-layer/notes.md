# M6 Project — Notes / Reflections

> One line per exercise as you go (E1–E14, `exercises/m6-security-integration.md`). What worked, what broke, what you'd change.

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

- Contract-first + anti-corruption layer; consumers depend only on the unified contract.
- `classify_change` gates breaking changes (remove/rename = breaking; additive = compatible).
- Per-object authz (OPA) deny-by-default to stop BOLA; secrets from Vault (dynamic + rotated).
