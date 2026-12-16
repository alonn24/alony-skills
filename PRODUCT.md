# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JS in one file, no build step. It reloads `team.js` (JSON behind a `window.TEAM =` prefix) as a script about every 2s and re-renders on change. No server: browsers block fetching local JSON over file://, but they allow a local script.

## Users

Alon and teammates. During a `/orchestrate-feature-team` run, Alon glances at it on a side screen. Teammates see it in reviews or demos, so it has to read clearly to someone who did not start the run.

## Product Purpose

Shows a background agent team (orchestrator, engineer, QA, reviewer, designer) at work: who is doing what, who is waiting on whom, what is queued, and where the run is bottlenecked. Success means a viewer knows within seconds whether to step in and where.

## Operating Context

The orchestrator is the only writer of `team.js`, which it rewrites on every dispatch, handoff or completion, so the data is accurate to the handoff, not live. It sits next to the page in a temp folder; `<plan>.audit.md`, the text audit log, stays next to the plan.

## Capabilities and Constraints

- Views: office (desks per agent), kanban (missions by state), timeline (state history), communication feed.
- Bottleneck detection: waiting-on chains, time in state, queue depth, QA rework bounces.
- The data is sample/synthetic until a real run writes the file.

## Brand Commitments

Pinned by Alon (overrides the earlier "calm tool" pin): a dark pixel-art game HUD, gamy and visually special. Characters at desks, chunky pixel frames, achievement toasts. No XP bars, quest log or sound. The bottleneck still wins attention.

## Product Principles

1. Bottlenecks first: the stuck thing must be the loudest thing on screen.
2. Readable by someone who didn't start the run.
3. Honest freshness: show when the data last changed, and never fake live motion.
