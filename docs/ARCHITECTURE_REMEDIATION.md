# Architecture Remediation Tracking

| ID    | Severity | Status                      | Implementation or remaining limitation                                                                                                                                                                                                            |
| ----- | -------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CR-01 | Critical | RESOLVED                    | The Axios interceptor validates effective origins and rejects external absolute, protocol-relative, unsupported-protocol, and lookalike destinations. Tenant header injection was removed. Live gateway redirect behavior remains to be verified. |
| CR-02 | Critical | PARTIALLY RESOLVED          | Secure denied initialization is implemented. Password, SSO, MFA, and backend session restoration remain blocked by contracts.                                                                                                                     |
| HP-01 | High     | RESOLVED                    | Pipelines now inject the centralized gateway variable `VITE_API_BASE_URL`. Module-specific variables were removed.                                                                                                                                |
| HP-02 | High     | PARTIALLY RESOLVED          | Tenant/user/session generation query scoping and session cleanup infrastructure exist. Query cancellation and cache clearing require the registered QueryClient lifecycle and verified tenant/user fields.                                        |
| HP-03 | High     | PARTIALLY RESOLVED          | Business 401 transitions authenticated users to session-expired; public and intentional cancellation handling remains contract-dependent.                                                                                                         |
| HP-04 | High     | RESOLVED                    | The unverified `X-Tenant-ID` header is no longer injected. A verified tenant mechanism remains pending.                                                                                                                                           |
| HP-05 | High     | PARTIALLY RESOLVED          | `/mfa` and `/mfa/enroll` are challenge-state guarded; challenge API behavior is blocked by backend contracts.                                                                                                                                     |
| HP-06 | High     | PARTIALLY RESOLVED          | Permission guard exists and denies missing permissions. Backend screen/action identifiers remain unavailable.                                                                                                                                     |
| HP-07 | High     | PARTIALLY RESOLVED          | IIS report-only CSP and asset/index cache rules are configured. Enforcement and IIS behavior require deployment verification.                                                                                                                     |
| MP-01 | Medium   | NOT APPLICABLE              | The route registry remains as a documented controlled registry candidate, but no dynamic route loading is implemented.                                                                                                                            |
| MP-02 | Medium   | RESOLVED                    | Missing required public configuration blocks normal startup and prevents backend requests.                                                                                                                                                        |
| MP-03 | Medium   | RESOLVED                    | Error boundary logging now uses an allow-listed sanitized diagnostic adapter.                                                                                                                                                                     |
| MP-04 | Medium   | BLOCKED BY BACKEND CONTRACT | RadiantHRAI bearer/cookie storage strategy remains unverified.                                                                                                                                                                                    |
| MP-05 | Medium   | RESOLVED                    | Playwright web server now starts with an explicit host and port.                                                                                                                                                                                  |
| MP-06 | Medium   | RESOLVED                    | IIS excludes `/api` from SPA fallback. Reverse-proxy deployment behavior remains to be verified.                                                                                                                                                  |
| MP-07 | Medium   | RESOLVED                    | Contracts and implementation gaps are explicitly documented.                                                                                                                                                                                      |

*** Add File: D:\RadiantHRAI_UI_New\docs\FORM_GUIDE.md

# Form Guide

Use React Hook Form and Zod for forms.

```jsx
const form = useForm({
  resolver: zodResolver(featureSchema),
  defaultValues,
});
```

Shared controls should be registered by `register` or integrated by `Controller`:

- `TextInput`
- `Select`

Keep backend field names in API mappers and expose readable frontend names to forms.

Map normalized `fieldErrors` into RHF errors after a mutation failure. Do not replace backend validation with client-only validation.
