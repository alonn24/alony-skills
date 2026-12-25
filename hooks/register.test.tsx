import { expect, mock, test } from 'claude-code/testing'

const BAND = { plugin: 'alony-skills', surface: 'desktop', component: 'AbovePrompt', props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 10, bodyColumns: 80, scroll: {} as never, view: {} as never } } as const

const TEAM = {
  sessionId: 'me',
  feature: 'Weekly export',
  agents: [
    { id: 'eng', role: 'Engineer', status: 'working', mission: 'm1' },
    { id: 'qa', role: 'QA', status: 'idle', mission: null },
    { id: 'old', role: 'Gone', status: 'done', mission: null },
  ],
  missions: [{ id: 'm1', title: 'Build the PDF' }],
}

test('the button opens the newest office of this session', async ($, on) => {
  const ran: (readonly string[])[] = []
  on('session.id', () => ({ value: 'me' }))
  on('fs.read', (_, e) => ({ value: `window.TEAM = ${JSON.stringify({ ...TEAM, sessionId: e.path.includes('other') ? 'them' : 'me' })};\n` }))
  on('env.get', () => ({ value: '/t/' }))
  on('ui.render', ($, e) => {
    const { Box } = $.ui.resolve(e)
    return <Box />
  })
  on('fs.list', () => ({ value: ['old', 'new one', 'other session'].map(name => ({ name, kind: 'dir' as const, size: 0, mtimeMs: 0, isLink: false })) }))
  on('fs.stat', (_, e) => ({ value: { kind: 'file' as const, size: 1, mtimeMs: e.path.includes('other') ? 3 : e.path.includes('new one') ? 2 : 1, isLink: false, version: 1 } }))
  on('process.run', (_, e) => {
    ran.push(e.argv)
    return { value: { exitCode: 0, stdout: 'Darwin\n', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })

  const ui = await $.ui.mount(BAND)
  await ui.press({ key: 'office' })

  expect(ran[1]).toEqual(['open', 'file:///t/team-office/new%20one/team-view.html?src=team.js'])
  await ui.unmount()
})

test('Team Status lists only busy members and follows team.js', async ($, on) => {
  const clock = mock.clock(on)
  let team = TEAM
  let at = 1
  on('session.id', () => ({ value: 'me' }))
  on('env.get', () => ({ value: '/t/' }))
  on('fs.list', () => ({ value: [{ name: 'a', kind: 'dir' as const, size: 0, mtimeMs: 0, isLink: false }] }))
  on('fs.stat', () => ({ value: { kind: 'file' as const, size: 1, mtimeMs: at, isLink: false, version: 1 } }))
  on('fs.read', () => ({ value: `window.TEAM = ${JSON.stringify(team)};\n` }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.render', ($, e) => {
    const { Box } = $.ui.resolve(e)
    return <Box />
  })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount(BAND)
  expect(await ui.find({ text: 'Weekly export' })).toBeDefined()
  expect(await ui.find({ text: 'Build the PDF' })).toBeUndefined()

  await ui.press({ key: 'status' })
  expect(await ui.find({ text: 'Build the PDF' })).toBeDefined()
  expect(await ui.find({ text: 'QA' })).toBeUndefined()
  expect(await ui.find({ text: 'Gone' })).toBeUndefined()

  team = { ...TEAM, agents: TEAM.agents.map(a => ({ ...a, status: 'idle' })) }
  at = 2
  await clock.advance(2000)
  expect(await ui.find({ text: 'Build the PDF' })).toBeUndefined()
  expect(await ui.find({ text: 'No one is working right now' })).toBeDefined()
  await ui.unmount()
})
