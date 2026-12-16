---
version: 1
slug: "strate-feature-team-assets-team-view-html-09c7a19a"
primary_target: "skills/orchestrate-feature-team/assets/team-view.html"
related_targets: []
---

# Team office view

Scope: `skills/orchestrate-feature-team/assets/team-view.html`, the live view of an orchestrate-feature-team run. Mode: Operate.
Audience: Alon on a side screen during a run, plus teammates in reviews. Job: see who is doing what, who waits on whom, what's next, and where the bottleneck is, without a refresh.
Constraints: one static HTML file; polls team.json; falls back to embedded sample data, labelled as sample.

## Direction contract

THESIS: A calm work tool where the team is visible as people. The bottleneck is the loudest thing on screen. It refuses the generic admin dashboard of stat tiles and charts, and it refuses a pixel-game costume.

OWN-WORLD: Cool neutral ground, a dark ink header band holding the tabs, white working surfaces with hairline borders. State colours do the real jobs: green working, amber waiting, red blocked, grey idle, blue done. Each role has its own shirt colour on a small pixel-art figure. The system sans has tabular numerals.

STORY: The viewer sees the bottleneck alert, finds the red desk and the waiting arrows, opens a teammate's current and next missions, and switches to Kanban for the flow or Timeline for where the time went.

FIRST VIEWPORT: The header band (title, feature, freshness, tabs Office / Kanban / Timeline), then a bottleneck strip, then the office floor as a desk grid (pixel figure, role, state chip, mission, time in state, next mission). Waiting arrows run between desks, and the inspector rail sits on the right with the messages below it.

FORM: seed: none (pinned). "Calm pro tool + pixel people": a quiet, Linear-grade work UI where the only playfulness is small pixel-art teammates at their desks.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
