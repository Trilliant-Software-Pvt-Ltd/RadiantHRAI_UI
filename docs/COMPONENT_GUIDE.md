# Component Guide

Business-independent UI belongs in `src/shared/components`. Shared components must keep accessible semantics, keyboard behavior, disabled/loading states, and validation feedback. They must not call APIs or contain business rules.

## Foundations

- **Typography and layout:** `Typography`, `PageContainer`, `PageHeader`, `Card`, `StickySidebar`
- **Actions:** `Button`, `AICopilotButton`, `ThemeToggle`
- **Fields:** `TextInput`, `FileUpload`, `Select`, `SearchableSelect`, `MultiSelect`, `Textarea`, `SearchInput`, `SearchField`, `Checkbox`, `RadioGroup`, `ToggleSwitch`
- **Status and feedback:** `StatusChip`, `AlertBanner`, `EmptyState`, `ErrorState`, `LoadingSpinner`, `ToastProvider`, `useToast`
- **Content and navigation:** `DataTable`, `Tabs`, `AppTopBar`, `SideNavigation`
- **Dialogs:** `ConfirmationDialog`, `Drawer` (modal side panel with Escape, focus trapping, and focus restoration)

Icon slots accept React nodes. Keep the chosen icon implementation at the call site so shared components do not depend on a second UI or icon library.

Apply `action-icon--edit` or `action-icon--delete` to action SVGs (including Iconify's `Icon`).
These shared classes keep edit icons blue and delete icons red across screens and color palettes,
with light/dark mode variants and muted disabled states. `PencilIcon` includes the edit class.
State-list edit and delete icons share the catalog action control's 16px size.
Use text-variant buttons for icon-only delete actions; filled destructive confirmation buttons
retain their contrasting text and icon colors.

Use `useToast().showToast({ type, title, description, action })` for action results and background jobs. Types are `success`, `information`, `error`, `warning`, `loading`, and `ai`; an action has `label` and `onClick`. Keep field errors inline, preserve persistent page-level notices, and avoid duplicating a success screen. Preview-only results must say they are temporary. Success and information dismiss after five seconds, or eight seconds with an action; other types remain until dismissed or updated. `updateToast(id, changes)` can replace a loading toast, and `dismissToast(id)` removes it.

## Design tokens

The Roboto type scale, colors, theme palettes, spacing, radii, and elevation values are centralized in `src/shared/styles/tokens.css`. Component styles are in `src/shared/styles/components.css`; both are loaded by `src/index.css`.

The default palette is `navy`. Optional themes use `data-color-theme="bright-blue|teal|emerald|indigo|violet|rose|sunset"` on the document root. `ThemeToggle` switches between light and dark mode. `AccountMenu` also offers system mode and palette selection. These non-sensitive preferences are stored in local storage; system mode follows changes to the system color preference.

The account menu's appearance page also provides locally saved contrast and reduced-motion preferences. Light and dark mode changes smoothly transition colors; the system reduced-motion preference and the appearance setting disable that motion. Organization defaults and reset are unavailable until their backend contracts and permissions are verified; no settings are synchronized across devices.

## Motion

Shared motion durations, easing, and variants live in `src/shared/components/animations`. Use `PresenceSurface` inside `AnimatePresence` for app-controlled surfaces that need an exit; it makes exiting content inert and non-interactive. Drawers, dialogs, and menus use the one-second overlay duration in both directions. `PageTransition` animates route changes without delaying navigation or retaining the previous screen. Both the system reduced-motion preference and the appearance setting disable motion, including when either changes at runtime. Native date inputs remain browser-controlled.

For forms, use React Hook Form with Zod. Use `Controller` for controlled shared controls such as `RadioGroup`; pass field-level errors to the component's `error` prop. Do not embed backend field names in the shared layer.

Use `Select` for searchable single-value fields and `MultiSelect` from `forms/AdvancedSelect` for multiple values. Both are controlled; use `Controller` with React Hook Form and pass its `field` props, rather than using `register` directly. They take `options` with `{ value, label, disabled? }` and call `onChange` with the selected value or array of values, not a browser change event. `MultiSelect` shows up to `maxVisible` tags (default 3); select-all and clear-all leave disabled selections unchanged. `Select` filters labels locally unless `onSearchChange` is supplied, in which case the caller owns filtering and can provide `loading`, `loadingMessage`, and `noResultsMessage`. Supply `selectedOption` when remote results may omit the selected value; options may also include a `description`. Fetching and validation remain the caller's responsibility.

`CalendarPicker` and `TimeRangePicker` from `forms/CalendarPicker` are controlled and can be used with React Hook Form's `Controller`. Pass `value`, `onChange`, a `label` (or `aria-label`), and optionally `error`, `hint`, `disabled`, and `required`. No existing date fields are changed automatically.

| CalendarPicker mode | Value passed to `onChange`                            |
| ------------------- | ----------------------------------------------------- |
| `date` (default)    | `YYYY-MM-DD`                                          |
| `date-range`        | `{ start: 'YYYY-MM-DD', end: 'YYYY-MM-DD' }`          |
| `month`, `payroll`  | `YYYY-MM`                                             |
| `multi-month`       | Array of `YYYY-MM` strings                            |
| `year`              | Four-digit year string                                |
| `time`              | `HH:mm`                                               |
| `date-time`         | Local `YYYY-MM-DDTHH:mm`, without timezone conversion |

The `date` and `time` inputs can be cleared to `''`; an empty multi-month selection is `[]`. `min` and `max` are inclusive `YYYY-MM-DD` bounds. `isDateDisabled(date)` can disable individual days, and `holidays` is an array of ISO dates used for markers and range counts. Payroll uses an April–March financial year and requires `getPayrollMonthStatus(month)` to return `open`, `closed`, or `future` for every displayed month; closed and future periods cannot be selected. Supply these business rules from the calling feature.

Time pickers accept `timeFormat={12}` or `{24}` and `minuteStep={15}`, `{5}`, or `{1}`. Selecting an hour on an empty time starts at minute `00`; selecting a minute starts at hour `00`. Typing is allowed in date and time fields. When typed text is invalid, the picker reports an inline error, clears the previously emitted value, and calls `onValidityChange(false)`; it reports `true` when corrected. Forms using `noValidate` must use this callback or equivalent form validation to prevent submitting invalid text. A `name` prop serializes object and array values as JSON in a hidden input.

`TimeRangePicker` accepts `{ start: 'HH:mm', end: 'HH:mm' }`, `onChange`, and the same time-format options. It displays the wall-clock shift length and marks an end time earlier than the start as the next day; equal times are invalid. Validate this rule in the form schema and use `onValidityChange` to track invalid typed input. This calculation has no date or timezone and does not account for daylight-saving transitions.

`FileUpload` is a controlled single-file field: use `Controller` and pass its `field` props, with
`null` as the initial value. Set `label`, `accept`, `uploadHint`, `description`, and `error` as
needed. It calls `onChange` with a `File` or `null` and supports selection, drag-and-drop, preview,
replacement and removal. The form schema must validate file type, size and other requirements;
`accept` alone does not validate dropped files.

Single-line text inputs, selects, search fields, and file inputs use the shared `--field-height` token (40px). Textareas and choice controls retain sizes appropriate to their content and interaction.
Use `SearchInput` for search fields; its focus indicator surrounds the entire control.
Use `SearchField` for labeled form fields with a decorative search icon inside the right edge,
such as the organization profile PIN code. It accepts `TextInput` props and a forwarded ref,
including React Hook Form's `register` props. The icon is not a button and does not trigger a
lookup or submit the form. `TextInput` also accepts an optional decorative `endIcon` React node.

## Core Settings preview

Use `StickySidebar` for a page-level left panel inside its existing two-column grid.
Its `as` prop preserves the panel's `nav`, `section`, or `aside` semantics; other props go to that panel.
It stays below the application header and subnavigation and keeps its natural height with a
270px desktop minimum, even if the adjacent form is shorter. Above that minimum, the form height
caps the panel; the available viewport always takes priority. Excess content scrolls internally.
Its scrollbar is thin and light, appearing on panel hover or keyboard focus with a transparent track.
The right column determines the grid height through CSS size containment, including when its
content changes. Set `constrainToContent={false}` while no detail form is selected so the list
remains usable. Match `breakpoint` to the layout's existing stacking width (760, 800, 900, or
1000px); stacked panels return to normal document flow without a minimum or maximum height.
This pattern does not change the main application navigation or form scrolling behavior.

Department fieldsets inherit the shared form grid's 14px top spacing below panel headers.
Reset only their inline and bottom padding so drawer forms retain their existing zero top padding.

The Core Settings feature routes cover organization setup, company profile, entities, departments, designations, countries and states, and setup completion. The shared `AppTopBar` remains visible while scrolling, including its organization menu. Company Profile, Entities, and Departments share the setup progress component. Add panels reuse `Drawer` and shared form controls; the entity panel is inset on desktop and fills the screen on mobile. The Designations page loads department and grade options for both forms and can create records. Its designation list and grade section remain previews; designation editing is not connected.
