const GRADS = ['im-ava--g1', 'im-ava--g2', 'im-ava--g3', 'im-ava--g4', 'im-ava--g5', 'im-ava--g6']

export function gradOf(name) {
  let h = 0
  const s = String(name || '?')
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return GRADS[h % GRADS.length]
}

export function initialOf(name) {
  return String(name || '?').slice(-1)
}
