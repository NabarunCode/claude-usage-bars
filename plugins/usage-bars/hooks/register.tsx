import type { Register } from 'claude-code'

import { drawCard, drawPane } from './card'
import { configure, ctx, loadSnap, onStart, onSubmit, onTurnComplete, openPane, PANE_ID, refresh, settings } from './runtime'

export const register: Register = (on, options) => {
  configure(options)

  on('session.start', async ($, e, next) => {
    const result = await next(e)
    await onStart($)
    return result
  })

  on('session.measure', async ($, e, next) => {
    const result = await next(e)
    await refresh($)
    return result
  })

  on('prompt.submit', async ($, e, next) => {
    // A slash command (/clear, /usage-bars) starts no reply to measure.
    if (!e.command) await onSubmit($)
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    // A helper agent finishing is not the end of the reply.
    if (!e.agentId) await onTurnComplete($)
    return result
  })

  on('command.run', { command: 'usage-bars' }, async $ => {
    await openPane($)
    return { text: ctx().t.paneOpened }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || settings().density === 'status') return next(e)
    const s = await loadSnap($)
    if (s === null) return next(e)
    return drawCard($, e, s, ctx())
  })

  on('ui.render', { component: 'Pane', requestId: PANE_ID }, async ($, e) => drawPane($, e, ctx()))
}
