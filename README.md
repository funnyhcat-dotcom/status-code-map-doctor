# status-code-map-doctor

[![CI](https://github.com/funnyhcat-dotcom/status-code-map-doctor/actions/workflows/ci.yml/badge.svg)](https://github.com/funnyhcat-dotcom/status-code-map-doctor/actions/workflows/ci.yml)
[![runtime](https://img.shields.io/badge/runtime-node%2018%2B-brightgreen)](https://nodejs.org/)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

`status-code-map-doctor` is a zero-dependency CLI that audits API documentation for HTTP status and error-code coverage.

It checks for:

- documented success, client-error, and server-error status codes
- stable machine-readable error codes
- 401 authentication responses
- 403 authorization responses
- 429 rate-limit responses and `Retry-After`
- retryability / backoff / idempotency guidance
- request ID / trace ID support guidance
- example JSON error response bodies
- troubleshooting / support guidance
- validation/field error docs in strict mode
- schema, content-type, and header details in strict mode

## Quick start

```bash
npx status-code-map-doctor . --profile strict --fail-on-warning
```

Or from source:

```bash
npm install
npm run check
node bin/status-code-map-doctor.js examples/good --profile strict
```

## CLI

```text
status-code-map-doctor <repo-dir> [options]

Options:
  --profile <basic|strict>       Audit profile (default: basic)
  --format <text|json|markdown>  Output format (default: text)
  --fail-on-error                Exit non-zero when errors are found
  --fail-on-warning              Exit non-zero on warnings or errors
```

## Why people use it

APIs are easier to integrate when errors are predictable. This tool catches missing status-code and error-code documentation before users hit unclear failures.

## Exit codes

- `0`: audit completed and passed selected failure mode
- `1`: audit completed but failed `--fail-on-error` or `--fail-on-warning`
- `2`: invalid CLI usage or unreadable directory
