# alony-skills

Alon's agent skills, one folder per skill under `skills/`.

## orchestrate-feature-team

An agent skill that runs a committed plan with a team of background subagents (engineer, QA, reviewer, designer). The orchestrator briefs, verifies, records and reports, and keeps an execution audit.

It also ships **Team office**, a live page that shows the team at work: pixel-art teammates at desks, who is waiting on whom, the current bottleneck, a Kanban board and a timeline.

### Install

With the [skills CLI](https://github.com/vercel-labs/skills):

```sh
# from GitHub, once pushed
npx skills add alonn24/alony-skills

# or from a local clone
npx skills add ./alony-skills
```

Manual install for Claude Code: link or copy `skills/orchestrate-feature-team` into `~/.claude/skills/`.

### Layout

```
skills/orchestrate-feature-team/
  SKILL.md                  the skill
  assets/team-view.html     Team office page (one static file)
  assets/team.example.json  sample team state for trying the live view
PRODUCT.md, DESIGN.md, .impeccable/   design notes for the page (not installed)
```

### Team office

Open `assets/team-view.html` directly to see built-in sample data.

To watch a real run, serve a folder that contains both the page and the run's state file, then point the page at the file:

```sh
python3 -m http.server
# open http://localhost:8000/team-view.html?src=path/to/plan.team.json
```

The page checks the file every 2 seconds and re-renders when it changes. The format is the one in `assets/team.example.json`: `agents`, `missions` and `messages`, with ISO timestamps.
