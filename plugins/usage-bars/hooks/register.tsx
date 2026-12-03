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
    await onSubmit($)
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    await onTurnComplete($)
    return result
  })

  on('command.run', { command: 'usage-bars' }, async $ => {
    await openPane($)
    return { text: ctx().t.paneOpened }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || settings().density === 'status') return next(e)
    // A new chat can draw before any hook has taken a reading: take one now.
    const s = await loadSnap($)
    if (s === null) return next(e)
    return drawCard($, e, s, ctx())
  })

  on('ui.render', { component: 'Pane', requestId: PANE_ID }, async ($, e) => drawPane($, e, ctx()))
}
