---
version: 1
slug: "strate-feature-team-assets-team-view-html-09c7a19a"
primary_target: "skills/orchestrate-feature-team/assets/team-view.html"
related_targets: []
---

# Team office view

Scope: `skills/orchestrate-feature-team/assets/team-view.html`, the live view of an orchestrate-feature-team run. Mode: Operate.
Audience: Alon on a side screen during a run, plus teammates in reviews and demos. Job: see who is doing what, who waits on whom, what's next, where the bottleneck is, and what each teammate costs (model, effort, tokens), without a refresh.
Constraints: one static HTML file opened from disk (file://), no server, no external requests; reloads team.js every 2s; falls back to labelled sample data.

## Direction contract

THESIS: The team is a party in a game HUD: a dark pixel world where each teammate is a character card and the run's events land as achievements. It refuses the calm admin dashboard it used to be, and it refuses a full game costume that hides the task: the shell stays a working tool with standard tabs, cards and lists.

OWN-WORLD: Deep night-indigo ground (#121027), panels one step lighter with chunky stepped pixel borders (notched 4px corners, a lit top edge, a dark bottom edge). Silkscreen (Pixelify Sans rejected: its "5" reads as "S"), embedded, for headings, labels and every number; system sans for sentences. State colours brightened for the dark: green working, amber waiting, red blocked, slate idle, blue done; cyan belongs to achievements only.

STORY: The viewer sees the bottleneck banner, finds the red-framed character card and the waiting arrows, reads model, effort and tokens on each card, opens a teammate for missions and messages, and watches achievements pop as missions close.

FIRST VIEWPORT: Header band (title, feature, run time, total tokens, tabs Office / Kanban / Timeline, freshness), bottleneck banner, then the desk grid of character cards (pixel figure, role, state chip, mission, time in state, model · effort · tokens, next mission) with the inspector rail right.

FORM: seed: none (pinned). "Game HUD: Dark pixel world: chunky pixel borders, a pixel font for headings and numbers, desks as character cards ... achievement toasts. Still readable at a glance." Signature move: achievement toasts that slide in bottom-right when a mission is done, a QA pass lands with no bounce, a bottleneck clears or a teammate finishes.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Design tab (approved sketch)

Sketch: `.impeccable/mocks/design-tab/sketch.html`, captures in `.impeccable/mocks/design-tab/captures/`. Approved by the user on 2026-12-20 ("Approve the sketch"). The tab shows the design decision (approved with the user's words, waiting for their call, skipped, no UI change, designer at work) and every round of mockups, newest first, as live thumbnails with SPEC tags on the approved files. Below 1100px the header's tabs take their own row, since five tabs, the brand and the live label no longer fit in one.
