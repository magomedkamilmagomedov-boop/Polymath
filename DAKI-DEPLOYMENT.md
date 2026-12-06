# POLYMAT DAKI — safe launch candidate

Status: draft; no paid services authorized. Main remains unchanged.

## Existing architecture
SILAN is a static browser client. Local generation uses a module Worker and Qwen2.5 0.5B CPU/WASM. Neural voice downloads pinned external assets. ChatGPT handoff is manual, not an API integration. The repository has no gateway implementation or native mobile build manifest in the audited tree.

## Zero-cost first stage
Serve existing files via HTTPS static hosting (GitHub Pages if enabled and free for this repository). Do not publish private knowledge, tokens or personal records. Check all existing pages and relative assets before enabling hosting. Test on iPhone Safari: rotation, microphone permission, stop microphone, text fallback, local model load, voice switching, cancellation and memory export. External asset availability and device memory are not guaranteed.

## Gateway contract
GET /v1/polymat/status with Authorization: Bearer <separate gateway token> returns {schema: 'polymat-gateway-status/1', provider: 'ollama' or 'openai'}. POST /v1/polymat accepts question, card_ids, history, mode and returns {answer: string}. Keep provider secrets server-side. Require HTTPS, explicit origin allowlist, authentication, rate and size limits, no request-body logging, and bounded timeouts. Never enable paid OpenAI API without approval. Local Ollama requires an actual host and secure HTTPS access; do not expose its raw port publicly.

## Acceptance gates
1. Static source syntax and asset paths pass.
2. No sensitive data in public files or history.
3. Device smoke test passes, including microphone shutdown and voice fallback.
4. Gateway status and actual generation tested separately, with negative authentication and origin tests.
5. Human approval before merge or external deployment. No claim of ChatGPT account/session integration or full GPT capability via the local model.
