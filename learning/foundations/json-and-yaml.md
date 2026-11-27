# JSON & YAML

> **Domain:** foundations
> **Target level:** Advanced (`init.md` L277–L278)
> **Source specs:** feature-001 (Week 1) — `planning/ai-native-security-platform-engineer/features/feature-001-http-rest-foundations.md`
> **Prerequisites:** [[http-and-rest]]
> **Feeds into:** [[openapi-and-contracts]], [[api-engineering]], [[kubernetes]], [[opentelemetry]], [[log-analytics]]

---

## 1. Introduction

Serialization turns in-memory objects into bytes and back. Two formats dominate this role: **JSON** (RFC 8259) for machine-to-machine payloads — API bodies, event records, logs — and **YAML** (1.2.2) for human-authored configuration and specifications — OpenAPI, Kubernetes manifests, CI pipelines, collector configs. Both map to the same underlying data model (scalars, sequences/arrays, mappings/objects), so a document in one converts cleanly to the other.

## 2. Learning objectives

- Hand-write valid JSON and the equivalent YAML, and state when each is used.
- Enumerate JSON's type set and its structural rules (no comments, no trailing commas).
- Recognize and defuse YAML footguns (the "Norway problem", unquoted numerics, tabs).
- Explain why JSON needs a companion schema (JSON Schema) and where it fits.
- Choose the right format for payloads vs config vs logs.

## 3. Why this topic exists

APIs and platforms need a shared wire encoding. Binary formats (Protobuf) are fast but opaque; JSON is universal, human-readable, and native to every language — so it became the default payload. But JSON is painful to *author* by hand (no comments, quote-heavy), so the config world adopted YAML. You will read and write both constantly: JSON coming off APIs and into the SIEM, YAML defining the specs and infrastructure that produce them.

## 4. Industry adoption

- **JSON:** every REST/GraphQL API body; log/event records in Splunk, Datadog, Elastic; OTLP/JSON.
- **YAML:** OpenAPI documents ([[openapi-and-contracts]]), Kubernetes manifests ([[kubernetes]]), GitHub Actions / GitLab CI pipelines, OpenTelemetry Collector and Vector/Fluent Bit configs ([[data-pipelines]]).

## 5. Architecture overview

Both formats project onto one abstract data model; tooling reads either into the same in-memory tree.

```mermaid
flowchart LR
    subgraph Model[Shared data model]
        SC[scalars: string/number/bool/null]
        SEQ[sequence / array]
        MAP[mapping / object]
    end
    JSON[JSON text<br/>RFC 8259] --> Model
    YAML[YAML text<br/>1.2.2] --> Model
    Model --> OBJ[in-memory objects<br/>Jackson · Pydantic · js JSON]
    OBJ --> JSON
    OBJ --> YAML
```

Prose: because the target model is shared, `yaml.safe_load` and `json.loads` produce equivalent Python structures; the difference is purely surface syntax and authoring ergonomics.

## 6. Core concepts

### 6.1 JSON (RFC 8259)

- **Types:** object `{}`, array `[]`, string, number, `true`/`false`, `null`.
- **Rules:** double-quoted keys/strings; **no trailing commas**; **no comments**; UTF-8.
- **Gotchas:** integers can lose precision past 2^53 in JS/JSON parsers → use strings for large IDs. Numbers have no int/float distinction in the spec.

```json
{
  "id": 42,
  "title": "Suspicious login",
  "severity": "high",
  "tags": ["auth", "geo-anomaly"],
  "assignee": null
}
```

### 6.2 YAML (1.2.2)

- Indentation-based (spaces only — **tabs forbidden**), comments with `#`, near-superset of JSON (JSON is valid YAML).
- **Anchors/aliases** (`&name` / `*name`) reduce repetition; **multi-doc** streams separated by `---`.
- **Footguns:**
  - *Norway problem*: bare `no`, `yes`, `on`, `off` may parse as booleans → quote them. (1.2.2 narrows this vs 1.1, but tooling varies.)
  - Unquoted `1.0` becomes a float, `007` may lose the leading zero.
  - `:` inside an unquoted scalar breaks the mapping — quote ambiguous strings.

```yaml
# equivalent to the JSON above
id: 42
title: Suspicious login
severity: high            # quote if value could be misread (e.g. "no", "yes")
tags:
  - auth
  - geo-anomaly
assignee: null
```

### 6.3 JSON needs a schema

JSON carries no type/shape guarantees by itself. Pair it with **JSON Schema** to validate structure — the mechanism OpenAPI uses to describe request/response bodies ([[openapi-and-contracts]]).

### 6.4 When to use which

| Use case | Format | Why |
| -------- | ------ | --- |
| API request/response body | JSON | machine-generated, universal |
| Event / log record (SIEM) | JSON | line-delimited, parseable |
| API spec (OpenAPI) | YAML | human-authored, comments |
| K8s manifest / CI config | YAML | readable, anchors |
| Config emitted by a tool | JSON | no ambiguity |

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Serialization | Objects → bytes; deserialization = bytes → objects |
| Scalar | A single value (string/number/bool/null) |
| Mapping / object | Key→value structure |
| Sequence / array | Ordered list |
| Anchor / alias | YAML reuse: `&x` defines, `*x` references |
| Norway problem | YAML coercing `no`/`yes`/`on`/`off` to booleans |
| JSON Schema | A schema language for validating JSON shape |
| NDJSON / JSONL | Newline-delimited JSON — one record per line (logs) |

## 8. Dependencies

```mermaid
flowchart LR
    JSON --> BODY[[http-and-rest]]
    JSON --> LOGS[[log-analytics]]
    JSON --> OTLP[[opentelemetry]]
    YAML --> OAPI[[openapi-and-contracts]]
    YAML --> K8S[[kubernetes]]
    YAML --> PIPE[[data-pipelines]]
    JSON --> SCHEMA[JSON Schema] --> OAPI
```

Builds on: nothing beyond text. Depended on by: every payload, spec, and config in the platform.

## 9. Design principles

- Prefer JSON for anything machine-generated; YAML only where a human authors it.
- Keep record shapes **consistent** across a stream (mixed types break parsers and SIEM normalization).
- Quote ambiguous YAML scalars proactively; never rely on implicit typing.
- Validate JSON against a schema at the boundary; don't trust incoming shape.
- Large integer IDs → strings, to survive JS/JSON precision limits.

## 10. Real-world examples

- **OpenAPI in YAML:** the entire contract for [[api-engineering]] is a YAML document with embedded JSON Schemas.
- **Kubernetes manifest:** `apiVersion/kind/metadata/spec` — anchors reused across environments ([[kubernetes]]).
- **SIEM log line:** each event is one JSON object (NDJSON) parsed and normalized on ingest ([[log-analytics]]).

## 11. Best practices

- One record per line (NDJSON) for streamable logs.
- `application/json; charset=utf-8` on the wire.
- In YAML, use spaces (2), never tabs; run a linter (`yamllint`).
- Keep secrets out of both — reference them, don't inline ([[threat-modeling-and-platform-security]]).
- Document required vs optional fields via schema, not prose.

## 12. Security considerations

- **YAML deserialization:** never use unsafe loaders that construct arbitrary objects — always `safe_load`. Untrusted YAML with type tags can execute code.
- **JSON injection / oversized payloads:** size-limit and depth-limit parsers to resist billion-laughs-style expansion (YAML anchors especially).
- Reject unknown/unexpected fields where strictness matters; mass-assignment is an OWASP API risk ([[owasp-and-api-security]]).
- Never log secrets that ride inside JSON bodies into the SIEM.

## 13. Performance considerations

- JSON parse/serialize is cheap but not free at SIEM scale — batch and stream, don't re-parse.
- Binary formats (Protobuf) beat JSON on size/speed for high-volume RPC ([[grpc-and-graphql]]); JSON wins on ubiquity and debuggability.
- YAML parsing is slower than JSON — fine for config (parsed once), wrong for hot paths.
- Compression (`gzip`/`br`) shrinks verbose JSON on the wire.

## 14. Common mistakes

- Trailing commas or comments in JSON (invalid — a frequent copy-paste bug).
- Tabs in YAML (silent failure or parse error).
- Unquoted `no`/`yes`/version numbers in YAML (wrong type).
- Big integer IDs as JSON numbers (precision loss).
- Heterogeneous record shapes in a log stream (breaks normalization).
- Using an unsafe YAML loader on untrusted input (RCE).

## 15. Practical implementations

**Round-trip both, confirm equivalence (Python):**

```python
import json, yaml   # PyYAML

y = """
id: 42
title: Suspicious login
severity: high
tags: [auth, geo-anomaly]
assignee: null
"""
doc = yaml.safe_load(y)                 # safe_load, never load()
print(json.dumps(doc, indent=2))        # same tree, JSON surface
assert doc == json.loads(json.dumps(doc))
```

**Validate JSON shape with a schema (Python / jsonschema):**

```python
from jsonschema import validate
schema = {
    "type": "object",
    "required": ["id", "title", "severity"],
    "properties": {
        "id": {"type": "integer"},
        "severity": {"enum": ["low", "medium", "high", "critical"]},
    },
}
validate({"id": 42, "title": "x", "severity": "high"}, schema)  # raises on mismatch
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m1-foundations.md`.

- Hand-write a JSON incident record, then its exact YAML equivalent; diff the parsed trees.
- Deliberately trigger the Norway problem, then fix it by quoting.
- Write a JSON Schema for the incident model and validate good/bad inputs.
- **Micro-drill:** convert a small Kubernetes manifest between YAML and JSON by hand.

## 17. Revision notes

- JSON = payloads/logs; YAML = config/specs; same data model underneath.
- JSON: no comments, no trailing commas, UTF-8, big ints → strings.
- YAML: spaces not tabs, quote ambiguous scalars (Norway problem), `safe_load` only.
- JSON alone has no schema → pair with JSON Schema (OpenAPI uses it).

## 18. Interview questions

1. Why is YAML used for config and JSON for payloads?
2. What is the "Norway problem" and how do you avoid it?
3. Why can large integer IDs be unsafe in JSON, and what's the fix?
4. How does OpenAPI use JSON Schema?
5. What is the security risk of `yaml.load` vs `yaml.safe_load`?
6. How do YAML anchors help, and what abuse do they enable?

## 19. References

- **RFC 8259** — The JSON Data Interchange Format — <https://www.rfc-editor.org/rfc/rfc8259>
- **YAML 1.2.2 specification** — <https://yaml.org/spec/1.2.2/>
- **MDN — JSON** — <https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON>

## 20. Completion criteria

- [ ] Hand-write valid JSON and equivalent YAML for the same object.
- [ ] Name every JSON type and both structural prohibitions (comments, trailing commas).
- [ ] Reproduce and fix the Norway problem.
- [ ] Explain why JSON needs a schema and where OpenAPI applies it.
- [ ] State the `safe_load` rule and why it matters.
