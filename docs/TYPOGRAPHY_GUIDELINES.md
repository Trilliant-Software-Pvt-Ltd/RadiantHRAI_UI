# Design Guidelines

These guidelines describe the target typography, colors, controls, spacing, layout, banners, and navigation in the supplied design reference (version 2, 14 December 2026). Existing screens may not yet follow every rule.

## Typography

### Font

Use Roboto throughout the application, with the shared font stack as a fallback. Use only these four weights:

| Weight   | Value | Typical use         |
| -------- | ----- | ------------------- |
| Regular  | 400   | Body text, captions |
| Medium   | 500   | Labels, chips, tabs |
| SemiBold | 600   | Titles, buttons     |
| Bold     | 700   | Page headings       |

### Text styles

Choose a style by its role, not just its size. Line heights are fixed in pixels.

| Style      | Font size | Line height | Weight         | Use                                                 |
| ---------- | --------- | ----------- | -------------- | --------------------------------------------------- |
| Display    | 30px      | 36px        | Bold (700)     | Welcome screen title only                           |
| Heading    | 24px      | 32px        | Bold (700)     | Page title; one per page                            |
| Subheading | 18px      | 26px        | SemiBold (600) | Section, drawer, and modal titles                   |
| Title      | 16px      | 24px        | SemiBold (600) | Card, list item, and step titles                    |
| Body       | 14px      | 20px        | Regular (400)  | Paragraphs, field values, table cells, descriptions |
| Label      | 13px      | 18px        | Medium (500)   | Form labels and small buttons                       |
| Caption    | 12px      | 16px        | Regular (400)  | Helper and error text, metadata, timestamps         |
| Caps       | 12px      | 16px        | Medium (500)   | Tabs and table headers, uppercase                   |

### Element mapping

| Element               | Style and variation                |
| --------------------- | ---------------------------------- |
| Page title            | Heading                            |
| Drawer or modal title | Subheading                         |
| Card title            | Title                              |
| Card description      | Body, secondary text color         |
| Paragraph text        | Body                               |
| Text inside an input  | Body                               |
| Form label            | Label                              |
| Helper or error text  | Caption                            |
| Button text           | Body, SemiBold (600)               |
| Small button text     | Label, SemiBold (600)              |
| Status chip text      | Caption, Medium (500)              |
| Tab and table header  | Caps; active tab is SemiBold (600) |
| Table cell            | Body                               |
| Left menu label       | Caption, Medium (500)              |

### Text colors

The following hex values are the default light-theme reference colors. Use the semantic tokens rather than hardcoding these values; theme and contrast settings can change their resolved colors.

| Text                   | Token           | Default color | Use                                         |
| ---------------------- | --------------- | ------------- | ------------------------------------------- |
| Primary text           | `--text`        | `#141C2E`     | Headings, titles, input values, table cells |
| Body text              | `--text-2`      | `#3A4558`     | Paragraphs, labels, tab text                |
| Secondary text         | `--text-3`      | `#5A6478`     | Descriptions, helper text, table headers    |
| Placeholder / disabled | `--text-4`      | `#8A93A6`     | Placeholders and disabled text              |
| Link                   | `--primary`     | `#2A52BE`     | Links and text buttons                      |
| Error text             | `--danger-text` | `#B42F2F`     | Error messages under fields                 |

### Changes from the referenced current screens

These are design targets, not a claim that the changes have already been implemented. Keep the existing layout and copy when applying them.

| Current screen style                                 | Target                            |
| ---------------------------------------------------- | --------------------------------- |
| Setup overview title 22px; setup complete title 26px | Heading 24px                      |
| Card descriptions 13px                               | Body 14px in secondary text color |
| Helper text line height 17px                         | Caption 12px/16px                 |
| Table headers 11px SemiBold                          | Caps 12px Medium                  |
| Tabs 12px Regular, active Bold                       | Caps 12px Medium, active SemiBold |
| Chips 12px SemiBold                                  | Caption 12px Medium               |
| Left menu labels 11px                                | Caption 12px Medium               |
| Score number 26px                                    | Heading 24px Bold                 |

### Implementation

- Reuse the shared [Typography component](../src/shared/components/typography/Typography.jsx) and its variants where appropriate. Select the semantic HTML element independently using its `as` prop.
- Use the font, weight, size, line-height, and color tokens in [tokens.css](../src/shared/styles/tokens.css). Shared typography styles are in [components.css](../src/shared/styles/components.css).
- The shared Caps variant uses the 12px caption tokens, but the current `--text-table-header-size` token is 11px. Table headers using that token still need updating to meet the 12px target.
- Check readability and contrast in supported light, dark, and increased-contrast modes when applying colors.

## Colors

The tables below reproduce the reference's default palette targets for light and dark modes. Values are for reference; use semantic CSS tokens in code. Theme palettes and increased-contrast settings can change resolved colors.

### Brand

| Color         | Token            | Light     | Dark                       | Use                                                   |
| ------------- | ---------------- | --------- | -------------------------- | ----------------------------------------------------- |
| Navy          | `--frame`        | `#0E1B3D` | `#081127`                  | Top bar and left menu backgrounds                     |
| Primary       | `--primary`      | `#2A52BE` | `#3D6BE0`                  | Primary buttons, links, active tabs, checked controls |
| Primary hover | `--primary-deep` | `#172F73` | `#3D6BE0`                  | Primary button hover                                  |
| Primary light | `--primary-soft` | `#EAF0FC` | `rgba(61, 107, 224, 0.16)` | Selected rows, secondary button hover, info chips     |

### Text

| Color          | Token      | Light     | Dark      | Use                         |
| -------------- | ---------- | --------- | --------- | --------------------------- |
| Primary text   | `--text`   | `#141C2E` | `#E8EDF7` | Headings, values            |
| Body text      | `--text-2` | `#3A4558` | `#B7C2D6` | Paragraphs, labels          |
| Secondary text | `--text-3` | `#5A6478` | `#8C99B0` | Descriptions, helper text   |
| Placeholder    | `--text-4` | `#8A93A6` | `#64708A` | Placeholders, disabled text |

### Backgrounds and borders

| Color             | Token             | Light     | Dark      | Use                            |
| ----------------- | ----------------- | --------- | --------- | ------------------------------ |
| Page background   | `--background`    | `#F5F7FB` | `#0B1222` | Behind cards                   |
| Card / white      | `--surface`       | `#FFFFFF` | `#121B2E` | Cards, inputs, menus           |
| Subtle background | `--surface-2`     | `#F8FAFD` | `#172238` | Table headers, disabled inputs |
| Border            | `--border`        | `#E3E8F0` | `#24304A` | Cards and tables               |
| Input border      | `--border-strong` | `#D3DAE6` | `#33405E` | Inputs, checkboxes             |

### Status

| Color         | Token            | Light     | Dark                        | Use                                        |
| ------------- | ---------------- | --------- | --------------------------- | ------------------------------------------ |
| Success       | `--success`      | `#22A06B` | `#34C17F`                   | Done ticks, success icons                  |
| Success light | `--success-soft` | `#E5F6EE` | `rgba(52, 193, 127, 0.15)`  | Done chip background                       |
| Warning       | `--warning`      | `#F59E0B` | `#F7B23B`                   | In-progress dots, points stars             |
| Warning light | `--warning-soft` | `#FFF4DF` | `rgba(247, 178, 59, 0.15)`  | In-progress chip background                |
| Error         | `--danger`       | `#D64545` | `#FF6B6B`                   | Error borders, required indicators, delete |
| Error light   | `--danger-soft`  | `#FDECEC` | `rgba(255, 107, 107, 0.15)` | Error banner and chip backgrounds          |

### AI and object colors

| Color    | Token       | Light     | Dark                        | Use                             |
| -------- | ----------- | --------- | --------------------------- | ------------------------------- |
| AI       | `--ai`      | `#6D3FD8` | `#9B7BFF`                   | AI icons, Copilot, designations |
| AI light | `--ai-soft` | `#F1EBFF` | `rgba(155, 123, 255, 0.15)` | AI banners and chips            |
| Teal     | `--teal`    | `#0F8783` | `#2CC4BE`                   | Entities                        |
| Pink     | `--pink`    | `#B8306F` | `#F57DB5`                   | Cells                           |

### Rules and implementation status

- Use color tokens in code instead of hardcoded hex values.
- Use dark text on light status backgrounds, such as green text on a light green chip; ensure the text remains readable in every supported theme.
- Do not use red, green, or amber purely for decoration. Reserve them for error, success, and in-progress states.
- The reference calls the page background `--bg`; the existing token is `--background`.
- The reference specifies dark values for `--frame`, `--primary-deep`, `--success`, `--warning`, `--danger`, `--ai`, `--teal`, and `--pink`, but these tokens currently do not switch to those values in dark mode. `--frame-deep` exists separately; the reference values above are targets, not a statement of current behavior.

## Checkboxes, radio buttons, and toggles

| Control  | Size                     | Off                                        | On                                 |
| -------- | ------------------------ | ------------------------------------------ | ---------------------------------- |
| Checkbox | 16px x 16px; 4px corners | 1.5px `--border-strong` border; white fill | `--primary` fill with a white tick |
| Radio    | 16px x 16px; round       | 1.5px `--border-strong` border; white fill | 5px `--primary` ring               |
| Toggle   | 34px x 20px; 16px knob   | `--border-strong` track                    | `--primary` track                  |

Use Body text (14px Regular) in `--text-2` for labels, with an 8px gap between the control and label. The white fills above describe the light reference; use theme-aware surfaces where appropriate.

Provide clear off, on, focus, and disabled states. Show validation errors on applicable controls without relying on color alone. Reuse [Checkbox](../src/shared/components/forms/Checkbox.jsx), [RadioGroup](../src/shared/components/forms/RadioGroup.jsx), and [ToggleSwitch](../src/shared/components/forms/ToggleSwitch.jsx), including their accessible labels and keyboard behavior.

## Status chips

Status chips communicate status and are not clickable. Use one or two words, such as "Done" or "In progress"; do not use chips as buttons or filters.

- Reference height: 22px, with 10px horizontal padding and fully rounded corners.
- Text: Caption, 12px Medium. Optional icons are 12px with a 4px gap.
- Reuse [StatusChip](../src/shared/components/ui/StatusChip.jsx) and its semantic variants. The shared style uses a minimum height of 22px.

The following are light-mode reference values. Use the tokens and their theme-aware variants rather than hardcoding colors.

| Chip    | Background | Background token              | Text      | Text token           |
| ------- | ---------- | ----------------------------- | --------- | -------------------- |
| Success | `#E5F6EE`  | `--success-soft`              | `#1E7A4E` | `--success-text`     |
| Warning | `#FFF4DF`  | `--warning-soft`              | `#9A5A0B` | `--warning-text`     |
| Info    | `#EAF0FC`  | `--primary-soft`              | `#1F3F99` | `--status-info-text` |
| Neutral | `#EEF1F6`  | `--status-neutral-background` | `#3A4558` | `--text-2`           |
| AI      | `#F1EBFF`  | `--ai-soft`                   | `#5B2FC4` | `--ai-text`          |
| Error   | `#FDECEC`  | `--danger-soft`               | `#B42F2F` | `--danger-text`      |

The reference calls the info text token `--primary-strong` and the neutral background token `--border-soft`; the table uses the existing shared chip tokens instead. The points chip uses the warning colors. Dark-mode chips use the shared status text overrides.

## Spacing, corners, and layout

### Spacing

Use the spacing steps in [tokens.css](../src/shared/styles/tokens.css).

| Size | Token        | Reference use                                 |
| ---- | ------------ | --------------------------------------------- |
| 4px  | `--space-4`  | Icon-to-text gap in chips                     |
| 8px  | `--space-8`  | Icon-to-text gap in buttons                   |
| 12px | `--space-12` | Horizontal field padding; gap between buttons |
| 16px | `--space-16` | Horizontal button padding; table cell padding |
| 20px | `--space-20` | Gaps between form fields and between cards    |
| 24px | `--space-24` | Card padding                                  |
| 32px | `--space-32` | Gap between page sections                     |
| 40px | `--space-40` | Large empty areas                             |

### Corners

| Shape | Token           | Reference use                           |
| ----- | --------------- | --------------------------------------- |
| 6px   | `--radius-md`   | Buttons, inputs, dropdowns              |
| 8px   | `--radius-lg`   | Cards, menus, banners, drawers          |
| Round | `--radius-pill` | Chips, search bars, avatars, AI Copilot |

### Shadows

Keep most surfaces flat; reserve more pronounced shadows for floating layers.

| Surface | Token             | Reference use                    |
| ------- | ----------------- | -------------------------------- |
| Card    | `--shadow-card`   | Cards, always with a 1px border  |
| Menu    | `--shadow-menu`   | Dropdowns, organization switcher |
| Drawer  | `--shadow-drawer` | Side drawers                     |

The reference calls the menu shadow `--shadow-popover`; the existing token is `--shadow-menu`.

### Page layout

The reference is designed at a 1440px screen width. Adapt the layout for narrower screens rather than requiring a fixed viewport.

| Part              | Reference size or appearance   |
| ----------------- | ------------------------------ |
| Top bar           | 58px tall, navy                |
| Left menu         | 84px wide, navy                |
| Tab bar           | 46px tall, white               |
| Content           | 1240px maximum width, centered |
| Gap between cards | 20px                           |
| Side drawer       | 520px wide                     |

These are design targets. For example, the current Core Settings page allows a 1360px maximum content width.

### Icons

Use Lucide outline icons with a 1.8px stroke in the reference design: 16px in buttons and inputs, 20px in menus, and 14px in chips. The status-chip specification above separately calls for a 12px icon; check the component-specific design when applying it.

## Banners

Use banners for messages inside a page. Reuse [AlertBanner](../src/shared/components/ui/AlertBanner.jsx) for AI, error, success, and warning messages.

- Use 12px vertical and 16px horizontal padding, 8px corners, and a 1px border.
- Use an 18px icon with a 12px gap.
- Use a 14px SemiBold title in primary text and 14px Regular description in body text.
- Include an action when appropriate, such as Undo for an AI-filled field.

The reference gives these light-mode colors. Use the existing semantic background and icon tokens; verify contrast in other themes.

| Banner  | Background | Border    | Icon      |
| ------- | ---------- | --------- | --------- |
| AI      | `#F1EBFF`  | `#CDBDF6` | `#6D3FD8` |
| Error   | `#FDECEC`  | `#F4C4C4` | `#D64545` |
| Success | `#E5F6EE`  | `#B5E3CC` | `#22A06B` |
| Warning | `#FFF4DF`  | `#F8DDA8` | `#F59E0B` |

## AI Copilot button

The reference shows a floating button at the bottom right, 24px from the edges. It is 44px tall and pill-shaped, with a white background, `#CDBDF6` border, 14px SemiBold `#5B2FC4` text, and a 30px purple circular icon.

Reuse [AICopilotButton](../src/shared/components/ui/AICopilotButton.jsx); its surface and AI colors use shared tokens so they can adapt to themes.

## Top bar and left navigation

The reference uses the same navy frame in every theme. Reuse [AppTopBar](../src/shared/components/navigation/AppTopBar.jsx), [SideNavigation](../src/shared/components/navigation/SideNavigation.jsx), and [SearchInput](../src/shared/components/forms/SearchInput.jsx).

| Part                  | Reference specification                                             |
| --------------------- | ------------------------------------------------------------------- |
| Top bar               | 58px tall, `#0E1B3D`; 20px horizontal padding; white 20px icons     |
| Organization switcher | 34px tall, 6px corners                                              |
| Top-bar search        | 36px tall, round, white                                             |
| Left menu             | 84px wide, `#0E1B3D`; 20px icons above 12px Medium `#9AB6D3` labels |
| Selected menu item    | `#1C2E5E` background, white text, 3px `#6E9BFF` line on the left    |

These are reference targets. The shared top-bar search currently uses the 40px field-height token, and the shared navigation labels are currently 11px. The Core Settings organization switcher also uses a 36px minimum height.
