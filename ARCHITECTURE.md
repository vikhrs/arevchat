# ArevChat architecture

## Active entry point

- `index.html` contains the page markup and early browser setup.
- `css/runtime.css` contains the extracted base styles and the first override layer.
- `js/runtime/` contains the active application runtime, split into ordered files.

## Runtime loading order

The runtime files are intentionally loaded as regular browser scripts, in this order:

1. `00-foundation.js` — shared state, translations, storage and UI helpers.
2. `01-auth.js` — registration, login and account lifecycle.
3. `02-navigation-chat.js` — navigation, chat rendering and profiles.
4. `03-relay-security.js` — encrypted relay, synchronization and account status.
5. `04-media-profile.js` — media, viewer and profile utilities.
6. `05-theme-stories.js` — themes, privacy, stories and localization.
7. `06-notifications.js` — notifications, installation and connectivity.
8. `07-calls.js` — audio and video calls.
9. `08-scheduling-import.js` — scheduled messages and account import/export.
10. `09-messaging-controls.js` — message actions, blocking and reports.
11. `10-devices-ui.js` — interface decoration and device management.
12. `11-event-handlers.js` — event handlers and application startup.

### Why these are classic scripts

The existing application relies on shared top-level variables and functions. Keeping the files as regular scripts, loaded in this exact order, preserves that shared runtime scope. Do not add `type="module"`, `async`, or `defer`, and do not reorder these tags without first refactoring and testing the dependencies.

## Preserved legacy prototype

The existing files `js/app.js`, `js/config.js`, `js/crypto.js`, `js/db.js`, `css/style.css`, and `supabase/schema.sql` belong to a separate earlier Supabase Auth prototype. They are not loaded by the current `index.html` runtime and were left unchanged during this refactor.

## Scope of this refactor

This change only extracts the existing runtime and styles into separate files and documents their loading order. It does not add features, redesign screens, replace the backend, or intentionally change application behavior.
