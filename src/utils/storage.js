const PREFIX = 'hrms-demo:v1'
const STORE_PREFIX = `${PREFIX}:store:`

export function storageKey(id) {
  return `${STORE_PREFIX}${id}`
}

export function readStore(id) {
  try {
    const raw = localStorage.getItem(storageKey(id))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function writeStore(id, state) {
  try {
    localStorage.setItem(storageKey(id), JSON.stringify(state))
  } catch {
    /* ignore quota errors in demo */
  }
}

const NON_PERSISTED = new Set(['auth'])

export function piniaPersistPlugin({ store }) {
  if (NON_PERSISTED.has(store.$id)) return
  const saved = readStore(store.$id)
  if (saved) {
    try {
      store.$patch(saved)
    } catch {
      /* ignore malformed demo data */
    }
  }
  store.$subscribe(
    (_mutation, state) => {
      writeStore(store.$id, state)
    },
    { detached: true }
  )
}

export function clearAllDemoData() {
  const keys = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key && key.startsWith(PREFIX)) keys.push(key)
  }
  keys.forEach((key) => localStorage.removeItem(key))
  try {
    sessionStorage.clear()
  } catch {
    /* ignore */
  }
}

export const SESSION_KEY = `${PREFIX}:session`
export const SESSION_TEMP_KEY = `${PREFIX}:session-temp`
