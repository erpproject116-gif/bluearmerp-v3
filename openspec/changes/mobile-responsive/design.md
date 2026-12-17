# Design

## Breakpoints
- Phone sheet / line cards: below `sm` (640px).
- Table→cards (lists): below `md` (768px).
- Desktop unchanged from `lg` (1024px) up.

## Patterns
- **P-A** Modal sheet: copy `EntityModal` (`items-end`, `h-[min(100dvh,100svh)]`, `rounded-t-2xl`).
- **P-B** Sticky footer + `env(safe-area-inset-bottom)`.
- **P-F** Line cards: same signals as grid; `hidden sm:block` / `sm:hidden`.
- **P-G** Inputs: `text-base sm:text-sm` via `inputClass`.
- **P-J** Prefer `dvh`/`svh` over `vh`.
