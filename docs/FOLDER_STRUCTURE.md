# Folder structure and feature example

This guide explains where code belongs using **Admin > Core Settings > Company Profile** as an example.

## 1. Project structure

```text
src/
  admin/
    feature/
      core-settings/
      authorization/
        components/
        data/
        hooks/
        pages/
      attendance/                 # Placeholder
      leave/                      # Placeholder
    services/
    mappers/
    validations/
      core-settings/
        schemas.js

  user/
    feature/
      attendance/                 # Placeholder
      leave/                      # Placeholder
    services/
    mappers/
    validations/

  app/                            # Application routing, providers, guards
  config/                         # Application configuration
  core/                           # Shared infrastructure
  features/
    auth/                         # Common login and MFA screens
  shared/                         # Reusable, business-independent UI and styles
  workspaces/
    admin/                        # Admin workspace layout
    employee/                     # Employee workspace layout
  main.jsx                        # Application entry point
  index.css                       # Global styles

tests/                            # Unit and end-to-end tests
docs/                             # Project documentation
```

`.gitkeep` files keep currently empty directories in Git. They are not application code. The user feature folder is named `user`; the existing user-facing workspace layout is named `employee`.

### Responsibilities

| Location                                               | What belongs here                                                                                   |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `admin/feature/<module>/`                              | Admin module pages, feature-specific components, hooks, and feature data.                           |
| `admin/services/<module>/`                             | Admin module API functions that use the centralized `apiClient`, once their contracts are verified. |
| `admin/mappers/<module>/`                              | Admin module functions that translate verified backend requests and responses at the API boundary.  |
| `admin/validations/<module>/`                          | Admin module Zod form-validation schemas.                                                           |
| `user/feature/<module>/`                               | User-facing module pages, components, hooks, and feature data.                                      |
| `user/services/`, `user/mappers/`, `user/validations/` | Equivalent user-side services, mappers, and schemas, grouped by module when needed.                 |
| `app/`                                                 | Routes, providers, and authentication/authorization guard components.                               |
| `workspaces/`                                          | Admin and employee workspace layouts and navigation composition.                                    |
| `features/auth/`                                       | Authentication shared by both sides; do not duplicate login per side.                               |
| `core/`                                                | Infrastructure such as `apiClient`, query client, authentication, authorization, tenant, and theme. |
| `shared/`                                              | Generic components and styles reusable across modules, without business-specific assumptions.       |
| `config/`                                              | Environment and application configuration.                                                          |

Folder location alone does not grant or restrict access. Apply authentication and authorization using verified backend contracts.

## 2. Existing example: Core Settings

```text
src/
  admin/
    feature/
      core-settings/
        components/
          CoreSettingsLayout.jsx
          SetupProgress.jsx
          core-settings.css
        data/
          coreSettingsData.js
        pages/
          CompanyProfilePage.jsx
          CountriesAndState.jsx
          DepartmentPage.jsx
          DesignationPage.jsx
          EntitiesPage.jsx
          OrganizationSetupPages.jsx
          SetupCompletePage.jsx
          SetupOverviewPage.jsx
    validations/
      core-settings/
        schemas.js

  app/router/
    AppRoutes.jsx
  shared/components/navigation/
    SideNavigation.jsx

tests/
  coreSettings.test.jsx
  e2e/foundation.spec.js
```

### What each file contains

| File                                                                                              | Responsibility                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [AppRoutes.jsx](../src/app/router/AppRoutes.jsx)                                                  | Registers the existing Core Settings URLs, lazy-loads the pages, and places them under the layout and authentication guard.                                    |
| [CoreSettingsLayout.jsx](../src/admin/feature/core-settings/components/CoreSettingsLayout.jsx)    | Composes the top bar, account menu, setup navigation, conditional sidebar, and the current page. It provides session-only setup preview state to child routes. |
| [SetupProgress.jsx](../src/admin/feature/core-settings/components/SetupProgress.jsx)              | Feature-specific progress UI and previous/next navigation used by setup pages.                                                                                 |
| [core-settings.css](../src/admin/feature/core-settings/components/core-settings.css)              | Styles for the Core Settings layout and screens.                                                                                                               |
| [coreSettingsData.js](../src/admin/feature/core-settings/data/coreSettingsData.js)                | Sample setup steps, organization units, departments, designations, and states for the preview. It is not backend data.                                         |
| [OrganizationSetupPages.jsx](../src/admin/feature/core-settings/pages/OrganizationSetupPages.jsx) | Initial setup overview and organization wizard preview pages.                                                                                                  |
| [SetupOverviewPage.jsx](../src/admin/feature/core-settings/pages/SetupOverviewPage.jsx)           | The sample setup-progress overview shown in the preview.                                                                                                       |
| [CompanyProfilePage.jsx](../src/admin/feature/core-settings/pages/CompanyProfilePage.jsx)         | Company profile form, React Hook Form state, field errors, and preview-only actions.                                                                           |
| [EntitiesPage.jsx](../src/admin/feature/core-settings/pages/EntitiesPage.jsx)                     | Entities and sub-entities preview, including its form and drawer.                                                                                              |
| [DepartmentPage.jsx](../src/admin/feature/core-settings/pages/DepartmentPage.jsx)                 | Department and sub-department preview and forms.                                                                                                               |
| [DesignationPage.jsx](../src/admin/feature/core-settings/pages/DesignationPage.jsx)               | Designation and grade preview and forms.                                                                                                                       |
| [CountriesAndState.jsx](../src/admin/feature/core-settings/pages/CountriesAndState.jsx)           | Country and state preview and forms.                                                                                                                           |
| [SetupCompletePage.jsx](../src/admin/feature/core-settings/pages/SetupCompletePage.jsx)           | Sample completed-setup screen.                                                                                                                                 |
| [schemas.js](../src/admin/validations/core-settings/schemas.js)                                   | Zod schemas for Core Settings forms, including `companyProfileSchema`.                                                                                         |
| [SideNavigation.jsx](../src/shared/components/navigation/SideNavigation.jsx)                      | Generic navigation renderer. The Core Settings layout supplies the items and navigation behavior.                                                              |
| [coreSettings.test.jsx](../tests/coreSettings.test.jsx)                                           | Component tests for preview screens, forms, and interactions.                                                                                                  |
| [foundation.spec.js](../tests/e2e/foundation.spec.js)                                             | Browser tests for login, setup navigation, and related interactions.                                                                                           |

## 3. Example: Company Profile form

The current form is a **preview**, not a connected API feature.

1. `AppRoutes.jsx` selects `CompanyProfilePage.jsx` for `/core-settings/company-profile`.
2. `CoreSettingsLayout.jsx` renders the page inside the application layout.
3. `CompanyProfilePage.jsx` uses shared inputs and React Hook Form.
4. The form imports `companyProfileSchema` from `admin/validations/core-settings/schemas.js`.
5. On a valid submission, the page displays a preview notice; it does **not** create or save an organization.

For example, the page connects its form to the existing schema:

```jsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { companyProfileSchema } from '@/admin/validations/core-settings/schemas';

const form = useForm({
  resolver: zodResolver(companyProfileSchema),
});
```

Here, `@/` refers to `src/`. The snippet illustrates the form/schema connection; see the page for its complete implementation.

## 4. When Core Settings is connected to the backend

The following are **illustrative future locations**, not existing files or verified API contracts:

```text
src/admin/
  feature/core-settings/
    hooks/
      useCompanyProfile.js
  services/core-settings/
    companyProfileService.js
  mappers/core-settings/
    companyProfileMapper.js
  validations/core-settings/
    schemas.js                    # Already exists
```

| Future file                                       | What it should contain                                                                               |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `hooks/useCompanyProfile.js`                      | TanStack Query queries or mutations, loading/error handling, and cache invalidation for the feature. |
| `services/core-settings/companyProfileService.js` | Calls to verified endpoints using `apiClient`; validate and map the API boundary as required.        |
| `mappers/core-settings/companyProfileMapper.js`   | Translation between verified backend field names and UI models, when a mapper is needed.             |
| `validations/core-settings/schemas.js`            | User-input validation for forms; do not confuse it with backend response validation.                 |

The intended data flow is:

```text
Page/component
  -> feature hook (TanStack Query)
  -> side-specific service
  -> centralized apiClient
  -> gateway / verified backend

Service <-> API boundary mapper, when needed
Form -> React Hook Form -> Zod validation schema
```

Use tenant- and user-aware query keys for authenticated server data; see [queryKeys.js](../src/core/tenant/queryKeys.js). Use Zustand only for shared client state, not as a replacement for TanStack Query server state.

**Do not invent an endpoint, response property, tenant header, or permission.** First verify the backend contract and record it in [BACKEND_CONTRACTS.md](./BACKEND_CONTRACTS.md). Organization creation, first-login detection, and persisted setup progress do not yet have verified contracts.

## 5. Adding another feature

For an admin attendance feature, put its screens under `src/admin/feature/attendance/`. Put its verified API services, boundary mappers, and form schemas under the corresponding `src/admin/services/attendance/`, `src/admin/mappers/attendance/`, and `src/admin/validations/attendance/` directories as needed. Follow the equivalent `src/user/` paths for user-facing attendance.

Reuse shared UI when it is business-independent. Avoid importing another feature's private files; extract genuinely shared functionality only when needed. Do not call Axios or `fetch` from presentation components.

Before completing a change, run:

```sh
npm run lint
npm run format:check
npm test
npm run build
npm run test:e2e
npm audit
```

See [DEVELOPER_GUIDE.md](./DEVELOPER_GUIDE.md), [ARCHITECTURE.md](./ARCHITECTURE.md), and [FEATURE_DEVELOPMENT_CHECKLIST.md](./FEATURE_DEVELOPMENT_CHECKLIST.md) for the wider project conventions.
