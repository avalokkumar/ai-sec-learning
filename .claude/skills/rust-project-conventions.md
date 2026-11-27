# Skill: Rust Project Conventions

## Purpose
Encode CodeRefinery CLI project-specific Rust patterns. Applied to ALL implementation stories (IMP-01→69) to ensure consistency across the entire codebase.

## Stories Served
ALL — IMP-01 through IMP-69 (69 stories)

## Used By
- `coderefinery-implementer` agent

---

## Conventions

### 1. Rust Edition and MSRV
- Edition: 2021
- Minimum Supported Rust Version: **1.70**
- Do NOT use features requiring Rust >1.70
- Validate with `cargo msrv verify` in CI

### 2. Error Handling Pattern
```rust
// Per-module errors via thiserror
use thiserror::Error;

#[derive(Error, Debug)]
pub enum ParseError {
    #[error("Failed to parse {file}: {reason}")]
    ParseFailed { file: String, reason: String },

    #[error("Unsupported language: {0}")]
    UnsupportedLanguage(String),

    #[error(transparent)]
    Io(#[from] std::io::Error),
}

// Call-site enrichment via anyhow::Context
use anyhow::Context;

fn parse_file(path: &Path) -> Result<Cst> {
    let content = std::fs::read_to_string(path)
        .context(format!("Reading source file: {}", path.display()))?;
    // ...
}
```

- **thiserror** for library/module error types (structured, typed)
- **anyhow** for application-level propagation with context
- **Never panic**: Replace all `unwrap()` and `expect()` with proper `?` propagation
- **Exit codes**: 0 = success, 1 = user error, 2 = system error

### 3. Module Structure
Follow the crate structure from `architecture.md`:
```
src/
├── main.rs          # Entry point only — delegate to cli/
├── cli/             # CLI shell (Clap, output, commands/)
├── config/          # Configuration (schema, loader, credentials/)
├── core/            # Engine (parser/, usp/, scope/, pipeline, discovery)
├── audit/           # Verification (l1, l2_security/, l3_functional/, l4_fuzz/)
├── llm/             # LLM abstraction (providers/, prompts/)
├── rag/             # RAG pipeline (vectorstore/, lexical/, knowledge_graph/)
├── backlog/         # Backlog generation (visualization/)
└── agents/          # Swarm orchestration (verification/)
```

- Each directory has `mod.rs` exporting public items
- One primary type per file (e.g., `schema.rs` for schema types)
- `pub(crate)` for internal APIs; `pub` only for trait definitions and command entry points

### 4. Dependency Rules
- Add dependencies to `Cargo.toml` only when implementing the story that needs them
- Use exact version pins for critical deps (tree-sitter, qdrant-client, indradb)
- Prefer crates with ≥1M downloads and active maintenance
- Phase 4 optional deps behind compile-time feature flags: `azure-kv`, `aws-kms`, `opentelemetry`, `docker-tests`

### 5. Configuration Pattern
```rust
use serde::Deserialize;

#[derive(Debug, Deserialize)]
pub struct LlmConfig {
    pub provider: String,
    pub model: String,
    #[serde(default = "default_temperature")]
    pub temperature: f32,
    pub api_key_env: Option<String>,
}

fn default_temperature() -> f32 { 0.2 }
```
- All config structs derive `Debug, Deserialize`
- Use `#[serde(default)]` for optional fields with sensible defaults
- Load chain: defaults → `.coderefinery.toml` → env vars → CLI flags

### 6. Async Pattern
- Runtime: **tokio** (multi-threaded, used for LLM HTTP calls, agent pool)
- Use `async fn` only where I/O bound (HTTP, file system, Docker API)
- CPU-bound work (parsing, analysis) stays synchronous or uses `rayon` for parallelism
- Never block the async runtime with CPU work — use `tokio::task::spawn_blocking`

### 7. Testing Pattern
```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_valid_typescript() {
        let source = include_str!("../../fixtures/typescript/valid-project/src/app.ts");
        let result = parse(source, Language::TypeScript);
        assert!(result.is_ok());
        // assert specific properties...
    }

    #[test]
    fn test_parse_syntax_error_recovers() {
        let source = "function foo( { }";  // intentionally broken
        let result = parse(source, Language::TypeScript);
        assert!(result.is_ok());  // error-tolerant
        let cst = result.unwrap();
        assert!(cst.has_error_nodes());
    }
}
```

- Co-located `#[cfg(test)]` for unit tests
- `tests/` directory for integration tests
- `fixtures/` for sample TS/Python projects
- `insta` crate for snapshot tests (reports, CLI output)
- Mock trait implementations for LLM, Docker, external services
- Docker-dependent tests gated behind `#[cfg(feature = "docker-tests")]`

### 8. Logging Pattern
```rust
use tracing::{info, warn, error, debug, instrument};

#[instrument(skip(content), fields(file = %path.display()))]
pub fn parse_file(path: &Path, content: &str) -> Result<Cst> {
    info!(language = %detected_lang, "Parsing file");
    // ...
    if has_errors {
        warn!(error_count = errors.len(), "File has syntax errors");
    }
    Ok(cst)
}
```

- Use `tracing` crate (not `log`)
- `#[instrument]` on public functions
- `skip` large parameters (file content, CST nodes)
- Structured fields for machine-parseable data
- **Never log secrets** — redaction layer handles this globally

### 9. Serialization Pattern
- **serde** for all data structures that cross module boundaries
- **JSON** for external output (`--format json`), session files, metrics
- **Binary** (bincode or postcard) for internal caches (CST, scope graph)
- All public types: `#[derive(Debug, Clone, Serialize, Deserialize)]`

### 10. Documentation Pattern
```rust
/// Parses a source file into a concrete syntax tree using Tree-sitter.
///
/// # Arguments
/// * `source` - The source code content as a string
/// * `language` - The programming language to use for parsing
///
/// # Returns
/// A `Cst` containing the full-fidelity syntax tree, or an error if
/// the language is unsupported.
///
/// # Errors
/// Returns `ParseError::UnsupportedLanguage` if no grammar is bundled
/// for the specified language.
pub fn parse(source: &str, language: Language) -> Result<Cst, ParseError> {
```

- All `pub` functions get doc comments with Arguments, Returns, Errors sections
- Module-level `//!` doc comments explaining purpose
- Inline `//` comments for complex logic only (not obvious code)

---

## Validation Rules
- `cargo fmt --check` must pass
- `cargo clippy -- -D warnings` must pass
- `cargo test` must pass
- No `unwrap()` or `expect()` in non-test code
- No `println!()` in library code (use `tracing` macros)
- No hardcoded file paths (use config or CLI args)

## Security Constraints
- Never log, print, or serialize secret values
- Never store secrets on disk (only env var names, never values)
- All file writes to `.coderefinery/` use atomic write pattern (temp → rename)
