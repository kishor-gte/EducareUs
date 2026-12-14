# EducareUs — Frontend Design System

## 1. Global Light-Mode Colour Tokens (`frontend/src/app/globals.css`)

- **Primary:** `--color-primary: #4F46E5`, `--color-primary-hover: #4338CA`, `--color-primary-soft: #EEF2FF`
- **Secondary Accent:** `--color-secondary: #0D9488`, `--color-secondary-soft: #F0FDFA`
- **Neutral Surfaces & Text:** `--color-bg: #F8FAFC`, `--color-surface: #FFFFFF`, `--color-surface-secondary: #F1F5F9`, `--color-text: #0F172A`, `--color-text-secondary: #64748B`, `--color-text-muted: #94A3B8`, `--color-border: #E2E8F0`, `--color-border-strong: #CBD5E1`
- **Status:** Success (`#16A34A` / `#F0FDF4`), Warning (`#D97706` / `#FFFBEB`), Error (`#DC2626` / `#FEF2F2`), Info (`#2563EB` / `#EFF6FF`)

## 2. Reusable Component Inventory (`frontend/src/components/`)

- `ui/button.tsx` (`Button`: `primary`, `secondary`, `outline`, `ghost`, `danger`, `loading`)
- `ui/input.tsx` (`Input`, `PasswordInput` with visibility toggle)
- `ui/select.tsx` (`Select`)
- `ui/card.tsx` (`Card`, `Badge`)
- `ui/otp-input.tsx` (`OtpInput` with auto-advance, paste, keyboard navigation)
- `ui/modal.tsx` (`Modal`, `ConfirmDialog` with Escape-key closing)
- `ui/states.tsx` (`Skeleton`, `EmptyState`, `ErrorState`, `UnavailableFeatureBanner`)
- `layout/navbar.tsx`, `layout/footer.tsx`, `layout/dashboard-shell.tsx`
