---
'@randalvance/kraft-ui': minor
---

`Tabs` gets its behavior and ARIA from UI SDK, like the overlays. Props, exported types, and class names stay the same, except that the `kraft-tab-tooltip-anchor` wrapper is gone.

Tabs behave the same, with these differences. Arrow keys, Home, and End now stop on a disabled tab. A disabled tab takes focus and carries `aria-disabled`, but it is never selected. Before, it was a natively disabled button that the arrow keys skipped, so a stylesheet that targets `.kraft-tab:disabled` no longer matches it. Use `.kraft-tab[data-disabled]` instead. A disabled icon-only tab shows its tooltip from the tab itself, which removes the `kraft-tab-tooltip-anchor` wrapper and the UI SDK warning that it had no name. When the active pane holds a control, Tab moves focus to that control instead of to the pane. Focusing a tab from a script no longer selects it. A click on a controlled tab that the application declines calls `onValueChange` once instead of twice. Tabs and panes gain UI SDK's `data-slot`, `data-selected`, `data-disabled`, `data-orientation`, and `data-activation-direction` attributes.
