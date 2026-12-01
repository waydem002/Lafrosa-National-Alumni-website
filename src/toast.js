const listeners = new Set()
export const toast = (message, kind = 'ok') => listeners.forEach(l => l({ id: Date.now() + Math.random(), message, kind }))
export const onToast = fn => { listeners.add(fn); return () => listeners.delete(fn) }
