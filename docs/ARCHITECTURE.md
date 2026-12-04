# ArevChat architecture

## Current state

The working client remains in its existing root and legacy files. This change only adds documentation and empty module boundaries; it does not split, import, or execute code from `src/`, `api/`, `database/`, `protocol/`, `realtime/`, `storage/`, `security/`, or `config/`.

## Intended boundaries

- `src/`: client-side domain modules.
- `api/`: server-side API contracts and handlers.
- `database/`: schema design and future migrations.
- `protocol/`: versioned message and event formats.
- `realtime/`: presence, delivery, and synchronization specifications.
- `storage/`: attachments, cache, and backups.
- `security/`: threat model, key management, privacy, and audit notes.
- `config/`: environment and feature-flag documentation.
- `tests/`: unit, integration, security, and end-to-end tests.

## Migration rule

Move or extract executable code only in a separate, explicitly approved change. Before each extraction, record original file hashes, define behavior-preserving tests, make the smallest possible edit, and compare the result. The existing `index.html`, existing admin panel file, existing JavaScript/CSS, and Supabase files are outside the scope of this structure-only change.
