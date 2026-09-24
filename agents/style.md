# Rotawise — UI Style Guide

## Principles

- Plain, neutral base UI. Color is reserved for meaning, not decoration.
- Clean, legible type. No heavy ornamentation.
- Icons over text where possible; consistent icon set/weight throughout.
- Motion is subtle and functional (confirms actions, guides attention) — never decorative-only.

## Color

### Base (neutral)

- Background: `#FFFFFF` / `#F7F8FA` (light grey for section backgrounds)
- Surface (cards): `#FFFFFF` with soft shadow, radius 16–20px
- Text primary: `#1A1D1F`
- Text secondary: `#6B7280`
- Border/divider: `#EAECEF`

### Semantic accents (used sparingly — icons, amounts, status, progress)

- Success / positive: `#1FAA59` (green)
- Warning: `#F5B928` (yellow)
- Danger / negative: `#E4483D` (red)
- Info / neutral highlight: `#5B67F1` (indigo/blue) — for gamification, badges, leaderboard elements
- Accent tint backgrounds (icon chips, category tags): pastel versions of the above at 12–15% opacity, e.g. `#1FAA5920`

### Rule of thumb

One semantic color per data point max. Never mix decorative color with status color in the same element.

## Typography

- Font: system sans-serif (SF Pro / Inter) or similar geometric sans.
- Weights: Bold for headers & key numbers, Medium for body/labels, Regular for secondary text.
- Sizes: H1 24–28px, H2 18–20px, Body 14–16px, Caption/meta 12–13px.
- Numbers (amounts, counts) get their own weight bump — semibold/bold — and semantic color when positive/negative.

## Layout & Spacing

- Base spacing unit: 4px (use 8/12/16/24 multiples).
- Card padding: 12–16px.
- Card radius: 16px standard, 14px for compact chips/summary bars, 24px for sheet/modal tops.
- List items: consistent row height, icon-left / content-center / meta-right pattern.
- Screen padding: 20px sides.

## Components

**Cards / list rows**

- White surface, rounded corners (16px), lifted off the `#F7F8FA` background with a visible shadow: `0 6px 16px rgba(16,24,40,0.12)` — cards should read as clearly raised, not just faintly separated.
- Leading icon/thumbnail in a 44×44px tinted rounded-square chip (12px radius), icon color matches the tint's base color.
- Title (bold, 14px) + meta line (secondary grey, 11–12px) stacked left; assignee avatar or status right-aligned.
- Overdue rows get a subtle 1px danger-tinted border in addition to the shadow (`#E4483D30`).
- Each row's own progress bar sits under the meta line (4px, rounded, grey track).

**Completed rows**

- Leading icon swaps to a checkmark in a tinted success chip; row opacity drops to ~0.6; title gets a strikethrough (color = secondary grey, not full black) instead of a separate checkbox control.
- Timestamp rule: never show sub-hour precision ("2 seconds ago") — bucket as `Xh ago` under 24h, then `X day/s ago` after. Full date/time is available on tap-through only.

**Progress bars**

- Thin (4–6px), rounded, track `#EAECEF`, fill in semantic/category color.
- Used per-chore (daily streak) and per-scope (weekly summary, larger 6px version).

**Avatars / badges**

- 28px circular avatars with initials, filled with a semantic/assignee color.
- Header avatar (self) sits larger, 40px, indigo fill.

**Buttons**

- Primary CTA: solid success green, full-width or wide, bold white label, 14px radius, paired with a checkmark icon (e.g. "Mark as done").
- Secondary/icon button: neutral `#F7F8FA` fill, 14px radius, icon only.
- FAB: 56px circle, solid success green, white plus icon, stronger shadow (`0 6px 16px rgba(31,170,89,0.35)`) since it floats above everything.
- Bottom tab bar: icon + 10px label, active tab colored (success green), inactive muted grey — no pill/underline needed at this size.

**Chips**

- Small rounded-rect (10px radius), tinted background matching the semantic meaning (grey = neutral/frequency, yellow tint = due/warning, green tint = category/assignee), icon or dot + label, 12px text.
- Used for frequency, due-status, and assignee on both list rows and detail view.

**Detail / "open card" sheet**

- Full-bleed hero image (or labelled `[PHOTO]` placeholder) at top, ~260px tall, with translucent dark circular icon buttons (close, edit) floating over it.
- Content sheet rounds up over the image (24px top radius, slight negative margin overlap) with its own shadow (`0 -6px 20px rgba(16,24,40,0.08)`), grab-handle bar at the top.
- Body order: category tag → title → meta chips → progress → divider → notes → divider → history/last-completed line.
- Sticky action bar pinned to the bottom of the sheet (not the screen edge), 1px top divider, edit icon button + primary CTA.

**Category grouping**

- Section header: small tinted icon chip + bold label + muted count ("2 chores"), then its rows below. One accent color per category, used consistently everywhere that category appears.

## Icons

- Outline or soft-filled style, consistent stroke width, 20–24px.
- Icon chips: colored/tinted rounded square or circle background behind icon.

## Animation

- Micro-interactions only: checkbox check, progress bar fill, tab underline slide, FAB press scale, card tap opacity.
- Duration: 150–250ms, ease-out.
- Avoid bouncy/playful easing — keep it crisp and functional.

## Do / Don't

- Do: keep backgrounds neutral, let one accent color carry the meaning of each screen element.
- Do: reuse the same color for the same meaning everywhere (green = success/positive/done, red = negative/overdue, yellow = warning/pending).
- Do: give cards a real shadow (`0 6px 16px rgba(16,24,40,0.12)`) so they visibly lift off the neutral background — a barely-there 1–2px shadow reads as flat.
- Don't: introduce new colors per screen — pull from the semantic palette above.
- Don't: over-decorate cards; let icons + color chips + progress bars do the visual work.
- Don't: show raw timestamps under an hour old ("2 seconds ago") — bucket relative time as described above.
