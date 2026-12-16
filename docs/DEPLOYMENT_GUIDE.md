# Deployment Guide

Preserve the Azure DevOps pipeline agents, IIS site, application pool, and deployment path. Vite builds to `dist`; the deployment artifact must contain `index.html` and `public/web.config`. Configure environment variables at build time. The IIS rewrite rule supports direct SPA route navigation while not rewriting existing files.

The dev pipeline enables username/password sign-in with `VITE_LOGIN_ENABLED=true` and builds against `https://aiapi.radianthr.in/api`. Changes to these variables require a new build and deployment; setting them on IIS after the build does not update the application. Enable sign-in in other environments only after verifying their HTTPS login endpoint and configuration.
