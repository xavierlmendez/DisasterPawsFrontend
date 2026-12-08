# Palette

Every colour in the app comes from a named role. The roles are defined once, in
`src/app/globals.css`, with Tailwind's `@theme`. Each one becomes a utility: `bg-primary`,
`text-ink`, `border-control`, `ring-primary` and so on. Tailwind's stock colours (`slate-600`,
`blue-600`, `white`) are switched off there, so they cannot creep back in. To change the look,
change the values in `globals.css`; nothing else needs to change.

The palette is called Meadow.

## Roles

| Role | Value | Use it for |
|---|---|---|
| `bg` | `#F2F6EF` | The page background |
| `surface` | `#FFFFFF` | Cards, panels, inputs |
| `ink` | `#16302A` | Text |
| `muted` | `#4A615A` | Secondary text: hints, dates, labels in lists |
| `primary` | `#0C6A66` | The one action colour: buttons, links, focus ring, selected state |
| `primary-hover` | `#0A5753` | A primary button under the pointer |
| `on-primary` | `#FFFFFF` | Text on a primary button |
| `primary-tint` | `#D3ECE8` | A selected choice, a soft highlight |
| `accent` | `#F4A58A` | Decoration only |
| `accent-ink` | `#8A3F22` | Decoration only |
| `line` | `#C3D2CB` | Card borders and dividers (decoration) |
| `control` | `#6E857E` | Borders of inputs, radios, checkboxes and unselected buttons |
| `success` / `success-tint` | `#1B6E3C` / `#E3F4E8` | Something went right |
| `warning` / `warning-tint` | `#8A5300` / `#FFF1D1` | A real warning |
| `danger` / `danger-tint` | `#B3261E` / `#FDE8E6` | A real error |
| `info` / `info-tint` | `#1F5FA8` / `#E4EFFB` | Information the person needs to act on |

## Rules

- **One action colour.** Anything you can press is `primary`: a solid button (`bg-primary
  text-on-primary hover:bg-primary-hover`) or an underlined link (`text-primary`). Nothing else
  is `primary` except the focus ring and a selected choice.
- **Accent is decoration.** Never use `accent` in a form, on a button or for anything that
  carries meaning. No text is ever `accent`, `line` or a tint.
- **Warning and error colours only for a real warning or error.** Do not use them to make
  something stand out.
- **Status is never shown by colour alone.** A status message is a tinted box with a border in
  its dark colour, its text in that dark colour, and its meaning in its words. Shared status
  messages also start with a symbol hidden from screen readers: ✓ success, ! warning,
  ⚠ error, i information.
- **Controls keep 3:1.** `control` borders stay at a contrast of 3:1 or better against
  `surface` and `bg`, so inputs and unselected buttons can be seen. `line` is below 3:1 on
  purpose and is only for decoration.
- **Focus is always visible.** Keyboard focus shows a 2px ring in `primary`.
- **Disabled buttons** keep their colour at half opacity with a not-allowed (or waiting)
  cursor. There is no separate disabled colour.
- **Light only for now.** There is no dark scheme.
