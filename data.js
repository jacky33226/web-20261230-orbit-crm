export function day(offset = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export const stages = ['new', 'qualified', 'proposed', 'negotiating', 'won', 'lost']
export const owners = ['Mia Chen', 'Ken Lin', 'Eva Wu', 'Leo Huang']
export const statuses = ['draft', 'sent', 'accepted', 'rejected']
export const localized = (old, value, pick) => (Array.isArray(old) && pick(old) === value ? old : value)
export const titleOf = (field, pick) => (Array.isArray(field) ? pick(field) : field)
export const subtotal = (q) => q.lines.reduce((v, l) => v + l.qty * l.unit, 0)
export function seed() {
  const samples = [
    ['Luma Studio', 'Nora Lee', '品牌官網改版|Brand website redesign|ブランドサイト改修', 128000, 0, 0, 6],
    ['Northline', 'Aaron Yu', '門市系統整合|Retail integration|店舗システム連携', 265000, 0, 1, 12],
    ['Mori Living', 'Ann Li', '電商平台建置|Online storefront|ECサイト構築', 180000, 0, 2, 15],
    ['Vertex Labs', 'Alex Sun', '年度技術顧問|Annual consulting|年間技術顧問', 480000, 1, 2, 5],
    ['Sola Coffee', 'June Ho', '會員 App 開發|Loyalty app|会員アプリ開発', 320000, 1, 0, 17],
    ['Aster Works', 'Jay Tan', '數據儀表板|Analytics dashboard|分析ダッシュボード', 156000, 1, 3, 18],
    ['Forma Design', 'Ivy Tsai', '設計系統導入|Design system|デザインシステム', 236000, 2, 1, 4],
    ['Pace Health', 'Ryan Ko', '線上預約平台|Booking platform|予約サービス', 398000, 2, 3, 8],
    ['Muse Audio', 'Kelly Lo', '新品上市活動|Product launch|新製品発表会', 98000, 2, 0, 13],
    ['Arc Cloud', 'Sam Gu', '企業雲端遷移|Cloud migration|クラウド移行', 680000, 3, 3, 2],
    ['Bloom Garden', 'Jane Chang', '季節行銷企劃|Seasonal campaign|季節の販促企画', 145000, 3, 2, 3],
    ['Oak & Co.', 'Lucas Tu', '品牌視覺設計|Visual identity|ビジュアル制作', 210000, 4, 1, -4],
    ['Nook Space', 'Lynn Yan', '室內攝影|Interior photography|内装撮影', 88000, 4, 0, -6],
    ['Wayfarer', 'James Yeh', '年度維護方案|Yearly support|年間保守契約', 360000, 5, 2, -5],
  ]
  const people = samples.map(([company, contact], j) => ({
    id: 'p' + j,
    company,
    contact,
    email: contact.split(' ')[0].toLowerCase() + '@example.com',
    phone: '',
    note: '',
    rev: 0,
  }))
  const deals = samples.map(([company, contact, title, value, stage, owner, offset], j) => ({
    id: 'd' + j,
    person: people[j].id,
    title: title.split('|'),
    value,
    stage,
    owner,
    date: day(offset),
    note: '',
    updated: Date.now() - j * 3600000,
    rev: 0,
  }))
  const tasks = [
    [0, '安排初次需求會議|Arrange discovery call|初回打ち合わせを調整', 0],
    [3, '確認年度服務範圍|Confirm annual scope|年間契約の範囲を確認', -1],
    [6, '電話確認提案內容|Call to review proposal|提案内容を電話で確認', 0],
    [9, '寄送合約草稿|Share contract draft|契約書の草案を共有', 1],
    [2, '彙整競品資料|Gather benchmarks|競合資料を整理', 3],
    [7, '追蹤報價回覆|Check quote feedback|見積回答を確認', 2],
    [10, '回覆客戶需求|Reply to client|顧客に返信', -2, true],
  ].map(([j, title, n, done = false], k) => ({
    id: 't' + k,
    deal: 'd' + j,
    title: title.split('|'),
    done,
    date: day(n),
    rev: 0,
  }))
  const quotes = [6, 7, 8, 9, 10, 11].map((j, k) => ({
    id: 'q' + k,
    number: 1001 + k,
    deal: 'd' + j,
    company: people[j].company,
    contact: people[j].contact,
    title: deals[j].title,
    created: day(-3),
    date: day(14),
    lines: [{ item: deals[j].title, qty: 1, unit: deals[j].value }],
    status: j === 11 ? 2 : 1,
    note: '',
    rev: 0,
  }))
  return { people, deals, tasks, quotes, serial: 1006 }
}
