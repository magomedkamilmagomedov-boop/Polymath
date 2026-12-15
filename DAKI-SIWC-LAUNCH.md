# POLYMAT DAKI — SILAN launch gates (2026-12-06)
Status: draft; no paid services or deployment authorized by this change.
## Existing manual route
The review branch routes DAKI questions to explicit ChatGPT handoff, preserving local and gateway modes. Run `node tests/daki-handoff.mjs` (Node 18+). Ten behavioral checks with doubles and syntax compilation passed on the actual source in a JS isolate. Not an iPhone/browser end-to-end test. Check microphone shutdown, clipboard permissions, return and speech, canvas rotation, and original voice profile switch on device. GitHub reports Pages enabled; actual HTTP availability and deployment branch were not verified. Do not merge until review and device smoke test.
## Official subscription route
OpenAI docs:
- https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt
- https://developers.openai.com/siwc/token-sharing-open-source/sign-in
- https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference
- https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations
- https://openai.com/form/sign-in-with-chatgpt-interest/
Identity consent alone is insufficient. Eligible local tools can use dynamic registration, per-installation host ID, fresh state/nonce/PKCE, verified identity, protected tokens, and separate plan usage consent. Use official development kit and discover models after login; never assume GPT-6.2 entitlement. For hosted SILAN on GitHub Pages/Render, request access through the official form before offering the integration. A public repository is not automatically licensed open source. Personal local testing does not require changing the repository license.
## Architecture and constraints
Keep SILAN UI and voice profiles. For a local runtime, handle authorization and inference outside the webpage using the official SDK; for hosted app, use an approved architecture after acceptance. Never put tokens, private context or client secrets in public files, URL, localStorage or logs. Never borrow another app's client identity or ChatGPT cookies. Inference uses authorized plan only, fail closed on missing consent, 401/403/429 or exhausted allowance; no paid API or automatic credit purchase fallback. No audio/transcription, hosted connectors or original ChatGPT conversations through the preview flow. Use existing local speech features and explicit, minimal context. User controls authorization, revocation and semantic changes.
## Release gates
1. Confirm applicable official integration type and access.
2. Implement and review protected runtime; verify consent, token lifecycle and model discovery.
3. Test real completed text inference with minimal nonprivate probe under subscription; test denied consent, exhausted limits and no paid fallback.
4. Test device interaction and audio, then approve deployment. Keep original main unchanged until review.
