# Architecture

The application is a domain-driven feature modular SPA. Routes compose workspaces; workspaces compose features; features use shared and core infrastructure.

Admin modules live under `src/admin/feature`, with admin-specific services, mappers, and validations under `src/admin`. User modules follow the same structure under `src/user`. Group side-specific services, mappers, and validations by module as needed. Authentication remains under `src/features/auth`, and workspace layouts remain under `src/workspaces`.

Feature hooks call their side's module services, which use the centralized API client. Mappers keep backend field names at the API boundary.

Core infrastructure must not import business features. Shared code must remain business-independent. Features must not import private files from another feature.
