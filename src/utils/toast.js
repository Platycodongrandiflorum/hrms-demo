const ICONS = {
  success: '✓',
  error: '✕',
  warning: '!',
  info: 'i'
}

let host = null

function ensureHost() {
  if (host) return host
  host = document.createElement('div')
  host.className = 'pv-toasts'
  document.body.appendChild(host)
  return host
}

export function toast(message, type = 'success', duration = 2400) {
  const el = document.createElement('div')
  el.className = `pv-toast pv-toast--${type}`
  el.innerHTML = `<span class="pv-toast__ico">${ICONS[type] || ICONS.info}</span><span>${message}</span>`
  ensureHost().appendChild(el)
  setTimeout(() => {
    el.style.opacity = '0'
    el.style.transition = 'opacity .2s'
    setTimeout(() => el.remove(), 220)
  }, duration)
}

export const toastOk = (msg) => toast(msg, 'success')
export const toastErr = (msg) => toast(msg, 'error')
export const toastWarn = (msg) => toast(msg, 'warning')
export const toastInfo = (msg) => toast(msg, 'info')
