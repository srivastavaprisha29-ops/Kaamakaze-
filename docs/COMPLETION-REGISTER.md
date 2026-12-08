# Frozen roadmap status (2026-12-04)
Status is evidence-based, not a percentage. Phase 1 foundation: modular services and CI merged; full TS and production environment pending. Phase 2 profile/evidence: guest and account forms merged; dedicated account workflow validation pending. Phase 3 auth/sync: local-only account API, SQLite, drafts and manual sync merged; conflict resolution, automatic/offline sync, multi-tab safety, production hosting and security pending. Phases 4–6 resume/ATS/Kai: partial guest/local resume and Kai; advanced resume, explainable ATS and authenticated AI pending. Phases 7–14 discovery, matching, applications, communications, interview, skills, analytics, ML: application tracking partial; other requirements not verified. Phases 15–17 UI, security, release: partial foundation; production acceptance pending.
## Intervention register
Production hosting and persistent database choice, HTTPS origin, secrets configuration and operating budget must be decided before public deployment. No secrets in chat. Local automated work can continue. Existing browser CI did not exercise account mode. New authenticated test is pending CI. No verified production release. 10–20 day target cannot be certified without scope-level acceptance and deployment decisions.
2026-12-05: PR31 authenticated end-to-end browser and regression CI passed; merged. Explicit whole-workspace conflict comparison and resolution added on follow-up branch; CI pending. Automatic sync and multi-tab atomicity remain outstanding.

PR32 regression and browser CI passed and merged. Opt-in saved-draft autosync and cross-tab stale-draft checks added; CI pending. Automatic sync pauses on errors rather than blindly retrying ambiguous writes. Atomic multi-tab writes and dedicated browser conflict/auto-sync acceptance remain pending.

PR33 CI passed and merged. Follow-up adds dedicated automatic sync and remote conflict browser acceptance and preserves unsaved form text on external tab changes. Atomic cross-tab locking and offline edits remain incomplete; new acceptance CI pending.

PR34 regression and authenticated autosync/conflict browser acceptance passed and merged. Phase 3 core local workflows verified; atomic multi-tab locking, offline editing and production remain open. Phase 5 initial lexical ATS diagnostic integrated into account resume editor with unit and browser assertions pending CI. Not an employer ATS predictor. Advanced templates/PDF and richer matching remain open.

PR35 lexical ATS unit and authenticated browser CI passed and merged. Resume review suite adds line-level version comparison, formatting heuristics and unmatched numeric token review in account editor; CI pending. Templates, PDF export, semantic matching and factual verification remain open.

PR36 review suite CI passed and merged. Document parser, two single-column templates, preview and browser print/save-as-PDF added on follow-up branch; CI pending. No direct PDF binary generator, pagination or extraction validation yet. Structured editing remains outstanding.

Structured section editor added on branch dependent on PR37: edit header and recognized sections, add/remove/reorder, apply to working text without overwriting saved version. Unit/browser assertions pending. Direct PDF generation and extraction validation remain outstanding.

PR37 and PR38 both passed regression and browser CI and merged. Added Chromium print-to-PDF acceptance with Poppler extraction, exclusion of application UI, and multipage first/last content checks. Pending CI. Browser print remains the export mechanism; direct download is not implemented.

PR41 authenticated Kai CI passed and merged; live provider verification remains outstanding. Opportunity workspace adds manual source URL import, validated records, lexical profile/evidence matching, resume target and application planning integration. CI pending; automated authorized feeds not implemented. PR40 remains blocked by merge conflict.

PR42 regression/browser CI passed and merged. PR40 reconciled against latest main with both parent histories preserved and weighted UI browser assertion added. Combined CI pending.

PR40 merged after combined CI passed. PR43 original CI passed; reconciled with main, combined CI pending.

Interview practice and descriptive career analytics implemented on PR43 branch base. Saved answers validated and included in account sync; heuristic prompts only, no technical grading. CI and dedicated browser acceptance pending.

PR43 and PR44 both regression/browser CI passed and merged. Dedicated interview acceptance now checks question generation, saved answer, analytics, remote persistence, logout clearing and relogin recovery. Analytics hardened against arbitrary imported status keys. New CI pending.

PR45 dedicated career acceptance passed and merged. Greenhouse public job-board adapter added with operator-configured allowlist, authenticated discovery route, bounded response, no redirects, cache, browser ranking and review-before-save. No live boards configured or verified; mocked adapter tests pending. Configure KAAMAKAZE_GREENHOUSE_BOARDS as JSON mapping permitted board tokens to employer names after reviewing source terms. No scraping or automatic applications.

PR46 CI passed and merged. Phase14 initial experimental alias-expanded matching and deterministic ranking evaluation harness added. Run node benchmarks/matching.mjs; synthetic smoke cases deliberately include aliases and cannot establish real-world superiority. No learned model, independent dataset or semantic embedding claim. CI pending; live employer feeds still unverified.

Production staging foundation: explicit HTTPS proxy configuration, absolute database path, secure cookies, disabled public registration and paid Kai, nonroot Docker image, liveness endpoint and shutdown handling. No deployment or container build verified. Provisioning, durable global quotas, encrypted volume and restore drill outstanding.

PR48 original CI passed; responsive account workspace reconciled with production foundation, combined CI pending.

PR51 and PR52 passed reported CI and merged. Persistent opportunity-linked communication versions and learning checklist added to account workspace schema, sync and backup; deterministic generation only. New CI and dedicated browser acceptance pending.

Experimental corpus-fitted TF-IDF cosine baseline added with deterministic tests and synthetic ranking comparison. Not semantic embeddings, not independently validated, not enabled in user-facing matching. Real labeled evaluation and semantic model remain outstanding.

PR53–56 reported regression/browser/container CI passed and merged. Dedicated cross-feature career persistence browser test added; pending CI. Release blockers: production hosting/HTTPS/volume/restore drill; approved AI cost bounds and live provider test; live authorized feed; privacy retention and self-service deletion; independent ML evaluation; full roadmap acceptance. No verified public deployment.

PR57–61 reported all CI passed and merged. Resume submission preflight added as advisory checklist; CI pending. Live deployment and AI provider acceptance remain outstanding.
