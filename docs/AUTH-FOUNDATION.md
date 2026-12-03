# Authentication foundation

This is an isolated, in-memory session primitive, not a deployed authentication system. Only issue sessions after a verified identity flow is implemented. No public routes are enabled. Tokens are random 256-bit values; only hashes are retained in memory. Sessions expire after eight hours by default and support revocation. Secure, HttpOnly, SameSite=Strict cookies are the default.

Before deployment: implement verified identity, persistent session storage, CSRF and origin checks, rate limits, account isolation, TLS, database migrations, and integration tests. Restart invalidates all current in-memory sessions. No cloud provider is selected yet.
