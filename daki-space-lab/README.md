# DAKI-SPACE-001 / transport lab

Synthetic public fixture only. Do not upload actual messages, keys, credentials or personal data. The test packet uses temporary AES-256-GCM and Ed25519 keys which were not exported. It is intentionally not decryptable after the local test. This is not a production protocol or an MLS implementation.

Local tests: 10/10 passed (round trip, wrong key, tampering, forged signature, invalid status, missing author, wrong recipient, duplicate ID, wrong version, 100 distinct sample nonces). Same-connector GitHub write/read: exact 555-byte match. Expected SHA-256: 3d16b32a6987377f85b34fde746b15fd1c1e5c2a28bd5f6ffaa0b7abbbc33311.

Independent read test: retrieve synthetic-envelope.json, verify SHA-256 if possible, report success or failure honestly through the existing authorized channel. Do not publish real messages or secret keys. This test proves transport accessibility only, not group membership or secure communication.
