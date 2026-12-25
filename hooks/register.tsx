import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

const isOpen = atom({ plugin: 'alony-skills', key: 'isOpen' } as const, false)

type Team = {
  feature?: string
  sessionId?: string
  agents: { id: string; role: string; status: string; mission: string | null }[]
  missions?: { id: string; title: string }[]
}

// team.mjs writes `window.TEAM = {json}`; a half-written or unknown file reads as no team.
async function readTeam($: EngineInterface, dir: string): Promise<Team | undefined> {
  try {
    const text = await $.fs.read(`${dir}/team.js`)
    const team = JSON.parse(text.slice(text.indexOf('{')).replace(/;\s*$/, '')) as Team
    return Array.isArray(team.agents) ? team : undefined
  } catch {
    return undefined
  }
}

// team.js path and mtime to the session that wrote it, so an unchanged office is not read again.
const owners = new Map<string, string | undefined>()

// The newest office this session wrote, under team.mjs's default folder os.tmpdir()/team-office/<name>/.
// shortcut: macOS/Linux only, and offices made with --dir elsewhere are not seen.
async function ownOffice($: EngineInterface): Promise<{ dir: string; at: number } | undefined> {
  const root = `${((await $.env.get('TMPDIR')) ?? '/tmp').replace(/\/$/, '')}/team-office`
  const session = await $.session.id()
  let newest: { dir: string; at: number } | undefined
  for (const entry of await $.fs.list(root).catch(() => [])) {
    const dir = `${root}/${entry.name}`
    const state = await $.fs.stat(`${dir}/team.js`).catch(() => undefined)
    if (state?.kind !== 'file' || (newest && state.mtimeMs <= newest.at)) continue
    const key = `${dir} ${state.mtimeMs}`
    if (!owners.has(key)) owners.set(key, (await readTeam($, dir))?.sessionId)
    if (owners.get(key) === session) newest = { dir, at: state.mtimeMs }
  }
  return newest
}

export const register: Register = on => {
  // team.js changes outside any event, so it is polled and the banner redrawn when it moves.
  on('session.start', async ($, e, next) => {
    let seen = ''
    $.clock.every(2000, async () => {
      const office = await ownOffice($)
      const stamp = office ? `${office.dir} ${office.at}` : ''
      if (stamp !== seen) $.ui.invalidate('ui.render')
      seen = stamp
    })
    return next(e)
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const dir = e.props.hasSurvey ? undefined : (await ownOffice($))?.dir
    if (!dir) return next(e)
    // Other mods share this slot: keep theirs under ours.
    const below = await next(e).catch(() => undefined)

    const open = async () => {
      // A file: link is not clickable on the desktop app, so a button runs the opener.
      const url = `file://${encodeURI(`${dir}/team-view.html`)}?src=team.js`
      const mac = (await $.process.run(['uname'])).stdout.trim() === 'Darwin'
      const ran = await $.process.run([mac ? 'open' : 'xdg-open', url])
      if (ran.exitCode !== 0) $.ui.toast('Could not open the Team office')
    }

    const team = await readTeam($, dir)
    const expanded = await read($, isOpen)
    // Active: has a task and is on it (working, waiting or blocked).
    const members = team?.agents.filter(m => m.mission && m.status !== 'idle' && m.status !== 'done') ?? []
    const task = (id: string | null) => team?.missions?.find(m => m.id === id)?.title ?? id

    const { Box, Button, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="column">
        <Box flexDirection="row" alignItems="center" gap={1}>
          <Text bold>{team?.feature || dir.slice(dir.lastIndexOf('/') + 1)}</Text>
          <Box flexGrow={1} />
          <Button key="office" label="Office" onPress={open} />
          <Button key="status" label={expanded ? 'Team Status ▴' : 'Team Status ▾'} onPress={() => update($, isOpen, x => !x)} />
        </Box>
        {expanded && (
          <Box flexDirection="column">
            {!team && <Text color="warning">Could not read the team file</Text>}
            {team && members.length === 0 && <Text dimColor>No one is working right now</Text>}
            {members.map(m => (
              <Box key={m.id} flexDirection="row" gap={1}>
                <Text bold>{m.role}</Text>
                <Text color={m.status === 'working' ? 'success' : m.status === 'blocked' ? 'error' : undefined}>{m.status}</Text>
                <Text dimColor wrap="truncate-end">{task(m.mission)}</Text>
              </Box>
            ))}
          </Box>
        )}
        {below}
      </Box>
    )
  }).catch(($, e, next) => next(e))
}
