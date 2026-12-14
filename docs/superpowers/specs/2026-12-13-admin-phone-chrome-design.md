# Admin phone app: status bar, sticky sheet buttons, client page tab bar

Date: 2026-12-13 · Size: small change · Scope: admin on phones (the home-screen app and Safari under 768px)

## Why
In the home-screen app the admin should feel like a native app. Three things break that: content shows through behind the iPhone status bar on some screens, some sheets lose their Cancel/Save row partway down the form, and the full client page spends its top on a tab row while two bottom bars sit idle.

## Goals
1. **Status bar.** Nothing blurry or see-through behind the status bar on any admin screen, including drawers, sheets and full pages that open on top.
2. **Sheet buttons.** Every admin sheet with a Cancel/Save-style footer keeps it pinned to the bottom of the screen while the form scrolls behind it. The Edit Portfolio Project sheet, where the form runs past the buttons, is the known case.
3. **Client page tab bar.** While a client's full page is open on a phone, the section row (Pipeline … Planner) and the main tabs (Overview … More) both hide. One bar takes their place: **← Back · Tickets · Maintenance · Milestones · More** (Ruben, 12/13). Portal and the other sections live under More. The Tickets tab keeps its open-count badge. Closing the client page brings both normal bars back.

## Non-goals
- No desktop changes.
- No changes to what each client section shows. Only where the tabs sit.
- The public site and the client portal are untouched.

## Approaches
- **Client page tabs: one bar with Back (picked by Ruben).** Most screen room, Back always one tap away.
- Keep the main tabs and swap only the section row: rejected, because it costs a bar's height.
- **Status bar: one rule (my call).** The solid strip behind the status bar sits under every overlay layer today. Give every full-height overlay on phones its own solid status-bar area, or raise the strip above them. Either way it's one rule, not a fix per page.

## Decided
- The bar reuses the existing bottom tab look (`.amn-bar`): icons plus labels, gold for the active tab.
- More opens the same section menu the client page already has (`cp-mobile-tab-menu`), shown above the bar.
- The existing top tab row is hidden on phones while the bar is on, so there is only one set of tabs.
- Other pages with their own section tabs get the same bar. Recon found only the client page (other tab rows like `sp-tabs` are small in-section switches, not full pages), so it's the client page only for now.

## Left to the builder
- Which of the two status-bar fixes, after checking each overlay layer on a phone.
- The full list of sheets whose footer doesn't stick (check every `data-layer` sheet with a form footer).
- Icons for the client sections.
- Test on an iPhone-size viewport: in Safari and as a home-screen app (status bar safe area), with the keyboard open in a sheet (the footer must stay visible above it or scroll naturally), and in light theme.
