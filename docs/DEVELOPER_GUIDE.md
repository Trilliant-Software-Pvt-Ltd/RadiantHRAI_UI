# Developer Guide

Create admin and user modules under `src/admin/feature/<module>` and `src/user/feature/<module>` respectively. Place side-specific services, mappers, and validations under the corresponding `services`, `mappers`, and `validations` directories, grouped by module as needed. Keep pages, components, hooks, and feature-specific data with their module.

Add a controlled route in `AppRoutes.jsx` or a workspace route module. Use feature hooks for data access and React Router for shareable state.

Before coding, verify the endpoint in Swagger or backend source and record it in `BACKEND_CONTRACTS.md`.
