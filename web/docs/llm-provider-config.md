# Tutor LLM provider configuration

The tutor uses the OpenAI-compatible Chat Completions API. Configure these variables on the **web server deployment** that serves Trivia:

```dotenv
OPENAI_API_KEY=<production provider key>
# Optional; defaults to https://api.openai.com/v1
OPENAI_BASE_URL=https://api.openai.com/v1
```

`OPENAI_API_KEY` is required for tutor requests. If it is absent, the tutor fails with a configuration error; it does not fall back to a hard-coded Forge endpoint or the legacy Forge key. Never expose the key in Expo/client variables or source control. The sandbox-only key used for development and validation is not a production credential.

Set `OPENAI_BASE_URL` only when using a compatible API endpoint. It may be the API base path (for example, `https://provider.example/v1`) or the full `/chat/completions` endpoint.

The `BUILT_IN_FORGE_API_URL` and `BUILT_IN_FORGE_API_KEY` settings remain in use by separate storage, reminder, and notification services. This tutor change does not remove or migrate those integrations.

GPT-5 tutor requests use the Chat Completions `max_completion_tokens` field; other model requests retain the older `max_tokens` field. The tutor currently uses `gpt-5-mini`. See the [OpenAI Chat Completions API reference](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create) for request-field details.
