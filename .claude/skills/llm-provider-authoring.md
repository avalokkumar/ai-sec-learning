# Skill: LLM Provider Authoring

## Purpose
Template for implementing new LLM provider clients that conform to the `LlmClient` trait. Each provider adapts a specific API (REST, SSE) into the unified inference interface.

## Stories Served
- IMP-25: Ollama client
- IMP-26: OpenAI client
- IMP-55: Google Gemini client
- IMP-56: Anthropic client
- IMP-57: Kimi client
- IMP-58: Groq client

**Total**: 6 providers following this pattern.

## Used By
- `coderefinery-implementer` agent

---

## Provider Contract

### LlmClient Trait (from `src/llm/client.rs`)

```rust
use async_trait::async_trait;
use anyhow::Result;
use futures::Stream;
use std::pin::Pin;

#[async_trait]
pub trait LlmClient: Send + Sync {
    /// Perform a single inference call (non-streaming).
    async fn infer(&self, messages: Vec<Message>, config: InferConfig) -> Result<Response>;

    /// Perform a streaming inference call.
    async fn infer_stream(
        &self,
        messages: Vec<Message>,
        config: InferConfig,
    ) -> Result<Pin<Box<dyn Stream<Item = Result<ResponseChunk>> + Send>>>;

    /// Return the provider name for logging/metrics.
    fn provider_name(&self) -> &str;

    /// Whether this provider supports streaming.
    fn supports_streaming(&self) -> bool;
}
```

### Core Types

```rust
pub struct Message {
    pub role: Role,          // System | User | Assistant
    pub content: String,
}

pub enum Role { System, User, Assistant }

pub struct InferConfig {
    pub temperature: f32,
    pub max_tokens: u32,
    pub stop_sequences: Vec<String>,
    pub top_p: Option<f32>,
}

pub struct Response {
    pub content: String,
    pub usage: TokenUsage,
    pub model: String,
    pub finish_reason: FinishReason,
}

pub struct TokenUsage {
    pub prompt_tokens: u32,
    pub completion_tokens: u32,
    pub total_tokens: u32,
}

pub enum FinishReason { Stop, Length, Error }

pub struct ResponseChunk {
    pub delta: String,       // Incremental content
    pub finish_reason: Option<FinishReason>,
}
```

---

## Implementation Template

### File Location
`src/llm/providers/<provider_name>.rs`

### Structure

```rust
//! LLM provider client for <Provider Name>.
//!
//! Implements the `LlmClient` trait for the <Provider> API.
//! Supports both synchronous and streaming inference.

use anyhow::{Context, Result};
use async_trait::async_trait;
use futures::Stream;
use reqwest::Client;
use std::pin::Pin;

use crate::llm::client::{
    InferConfig, LlmClient, Message, Response, ResponseChunk, TokenUsage, FinishReason,
};
use crate::llm::retry::RetryPolicy;

pub struct <Provider>Client {
    http: Client,
    base_url: String,
    api_key: Option<String>,  // None for Ollama (no auth)
    model: String,
    retry: RetryPolicy,
}

impl <Provider>Client {
    pub fn new(config: &LlmConfig) -> Result<Self> {
        // 1. Load API key from env var (if required)
        let api_key = if let Some(env_name) = &config.api_key_env {
            Some(std::env::var(env_name).context(format!(
                "Set {} environment variable for {} provider",
                env_name, "<Provider>"
            ))?)
        } else {
            None
        };

        // 2. Build HTTP client with timeout
        let http = Client::builder()
            .timeout(std::time::Duration::from_secs(120))
            .build()?;

        Ok(Self {
            http,
            base_url: "<provider_api_base_url>".into(),
            api_key,
            model: config.model.clone(),
            retry: RetryPolicy::default(),
        })
    }

    /// Map internal Message format to provider-specific request body.
    fn build_request_body(&self, messages: &[Message], config: &InferConfig) -> serde_json::Value {
        // Provider-specific JSON body construction
        // Handle system message placement (some providers use separate field)
        todo!()
    }

    /// Parse provider-specific response into unified Response.
    fn parse_response(&self, body: serde_json::Value) -> Result<Response> {
        // Extract content, token usage, finish reason
        // Map provider-specific fields to unified types
        todo!()
    }

    /// Parse a single SSE chunk into a ResponseChunk.
    fn parse_stream_chunk(&self, data: &str) -> Result<Option<ResponseChunk>> {
        // Parse SSE "data: {...}" line
        // Handle "[DONE]" sentinel
        // Extract delta content
        todo!()
    }
}

#[async_trait]
impl LlmClient for <Provider>Client {
    async fn infer(&self, messages: Vec<Message>, config: InferConfig) -> Result<Response> {
        let body = self.build_request_body(&messages, &config);

        let response = self.retry.execute(|| async {
            self.http
                .post(&format!("{}/chat/completions", self.base_url))
                .header("Authorization", format!("Bearer {}", self.api_key.as_deref().unwrap_or("")))
                .header("Content-Type", "application/json")
                .json(&body)
                .send()
                .await
        }).await?;

        // Handle error status codes
        let status = response.status();
        if !status.is_success() {
            return Err(self.map_error(status, response).await);
        }

        let body: serde_json::Value = response.json().await?;
        self.parse_response(body)
    }

    async fn infer_stream(
        &self,
        messages: Vec<Message>,
        config: InferConfig,
    ) -> Result<Pin<Box<dyn Stream<Item = Result<ResponseChunk>> + Send>>> {
        // 1. Build request with stream: true
        // 2. Send request
        // 3. Return SSE stream mapped through parse_stream_chunk
        todo!()
    }

    fn provider_name(&self) -> &str {
        "<provider_name>"
    }

    fn supports_streaming(&self) -> bool {
        true
    }
}
```

---

## Provider-Specific Adaptation Guide

| Provider | Base URL | Auth Header | System Message | Streaming | Special Handling |
|:---|:---|:---|:---|:---|:---|
| Ollama | `localhost:11434/api` | None | In messages array | SSE | Connection refused → "Run: ollama serve" |
| OpenAI | `api.openai.com/v1` | `Bearer $OPENAI_API_KEY` | In messages array | SSE | 429 → retry with backoff |
| Gemini | `generativelanguage.googleapis.com` | `?key=$GEMINI_API_KEY` | Separate field | SSE | 1M+ token context |
| Anthropic | `api.anthropic.com/v1` | `x-api-key: $ANTHROPIC_API_KEY` | Separate `system` field | SSE | `anthropic-version` header required |
| Kimi | Provider-specific | `Bearer $KIMI_API_KEY` | In messages array | SSE | Multimodal (image) support |
| Groq | `api.groq.com/openai/v1` | `Bearer $GROQ_API_KEY` | In messages array | SSE | OpenAI-compatible protocol |

---

## Error Mapping

Every provider must map HTTP errors to consistent user-facing messages:

```rust
async fn map_error(&self, status: StatusCode, response: Response) -> anyhow::Error {
    match status.as_u16() {
        401 | 403 => anyhow::anyhow!(
            "Authentication failed for {} provider. Check your API key in env var '{}'.",
            self.provider_name(),
            self.api_key_env_name
        ),
        429 => anyhow::anyhow!(
            "Rate limited by {} provider. Retries exhausted. Try again later.",
            self.provider_name()
        ),
        404 => anyhow::anyhow!(
            "Model '{}' not found on {} provider.",
            self.model,
            self.provider_name()
        ),
        status if status >= 500 => anyhow::anyhow!(
            "{} provider server error (HTTP {}). Retries exhausted.",
            self.provider_name(),
            status
        ),
        _ => {
            let body = response.text().await.unwrap_or_default();
            anyhow::anyhow!(
                "{} provider error (HTTP {}): {}",
                self.provider_name(),
                status,
                body
            )
        }
    }
}
```

**Special cases**:
- **Ollama connection refused** → `"Ollama not running. Start with: ollama serve"`
- **Ollama model not found** → `"Model '{}' not found. Pull with: ollama pull {}"`

---

## Retry Integration

All providers reuse the shared retry logic from `src/llm/retry.rs`:

```rust
pub struct RetryPolicy {
    pub max_retries: u32,        // Default: 3
    pub base_delay_ms: u64,      // Default: 1000
    pub max_delay_ms: u64,       // Default: 30000
    pub jitter_percent: u32,     // Default: 25
    pub circuit_breaker_threshold: u32, // Default: 5 consecutive failures
}
```

- Retry on: 429, 5xx, timeout
- Do NOT retry on: 401, 403, 400, 404
- Circuit breaker opens after 5 consecutive failures → 60s cooldown

---

## Testing Pattern

```rust
#[cfg(test)]
mod tests {
    use super::*;
    use wiremock::{MockServer, Mock, ResponseTemplate};
    use wiremock::matchers::{method, path, header};

    #[tokio::test]
    async fn test_infer_success() {
        let mock = MockServer::start().await;
        Mock::given(method("POST"))
            .and(path("/chat/completions"))
            .respond_with(ResponseTemplate::new(200).set_body_json(
                serde_json::json!({
                    "choices": [{"message": {"content": "Hello"}}],
                    "usage": {"prompt_tokens": 10, "completion_tokens": 5, "total_tokens": 15}
                })
            ))
            .mount(&mock)
            .await;

        let client = build_test_client(&mock.uri());
        let result = client.infer(vec![user_msg("Hi")], default_config()).await;
        assert!(result.is_ok());
        assert_eq!(result.unwrap().content, "Hello");
    }

    #[tokio::test]
    async fn test_auth_failure() {
        // Mock 401 → verify clear error message
    }

    #[tokio::test]
    async fn test_rate_limit_retry() {
        // Mock 429 → 429 → 200 → verify retried and succeeded
    }

    #[tokio::test]
    async fn test_streaming() {
        // Mock SSE response → verify chunks assembled correctly
    }
}
```

## Registration
After creating the provider, register in `src/llm/factory.rs`:
```rust
pub fn create(config: &LlmConfig) -> Result<Box<dyn LlmClient>> {
    match config.provider.as_str() {
        "ollama" => Ok(Box::new(OllamaClient::new(config)?)),
        "openai" => Ok(Box::new(OpenAiClient::new(config)?)),
        // Add new provider here
        other => Err(LlmError::UnknownProvider(other.into()).into()),
    }
}
```

## Security Constraints
- API keys loaded ONLY from env vars (never from config file values)
- API keys never logged (redaction layer handles this, but never log request headers at debug level either)
- HTTPS enforced for all cloud providers (reject http:// base URLs except localhost)
