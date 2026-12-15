# Deployment Guide

Preserve the Azure DevOps pipeline agents, IIS site, application pool, and deployment path. Vite builds to `dist`; the deployment artifact must contain `index.html` and `public/web.config`. Configure environment variables at build time. The IIS rewrite rule supports direct SPA route navigation while not rewriting existing files.
