# API Versioning & Compatibility

> **Domain:** apis
> **Target level:** Advanced
> **Source specs:** feature-002 (Week 2), feature-022 (Week 22) — planning/ai-native-security-platform-engineer/features/feature-002-api-engineering.md
> **Prerequisites:** [[openapi-and-contracts]], [[api-engineering]]
> **Feeds into:** [[api-standardization]]

---

## 1. Introduction

Versioning and compatibility are how an API **evolves without breaking the consumers already depending on it**. A published contract is a promise; every change either keeps that promise (backward-compatible, additive) or breaks it (remove/rename/retype/re-semantic). The discipline is: classify every change, evolve additively by default, and when you must break, do it explicitly through a new version with a deprecation window measured on real usage telemetry — never silently.

## 2. Learning objectives

- Classify any proposed change as backward-compatible, breaking, or a forward-compatibility concern.
- Choose a versioning strategy (URI, header/media-type, content negotiation) by tradeoff.
- Design a backward-compatible `v1 → v2` change and a deliberately breaking one.
- Apply the tolerant-reader / must-ignore principle for forward compatibility.
- Run a CI compatibility gate that fails builds on undeclared breaking changes.
- Deprecate a version on telemetry, with `Deprecation`/`Sunset` signalling and an N/N-1 support policy.

## 3. Why this topic exists

Consumers you do not control (public API partners, internal teams, agents, dashboards) hard-code assumptions about field names, types, and semantics. Change one silently and you break them at runtime, far from your deploy. Versioning gives you a controlled way to change; compatibility rules tell you *when you even need* a new version versus when you can ship additively. In the standardization layer ([[api-standardization]]) this is existential: hundreds of adapters and their consumers must survive continuous vendor churn.

## 4. Industry adoption

- **Stripe** — dated versions pinned per account; new behavior is opt-in, old behavior preserved for years.
- **GitHub** — REST `v3` and GraphQL `v4` coexist; REST uses a versioned `Accept` media type.
- **Kubernetes** — API groups with `v1alpha1 → v1beta1 → v1` maturity and explicit deprecation policy windows.
- **Protobuf/gRPC** — wire compatibility via field numbers rather than URL versions (see [[grpc-and-graphql]]).
- **SemVer** — the near-universal vocabulary (MAJOR.MINOR.PATCH) for signalling breaking vs additive vs fix.

## 5. Architecture overview

Change classification drives the whole flow: additive changes ship on the current version; breaking changes force a version bump and a deprecation lifecycle for the old one.

```mermaid
flowchart TD
    C[Proposed change to contract] --> Q{Removes / renames /<br/>retypes / re-semantics /<br/>tightens validation?}
    Q -- No: additive --> ADD[Ship on current version<br/>MINOR bump]
    Q -- Yes: breaking --> BUMP[New version: /v2 or media type<br/>MAJOR bump]
    BUMP --> DUAL[Run vN and vN-1 in parallel]
    DUAL --> DEP[Deprecate vN-1:<br/>Deprecation + Sunset headers,<br/>usage telemetry]
    DEP --> Z{Old-version traffic<br/>below threshold?}
    Z -- No --> DEP
    Z -- Yes --> KILL[Sunset vN-1]
    ADD --> GATE[[CI compatibility gate]]
    BUMP --> GATE
```

## 6. Core concepts

### 6.1 Backward vs forward compatibility

- **Backward-compatible change:** a new server works with old clients. Old clients keep functioning against the new API.
- **Forward-compatible client:** an old server's assumptions survive new data. Achieved by the **tolerant reader** / **must-ignore-unknowns** principle — clients ignore fields they do not recognise rather than erroring. This is a precondition for "add optional field" being safe.

### 6.2 Change classification

| Change | Backward-compatible? | Notes |
| ------ | :---: | ----- |
| Add an optional field / new endpoint / new operation | Yes | Additive; the default safe path. |
| Add an enum value | Only if consumers tolerate unknown values | Forward-compat concern — document must-ignore. |
| Make a required request field optional | Yes | Loosening input. |
| Loosen a response constraint (widen type range) | Usually | Depends on consumer parsing. |
| Remove or rename a field | **No** | Breaks readers referencing it. |
| Change a field's type | **No** | Deserialization breaks. |
| Make an optional request field required | **No** | Old clients omit it. |
| Tighten validation (stricter pattern/enum) | **No** | Previously valid payloads now rejected. |
| Change semantics/meaning of an existing field | **No** | Silent, worst kind — passes schema, breaks logic. |

Rule of thumb: **additive = safe; remove/rename/retype/tighten/re-mean = breaking.**

### 6.3 Versioning strategies

| Strategy | Form | Pros | Cons |
| -------- | ---- | ---- | ---- |
| **URI path** | `/v1/incidents`, `/v2/incidents` | Simplest, visible, cache/route-friendly | Version leaks into every URL; couples resource identity to version |
| **Header / media-type** | `Accept: application/vnd.api.v2+json` | Clean URLs, content negotiation | Harder to test in a browser, easy to forget |
| **Query parameter** | `?version=2` | Trivial to set | Pollutes caching, easy to omit |

Prefer **URI versioning for public APIs** (simplicity, discoverability); media-type versioning where clean resource URLs matter. Gateways ([[api-gateways]]) route on the version marker.

### 6.4 Semantic versioning of contracts

MAJOR = breaking, MINOR = additive/backward-compatible, PATCH = fixes with no contract change. The MAJOR number is what a URI/media-type version marker reflects; MINOR/PATCH move within a version.

### 6.5 Deprecation lifecycle

Support **N and N-1** concurrently. Announce deprecation, emit `Deprecation` and `Sunset` response headers, and instrument **per-version usage telemetry**. Retire the old version when traffic falls below an agreed threshold — **deprecate on data, not guesswork**.

### 6.6 CI compatibility gate

Diff the new spec against the last published spec on every build. Fail the build on any breaking change unless the version has been bumped. This makes "breaking" a mechanical, reviewable fact rather than a judgement call discovered in production.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Backward compatible | New server still serves old clients correctly. |
| Forward compatible | Old client survives new/unknown data (tolerant reader). |
| Breaking change | Requires consumers to change code to keep working. |
| Additive change | New optional surface; no consumer action needed. |
| Tolerant reader | Consumer that ignores unrecognised fields/values. |
| Deprecation window | Period a version is supported-but-discouraged before sunset. |
| Sunset | The date/point a version is removed. |
| N / N-1 | Current and previous version, both supported. |
| Compatibility gate | CI check diffing spec versions to catch undeclared breaks. |

## 8. Dependencies

Builds on [[openapi-and-contracts]] (the contract you diff), [[json-and-yaml]] (the serialization whose tolerance rules matter), and [[http-and-rest]] (status/headers). Protobuf's field-number compatibility model is covered in [[grpc-and-graphql]]. This note directly feeds [[api-standardization]], where each adapter and the unified model version independently.

```mermaid
flowchart LR
    OAPI[[openapi-and-contracts]] --> VER[versioning-and-compatibility]
    APIE[[api-engineering]] --> VER
    GRPC[[grpc-and-graphql]] -. field-number compat .-> VER
    VER --> STD[[api-standardization]]
    VER --> GW[[api-gateways]]
```

## 9. Design principles

- **Evolve additively.** New optional fields/endpoints over changing existing ones.
- **Never break silently.** A breaking change always gets a version bump.
- **Be a tolerant reader; ask consumers to be too.** Ignore unknowns.
- **Deprecate on telemetry, not calendar guesses.**
- **Make breakage mechanical.** A CI gate, not a reviewer's memory, decides.
- **One MAJOR = one contract promise.** Keep N/N-1 to bound maintenance cost.

## 10. Real-world examples

- **Stripe** pins each account to a dated version; upgrading is explicit opt-in — the archetype of "never break existing consumers."
- **Kubernetes** promotes APIs through alpha/beta/stable with a published multi-release deprecation window before removal.
- **GitHub REST** signals version through the `Accept` media type while keeping stable resource URLs.

## 11. Best practices

- Keep reusable `components/schemas` and diff them in CI.
- Document the must-ignore-unknowns contract so adding enum values / fields is safe.
- Ship additively; reserve version bumps for genuine breaks.
- Emit `Deprecation` + `Sunset` and track per-version usage before sunsetting.
- Support N and N-1; publish the deprecation timeline up front.
- For a public API you can't force-upgrade (e.g. 50 consumers): dual-run versions, migration guide, telemetry-driven sunset, generous window.

## 12. Security considerations

- **Don't leave old versions unpatched.** Every supported version is attack surface — security fixes must land on N and N-1.
- **Tightening validation is breaking but sometimes security-mandated** — do it via a version bump, not silently, or you either break clients or leave the hole open.
- **Deprecation endpoints must still enforce authz/rate limits** ([[owasp-and-api-security]]) — a "legacy" path is a common bypass.

## 13. Performance considerations

- Running N and N-1 doubles some maintenance and cache surface — bound it by retiring promptly on telemetry.
- URI versioning is cache- and route-friendly; media-type versioning needs `Vary: Accept` to avoid cache poisoning.
- A compatibility gate is cheap (spec diff) and prevents expensive production incidents.

## 14. Common mistakes

- **Silent semantic change** — same field name and type, different meaning; passes schema validation, breaks consumer logic. The worst break.
- **Adding a required request field** and calling it additive.
- **Tightening an enum/regex** without a version bump.
- **Version sprawl** — supporting v1..v7 forever because nothing is ever sunset.
- **Sunsetting on a calendar** while significant traffic still uses the old version.
- **No tolerant-reader contract**, so adding an enum value breaks strict clients.

## 15. Practical implementations

**Additive (safe) vs breaking OpenAPI change:**

```yaml
# BEFORE
Incident:
  type: object
  required: [id, title, severity]
  properties:
    id:       { type: integer }
    title:    { type: string }
    severity: { type: string, enum: [low, medium, high, critical] }

# ADDITIVE (backward-compatible): add an OPTIONAL field. No version bump needed.
    assignee: { type: string }          # new, optional

# BREAKING: rename `title` -> `summary` AND retype `id` to string.
# Requires /v2 (or media-type v2) + deprecation of v1.
```

**Compatibility checker (Python — field-removal detection):**

```python
def is_breaking(old_fields: set[str], new_fields: set[str]) -> bool:
    # removing/renaming a field breaks consumers that read it
    return bool(old_fields - new_fields)

assert is_breaking({"id", "title"}, {"id"})            is True    # removed title
assert is_breaking({"id"}, {"id", "assignee"})         is False   # additive
```

Real gates go further (type changes, required-ness, enum tightening) — tools like `oasdiff` classify OpenAPI diffs as breaking/non-breaking in CI.

**Deprecation signalling (HTTP response headers):**

```http
HTTP/1.1 200 OK
Deprecation: true
Sunset: Sat, 31 Oct 2026 23:59:59 GMT
Link: <https://api.example.com/v2/incidents>; rel="successor-version"
```

## 16. Hands-on exercises

From `planning/ai-native-security-platform-engineer/exercises/m1-foundations.md` and `.../exercises/m6-security-integration.md`:

- **feature-002 C4:** Design a backward-compatible `v1 → v2` change and a breaking one for the incidents API; justify each classification.
- **feature-022 Ex 3:** Implement a compatibility checker + versioning policy; classify a set of sample changes.

Micro-drills:

1. Classify 10 mixed changes as additive/breaking in under two minutes.
2. Add `oasdiff` (or equivalent) to a CI job; make it fail on a deliberate field rename.
3. Write the `Deprecation`/`Sunset`/`Link` headers for a v1 you're retiring in 90 days.

## 17. Revision notes

- Additive = safe (add optional field/endpoint/enum-if-tolerant); remove/rename/retype/tighten/re-mean = breaking → bump version.
- Forward compat = tolerant reader / must-ignore-unknowns.
- Strategies: URI (public simplicity), media-type header, query param. URI is cache/route-friendly.
- SemVer: MAJOR=break, MINOR=additive, PATCH=fix.
- Support N/N-1; deprecate on telemetry; signal with `Deprecation`+`Sunset`.
- CI compatibility gate diffs specs; fails on undeclared breaks.

## 18. Interview questions

1. What makes an API change breaking? Give three non-breaking changes.
2. Why is a silent semantic change the most dangerous kind of break?
3. URI vs media-type versioning — tradeoffs, and when you'd pick each.
4. What is forward compatibility and how does the tolerant-reader principle enable additive evolution?
5. Design a versioning + deprecation policy for a public API with 50 consumers you cannot force to upgrade.
6. How would you make "is this change breaking?" a mechanical CI decision rather than a judgement call?
7. When is tightening validation justified, and how do you ship it without breaking clients silently?
8. How does Protobuf achieve wire compatibility without URL versions?

## 19. References

- **Semantic Versioning 2.0.0** — <https://semver.org/>
- **OpenAPI Specification 3.1** — <https://spec.openapis.org/oas/v3.1.0>
- **RFC 9110 (HTTP Semantics — methods, status, `Vary`)** — <https://www.rfc-editor.org/rfc/rfc9110>
- **RFC 8594 (the `Sunset` HTTP header field)** — <https://www.rfc-editor.org/rfc/rfc8594>

> Note: the `Deprecation` HTTP header is defined by an IETF draft (draft-ietf-httpapi-deprecation-header), not yet a published RFC; treat it as emerging and pair it with the standardized `Sunset` header (RFC 8594).

## 20. Completion criteria

- [ ] Classify any change as backward-compatible, breaking, or a forward-compat concern (feature-002 C4).
- [ ] Produce a backward-compatible `v1 → v2` change and a deliberate breaking one, with justification.
- [ ] Explain URI vs media-type versioning tradeoffs and pick appropriately.
- [ ] Stand up a CI compatibility gate that fails on undeclared breaking changes.
- [ ] Define an N/N-1 support + telemetry-driven deprecation policy with `Deprecation`/`Sunset` signalling.
