# Architecture

The application is a domain-driven feature modular SPA. Routes compose workspaces; workspaces compose features; features use shared and core infrastructure.

Core infrastructure must not import business features. Shared code must remain business-independent. Features must not import private files from another feature.
