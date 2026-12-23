# Component Guide

Business-independent UI belongs in `src/shared/components`. Shared components must keep accessible semantics, keyboard behavior, disabled/loading states, and validation feedback. They must not call APIs or contain business rules.

## Foundations

- **Typography and layout:** `Typography`, `PageContainer`, `PageHeader`, `Card`
- **Actions:** `Button`, `AICopilotButton`, `ThemeToggle`
- **Fields:** `TextInput`, `FileUpload`, `Select`, `SearchableSelect`, `MultiSelect`, `Textarea`, `SearchInput`, `Checkbox`, `RadioGroup`, `ToggleSwitch`
- **Status and feedback:** `StatusChip`, `AlertBanner`, `EmptyState`, `ErrorState`, `LoadingSpinner`, `ToastProvider`, `useToast`
- **Content and navigation:** `DataTable`, `Tabs`, `AppTopBar`, `SideNavigation`
- **Dialogs:** `ConfirmationDialog`, `Drawer` (modal side panel with Escape, focus trapping, and focus restoration)

Icon slots accept React nodes. Keep the chosen icon implementation at the call site so shared components do not depend on a second UI or icon library.

Use `useToast().showToast({ type, title, description, action })` for action results and background jobs. Types are `success`, `information`, `error`, `warning`, `loading`, and `ai`; an action has `label` and `onClick`. Keep field errors inline, preserve persistent page-level notices, and avoid duplicating a success screen. Preview-only results must say they are temporary. Success and information dismiss after five seconds, or eight seconds with an action; other types remain until dismissed or updated. `updateToast(id, changes)` can replace a loading toast, and `dismissToast(id)` removes it.

## Design tokens

The Roboto type scale, colors, theme palettes, spacing, radii, and elevation values are centralized in `src/shared/styles/tokens.css`. Component styles are in `src/shared/styles/components.css`; both are loaded by `src/index.css`.

The default palette is `navy`. Optional themes use `data-color-theme="bright-blue|teal|emerald|indigo|violet|rose|sunset"` on the document root. `ThemeToggle` switches between light and dark mode. `AccountMenu` also offers system mode and palette selection. These non-sensitive preferences are stored in local storage; system mode follows changes to the system color preference.

The account menu's appearance page also provides locally saved contrast and reduced-motion preferences. Light and dark mode changes smoothly transition colors; the system reduced-motion preference and the appearance setting disable that motion. Organization defaults and reset are unavailable until their backend contracts and permissions are verified; no settings are synchronized across devices.

## Motion

Shared motion durations, easing, and variants live in `src/shared/components/animations`. Use `PresenceSurface` inside `AnimatePresence` for app-controlled surfaces that need an exit; it makes exiting content inert and non-interactive. Drawers, dialogs, and menus use the one-second overlay duration in both directions. `PageTransition` animates route changes without delaying navigation or retaining the previous screen. Both the system reduced-motion preference and the appearance setting disable motion, including when either changes at runtime. Date-picker popups remain browser-controlled.

For forms, use React Hook Form with Zod. Use `Controller` for controlled shared controls such as `RadioGroup`; pass field-level errors to the component's `error` prop. Do not embed backend field names in the shared layer.

Use `Select` for searchable single-value fields and `MultiSelect` from `forms/AdvancedSelect` for multiple values. Both are controlled; use `Controller` with React Hook Form and pass its `field` props. They take `options` with `{ value, label, disabled? }` and call `onChange` with the selected value or array of values. `MultiSelect` shows up to `maxVisible` tags (default 3); select-all and clear-all leave disabled selections unchanged. `Select` filters labels locally unless `onSearchChange` is supplied, in which case the caller owns filtering and can provide `loading`, `loadingMessage`, and `noResultsMessage`. Supply `selectedOption` when remote results may omit the selected value; options may also include a `description`. Fetching and validation remain the caller's responsibility.

`FileUpload` is a controlled single-file field: use `Controller` and pass its `field` props, with
`null` as the initial value. Set `label`, `accept`, `uploadHint`, `description`, and `error` as
needed. It calls `onChange` with a `File` or `null` and supports selection, drag-and-drop, preview,
replacement and removal. The form schema must validate file type, size and other requirements;
`accept` alone does not validate dropped files.

Single-line text inputs, selects, search fields, and file inputs use the shared `--field-height` token (40px). Textareas and choice controls retain sizes appropriate to their content and interaction.
Use `SearchInput` for search fields; its focus indicator surrounds the entire control.

## Core Settings preview

The Core Settings feature routes cover organization setup, company profile, entities, departments, designations, countries and states, and setup completion. The shared `AppTopBar` remains visible while scrolling, including its organization menu. Company Profile, Entities, and Departments share the setup progress component. Add panels reuse `Drawer` and shared form controls; the entity panel is inset on desktop and fills the screen on mobile. Their example data and form interactions are local previews only; do not treat them as persisted business records or connect them to guessed API routes.
