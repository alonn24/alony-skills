---
name: Team office
description: Live view of an orchestrated agent team, with the bottleneck the loudest thing on screen.
colors:
  ground: "#f3f4f7"
  surface: "#ffffff"
  ink: "#16181d"
  ink-2: "#464c59"
  ink-3: "#687080"
  line: "#e3e5eb"
  line-2: "#d3d6de"
  band: "#16181f"
  band-ink: "#e8eaf0"
  band-muted: "#9aa1b2"
  focus: "#5b5bd6"
  working: "#1d9a52"
  working-bg: "#e7f6ed"
  working-ink: "#126b38"
  waiting: "#d08c0a"
  waiting-bg: "#fdf3df"
  waiting-ink: "#875a00"
  blocked: "#d1344b"
  blocked-bg: "#fde9ec"
  blocked-ink: "#a3192e"
  idle: "#a0a6b2"
  idle-bg: "#f0f1f4"
  done: "#4f6bd8"
  done-bg: "#eceffd"
  done-ink: "#3149ad"
typography:
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    letterSpacing: "-0.015em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "tnum"
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
rounded:
  chip: "99px"
  sm: "7px"
  md: "10px"
  lg: "12px"
spacing:
  xs: "8px"
  sm: "14px"
  md: "16px"
  lg: "24px"
components:
  desk:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "14px"
  chip-working:
    backgroundColor: "{colors.working-bg}"
    textColor: "{colors.working-ink}"
    rounded: "{rounded.chip}"
  chip-waiting:
    backgroundColor: "{colors.waiting-bg}"
    textColor: "{colors.waiting-ink}"
    rounded: "{rounded.chip}"
  alert-bottleneck:
    backgroundColor: "{colors.blocked-bg}"
    textColor: "{colors.blocked-ink}"
    rounded: "{rounded.md}"
  header-band:
    backgroundColor: "{colors.band}"
    textColor: "{colors.band-ink}"
    height: "52px"
---

# Design System: Team office

## Overview

**Creative North Star: "The Quiet Team Floor"**

A calm, light work tool you can leave open on a side screen. The surfaces are white on a cool neutral ground, with hairline borders and no decoration. The only playfulness is the people: small pixel-art teammates sitting at desks, whose pose shows their state. They type while working, glance aside with a thought bubble while waiting, raise a red "!" when blocked, and close the laptop when done.

Colour does real work here. State colours mark who is working, waiting, blocked, idle or done. Red is saved for the bottleneck, so the stuck desk, the waiting arrows and the alert are the loudest things on screen.

**Key Characteristics:**
- A dark ink header band holds the title, the tabs and the freshness indicator. Everything below it is light.
- Pixel figures are drawn as crisp SVG rects on a 20×18 grid, with a different shirt colour and accessory per role.
- Tabular numerals everywhere, because durations and clock times update live.

## Colors

Restrained neutrals plus five state colours. Each state has a solid colour, a tinted background and a dark ink for text.

### Primary
- **Focus Indigo** (focus): keyboard focus rings and text selection only.

### Neutral
- **Cool Ground** (ground): the page field.
- **Paper White** (surface): desks, the inspector rail, Kanban cards and the timeline panel.
- **Ink, Ink-2, Ink-3** (ink, ink-2, ink-3): primary text, secondary text, and meta or timestamps. All meet 4.5:1 on white.
- **Hairline / Hairline Strong** (line, line-2): borders and dividers. The strong one is used on hover.
- **Night Band** (band, band-ink, band-muted): the header band and the message bubbles.

### Named Rules
**The State Triplet Rule.** Each state colour comes as a solid (dots, bars, arrows), a tinted background (chips, columns, alerts) and a dark ink (text on the tint). Never put state text in the solid colour.
**The One Red Rule.** Blocked red marks only the bottleneck, waits longer than 10 minutes, and blocked agents. If more than one thing is red, the alert stops meaning anything.

Role shirt colours (orchestrator #5b5bd6, engineer #2f7fd1, designer #c2418f, QA #148a86, reviewer #8b6b3d) live only inside the pixel figures. They never carry state.

## Typography

**Body Font:** the system UI sans (-apple-system / Segoe UI / system-ui)
**Label/Mono Font:** ui-monospace, used only for file paths in the footer note

**Character:** A workhorse system sans so the tool feels native. Hierarchy comes from weight and ink tone, not size.

### Hierarchy
- **Title** (600, 17px, -0.015em): the selected teammate's name in the rail.
- **Body** (400, 14px, 1.45): missions, log entries and messages. Card text runs at 13px.
- **Label** (600, 12px): section headings ("Current mission", "Up next") in Ink-3, sentence case.

### Named Rules
**The No-Eyebrow Rule.** Section headings are the headings. There are no tracked caps labels above other headings.

## Layout

- Max width 1360px, with 24px gutters (14px on mobile).
- **Office:** a desk grid (auto-fill, min 250px, gap 34px × 44px, with 30px top padding for message bubbles) next to a 340px sticky inspector rail. Below 980px the rail stacks under the floor.
- **Kanban:** five columns (min 220px) that scroll horizontally.
- **Timeline:** lanes laid out as name 150px, bar, then 96px for the "% waiting" figure.
- Waiting arrows are drawn edge to edge between desks, and hidden when the floor is a single column.

## Elevation & Depth

The system is flat. Depth comes from tonal layering: a white surface on the cool ground with a 1px hairline. Shadows appear only as state: selection is a 1px ink ring, the bottleneck is a 1px red ring, and a change in the data flashes a ring that fades out.

**The Border-Or-Ring Rule.** A surface declares its elevation once, with a hairline border. There are no soft drop shadows under cards.

## Shapes

Cards and panels use a 12px radius, alerts and Kanban cards 10px, small buttons 7px, and chips are pills. Pixel figures keep square corners (`shape-rendering: crispEdges`). They are the only hard-edged shapes in the system.

## Components

### Desk (signature)
- A button card: the pixel figure on the left. On the right are the role name, state chip, mission (clamped to 2 lines), and "Waiting 12m on QA" meta. Below a hairline is "Next: …".
- Selected desks get an ink ring. The bottleneck desk gets a red ring and a "Bottleneck" tab on its top edge.
- A message sent in the last 10 minutes shows as a Night Band bubble above the desk.

### Chips
- A tinted background with ink text and a 6px square dot. The working chip replaces the dot with a three-square pixel spinner that steps every 0.3s.

### Alert strip
- Shows the bottleneck: which role, who is waiting on it, the combined wait and any rework loops. It has a "Show desk" outline button. It turns green ("Flow is clear") when no wait is over 10 minutes.

### Navigation
- Text tabs in the header band. The active tab is white with a 2px white underline, and the others use the muted colour. Arrow keys switch between tabs.

## Do's and Don'ts

### Do:
- **Do** show state through the figure's pose and the chip together. Color alone is never the only signal.
- **Do** keep durations live and in tabular numerals ("Waiting 1h 8m").
- **Do** respect reduced motion: the typing frames, spinner and thought dots go static.

### Don't:
- **Don't** add emoji or glyph icons. People are pixel figures, and everything else is text.
- **Don't** use red for anything except the bottleneck, waits over 10 minutes and blocked agents.
- **Don't** add soft drop shadows or grid-paper backgrounds to the floor.
