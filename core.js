import { paths } from './icons.js'
export const $ = (q, root = document) => root.querySelector(q)
export const icon = (name, size = 19) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${paths[name] || ''}</svg>`
export const esc = (x) =>
  String(x ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export const btn = (act, text, cls = '', label = '', extra = '') =>
  `<button type="button" data-act="${act}" class="${cls}" ${label ? 'aria-label="' + esc(label) + '" title="' + esc(label) + '"' : ''} ${extra}>${text}</button>`
export const money = (n) => 'NT$' + n.toLocaleString('en-US')
export const uid = () => crypto.randomUUID()
export const dialog = $('dialog')
export const locales = ['zh-Hant', 'en', 'ja']
export function language(key, dict) {
  let i = 0
  try {
    i = Math.max(0, locales.indexOf(localStorage.getItem(key)))
  } catch {}
  const pick = (a) => a[i]
  const t = (k) => pick(dict[k]?.split('|') || [k, k, k])
  const set = (n) => {
    i = Number(n)
    document.documentElement.lang = locales[i]
    try {
      localStorage.setItem(key, locales[i])
    } catch {
      toast(t('failed'))
    }
  }
  const selector = () =>
    `<label class="language">${icon('globe', 17)}<span>${pick(['繁中', 'EN', '日本語'])}</span>${icon('chevron-down', 14)}<select id="lang" aria-label="${pick(['繁中', 'EN', '日本語'])} · ${t('lang')}">${['繁體中文', 'English', '日本語'].map((label, j) => `<option value="${j}" ${i === j ? 'selected' : ''}>${label}</option>`).join('')}</select></label>`
  document.documentElement.lang = locales[i]
  return { pick, t, set, selector }
}
let timer
export function toast(message) {
  clearTimeout(timer)
  const n = $('#toast')
  ;(dialog.open ? dialog : document.body).append(n)
  n.textContent = message
  timer = setTimeout(() => (n.textContent = ''), 2800)
}
function reset() {
  document.body.append($('#toast'))
  $('#toast').textContent = ''
}
export function popup(title, body, close, cls = '') {
  reset()
  dialog.className = cls
  dialog.innerHTML = `<div class="modal-head"><h2 id="modal-title">${title}</h2>${btn('close', icon('x'), 'ico', close)}</div><div class="modal-body">${body}</div>`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  ;($('[autofocus]', dialog) || $('button', dialog))?.focus({ preventScroll: true })
}
export function dismiss() {
  reset()
  dialog.close()
  dialog.replaceChildren()
}
dialog.addEventListener('cancel', (e) => {
  e.preventDefault()
  dismiss()
})
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) {
    let r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismiss()
  }
})
// Validate and mutate the latest snapshot inside a single IndexedDB transaction.
export async function database(name, initial, onUpdate) {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1)
    req.onupgradeneeded = () =>
      req.result.createObjectStore('data').put({ ...initial(), version: 0 }, 'main')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
    req.onblocked = () => reject(Error('failed'))
  })
  db.onversionchange = () => db.close()
  const channel = window.BroadcastChannel ? new BroadcastChannel(name) : null
  let version = -1
  function transact(change) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction('data', change ? 'readwrite' : 'readonly')
      const store = tx.objectStore('data')
      const req = store.get('main')
      let snapshot, issue
      tx.onabort = () => reject(issue || Error('failed'))
      req.onsuccess = () => {
        try {
          snapshot = req.result
          if (!snapshot) throw Error('failed')
          if (change) {
            change(snapshot)
            snapshot.version++
            store.put(snapshot, 'main')
          }
        } catch (e) {
          issue = e
          tx.abort()
        }
      }
      tx.oncomplete = () => {
        if (change) channel?.postMessage(snapshot.version)
        if (snapshot.version > version) {
          version = snapshot.version
          onUpdate(snapshot, !!change)
        }
        resolve(snapshot)
      }
    })
  }
  const refresh = () => transact().catch(() => onUpdate(null, false))
  if (channel) channel.onmessage = refresh
  window.addEventListener('pageshow', refresh)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh()
  })
  await transact()
  return transact
}
