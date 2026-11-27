# Skill: USP Extractor Authoring

## Purpose
Template for writing language-specific Unified Symbol Protocol extractors. Each extractor walks a Tree-sitter CST and produces normalized USP entities.

## Stories Served
- IMP-13: TypeScript USP extractor
- IMP-14: Python USP extractor
- IMP-69: 10 additional language extractors (JavaScript, Rust, Go, Java, C, C++, Ruby, PHP, Swift, Kotlin)

**Total**: 12 extractors following this pattern.

## Used By
- `coderefinery-implementer` agent

---

## Extractor Contract

### Trait Definition (from `src/core/usp/extractors/mod.rs`)

```rust
use crate::core::usp::schema::UspEntity;
use crate::core::parser::tree_sitter::Cst;
use anyhow::Result;

pub trait UspExtractor: Send + Sync {
    /// The language this extractor handles.
    fn language(&self) -> Language;

    /// Extract USP entities from a concrete syntax tree.
    fn extract(&self, cst: &Cst, file_path: &str) -> Result<Vec<UspEntity>>;
}
```

### Input
- `Cst` — Tree-sitter concrete syntax tree for a single source file
- `file_path` — Absolute path to the source file (for entity metadata)

### Output
- `Vec<UspEntity>` — All extracted entities from the file

### USP Entity Schema (from `src/core/usp/schema.rs`)

```rust
pub struct UspEntity {
    pub id: String,              // Deterministic: hash(qualified_name + file + language)
    pub kind: EntityKind,        // Module | Class | Function | Method | Variable | Import | Export | Interface | TypeAlias
    pub name: String,            // Simple name (e.g., "foo")
    pub qualified_name: String,  // Full path (e.g., "src/utils.ts::Validator::validate")
    pub language: Language,
    pub file_path: String,
    pub line_start: u32,
    pub line_end: u32,
    pub col_start: u32,
    pub col_end: u32,
    pub visibility: Visibility,  // Public | Private | Internal
    pub parent_id: Option<String>,
    pub children_ids: Vec<String>,
}
```

---

## Implementation Template

### File Location
`src/core/usp/extractors/<language>.rs`

### Structure

```rust
//! USP extractor for <Language>.
//!
//! Walks the Tree-sitter CST and produces normalized USP entities
//! for functions, classes, methods, imports, exports, and variables.

use anyhow::Result;
use tree_sitter::Node;

use crate::core::parser::tree_sitter::Cst;
use crate::core::usp::schema::{EntityKind, Language, UspEntity, Visibility};
use super::UspExtractor;

pub struct <Language>Extractor;

impl UspExtractor for <Language>Extractor {
    fn language(&self) -> Language {
        Language::<Language>
    }

    fn extract(&self, cst: &Cst, file_path: &str) -> Result<Vec<UspEntity>> {
        let mut entities = Vec::new();
        let root = cst.root_node();
        self.walk_node(root, file_path, None, &mut entities);
        Ok(entities)
    }
}

impl <Language>Extractor {
    fn walk_node(
        &self,
        node: Node,
        file_path: &str,
        parent_id: Option<&str>,
        entities: &mut Vec<UspEntity>,
    ) {
        match node.kind() {
            // Map language-specific node kinds to USP entities:
            "function_declaration" => self.extract_function(node, file_path, parent_id, entities),
            "class_declaration" => self.extract_class(node, file_path, parent_id, entities),
            "import_statement" => self.extract_import(node, file_path, entities),
            // ... language-specific node types
            _ => {
                // Recurse into children for unhandled node types
                for child in node.children(&mut node.walk()) {
                    self.walk_node(child, file_path, parent_id, entities);
                }
            }
        }
    }

    fn extract_function(&self, node: Node, file_path: &str, parent_id: Option<&str>, entities: &mut Vec<UspEntity>) {
        // 1. Extract name from the appropriate child node
        // 2. Determine visibility (language-specific rules)
        // 3. Build qualified_name from parent chain
        // 4. Generate deterministic ID
        // 5. Create UspEntity
        // 6. Recurse into function body for nested entities
    }

    fn extract_class(&self, node: Node, file_path: &str, parent_id: Option<&str>, entities: &mut Vec<UspEntity>) {
        // 1. Extract class name
        // 2. Create class entity
        // 3. Walk methods as children (set parent_id to class ID)
        // 4. Walk properties
    }

    fn extract_import(&self, node: Node, file_path: &str, entities: &mut Vec<UspEntity>) {
        // Extract import source and imported names
    }
}
```

---

## Language-Specific Mapping Guide

### Entity Extraction Rules Per Language

| Construct | Node Kind (TS) | Node Kind (Python) | USP Kind |
|:---|:---|:---|:---|
| Function | `function_declaration`, `arrow_function` | `function_definition` | Function |
| Class | `class_declaration` | `class_definition` | Class |
| Method | `method_definition` (inside class) | `function_definition` (inside class) | Method |
| Variable | `variable_declarator` | `assignment` (module-level) | Variable |
| Import | `import_statement` | `import_statement`, `import_from_statement` | Import |
| Export | `export_statement` | N/A (use `__all__`) | Export |
| Interface | `interface_declaration` | N/A | Interface |
| Type Alias | `type_alias_declaration` | N/A | TypeAlias |

### Visibility Rules

| Language | Public | Private |
|:---|:---|:---|
| TypeScript | Has `export` keyword | No `export` |
| Python | No `_` prefix | `_` prefix |
| Rust | `pub` keyword | No `pub` |
| Go | Uppercase first letter | Lowercase first letter |
| Java/Kotlin | `public` keyword | `private`/`protected`/default |
| C/C++ | In header file | In source file only |
| Ruby | Default | `private`/`protected` keyword |
| PHP | `public` keyword | `private`/`protected` |
| Swift | `public`/`open` keyword | `private`/`fileprivate` |
| JavaScript | Has `export` | No `export` |

---

## ID Generation

Deterministic, collision-resistant:
```rust
use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};

fn generate_entity_id(qualified_name: &str, file_path: &str, language: &Language) -> String {
    let mut hasher = DefaultHasher::new();
    qualified_name.hash(&mut hasher);
    file_path.hash(&mut hasher);
    format!("{:?}", language).hash(&mut hasher);
    format!("usp-{:016x}", hasher.finish())
}
```

---

## Error Handling
- Syntax errors in source → skip the malformed node, continue extraction, log warning
- Unknown node type → recurse into children (do not skip subtree)
- Empty file → return empty Vec (not an error)

## Testing Pattern
```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_extract_function() {
        let source = "<language-specific function declaration>";
        let cst = parse(source, Language::<Lang>).unwrap();
        let extractor = <Lang>Extractor;
        let entities = extractor.extract(&cst, "test.ext").unwrap();
        assert_eq!(entities.len(), 1);
        assert_eq!(entities[0].kind, EntityKind::Function);
        assert_eq!(entities[0].name, "expected_name");
        assert_eq!(entities[0].visibility, Visibility::Public);
    }

    // Test: class with methods
    // Test: imports
    // Test: syntax errors → graceful degradation
    // Test: empty file → empty vec
    // Test: nested functions/classes
}
```

## Registration
After creating the extractor, register it in `src/core/usp/extractors/mod.rs`:
```rust
pub fn get_extractor(language: Language) -> Option<Box<dyn UspExtractor>> {
    match language {
        Language::TypeScript => Some(Box::new(typescript::TypeScriptExtractor)),
        Language::Python => Some(Box::new(python::PythonExtractor)),
        // Add new language here
        _ => None,
    }
}
```
