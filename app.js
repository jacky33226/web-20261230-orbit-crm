import {
  $,
  esc,
  uid,
  icon as i,
  btn,
  dialog,
  popup,
  dismiss,
  toast,
  money,
  language,
  database,
} from './core.js'
import { messages } from './lang.js'
import { day, stages, owners, statuses, seed, localized, titleOf, subtotal } from './data.js'
const { pick, t, set, selector } = language('orbit.lang', messages)
const pages = ['pipeline', 'people', 'tasks', 'quotes', 'reports']
const glyphs = ['columns-3', 'users-round', 'list-checks', 'file-text', 'chart-no-axes-combined']
const kinds = ['deals', 'people', 'tasks', 'quotes']
const newLabels = ['newDeal', 'newPerson', 'newTask', 'newQuote']
const editLabels = ['editDeal', 'editPerson', 'editTask', 'editQuote']
const icons = ['briefcase-business', 'users-round', 'circle-check', 'file-text']
const letters = (x) =>
  x
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
const local = (x) => titleOf(x, pick)
const tt = (x) => esc(local(x))
const find = (k, id, s = data) => s[k].find((a) => a.id === id)
const person = (d) => find('people', d.person)
const deal = (a) => find('deals', a.deal)
const sum = (a) => a.reduce((v, d) => v + d.value, 0)
const net = (a) => a.filter((d) => d.stage === 4)
const current = (a) => a.filter((d) => d.stage < 4)
const ratio = (a) => {
  const closed = a.filter((d) => d.stage >= 4)
  return closed.length ? Math.round((100 * net(a).length) / closed.length) + '%' : '—'
}
const chip = (n, txt) => `<span class="chip c${n}">${txt}</span>`
const stage = (d) => chip(d.stage, t(stages[d.stage]))
const user = (n, label = true) =>
  `<span class="user"><span class="face a${n}" title="${owners[n]}">${letters(owners[n])}</span>${label ? owners[n] : ''}</span>`
const brand = () =>
  `<a class="logo" href="#pipeline"><img width="37" src="assets/logo.svg" alt="">Orbit <span>CRM</span></a>`
const mark = (p) => `<span class="mark m${data.people.indexOf(p) % 8}">${esc(letters(p.company))}</span>`
const who = (p) => `<span class="who">${mark(p)}<strong>${esc(p.company)}</strong></span>`
const dateText = (x) =>
  new Date(x + 'T12:00:00').toLocaleDateString(document.documentElement.lang, {
    month: 'short',
    day: 'numeric',
    ...(x.slice(0, 4) !== day().slice(0, 4) ? { year: 'numeric' } : {}),
  })
const tasksDue = () => data.tasks.filter((a) => !a.done && a.date <= day())
const action = (name, label, icon = 'plus', cls = 'primary') => btn(name, i(icon, 17) + t(label), cls)
const options = (arr, current) =>
  arr
    .map(
      ([v, l]) =>
        `<option value="${esc(v)}" ${String(v) === String(current) ? 'selected' : ''}>${esc(l)}</option>`,
    )
    .join('')
const filter = (name, label, arr, val) =>
  `<label class="choose">${i(name === 'sort' ? 'arrow-down-up' : name === 'owner' ? 'user-round' : 'list-filter', 16)}<select aria-label="${t(label)}" id="${name}">${options(arr, val)}</select>${i('chevron-down', 14)}</label>`
const seg = (name, labels, value, syms = []) =>
  `<div class="seg">${labels.map((x, j) => btn(name + ':' + j, (syms.length ? i(syms[j], 16) : '') + t(x), '', '', `aria-pressed="${value === j}"`)).join('')}</div>`
const table = (cols, rows) =>
  `<div class="table">${rows.length ? `<div class="thead">${cols.map((x) => '<span>' + t(x) + '</span>').join('')}</div>` + rows.map((cells) => `<div class="tr">${cells.map((x, n) => `<div class="cell" data-label="${t(cols[n])}">${x}</div>`).join('')}</div>`).join('') : empty()}</div>`
let data,
  commit,
  page,
  query = '',
  owner = '',
  sort = 'recent',
  status = 0,
  mode = 0,
  taskFilter = 0,
  quoteFilter = '',
  editing,
  drag
function reset() {
  owner = ''
  sort = 'recent'
  query = ''
  status = 0
  taskFilter = 0
  quoteFilter = ''
}
const contains = (...args) => args.flat().join(' ').toLowerCase().includes(query.trim().toLowerCase())
const matchPerson = (p) => contains(p.company, p.contact, p.email, p.phone)
const match = (d) => matchPerson(person(d)) || contains(d.title, d.note)
const own = (d) => owner === '' || Number(owner) === d.owner
const empty = () =>
  `<div class="empty">${i('search', 26)}<p>${t('noMatch')}</p>${btn('clear', t('clear'), 'outline')}</div>`
function navigation() {
  return `<div class="navtitle">${t('work')}</div><nav>${pages.map((p, j) => `<a href="#${p}" ${p === page ? 'aria-current="page"' : ''}>${i(glyphs[j])}${t(p)}${p === 'tasks' && tasksDue().length ? '<b>' + tasksDue().length + '</b>' : ''}</a>`).join('')}</nav>`
}
function shell() {
  return `<a href="#main" class="skip">${t('skip')}</a><aside>${brand()}${navigation()}<div class="flexspace"></div>
<div class="info"><b>${i('layers', 16)} ${t('demo')}</b><p>${t('local')}</p></div>
<div class="profile row">${user(0, false)}<div><strong>Mia Chen</strong><small>${t('profile')}</small></div></div></aside>
<div class="workspace"><header class="line"><div class="row">${btn('nav', i('menu'), 'ico smallnav', t('menu'))}<span class="crumb">${i('layers')}${t('desk')}${i('chevron-right', 16)}<b>${t(page)}</b></span><span class="compact">${brand()}</span></div>
<div class="row controls">${selector()}${btn('alerts', i('bell', 20) + (tasksDue().length ? '<span></span>' : ''), 'ico bell', t('alerts'))}${user(0, false)}</div></header>
<main id="main" tabindex="-1"><div class="line heading"><h1>${t(page)}</h1><div class="row">${page === 'reports' ? action('export', 'export', 'download', 'outline') : action('create:' + kinds[pages.indexOf(page)], newLabels[pages.indexOf(page)])}</div></div>
${
  page === 'reports'
    ? ''
    : `<div class="toolbar">${page === 'pipeline' ? seg('status', ['active', 'won', 'lost'], status) : page === 'tasks' ? seg('taskFilter', ['open', 'today', 'late', 'done', 'all'], taskFilter) : ''}
<label class="search">${i('search', 17)}<input type="search" id="query" aria-label="${t('search')}" placeholder="${t(page === 'pipeline' ? 'find' : 'search')}" value="${esc(query)}"></label>
${page === 'pipeline' || page === 'tasks' ? filter('owner', 'owner', [['', t('allOwners')], ...owners.map((x, j) => [j, x])], owner) : ''}
${
  page === 'pipeline'
    ? filter(
        'sort',
        'sort',
        ['recent', 'biggest', 'soon'].map((x) => [x, t(x)]),
        sort,
      ) + seg('mode', ['board', 'list'], mode, ['columns-3', 'list'])
    : ''
}
${page === 'quotes' ? filter('quoteFilter', 'status', [['', t('all')], ...statuses.map((x, j) => [j, t(x)])], quoteFilter) : ''}</div>`
}
<div id="content">${content()}</div><footer>${t('demo')} · ${t('local')}</footer></main></div>`
}
function render() {
  const focused = document.activeElement?.id === 'query',
    pos = focused ? $('#query').selectionStart : 0
  const active = document.activeElement?.closest('button[data-act]')?.dataset.act
  $('#app').innerHTML = shell()
  if (focused && $('#query')) {
    $('#query').focus()
    $('#query').setSelectionRange(pos, pos)
  }
  if (!dialog.open && active) $('[data-act="' + CSS.escape(active) + '"]')?.focus({ preventScroll: true })
}
function content() {
  return { pipeline, people, tasks, quotes, reports }[page]()
}
function card(d) {
  const next = data.tasks.filter((a) => a.deal === d.id && !a.done).sort(byDate)[0]
  return `<button type="button" class="card" data-act="details:${d.id}" draggable="true" data-id="${d.id}"><span class="line">${who(person(d))}${i('grip-vertical', 16)}</span>
<strong class="title">${tt(d.title)}</strong><strong class="amount">${money(d.value)}</strong>
<span class="line meta"><span title="${t('dueLabel')}">${i('calendar-days', 15)}${dateText(d.date)}</span>${next ? `<span class="dueicon ${next.date < day() ? 'bad' : ''}" title="${t('tasks')} · ${next.date}">${i('list-checks', 16)}</span>` : ''}${user(d.owner, false)}</span></button>`
}
function pipeline() {
  const list = data.deals
    .filter((d) => own(d) && match(d) && (status ? d.stage === status + 3 : d.stage < 4))
    .sort((a, b) =>
      sort === 'recent' ? b.updated - a.updated : sort === 'biggest' ? b.value - a.value : byDate(a, b),
    )
  const amount = `<div class="summary"><span>${t('count')} <strong>${list.length}</strong></span><span>${t('amt')} <strong>${money(sum(list))}</strong></span></div>`
  if (!list.length && (query || owner !== '' || status)) return amount + empty()
  if (mode || status) return amount + dealList(list)
  return (
    amount +
    `<div class="board">${stages
      .slice(0, 4)
      .map((s, j) => {
        const arr = list.filter((d) => d.stage === j)
        return `<section data-stage="${j}" class="lane c${j}"><div class="lanehead"><div class="line"><h2><span></span>${t(s)}<b>${arr.length}</b></h2>${btn('inStage:' + j, i('plus', 18), 'ico', t('newDeal') + ' · ' + t(s))}</div><p>${money(sum(arr))}</p></div>${arr.map(card).join('') || '<p class="empty">' + t('noDeals') + '</p>'}</section>`
      })
      .join('')}</div>`
  )
}
function dealList(list) {
  return table(
    ['deal', 'customer', 'stage', 'owner', 'value', 'closeDate'],
    list.map((d) => [
      btn('details:' + d.id, tt(d.title), 'link'),
      esc(person(d).company),
      stage(d),
      user(d.owner),
      money(d.value),
      d.date,
    ]),
  )
}
function people() {
  return table(
    ['customer', 'contact', 'email', 'phone', 'track', 'amt'],
    data.people.filter(matchPerson).map((p) => {
      const list = current(data.deals.filter((d) => d.person === p.id))
      return [
        btn('client:' + p.id, who(p), 'link'),
        esc(p.contact),
        esc(p.email) || '—',
        esc(p.phone) || '—',
        list.length,
        money(sum(list)),
      ]
    }),
  )
}
function byDate(a, b) {
  return a.date.localeCompare(b.date)
}
function taskRow(a) {
  const d = deal(a)
  return `<div class="taskrow">${btn('toggle:' + a.id, i(a.done ? 'circle-check' : 'circle-dashed', 22), 'ico', t(a.done ? 'undo' : 'finish') + ' · ' + local(a.title))}
<div class="grow">${btn('edit:tasks:' + a.id, tt(a.title), a.done ? 'done' : 'link')}<p class="muted">${esc(person(d).company)} · ${tt(d.title)}</p></div>
${chip(a.done ? 4 : a.date < day() ? 5 : a.date === day() ? 2 : 0, t(a.done ? 'done' : a.date < day() ? 'late' : a.date === day() ? 'today' : 'coming'))}
<small>${a.date}</small>${user(d.owner, false)}${btn('edit:tasks:' + a.id, i('pencil', 16), 'ico', t('editTask') + ' · ' + local(a.title))}</div>`
}
function tasks() {
  const list = data.tasks
    .filter(
      (a) =>
        own(deal(a)) &&
        (match(deal(a)) || contains(a.title)) &&
        [!a.done, !a.done && a.date === day(), !a.done && a.date < day(), a.done, true][taskFilter],
    )
    .sort(byDate)
  return `<section class="box">${list.map(taskRow).join('') || empty()}</section>`
}
const qStatus = (q) =>
  chip(
    [0, 3, 4, 5][q.status],
    t(statuses[q.status]) + (q.date < day() && q.status < 2 ? ' · ' + t('expired') : ''),
  )
const ref = (q) => 'Q-' + q.number
function quotes() {
  return table(
    ['quote', 'customer', 'deal', 'total', 'until', 'status', 'edit'],
    data.quotes
      .filter(
        (q) =>
          (quoteFilter === '' || q.status === Number(quoteFilter)) &&
          (match(deal(q)) ||
            contains(ref(q), q.company, q.contact, q.title, ...q.lines.map((l) => l.item))),
      )
      .map((q) => [
        btn('quote:' + q.id, ref(q), 'link'),
        esc(q.company),
        tt(q.title),
        money(subtotal(q)),
        q.date,
        qStatus(q),
        btn('edit:quotes:' + q.id, i('pencil', 16), 'ico', t('editQuote') + ' · ' + ref(q)),
      ]),
  )
}
function reports() {
  const list = data.deals,
    parts = stages.map((s, j) => sum(list.filter((d) => d.stage === j)))
  return `<div class="stats">${[
    ['track', current(list).length],
    ['amt', money(sum(current(list)))],
    ['revenue', money(sum(net(list)))],
    ['rate', ratio(list)],
  ]
    .map(
      ([s, v], j) =>
        `<div class="box"><span>${i(['briefcase-business', 'wallet', 'trophy', 'target'][j])}${t(s)}</span><strong>${v}</strong></div>`,
    )
    .join('')}</div><p class="muted">${t('allTime')} · ${t('ratio')}</p>
<section class="box chart"><h2>${t('byStage')}</h2>${parts.map((v, j) => `<div class="bar c${j}"><b>${t(stages[j])}</b><span><span style="width:${(100 * v) / Math.max(1, ...parts)}%"></span></span><strong>${money(v)}</strong></div>`).join('')}</section><h2>${t('byOwner')}</h2>${table(
    ['owner', 'count', 'track', 'won', 'lost', 'revenue', 'rate'],
    owners.map((x, j) => {
      const a = list.filter((d) => d.owner === j)
      return [
        user(j),
        a.length,
        current(a).length,
        net(a).length,
        a.filter((d) => d.stage === 5).length,
        money(sum(net(a))),
        ratio(a),
      ]
    }),
  )}`
}

// Dialogs remain open across external updates. Actions must use the version the user saw.
let shown
const show = (title, body, cls = '') => {
  shown = data
  popup(title, body + '<p class="err" role="alert"></p>', t('close'), cls)
}
const label = (key, html) => `<label class="field">${t(key)}${html}</label>`
const input = (key, value = '', type = 'text', required = true, attrs = '') =>
  label(
    key,
    `<input name="${key}" value="${esc(value)}" type="${type}" ${required ? 'required' : ''} ${type === 'date' ? 'min="2000-01-01" max="2100-12-31"' : ''} ${attrs}>`,
  )
const select = (key, arr, value, disable = false) =>
  label(key, `<select name="${key}" ${disable ? 'disabled' : ''}>${options(arr, value)}</select>`)
const pair = (a, b) => `<div class="pair">${a}${b}</div>`
const noBlank = (x) => {
  const v = x?.trim()
  if (!v) throw Error('required')
  return v
}
function amount(x) {
  if (!/^[0-9]+$/.test(x) || Number(x) < 1 || Number(x) > 999999999) throw Error('invalid')
  return Number(x)
}
function line(l = { item: '', qty: 1, unit: '' }) {
  return `<div class="qline">${input('item', local(l.item), 'text', true, 'data-prev="' + esc(JSON.stringify(l.item)) + '"')}${input('qty', l.qty, 'text', true, 'inputmode="numeric"')}${input('unit', l.unit, 'text', true, 'inputmode="numeric"')}${btn('removeLine', i('trash-2', 16), 'ico', t('remove'))}</div>`
}
function readQuote() {
  const lines = [...document.querySelectorAll('.qline')].map((row) => {
    const item = $('[name=item]', row)
    return {
      item: localized(JSON.parse(item.dataset.prev), item.value.trim(), pick),
      qty: amount($('[name=qty]', row).value),
      unit: amount($('[name=unit]', row).value),
    }
  })
  const total = subtotal({ lines })
  if (!lines.length || total > 999999999) throw Error('invalid')
  return { lines, total }
}
function totalQuote() {
  try {
    $('#total').textContent = money(readQuote().total)
  } catch {
    $('#total').textContent = '—'
  }
  const controls = document.querySelectorAll('.qline button')
  controls.forEach((b, j) => {
    b.disabled = controls.length === 1
    b.setAttribute('aria-label', t('remove') + ' · ' + t('item') + ' ' + (j + 1))
  })
}
function recipient(s, id) {
  const d = find('deals', id, s)
  const p = find('people', d.person, s)
  return { company: p.company, contact: p.contact, title: d.title }
}
const recipientName = (r) => [r.company, r.contact, local(r.title)].join(' · ')
function form(k, obj, opts = {}) {
  editing = { k, obj, seen: data }
  const a = obj || {},
    idx = kinds.indexOf(k)
  const linkDeal = select(
    'deal',
    k === 'quotes' && obj
      ? [[a.deal, recipientName(a)]]
      : data.deals.map((d) => [
          d.id,
          k === 'quotes'
            ? recipientName(recipient(data, d.id))
            : person(d).company + ' · ' + local(d.title),
        ]),
    a.deal || opts.deal,
    !!obj && k === 'quotes',
  )
  let html = ''
  if (k === 'people')
    html =
      input('company', a.company, 'text', true, 'autofocus') +
      input('contact', a.contact) +
      input('email', a.email, 'email', false) +
      input('phone', a.phone, 'tel', false)
  if (k === 'deals')
    html =
      input('title', local(a.title), 'text', true, 'autofocus') +
      select(
        'customer',
        data.people.map((p) => [p.id, p.company]),
        a.person || opts.person,
        !!obj,
      ) +
      pair(
        input('value', a.value, 'text', true, 'inputmode="numeric"'),
        input('closeDate', a.date || day(14), 'date'),
      ) +
      pair(
        select(
          'owner',
          owners.map((x, j) => [j, x]),
          a.owner ?? owner,
        ),
        select(
          'stage',
          stages.map((x, j) => [j, t(x)]),
          a.stage ?? opts.stage ?? 0,
        ),
      )
  if (k === 'tasks')
    html =
      input('task', local(a.title), 'text', true, 'autofocus') +
      linkDeal +
      input('due', a.date || day(), 'date')
  if (k === 'quotes')
    html =
      linkDeal +
      pair(
        input('until', a.date || day(14), 'date'),
        select(
          'status',
          statuses.map((s, j) => [j, t(s)]),
          a.status ?? 0,
        ),
      ) +
      `<div class="qitems">${(a.lines || [{ item: '', qty: 1, unit: '' }]).map(line).join('')}</div><div class="line">${action('addLine', 'addLine', 'plus', 'outline')}<strong>${t('total')} <span id="total"></span></strong></div>`
  show(
    t(obj ? editLabels[idx] : newLabels[idx]),
    `<form id="editor">${html}${label('note', `<textarea name="note" rows="2">${esc(a.note)}</textarea>`)}<p class="muted">${t(k === 'quotes' ? 'quoteTip' : 'local')}</p>
<div class="actions">${k === 'tasks' && obj ? action('deleteTask:' + a.id, 'remove', 'trash-2', 'outline bad') : ''}${btn('close', t('cancel'), 'outline')}<button type="submit" class="primary">${i('check', 16)}${t('save')}</button></div></form>`,
    k === 'quotes' ? 'wide' : '',
  )
  if (k === 'quotes') {
    totalQuote()
    const target = $('select[name=deal]')
    target.closest('label').insertAdjacentHTML('afterend', '<p class="recipient"></p>')
    const display = () => {
      $('.recipient').textContent = target.selectedOptions[0].textContent
      $('.err', dialog).replaceChildren()
      editing.pending = null
    }
    target.addEventListener('change', display)
    display()
  }
}
function verify(s, k, obj) {
  if (!obj) throw Error('stale')
  const a = find(k, obj.id, s)
  if (!a || a.rev !== obj.rev) throw Error('stale')
  return a
}
async function save() {
  const { k, obj, seen } = editing
  const editor = $('#editor')
  const v = Object.fromEntries(new FormData($('#editor')))
  const a = { ...obj, id: obj?.id || uid(), note: v.note.trim(), rev: (obj?.rev || 0) + 1 }
  if (k === 'people')
    Object.assign(a, {
      company: noBlank(v.company),
      contact: noBlank(v.contact),
      email: v.email.trim(),
      phone: v.phone.trim(),
    })
  if (k === 'deals')
    Object.assign(a, {
      title: localized(a.title, noBlank(v.title), pick),
      person: a.person || v.customer,
      stage: Number(v.stage),
      owner: Number(v.owner),
      value: amount(v.value),
      date: v.closeDate,
      updated: Date.now(),
    })
  if (k === 'tasks')
    Object.assign(a, {
      title: localized(a.title, noBlank(v.task), pick),
      date: v.due,
      done: a.done || false,
      deal: v.deal,
    })
  if (k === 'quotes') {
    const { lines } = readQuote()
    lines.forEach((l) => noBlank(local(l.item)))
    Object.assign(a, { lines, date: v.until, status: Number(v.status), deal: a.deal || v.deal })
  }
  await commit((s) => {
    if (
      k === 'people' &&
      s.people.some((p) => p.id !== a.id && p.company.toLowerCase() === a.company.toLowerCase())
    )
      throw Error('duplicate')
    if (k === 'deals') verify(s, 'people', find('people', a.person, seen))
    if (k === 'tasks') {
      const d = verify(s, 'deals', find('deals', a.deal, seen))
      verify(s, 'people', find('people', d.person, seen))
    }
    if (k === 'quotes') {
      const created = obj ? obj.created : day()
      if (a.date < created) throw Error('badUntil')
      if (!obj) {
        const current = recipient(s, a.deal)
        if (JSON.stringify(current) !== JSON.stringify(recipient(seen, a.deal))) {
          throw Object.assign(Error('checkRecipient'), {
            pending: { snapshot: s, id: a.deal, current, editor },
          })
        }
        Object.assign(a, current, { created, number: ++s.serial })
      }
    }
    if (obj) Object.assign(verify(s, k, obj), a)
    else s[k].unshift(a)
  })
  if (!editor.isConnected || !dialog.open) return
  dismiss()
  if (k === 'quotes') preview(a)
  else if (k === 'people') client(a)
  else if (k === 'deals') details(a)
  else {
    if (page === 'tasks') {
      reset()
      taskFilter = a.done ? 3 : 0
      render()
    }
    toast(t('saved'))
  }
}
const info = (label, value) =>
  `<div class="infoRow"><small>${t(label)}</small><strong>${value || '—'}</strong></div>`
const section = (name, act, html) =>
  `<div class="section"><h3 class="line">${t(name)}${act}</h3>${html}</div>`
function client(p) {
  const ds = data.deals.filter((d) => d.person === p.id)
  show(
    t('clientDetails'),
    `<div class="line titleline">${who(p)}${action('edit:people:' + p.id, 'edit', 'pencil', 'outline')}</div>${info('contact', esc(p.contact))}${info('email', esc(p.email))}${info('phone', esc(p.phone))}${info('note', esc(p.note))}
${section('pipeline', action('forClient:' + p.id, 'newDeal', 'plus', 'outline'), ds.map((d) => `<div class="rel">${btn('details:' + d.id, tt(d.title), 'link')}${stage(d)}<b>${money(d.value)}</b></div>`).join('') || '<small>' + t('noDeals') + '</small>')}`,
    'wide',
  )
}
let inspected
function details(d) {
  inspected = d
  show(
    t('details'),
    `<div class="line titleline"><h2>${tt(d.title)}</h2>${action('edit:deals:' + d.id, 'edit', 'pencil', 'outline')}</div>
<div class="line titleline">${btn('client:' + d.person, who(person(d)), 'link')}${user(d.owner)}</div>${info('value', money(d.value))}${info('closeDate', d.date)}${d.note ? info('note', esc(d.note)) : ''}
<div class="progress">${select(
      'stage',
      stages.map((s, j) => [j, t(s)]),
      d.stage,
    )}${action('stage', 'change', 'check', 'outline')}</div>
<div class="line">${d.stage < 4 ? action('move:4', 'markWon', 'trophy', 'win') + action('move:5', 'markLost', 'circle-x', 'loss') : action('move:0', 'reopen', 'arrow-left', 'outline')}</div>
${section(
  'tasks',
  action('forDeal:tasks:' + d.id, 'newTask', 'plus', 'outline'),
  data.tasks
    .filter((a) => a.deal === d.id)
    .sort(byDate)
    .map(taskRow)
    .join('') || '<small>' + t('noneTasks') + '</small>',
)}
${section(
  'quotes',
  action('forDeal:quotes:' + d.id, 'newQuote', 'plus', 'outline'),
  data.quotes
    .filter((q) => q.deal === d.id)
    .map(
      (q) =>
        `<div class="rel">${btn('quote:' + q.id, ref(q), 'link')}${qStatus(q)}<b>${money(subtotal(q))}</b></div>`,
    )
    .join('') || '<small>' + t('noneQuotes') + '</small>',
)}`,
    'wide',
  )
}
function preview(q) {
  show(
    t('preview'),
    `<div class="sheet"><div class="line">${brand()}<b>${ref(q)}</b></div>
<h2>${t('quote')} · ${tt(q.title)}</h2><p>${esc(q.company)} · ${esc(q.contact)}</p>${info('created', q.created)}${info('until', q.date)}${info('status', qStatus(q))}
<div class="invoice">${['item', 'qty', 'unit', 'total'].map((x) => '<b>' + t(x) + '</b>').join('')}${q.lines.map((l) => `<span>${tt(l.item)}</span><span>${l.qty}</span><span>${money(l.unit)}</span><span>${money(l.unit * l.qty)}</span>`).join('')}</div><h3 class="line">${t('total')}<span>${money(subtotal(q))}</span></h3><p class="memo">${esc(q.note)}</p><p class="muted">${t('demo')} · ${t('permanent')}</p></div><div class="actions noprint">${action('edit:quotes:' + q.id, 'edit', 'pencil', 'outline')}${action('print', 'printQuote', 'printer')}</div>`,
    'wide',
  )
}
function exportCSV() {
  const rows = [
    ['customer', 'deal', 'stage', 'owner', 'value', 'closeDate'].map(t),
    ...data.deals.map((d) => [
      person(d).company,
      local(d.title),
      t(stages[d.stage]),
      owners[d.owner],
      d.value,
      d.date,
    ]),
  ]
  const quote = (v) =>
    '"' +
    String(v)
      .replace(/^([\s\uFEFF]*[=+@-])/, "'$1")
      .replaceAll('"', '""') +
    '"'
  const url = URL.createObjectURL(
    new Blob(['\uFEFF' + rows.map((r) => r.map(quote).join(',')).join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = 'Orbit-' + day() + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
async function move(d, n) {
  await commit((s) => {
    const a = verify(s, 'deals', d)
    a.stage = n
    a.updated = Date.now()
    a.rev++
  })
  dismiss()
  toast(t('saved') + ' · ' + t(stages[n]))
}
function route() {
  dismiss()
  page = pages.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'pipeline'
  reset()
  render()
  window.scrollTo(0, 0)
}
let busy = false
async function run(fn) {
  if (busy) return
  busy = true
  try {
    await fn()
  } catch (e) {
    const text = t(messages[e.message] ? e.message : 'failed')
    if (dialog.open && $('.err', dialog)) {
      const warning = $('.err', dialog)
      warning.textContent = text
      if (e.pending && e.pending.editor.isConnected) {
        editing.pending = e.pending
        warning.insertAdjacentHTML(
          'beforeend',
          '<p>' +
            esc(recipientName(e.pending.current)) +
            '</p>' +
            action('acceptRecipient', 'acceptRecipient', 'check', 'outline'),
        )
      }
      warning.scrollIntoView({ block: 'nearest' })
    } else toast(text)
  } finally {
    busy = false
  }
}
async function act(a, x, id, b) {
  if (a === 'retry') return location.reload()
  if (a === 'close') return dismiss()
  if (a === 'nav') return show(t('menu'), navigation())
  if (a === 'alerts')
    return show(
      t('alerts'),
      tasksDue().sort(byDate).map(taskRow).join('') || '<p>' + t('noAlerts') + '</p>',
      'wide',
    )
  if (a === 'create') return form(x)
  const source = b?.closest('dialog') ? shown : data
  if (a === 'edit') return form(x, verify(data, x, find(x, id, source)))
  if (a === 'details') return details(find('deals', x))
  if (a === 'client') return client(find('people', x))
  if (a === 'quote') return preview(find('quotes', x))
  if (a === 'forClient') return form('deals', null, { person: x })
  if (a === 'forDeal') return form(x, null, { deal: id })
  if (a === 'inStage') return form('deals', null, { stage: Number(x) })
  if (a === 'stage' || a === 'move') return move(inspected, Number(x ?? $('[name=stage]').value))
  if (a === 'toggle') {
    const task = find('tasks', x, source)
    await commit((s) => {
      const a = verify(s, 'tasks', task)
      a.done = !task.done
      a.rev++
    })
    if (dialog.open) {
      if ($('[name=stage]', dialog)) details(find('deals', inspected.id))
      else await act('alerts')
    }
    return
  }
  if (a === 'deleteTask')
    return show(
      t('remove'),
      `<p>${t('removeAsk')}</p><div class="actions">${btn('close', t('cancel'), 'outline')}${action('confirmDelete', 'remove', 'trash-2')}</div>`,
    )
  if (a === 'confirmDelete') {
    await commit((s) => {
      const task = verify(s, 'tasks', editing.obj)
      s.tasks.splice(s.tasks.indexOf(task), 1)
    })
    return dismiss()
  }
  if (a === 'acceptRecipient') {
    const target = $('select[name=deal]'),
      pending = editing.pending
    if (!pending || pending.id !== target.value) throw Error('stale')
    editing.seen = pending.snapshot
    target.innerHTML = options(
      editing.seen.deals.map((d) => [d.id, recipientName(recipient(editing.seen, d.id))]),
      pending.id,
    )
    target.dispatchEvent(new Event('change'))
    target.scrollIntoView({ block: 'center' })
    target.focus({ preventScroll: true })
    return
  }
  if (a === 'addLine') {
    $('.qitems').insertAdjacentHTML('beforeend', line())
    totalQuote()
    $('.qline:last-child input').focus()
    return
  }
  if (a === 'removeLine') {
    b.closest('.qline').remove()
    return totalQuote()
  }
  if (a === 'print') return window.print()
  if (a === 'export') return exportCSV()
  if (a === 'status') status = Number(x)
  if (a === 'mode') mode = Number(x)
  if (a === 'taskFilter') taskFilter = Number(x)
  if (a === 'clear') reset()
  render()
}
document.addEventListener('click', (e) => {
  if (e.target.closest('.skip')) {
    e.preventDefault()
    $('#main').focus()
    return
  }
  const nav = e.target.closest('a[href^="#"]')
  if (nav) {
    e.preventDefault()
    const url = nav.getAttribute('href')
    if (location.hash !== url) history.pushState(null, '', url)
    route()
    return
  }
  const b = e.target.closest('[data-act]')
  if (!b) return
  const [a, x, id] = b.dataset.act.split(':')
  run(() => act(a, x, id, b))
})
document.addEventListener('submit', (e) => {
  e.preventDefault()
  run(save)
})
document.addEventListener('input', (e) => {
  if (e.target.closest('#editor') && !$('[data-act=acceptRecipient]')) $('.err', dialog).textContent = ''
  if (e.target.id === 'query') {
    query = e.target.value
    $('#content').innerHTML = content()
  }
  if (e.target.closest('.qline')) totalQuote()
})
document.addEventListener('change', (e) => {
  const { id, value } = e.target
  if (id === 'lang') set(value)
  else if (id === 'owner') owner = value
  else if (id === 'sort') sort = value
  else if (id === 'quoteFilter') quoteFilter = value
  else return
  render()
})
document.addEventListener('dragstart', (e) => {
  const el = e.target.closest('[data-id]')
  if (!el) return
  drag = find('deals', el.dataset.id)
  e.dataTransfer.setData('text/plain', drag.id)
  e.dataTransfer.effectAllowed = 'move'
})
function unhighlight() {
  document.querySelectorAll('.over').forEach((n) => n.classList.remove('over'))
}
document.addEventListener('dragend', () => {
  drag = null
  unhighlight()
})
document.addEventListener('dragover', (e) => {
  const el = e.target.closest('.lane')
  if (!drag || !el) return
  e.preventDefault()
  unhighlight()
  el.classList.add('over')
})
document.addEventListener('drop', (e) => {
  const el = e.target.closest('.lane')
  if (!el || !drag) return
  e.preventDefault()
  unhighlight()
  const d = drag,
    n = Number(el.dataset.stage)
  if (d.stage !== n) run(() => move(d, n))
})
function failed() {
  dismiss()
  $('#app').innerHTML =
    `<main class="empty"><p>${t('failed')}</p>${btn('retry', t('retry'), 'outline')}</main>`
}
try {
  commit = await database('orbit.demo.v1', seed, (s) => {
    if (!s) return failed()
    data = s
    if (page) render()
  })
  route()
  window.addEventListener('popstate', route)
  let today = day()
  setInterval(() => {
    if (today !== day()) {
      today = day()
      render()
    }
  }, 30000)
} catch {
  failed()
}
