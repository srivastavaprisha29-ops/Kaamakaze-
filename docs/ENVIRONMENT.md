# Environment configuration
Node 22. Set NODE_ENV to development, test, staging or production. Default: development.
PORT defaults to 3000; 0 selects an ephemeral port. HOST defaults to 127.0.0.1.
OPENAI_API_KEY is optional and must stay server-side. OPENAI_MODEL defaults to gpt-4.1-mini.
Use ignored .env.local for local development or injected environment variables.
Paid Kai is restricted to loopback binding until authentication exists. A reverse proxy can still expose a loopback server: do not publish Kai through one before authentication.
Request logs contain generated IDs, fixed route labels, status and duration, not request bodies, raw URLs or headers.
Environment labels do not provision staging or production infrastructure.
