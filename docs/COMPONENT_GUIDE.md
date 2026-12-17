# Component Guide

Business-independent UI belongs in `src/shared/components`. Shared components must keep accessible semantics, keyboard behavior, disabled/loading states, and validation feedback. They must not call APIs or contain business rules.

## Foundations

- **Typography and layout:** `Typography`, `PageContainer`, `PageHeader`, `Card`
- **Actions:** `Button`, `AICopilotButton`, `ThemeToggle`
- **Fields:** `TextInput`, `Select`, `Textarea`, `SearchInput`, `Checkbox`, `RadioGroup`, `ToggleSwitch`
- **Status and feedback:** `StatusChip`, `AlertBanner`, `EmptyState`, `ErrorState`, `LoadingSpinner`
- **Content and navigation:** `DataTable`, `Tabs`, `AppTopBar`, `SideNavigation`
- **Dialogs:** `ConfirmationDialog`, `Drawer` (modal side panel with Escape, focus trapping, and focus restoration)

Icon slots accept React nodes. Keep the chosen icon implementation at the call site so shared components do not depend on a second UI or icon library.

## Design tokens

The Roboto type scale, colors, theme palettes, spacing, radii, and elevation values are centralized in `src/shared/styles/tokens.css`. Component styles are in `src/shared/styles/components.css`; both are loaded by `src/index.css`.

The default palette is `navy`. Optional themes use `data-color-theme="bright-blue|teal|emerald|indigo|violet|rose|sunset"` on the document root. `ThemeToggle` switches between light and dark mode. `AccountMenu` also offers system mode and palette selection. These non-sensitive preferences are stored in local storage; system mode follows changes to the system color preference.

The account menu's appearance page also provides locally saved contrast and reduced-motion preferences. Organization defaults and reset are unavailable until their backend contracts and permissions are verified; no settings are synchronized across devices.

For forms, use React Hook Form with Zod. Use `Controller` for controlled shared controls such as `RadioGroup`; pass field-level errors to the component's `error` prop. Do not embed backend field names in the shared layer.

Single-line text inputs, selects, search fields, and file inputs use the shared `--field-height` token (40px). Textareas and choice controls retain sizes appropriate to their content and interaction.

## Core Settings preview

The Core Settings feature routes cover organization setup, company profile, entities, departments, designations, countries and states, and setup completion. The shared `AppTopBar` remains visible while scrolling, including its organization menu. Company Profile, Entities, and Departments share the setup progress component. Add panels reuse `Drawer` and shared form controls; the entity panel is inset on desktop and fills the screen on mobile. Their example data and form interactions are local previews only; do not treat them as persisted business records or connect them to guessed API routes.
