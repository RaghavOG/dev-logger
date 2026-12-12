# Multi-LLM support

DevLogger routes all AI calls through an **OpenAI-compatible client**, which
works with OpenAI directly, LiteLLM, or any gateway that speaks the same API.

## Configuration layers

```
Environment credentials (api key + base URL)
        │
        ▼
Model registry (chat + embedding profiles)
        │
        ▼
Client cache (one OpenAI SDK instance per credential set)
        │
        ▼
embedText() / chatCompletion()
```

Code lives in `src/lib/ai/models.ts` (registry) and `src/lib/ai/client.ts`
(calls).

## Credential resolution

`getDefaultProvider()` picks the first available pair, in order:

1. `OPENAI_API_KEY` + `OPENAI_BASE_URL`
2. `LITELLM_API_KEY` + `LITELLM_BASE_URL` (enterprise AI convention)
3. `LLM_API_KEY` + `LLM_BASE_URL` (rca-chat-backend convention)

This lets you copy env vars from either project without renaming.

## Chat models

Three ways to define chat models (first match wins):

### 1. JSON registry (most flexible)

```env
LLM_CHAT_MODELS='[
  {"id":"fast","label":"GPT-4o Mini","model":"gpt-4o-mini"},
  {"id":"strong","label":"GPT-5 Nano","model":"gpt-5-nano","baseUrl":"https://ai-gateway-uat.healthrx.co.in"}
]'
LLM_DEFAULT_CHAT_MODEL="fast"
```

Each entry can override `baseUrl` and `apiKey` per model (useful when
different models route through different gateways).

### 2. Named aliases (enterprise AI / rca-chat-backend)

```env
LLM_MODEL_MEDIUM="gpt-4o-mini"
LLM_MODEL_STRONG="gpt-5-nano"
LLM_DEFAULT_CHAT_MODEL="medium"
```

Builds two profiles: `medium` and `strong`.

### 3. Single default

```env
OPENAI_CHAT_MODEL="gpt-4o-mini"
```

Builds one profile with id `medium`.

## Embedding models

Same pattern:

- `LLM_EMBEDDING_MODELS` JSON array, or
- `LLM_MODEL_EMBEDDING` / `OPENAI_EMBEDDING_MODEL` → one profile with id `default`.

**Important:** changing the embedding model changes vector dimensions. Old
embeddings won't match new queries (they score 0). Re-sync or re-save entries
after switching models.

## Usage in the app

| Feature | Model selection |
| --- | --- |
| **Ask** | User picks chat model in the composer (persisted in `localStorage`); embedding uses default |
| **Search** | Default embedding model |
| **Log/note save** | Default embedding model |
| **Settings page** | Lists all configured models (read-only) |
| **`GET /api/models`** | Public JSON list (no secrets) |

The Ask API accepts optional `chatModelId` and `embeddingModelId` in the
request body.

## Adding a new provider

Because everything is OpenAI-compatible, "adding a provider" usually means
pointing `OPENAI_BASE_URL` at the gateway and listing the model names it
exposes. No code changes required.

For a genuinely different API (e.g. native Anthropic SDK), add a profile
with that provider's OpenAI-compatible proxy URL, or extend
`lib/ai/client.ts` with a provider switch — the model registry already
supports per-model `baseUrl`/`apiKey`.
