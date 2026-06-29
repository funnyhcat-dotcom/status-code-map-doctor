# Demo

```bash
node bin/status-code-map-doctor.js examples/good --profile strict
node bin/status-code-map-doctor.js examples/bad --fail-on-error
node bin/status-code-map-doctor.js examples/good --format markdown
```

Use it before publishing API docs to catch missing status codes, error codes, retry guidance, auth/rate-limit responses, and troubleshooting coverage.
