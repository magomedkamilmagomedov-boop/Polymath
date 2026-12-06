# POLYMAT DAKI — iPhone-only launch (draft)
The desktop SIWC candidate remains separate. iPhone 14 Pro Max does not support Apple Intelligence. Standard iOS Sign in with ChatGPT requires app review; no direct OAuth or native app is claimed. Use the existing ChatGPT app through Apple Shortcuts if it exposes the Ask ChatGPT action; no API key or third-party AI action.
## One-time setup on the iPhone
1. Open Shortcuts, create a shortcut named exactly POLYMAT Daki.
2. Add the ChatGPT app's Ask ChatGPT action. Set the prompt to Shortcut Input, not a fixed string.
3. Add Copy to Clipboard; its input must be the ChatGPT action's result. Save. Test with a nonprivate sample first.
4. In SILAN's iPhone mode, prepare a question, tap 1 to copy the question and public cards, tap 2 to launch the shortcut without changing clipboard, return to the same Safari tab, tap 3 to paste, review and tap speak. The clipboard may be visible to other authorized apps; don't send private information in the initial test. The browser does not automatically read clipboard or claim that a reply is from ChatGPT. Model and plan access are determined by the installed app, not SILAN.
If the Ask ChatGPT action is absent or fails, use the existing manual ChatGPT conversation bridge; never configure paid API credentials. The shortcut is not installed or signed by this repository.
## Tests and release
node tests/daki-handoff.mjs; node tests/daki-iphone.mjs. Tests use simulated browser/clipboard; hardware, real shortcuts, website and subscription need a device smoke test before merge. Main and voice profiles unchanged.
Sources: https://support.apple.com/en-ie/guide/shortcuts/apd624386f42/10.0/ios/27 and https://developers.openai.com/siwc/native-mobile.
