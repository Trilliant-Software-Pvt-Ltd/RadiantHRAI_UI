# API Integration

Use `src/core/api/apiClient.js`. It supplies gateway base URL, bearer token context, tenant header, correlation ID, timeout, and normalized errors.

Feature API functions should own endpoint and payload details. Keep backend names behind mappers. Use TanStack Query hooks for queries and mutations. Do not call Axios from components.

Relative API requests are restricted to the configured gateway origin. Absolute external URLs must use a separately approved transport and must not receive RadiantHRAI credentials.
