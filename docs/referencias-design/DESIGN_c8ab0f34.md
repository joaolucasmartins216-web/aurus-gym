---
name: Performance Precision
colors:
  surface: '#121316'
  surface-dim: '#121316'
  surface-bright: '#38393c'
  surface-container-lowest: '#0d0e10'
  surface-container-low: '#1b1c1e'
  surface-container: '#1f2022'
  surface-container-high: '#292a2c'
  surface-container-highest: '#343537'
  on-surface: '#e3e2e5'
  on-surface-variant: '#d0c5af'
  inverse-surface: '#e3e2e5'
  inverse-on-surface: '#2f3033'
  outline: '#99907c'
  outline-variant: '#4d4635'
  surface-tint: '#e9c349'
  primary: '#f2ca50'
  on-primary: '#3c2f00'
  primary-container: '#d4af37'
  on-primary-container: '#554300'
  inverse-primary: '#735c00'
  secondary: '#e3c467'
  on-secondary: '#3c2f00'
  secondary-container: '#705900'
  on-secondary-container: '#f2d274'
  tertiary: '#58e7aa'
  on-tertiary: '#003824'
  tertiary-container: '#33ca90'
  on-tertiary-container: '#005035'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#ffe088'
  primary-fixed-dim: '#e9c349'
  on-primary-fixed: '#241a00'
  on-primary-fixed-variant: '#574500'
  secondary-fixed: '#ffe086'
  secondary-fixed-dim: '#e3c467'
  on-secondary-fixed: '#231b00'
  on-secondary-fixed-variant: '#574500'
  tertiary-fixed: '#6ffbbe'
  tertiary-fixed-dim: '#4edea3'
  on-tertiary-fixed: '#002113'
  on-tertiary-fixed-variant: '#005236'
  background: '#121316'
  on-background: '#e3e2e5'
  surface-variant: '#343537'
  surface-card: '#14161B'
  surface-elevated: '#1B1E24'
  text-primary: '#F5F1E8'
  text-secondary: '#9BA0AA'
  status-error: '#EF4444'
typography:
  headline-h1:
    fontFamily: Manrope
    fontSize: 26px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.02em
  headline-h2:
    fontFamily: Manrope
    fontSize: 20px
    fontWeight: '700'
    lineHeight: 26px
    letterSpacing: -0.015em
  title-card:
    fontFamily: Manrope
    fontSize: 17px
    fontWeight: '600'
    lineHeight: 22px
    letterSpacing: -0.01em
  body-default:
    fontFamily: Manrope
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 22px
  body-medium:
    fontFamily: Manrope
    fontSize: 16px
    fontWeight: '500'
    lineHeight: 24px
  text-secondary:
    fontFamily: Manrope
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-ui:
    fontFamily: Manrope
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  stat-metric:
    fontFamily: Manrope
    fontSize: 28px
    fontWeight: '800'
    lineHeight: 34px
    letterSpacing: -0.02em
  timer-display:
    fontFamily: IBM Plex Mono
    fontSize: 44px
    fontWeight: '600'
    lineHeight: 48px
    letterSpacing: -0.02em
  data-tabular:
    fontFamily: IBM Plex Mono
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 18px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1rem
  space-xl: 1.5rem
---

## Brand & Style

This design system establishes an uncompromising, high-performance athletic standard. It balances deep, obsidian-like surfaces with disciplined metallic gold accents and utilitarian typographic precision. The aesthetic borrows the meticulous craft of luxury horology and marries it with the raw, high-focus demand of Olympic-level strength training.

- **Personality**: Disciplined, sovereign, rigorous, focused, premium.
- **Target Audience**: Dedicated athletes, competitive lifters, and practitioners who require frictionless operation, zero visual noise, and absolute legibility under acute physical fatigue.
- **Emotional Response**: Grounded confidence, quiet dominance, and clarity during high-intensity intervals.
- **Visual Stance**: Technical Dark Mode. Interfaces rely on tonal layered depth, hairline borders, and strict hierarchy rather than decorative ornamentation or excessive glowing gradients.
- **UX Voice & Tone (pt-BR)**: Natural, direct, and human. The interface avoids robotic prompts and repetitive artificial hype. Commands are crisp and respectful of the lifter's momentum (e.g., "Iniciar treino", "Próxima série", "Salvar e fechar").

## Colors

The palette is engineered for low-light gym environments where high glare and rapid visual scanning dictate accessibility. Contrast ratios strictly exceed WCAG AA requirements across all active and resting states.

- **Foundational Surfaces**:
  - `neutral_color_hex` (`#07080A`): Canvas base providing absolute black depth and minimizing battery draw on OLED devices.
  - `surface-card` (`#14161B`): Base container color for exercises, analytical breakdowns, and group items.
  - `surface-elevated` (`#1B1E24`): Raised level for inputs, badges, sheets, and active focus boundaries.

- **Chromatic Accents**:
  - `primary_color_hex` (`#D4AF37`): Athletic gold used selectively for active states, key conversion buttons, and record milestones.
  - `secondary_color_hex` (`#E6C76A`): Soft gold for focus indicators, sub-badges, and hairline highlights.
  - `tertiary_color_hex` (`#10B981`): Pure functional feedback reserved exclusively for completed sets, valid rep tallies, and positive progress.
  - `status-error` (`#EF4444`): Destructive warnings, missed sets, and cancellation confirmations.

- **Content & Contrast**:
  - `text-primary` (`#F5F1E8`): Warm ivory white for high-priority typography, eliminating the harshness of raw `#FFFFFF`.
  - `text-secondary` (`#9BA0AA`): Controlled slate for meta labels, set counters, and secondary metrics.

## Typography

The typography system operates on two distinct structural lanes:
1. **Manrope**: The primary human interface font across headlines, body copy, interactive buttons, and labels. Rendered in weights 400 through 800 to create decisive hierarchy.
2. **IBM Plex Mono**: Exclusively reserved for technical counting, live workout chronometers, timers, and tabular performance data to guarantee zero layout shifts when metrics change.

All numbers in exercise rows, weights, and rep counts use tabular figures (`tnum`). Text hierarchy prioritizes quick scanning: units (`kg`, `s`, `reps`) are sized down and styled in secondary slate, keeping the numeric values visually dominant.

## Elevation & Depth

Visual hierarchy is maintained through subtle tonal layering and razor-thin borders, avoiding excessive drop shadows or noisy gradients.

- **Level 0 (Canvas)**: Background at `#07080A`. Completely flat.
- **Level 1 (Cards & Groups)**: Surface at `#14161B` encased with a 1px border of `rgba(245, 241, 232, 0.07)`. No ambient shadow.
- **Level 2 (Inputs, Modals, Overlays)**: Surface at `#1B1E24` framed by a 1px border of `rgba(245, 241, 232, 0.12)` with a subtle shadow (`0 8px 24px rgba(0, 0, 0, 0.6)`).
- **Active Focus**: Active rows and current exercises receive an accent border tint (`rgba(212, 175, 55, 0.35)`). Decorative slashes, pseudo-stripes, and skeuomorphic bevels are prohibited.

## Shapes

The geometry strikes a modern balance between technical precision and athletic resilience:

- **Cards & Sheets**: Structured with a 16px corner radius (`rounded-2xl` / 1rem equivalent in this configuration) for all workout containers, summaries, and dialogs.
- **Interactive Controls**: Buttons, text inputs, and row steppers use a 12px corner radius (`rounded-xl`).
- **Data Pills & Badges**: Set tags, PR highlights, and timer status indicators use a full pill radius (`9999px`) to distinguish metadata from tappable modular surfaces.
- **Set Completion Cells**: Formed as rounded squares with an 8px radius, sized at `44x44px` for direct thumb tapping.

## Components

### Buttons
- **Primary Action**: Solid `#D4AF37` fill, text in `#07080A` (Manrope 600), 12px corner radius (`rounded-xl`), minimum height of `48px`. No gradients.
- **Secondary Action**: `#1B1E24` surface with a 1px border in `rgba(245, 241, 232, 0.12)` and `#F5F1E8` text.
- **Destructive Action**: `#1B1E24` surface with `#EF4444` label or icon, shifting to a solid `#EF4444` background only on explicit confirmation screens.

### Inputs & Steppers
- Numeric fields for weight and repetitions are housed inside `#1B1E24` containers with centered `data-tabular` figures.
- Flanked by `44x44px` tactile plus/minus steppers. Focus states apply a 1px hairline border in `#D4AF37`.

### Workout Cards & Set Rows
- Housed in `#14161B` with 16px corner radius (`rounded-2xl`) and 16px internal padding.
- Column headers (SÉRIE, ANTERIOR, KG, REPS) render in `label-ui` (`#9BA0AA`).
- Set completion triggers use a `44x44px` target. Unchecked: `#1B1E24` with hairline border. Checked: `#10B981` with an ivory check icon.

### Resting Chronometer (Timer)
- Uses `IBM Plex Mono` in `timer-display` (44px, weight 600) on an elevated sheet or floating HUD pill.
- Sub-controls provide direct quick-add actions (`+30s`, `Pular`) styled as compact secondary buttons.

### Chips & Badges
- **Record Pessoal (PR)**: `#D4AF37` text on `rgba(212, 175, 55, 0.1)` background with hairline `#D4AF37` border.
- **Status / Categoria**: Neutral pill badges in `#1B1E24` with `#9BA0AA` text.