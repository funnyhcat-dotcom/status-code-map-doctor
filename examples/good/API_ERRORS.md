# API Status Code and Error Map

All responses use `application/json` content-type and include `x-request-id` request id / trace id for support.

| HTTP status code | Error code | Meaning | Retry |
|---|---|---|---|
| 200 | OK | Success response | No retry needed |
| 201 | CREATED | Resource created | No retry needed |
| 204 | NO_CONTENT | Deleted or empty success | No retry needed |
| 400 | ERR_INVALID_REQUEST | Validation or field error in request body schema | Fix request |
| 401 | ERR_AUTHENTICATION | Missing token, invalid token, or unauthorized authentication | Refresh credentials |
| 403 | ERR_AUTHORIZATION | Forbidden permission or missing scope | Do not retry until scope changes |
| 404 | ERR_NOT_FOUND | Resource was not found | Do not retry |
| 409 | ERR_CONFLICT | Conflict with current state | Retry if idempotent after resolving conflict |
| 422 | ERR_VALIDATION | Field error and validation details | Fix field error |
| 429 | ERR_RATE_LIMIT | Too many requests / rate limit | Retry after `Retry-After` header with exponential backoff |
| 500 | ERR_INTERNAL | Server error | Retry with backoff if idempotent |

## Example error response body

```json
{
  "code": "ERR_VALIDATION",
  "message": "Invalid request",
  "developer_message": "email is required",
  "request_id": "req_123",
  "status": 422,
  "headers": { "content-type": "application/json" }
}
```

## Troubleshooting

For common errors, debug with the request id and contact support. User-facing messages may be localized; developer message and error code remain stable.
