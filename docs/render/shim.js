// Stands in for 'claude-code' when the screenshots are drawn in a browser.
export const atom = (o, init) => ({ ...o, init })
export const read = async ($, a) => ($.state.has(a.key) ? $.state.get(a.key) : a.init)
export const update = async ($, a, fn) => { $.state.set(a.key, fn(await read($, a))); $.redraw?.() }
