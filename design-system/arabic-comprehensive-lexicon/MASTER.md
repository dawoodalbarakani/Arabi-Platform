# Arabic Comprehensive Lexicon — Heritage Arabic Design System (Master)

## Direction & Craft Ethos
- **Aesthetic**: Classical Arabic scholarly manuscript press (*Dār al-Kutub* archival rag paper, iron-gall charcoal ink, *Lāzaward* lapis blue, burnished Damascene brass ochre, subtle cinnabar rubric accents).
- **Directionality**: Arabic RTL primary (`dir="rtl"`), full English LTR parity (`dir="ltr"`). All Arabic alphabet strips remain strictly RTL (`أ → ي`).
- **Exclusive Typography**: **IBM Plex Sans Arabic** (`300`, `400`, `500`, `600`, `700`) is the **only** typeface across the entire application — display headings, headwords, body copy, definitions, UI labels, metadata, identifiers, and tabular numerals. Zero `Amiri`, zero `IBM Plex Mono`, zero external font links.
- **Arabic Optical Discipline**:
  - `letter-spacing: 0` on all connected Arabic text.
  - Generous `line-height` (`1.38–1.68`) on vocalized Arabic lemmas so diacritics (*tashkīl*) never clip.
  - `font-feature-settings: "kern" 1, "liga" 1, "calt" 1`.
  - `font-variant-numeric: tabular-nums lining-nums` for public IDs, years, and counts.
  - Explicit `dir="auto"` on Arabic definitions/hypotheses rendered inside LTR English views.

## Three-Layer Color System
| Role | Light (Archival Rag Paper) | Dark (Evening Manuscript) |
|---|---|---|
| `--background` | `#f4ede0` | `#0e1115` |
| `--card` | `#fffdfa` | `#151a20` |
| `--surface-elevated` | `#faf6ee` | `#1c222b` |
| `--foreground` | `#1c1611` | `#f0e9db` |
| `--muted` | `#ece4d5` | `#181e26` |
| `--muted-foreground` | `#5c5043` | `#a89c8a` |
| `--border` | `#d9cbb3` | `#2a3039` |
| `--primary` (Lapis) | `#16324c` | `#7da9d4` |
| `--bronze` (Brass) | `#875b21` | `#d2a660` |
| `--destructive` (Cinnabar) | `#8d2c26` | `#e0766d` |

## Heritage Signature Utilities (CSS-only, restrained)
- `.acl-paper-surface` — barely-perceptible warm parchment dot grain (`5%` brass tint).
- `.acl-heritage-rule` + `.acl-heritage-diamond` — hairline section rule with a centered brass lozenge echoing classical Arabic book margins.
- `.acl-archival-frame` — subtle double-inset hairline border for manuscript mastheads, hero frames, and E4 arbitration cards.
- `.acl-entry-slip` — top brass hairline border on lexical entry slips that deepens on hover.
- `.acl-geometric-veil` — ultra-soft diagonal geometric lattice overlay for focal headers.
