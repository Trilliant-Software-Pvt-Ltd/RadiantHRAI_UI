# Component Guide

Place business-independent controls in `src/shared/components`. Components must support accessible semantics, keyboard use, disabled/loading states, and validation feedback. Do not embed business APIs in shared components.

Available foundations include `Button`, `TextInput`, `Select`, `DataTable`, `ConfirmationDialog`, `ErrorState`, `EmptyState`, `LoadingSpinner`, `PageContainer`, and `PageHeader`. Add components only when a verified screen requires them.
