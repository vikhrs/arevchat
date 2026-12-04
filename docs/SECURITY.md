# Security principles

- Treat private messages, attachments, authentication tokens, and cryptographic keys as sensitive data.
- Enforce authorization on trusted server-side boundaries; hiding UI controls is not authorization.
- Do not silently export, mirror, or forward private conversations to administrators, analytics, or third parties.
- Disclose exceptional administrative access clearly and minimize its scope.
- Do not describe encryption as end-to-end unless the server cannot obtain plaintext and key lifecycle assumptions have been tested.
- Keep secrets out of source control and rotate any credential that may have been exposed.
- Use synthetic data in tests and sanitized data in audit records.

This document is a planning baseline, not a security certification of the current application.
