# Phase 1 regression baseline

Run `npm run test:check` on Node.js 22+ (no dependency installation required).

Coverage in this initial baseline:
- Local draft evidence selection and source attribution
- Unique resume versions and target metadata
- Browser-local persistence and malformed JSON recovery
- Application status updates without duplicated IDs
- Static asset serving, status, missing routes and no-key AI response

The suite deliberately uses Node's built-in test runner and a lightweight DOM
stub, preserving the dependency-free application before the architecture migration.

## Still required

- Real-browser tests for editing, dialogs, download and print workflows
- Mocked AI-provider tests for valid, invalid, quota and timeout responses
- Real-user authorization, quotas and cross-account isolation after auth exists
- Cross-device synchronization tests after storage migration

No external AI calls or production credentials are used in the regression suite.
Do not expose the current AI endpoint publicly with a paid API key without authentication.
