# Skill: Security Rule Authoring

## Purpose
Template for writing L2 security audit rules. Each rule matches a Tree-sitter CST pattern and produces a security finding with CVSS 4.0 scoring.

## Stories Served
- IMP-19: TypeScript security rules (10 rules)
- IMP-20: Python security rules (10 rules)
- IMP-61: Secret scanning rules (Phase 4)

**Total**: 20+ rules following this pattern.

## Used By
- `coderefinery-implementer` agent

---

## Rule Contract

### Rule Schema (from `src/audit/l2_security/rule.rs`)

```rust
pub struct SecurityRule {
    pub id: String,              // e.g., "SEC-TS-001"
    pub name: String,            // e.g., "Hardcoded API Key"
    pub description: String,     // What the rule detects
    pub severity: f32,           // CVSS 4.0 base score (0.0-10.0)
    pub languages: Vec<Language>,// Which languages this rule applies to
    pub cst_pattern: String,     // Tree-sitter query pattern
    pub message_template: String,// Finding message with {{placeholders}}
    pub remediation: String,     // How to fix it
    pub enabled: bool,           // Configurable via .coderefinery.toml
}
```

### Input
- CST (Tree-sitter) for a source file
- Scope Graph (for variable tracing, when available)
- Rule registry (for enabled/disabled state)

### Output
- `Vec<Finding>` — Security findings matching this rule

### Finding Schema (from `src/audit/findings.rs`)

```rust
pub struct Finding {
    pub finding_id: String,      // Auto-generated: "L2-<rule_id>-<file_hash>-<line>"
    pub level: AuditLevel,       // L2
    pub rule_id: String,         // Reference to SecurityRule.id
    pub severity: Severity,      // Critical (≥9.0), High (≥7.0), Medium (≥4.0), Low (<4.0)
    pub cvss_score: f32,         // Exact CVSS 4.0 base score
    pub file: String,
    pub line: u32,
    pub column: u32,
    pub message: String,         // Rendered from message_template
    pub context: Vec<String>,    // ±3 lines of surrounding source
    pub remediation: String,     // From rule definition
}
```

---

## Implementation Template

### File Location
`src/audit/l2_security/rules/<language>.rs`

### Structure

```rust
//! L2 security rules for <Language>.
//!
//! Implements OWASP Top 10 pattern detection using Tree-sitter CST queries.

use crate::audit::l2_security::rule::SecurityRule;
use crate::core::usp::schema::Language;

/// Returns all built-in security rules for <Language>.
pub fn rules() -> Vec<SecurityRule> {
    vec![
        hardcoded_secrets(),
        sql_injection(),
        // ... more rules
    ]
}

fn hardcoded_secrets() -> SecurityRule {
    SecurityRule {
        id: "SEC-<LANG>-001".into(),
        name: "Hardcoded Secret".into(),
        description: "Detects hardcoded API keys, passwords, and tokens in source code.".into(),
        severity: 7.5,
        languages: vec![Language::<Lang>],
        cst_pattern: r#"
            (variable_declarator
                name: (identifier) @var_name
                value: (string) @var_value
                (#match? @var_name "(?i)(api_key|secret|password|token|auth)")
            )
        "#.into(),
        message_template: "Hardcoded secret found in variable '{{var_name}}'".into(),
        remediation: "Move secret to environment variable. Use config.api_key_env pattern.".into(),
        enabled: true,
    }
}

fn sql_injection() -> SecurityRule {
    SecurityRule {
        id: "SEC-<LANG>-002".into(),
        name: "SQL Injection".into(),
        description: "Detects string concatenation or interpolation in SQL query functions.".into(),
        severity: 9.8,
        languages: vec![Language::<Lang>],
        cst_pattern: r#"
            (call_expression
                function: (_) @func_name
                arguments: (arguments (template_string) @query)
                (#match? @func_name "(?i)(query|execute|raw)")
            )
        "#.into(),
        message_template: "Potential SQL injection: string interpolation in {{func_name}}()".into(),
        remediation: "Use parameterized queries instead of string interpolation.".into(),
        enabled: true,
    }
}
```

---

## CVSS 4.0 Scoring Guide

| Severity Label | Score Range | When to Use |
|:---|:---|:---|
| Critical | 9.0–10.0 | Remote code execution, SQL injection, command injection |
| High | 7.0–8.9 | Hardcoded secrets, path traversal, insecure deserialization, XSS |
| Medium | 4.0–6.9 | Insecure HTTP, weak crypto, missing validation, debug mode |
| Low | 0.1–3.9 | Informational, best-practice violations |

### Contextual Score Adjustment
If the scope graph proves a variable is user-controlled (tainted input), raise the base score by 1.0 (capped at 10.0).

---

## Rule ID Convention

```
SEC-<LANG>-<NNN>

LANG: TS (TypeScript), PY (Python), JS (JavaScript), RS (Rust), etc.
NNN: 001-999, sequential per language
```

### Existing Rule Assignments

**TypeScript (SEC-TS-001 → SEC-TS-010)**:
| ID | Rule |
|:---|:---|
| SEC-TS-001 | Hardcoded secrets |
| SEC-TS-002 | SQL injection |
| SEC-TS-003 | XSS (innerHTML/dangerouslySetInnerHTML) |
| SEC-TS-004 | eval() usage |
| SEC-TS-005 | Insecure HTTP |
| SEC-TS-006 | Missing input validation |
| SEC-TS-007 | Prototype pollution |
| SEC-TS-008 | ReDoS-prone regex |
| SEC-TS-009 | Path traversal |
| SEC-TS-010 | Insecure deserialization |

**Python (SEC-PY-001 → SEC-PY-010)**:
| ID | Rule |
|:---|:---|
| SEC-PY-001 | Hardcoded secrets |
| SEC-PY-002 | SQL injection |
| SEC-PY-003 | Command injection |
| SEC-PY-004 | eval()/exec() |
| SEC-PY-005 | Insecure pickle |
| SEC-PY-006 | Path traversal |
| SEC-PY-007 | SSRF |
| SEC-PY-008 | Insecure YAML |
| SEC-PY-009 | Debug mode |
| SEC-PY-010 | Weak cryptography |

---

## Tree-sitter Query Pattern Guide

### Pattern Syntax
```
(node_type
    field_name: (child_type) @capture_name
    (#match? @capture_name "regex_pattern")
)
```

### Common Query Patterns for Security Rules

**Function call with specific name**:
```
(call_expression
    function: (identifier) @func
    (#match? @func "^(eval|exec)$")
)
```

**String assignment to sensitive variable**:
```
(assignment_expression
    left: (identifier) @name
    right: (string) @value
    (#match? @name "(?i)(password|secret|key|token)")
)
```

**Method call on specific object**:
```
(call_expression
    function: (member_expression
        object: (identifier) @obj
        property: (property_identifier) @method
    )
    (#match? @obj "^(os|subprocess)$")
    (#match? @method "^(system|popen|call)$")
)
```

---

## Error Handling
- Pattern match failure → skip file for this rule, log debug message
- Malformed Tree-sitter query → fail rule registration at startup (not at scan time)
- No matches → return empty Vec (not an error)

## Testing Pattern
```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_detects_hardcoded_secret() {
        let source = r#"const API_KEY = "sk-abc123def456";"#;
        let cst = parse(source, Language::TypeScript).unwrap();
        let rule = hardcoded_secrets();
        let findings = engine.run_rule(&rule, &cst, "test.ts");
        assert_eq!(findings.len(), 1);
        assert!(findings[0].cvss_score >= 7.0);
    }

    #[test]
    fn test_no_false_positive_on_env_var() {
        let source = r#"const API_KEY = process.env.OPENAI_KEY;"#;
        let cst = parse(source, Language::TypeScript).unwrap();
        let rule = hardcoded_secrets();
        let findings = engine.run_rule(&rule, &cst, "test.ts");
        assert_eq!(findings.len(), 0);  // env var reference is safe
    }
}
```

## Registration
After creating rules, register in `src/audit/l2_security/registry.rs`:
```rust
pub fn all_rules() -> Vec<SecurityRule> {
    let mut rules = Vec::new();
    rules.extend(rules::typescript::rules());
    rules.extend(rules::python::rules());
    // Add new language rules here
    rules
}
```

## Security Constraints
- Rule patterns must not execute code (Tree-sitter queries are declarative)
- Rule definitions must not contain actual secrets (use placeholder patterns)
- False positive suppression only via `.coderefinery-ignore` file
