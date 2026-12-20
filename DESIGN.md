---
name: Team office
description: Live view of an orchestrated agent team, drawn as a dark pixel-art game HUD, with the bottleneck the loudest thing on screen.
colors:
  ground: "#121027"
  panel: "#1d1a3a"
  panel-2: "#26224b"
  sunk: "#16132f"
  edge: "#3d3778"
  edge-lit: "#5b53a8"
  edge-dark: "#0a0919"
  ink: "#eeedff"
  ink-2: "#c3c0ea"
  ink-3: "#9a96c8"
  achievement: "#37e2d5"
  selection: "#a58bff"
  focus: "#ffffff"
  working: "#3ddc84"
  waiting: "#ffb627"
  blocked: "#ff4d6d"
  idle: "#7d7aa6"
  done: "#6c8cff"
typography:
  pixel:
    fontFamily: "Silkscreen, monospace"
    fontSize: "8px / 16px only"
    fontWeight: 700
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "13px"
    fontFeature: "tnum"
---

# Design System: Team office

## Overview

North star: **the Game HUD**. A night-indigo pixel world where each agent is a character card at a desk. Mode: Operate, so the game feel never costs scanability. The look was pinned by Alon in this repo's design session ("more gamy and visually special"; direction "Game HUD"; element "Achievements" only, so no XP bars, quest log or sound). It replaces the earlier calm light theme.

## Colors

- **Ground** `#121027` with panels one step lighter. Edges are stepped 4px frames with notched corners, a lit top edge and a dark bottom edge.
- **State colours** are bright and flat: working green, waiting amber, blocked red, idle grey-violet, done blue.
- **The One Red Rule.** Red marks only the bottleneck, long waits and blocked agents.
- **The Cyan Rule.** Cyan `#37e2d5` belongs to achievements only: toasts and the trophy. Never use it for tabs, selection or focus.
- **Selection** is violet `#a58bff`. **Keyboard focus** is a white dashed outline, so it can't be mistaken for selection.

## Typography

Silkscreen (SIL OFL, Latin subset, embedded as base64) for headings, tabs, role names, state chips and big numbers, only at 8px or 16px so the pixel grid stays crisp. System sans for sentences and small metadata (timestamps, model, effort, tokens), with tabular numerals. Pixelify Sans was rejected: its "5" reads as "S".

## Elevation

No soft shadows. Depth is four zero-blur 4px box-shadows forming a stepped frame. Toasts add one flat dark drop.

## Components

- **Desk (signature):** character card with a pixel figure, role, state chip, current mission, time in state, model, effort and token chips, next mission. Selected: violet frame. Bottleneck: red frame plus a BOTTLENECK tag and dashed red/amber wait arrows.
- **Achievement toast:** bottom-right, stepped slide-in, pixel trophy, max 3 at once, about 6s, announced via `role="status"`. Fires on mission done (first try), agent done and a new bottleneck cleared.
- **Speech bubble:** panel tint with an `--ink` border, never brighter than the bottleneck banner.
- **Alert strip:** red frame, pixel heading, "Show desk" button.
- **Design verdict:** the Design tab's top banner. Approved: plain frame, green pixel check and title, the user's words quoted. "Your call": amber frame and ground, the only loud state, because the run is waiting on the user. Skipped and "No UI change": plain frame. Never louder than the Alert strip.
- **Mockup thumbnail:** an HTML sketch in a sandboxed frame, or an image, scaled into a stepped frame at desktop (16:10) or phone (390x844) size. Approved files get a green frame and a SPEC tag shaped like the BOTTLENECK tag; a file that is gone is a dashed box labelled MISSING.

## Do's and Don'ts

- Do keep the bottleneck the loudest thing on screen.
- Do keep the pixel face at 8px or 16px.
- Don't add XP bars, a quest log or sound unless asked.
- Don't use cyan outside achievements, or soft shadows.
- Don't write to `team.js` by hand; `scripts/team.mjs` is its only writer.
