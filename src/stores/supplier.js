import { defineStore } from 'pinia'
import {
  SUPPLIERS,
  PAYABLES,
  PAYMENTS,
  PROJECT_GROUPS,
  GROUP_MEMBERS,
  BIZ_UNITS,
  IMPORT_META,
  CLAIM_PEOPLE,
  CLAIM_DIFF_LINE,
  CLAIM_BAD_BILLS
} from '@/data/supplier'
import { now, today } from '@/utils/bizFormat'

/* ==========================================================================
   基础工具（与页面共享的金额/状态口径）
   ========================================================================== */
function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100
}

function clone(v) {
  return JSON.parse(JSON.stringify(v))
}

function pad(n, len) {
  let s = String(n)
  while (s.length < len) s = '0' + s
  return s
}

function addDays(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00')
  if (Number.isNaN(d.getTime())) return dateStr
  d.setDate(d.getDate() + Number(days || 0))
  return `${d.getFullYear()}-${pad(d.getMonth() + 1, 2)}-${pad(d.getDate(), 2)}`
}

/* ==========================================================================
   认领引擎：供应商文件行 → 人头行 / 整笔行 → 匹配人员与业务单元
   ========================================================================== */
const UNIT_UNKNOWN = {
  accountId: '—',
  customer: '未关联客户',
  svcPlanId: '',
  planName: '未挂服务方案',
  projectId: '__NOBIZ__',
  projectName: '未匹配业务单元'
}

function unitOf(bizRef) {
  return (bizRef && BIZ_UNITS[bizRef]) ? BIZ_UNITS[bizRef] : UNIT_UNKNOWN
}

function hashStr(s) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

/* 只有按「人」计价的计价项才展开成人头；份 / 次 / 项 等整笔计价 */
function buildClaimLines(p) {
  const out = []
  let seq = 0
  ;(p.lines || []).forEach((l, li) => {
    const headCount = String(l.unit || '').trim() === '人'
    let n = headCount ? Math.abs(Math.round(Number(l.qty) || 1)) : 1
    if (n < 1) n = 1
    if (n > 300) n = 300
    const neg = Number(l.qty) < 0 || Number(l.amount) < 0
    const absAmt = Math.abs(Number(l.amount) || 0)
    const each = round2(absAmt / n)
    for (let i = 0; i < n; i++) {
      seq += 1
      const lineId = `${p.id}#${li}-${i}`
      const h = hashStr(lineId)
      const person = CLAIM_PEOPLE[h % CLAIM_PEOPLE.length]
      let mode = 'matched'
      let personState = ''
      if (headCount) {
        if (!l.bizRef) {
          mode = '无业务批次'
        } else if (CLAIM_BAD_BILLS[p.id] && seq === 1) {
          mode = '查无此人'
        } else if (CLAIM_BAD_BILLS[p.id] && seq === 2) {
          mode = '无业务批次'
        } else {
          personState = h % 37 === 0 ? '离职' : ''
        }
      }
      const amt = i === n - 1 ? round2(absAmt - each * (n - 1)) : each
      const bizRef = mode === '无业务批次' ? '' : (l.bizRef || '')
      const u = unitOf(bizRef)
      out.push({
        id: lineId,
        seq,
        billId: p.id,
        lineIdx: li,
        item: l.item,
        unit: l.unit || '',
        headCount,
        personName: (headCount && mode !== '查无此人') ? person[0] : '',
        idNo: headCount ? person[1] : '',
        personState: headCount ? personState : '',
        amount: neg ? -amt : amt,
        bizRef,
        arRef: l.arRef || '',
        taxRate: l.taxRate || 0,
        matchType: mode,
        accountId: u.accountId,
        customer: u.customer,
        svcPlanId: u.svcPlanId,
        planName: u.planName,
        projectId: u.projectId,
        projectName: u.projectName,
        groupKey: bizRef || '__NOBIZ__',
        gkey: (mode === '无业务批次' || u.projectId === '__NOBIZ__') ? '__NOBIZ__' : `${u.projectId}|${u.svcPlanId}`,
        note: ''
      })
    }
  })
  return out
}

/* 行状态：异常优先，其次看本地覆盖，否则为「已自动归组、待确认」 */
function lineStatus(state, line) {
  if (state.claimOverrides[line.id]) return state.claimOverrides[line.id]
  if (!line.fixed && (line.matchType === '无业务批次' || line.matchType === '查无此人')) return 'error'
  return 'grouped'
}

function buildGroups(state, billId) {
  const lines = state.claimLinesMap[billId] || []
  const map = {}
  const order = []
  lines.forEach((l) => {
    if (!map[l.gkey]) {
      map[l.gkey] = {
        key: l.gkey,
        gkey: l.gkey,
        accountId: l.accountId,
        customer: l.customer,
        svcPlanId: l.svcPlanId,
        planName: l.planName,
        projectId: l.projectId,
        projectName: l.projectName,
        bizRefs: [],
        arRefs: [],
        rows: [],
        amount: 0,
        ok: 0,
        bad: 0,
        claimed: 0
      }
      order.push(l.gkey)
    }
    const g = map[l.gkey]
    g.rows.push(l)
    if (l.bizRef && g.bizRefs.indexOf(l.bizRef) < 0) g.bizRefs.push(l.bizRef)
    if (l.arRef && g.arRefs.indexOf(l.arRef) < 0) g.arRefs.push(l.arRef)
    g.amount = round2(g.amount + l.amount)
    const st = lineStatus(state, l)
    if (st === 'error' || st === 'held') {
      g.bad += 1
    } else {
      g.ok += 1
      if (st === 'claimed' || st === 'personal') g.claimed += 1
    }
  })
  const out = order.map((k) => map[k])
  out.sort((a, b) => (a.key === '__NOBIZ__' ? -1 : 0) - (b.key === '__NOBIZ__' ? -1 : 0))
  return out
}

function buildClaimStat(state, billId) {
  const lines = state.claimLinesMap[billId] || []
  const o = {
    total: 0, amount: 0, grouped: 0, groupedAmt: 0, bad: 0, badAmt: 0,
    claimed: 0, claimedAmt: 0, held: 0, personal: 0, errHandled: 0, leave: 0, nonHead: 0
  }
  lines.forEach((l) => {
    const st = lineStatus(state, l)
    o.total += 1
    o.amount = round2(o.amount + l.amount)
    if (l.personState === '离职') o.leave += 1
    if (!l.headCount) o.nonHead += 1
    if (st === 'error') {
      o.bad += 1
      o.badAmt = round2(o.badAmt + l.amount)
    } else {
      o.grouped += 1
      o.groupedAmt = round2(o.groupedAmt + l.amount)
    }
    if (st === 'claimed' || st === 'personal') {
      o.claimed += 1
      o.claimedAmt = round2(o.claimedAmt + l.amount)
    }
    if (st === 'held') o.held += 1
    if (st === 'personal') o.personal += 1
    if (l.matchType !== 'matched' && st !== 'error') o.errHandled += 1
  })
  const gl = buildGroups(state, billId)
  o.groupDone = gl.filter((g) => g.bad === 0 && g.ok > 0 && g.claimed === g.ok).length
  o.groupBad = gl.filter((g) => g.bad > 0).length
  o.groups = gl.length
  o.pct = o.amount ? Math.round((o.claimedAmt / o.amount) * 1000) / 10 : 0
  o.autoPct = o.amount ? Math.round((o.groupedAmt / o.amount) * 1000) / 10 : 0
  o.canWhole = (o.groups === 1 && o.bad === 0 && o.claimed < o.grouped)
  o.done = (o.bad === 0 && o.claimed === o.grouped && o.total > 0)
  return o
}

/* 行级差异：把账单级 diff 归到指定计价行，再均摊到该行的人头 */
function rebuildLineDiffs(state, bill) {
  const prefix = bill.id + '#'
  const map = state.lineDiffs
  Object.keys(map).forEach((k) => {
    if (k.indexOf(prefix) === 0) delete map[k]
  })
  if (!bill.diff) return
  const li = CLAIM_DIFF_LINE[bill.id] == null ? 0 : CLAIM_DIFF_LINE[bill.id]
  const rows = (state.claimLinesMap[bill.id] || []).filter((l) => l.lineIdx === li)
  if (!rows.length) return
  const n = rows.length
  const each = round2(bill.diff / n)
  rows.forEach((l, i) => {
    map[l.id] = i === n - 1 ? round2(bill.diff - each * (n - 1)) : each
  })
}

function buildRecRows(state, billId) {
  const bill = state.payables.find((x) => x.id === billId)
  if (!bill || bill.status === '已作废') return []
  const lines = state.claimLinesMap[billId] || []
  return lines.map((l) => {
    const sc = lineStatus(state, l)
    const baseDiff = state.lineDiffs[l.id] || 0
    let sys = null
    let diff = null
    let kind
    if (sc === 'claimed' && l.bizRef) {
      sys = round2(l.amount + baseDiff)
      diff = round2(sys - l.amount)
      kind = diff === 0 ? '一致' : '差异'
    } else if (sc === 'claimed') {
      kind = '无基准'
    } else {
      kind = '未认领'
    }
    const dec = state.recDecisions[l.id] || null
    let resolved = kind === '一致' || kind === '未认领'
    if (dec) {
      if (kind === '差异' || kind === '无基准') {
        resolved = true
        if (dec.way === 'accept') {
          kind = '一致'
          sys = l.amount
          diff = 0
        }
      }
    }
    return { line: l, sys, diff, kind, baseDiff, decision: dec, resolved }
  })
}

/* ==========================================================================
   付款口径：付款单与账单多对多，已付按付款单累计求和
   ========================================================================== */
function paidOf(payments, billId) {
  let t = 0
  payments.forEach((x) => {
    if (x.status === '已付' && (x.pays || []).indexOf(billId) >= 0) t = round2(t + Number(x.amount || 0))
  })
  return t
}

function payOfBill(payments, billId) {
  return payments.filter((x) => (x.pays || []).indexOf(billId) >= 0)
}

function payNet(p) {
  return round2(Number(p.amount || 0) + Number(p.diff || 0))
}

function payState(payments, p) {
  const net = payNet(p)
  const paid = paidOf(payments, p.id)
  const remain = round2(net - paid)
  let state
  if (paid <= 0) state = '待付款'
  else if (remain > 0.005) state = '部分付款'
  else state = '已结清'
  return { net, paid, remain, state }
}

function payTag(payments, p) {
  if (p.status === '付款失败') return '付款失败'
  return payState(payments, p).state
}

const PAY_SEC = {
  已付款: 'paid', 已取票: 'paid', 待红冲: 'paid',
  已核对: 'ready', 待付款: 'ready',
  待接收: 'noinv', 待核对: 'noinv', 差异中: 'noinv',
  已红冲: 'void', 已作废: 'void'
}

function payAggOf(list, payments) {
  const o = { paid: 0, ready: 0, noinv: 0, red: 0, void: 0, count: 0 }
  list.forEach((p) => {
    const n = payNet(p)
    const s = PAY_SEC[p.status] || 'noinv'
    o[s] = round2(o[s] + n)
    o.count += 1
    if (p.status === '待红冲') o.red = round2(o.red + n)
  })
  o.total = round2(o.paid + o.ready + o.noinv - o.red)
  return o
}

/* ==========================================================================
   Store
   ========================================================================== */
export const useSupplierStore = defineStore('supplier', {
  state: () => {
    const suppliers = clone(SUPPLIERS)
    const payables = clone(PAYABLES)
    const payments = clone(PAYMENTS)
    const claimLinesMap = {}
    payables.forEach((p) => {
      claimLinesMap[p.id] = buildClaimLines(p)
    })
    const claimOverrides = {}
    payables.forEach((p) => {
      if (CLAIM_BAD_BILLS[p.id] && p.id !== 'SP-202611-002') return
      claimLinesMap[p.id].forEach((l) => {
        if (l.matchType === 'matched') claimOverrides[l.id] = 'claimed'
      })
    })
    const lineDiffs = {}
    const recDecisions = {}
    const base = { claimOverrides, lineDiffs, recDecisions, claimLinesMap }
    payables.forEach((p) => rebuildLineDiffs(base, p))
    /* SP-202610-002 的退费折算差异已与供应商谈定按我方口径（维持系统值），
       行级裁决补记为「拒付」，与「待付款」状态保持一致 */
    payables.forEach((p) => {
      if (p.id !== 'SP-202610-002') return
      claimLinesMap[p.id].forEach((l) => {
        const d = lineDiffs[l.id] || 0
        if (d) {
          recDecisions[l.id] = {
            way: 'refuse',
            reason: p.diffReason || '已谈定维持系统值',
            baseDiff: d,
            at: '2026-11-12 10:20'
          }
        }
      })
    })
    return {
      suppliers,
      payables,
      payments,
      projectGroups: clone(PROJECT_GROUPS),
      groupMembers: clone(GROUP_MEMBERS),
      bizUnits: BIZ_UNITS,
      claimLinesMap,
      claimOverrides,
      lineDiffs,
      recDecisions,
      importMeta: clone(IMPORT_META),
      pendingBillId: '',
      pendingBillTab: 'claim',
      pendingSupplierId: '',
      pendingNewSupplierName: ''
    }
  },
  getters: {
    supplierById: (state) => (id) => state.suppliers.find((x) => x.id === id),
    payableById: (state) => (id) => state.payables.find((x) => x.id === id),
    payablesOfSupplier: (state) => (id) => state.payables.filter((p) => p.supplierId === id && p.status !== '已作废'),

    claimLinesOf: (state) => (billId) => state.claimLinesMap[billId] || [],
    claimStatusOf: (state) => (line) => lineStatus(state, line),
    claimGroupsOf: (state) => (billId) => buildGroups(state, billId),
    claimStatOf: (state) => (billId) => buildClaimStat(state, billId),

    recRowsOf: (state) => (billId) => buildRecRows(state, billId),
    recBadCountOf: (state) => (billId) =>
      buildRecRows(state, billId).filter((r) => (r.kind === '差异' || r.kind === '无基准') && !r.resolved).length,

    payNetOf: () => (p) => payNet(p),
    paidOf: (state) => (billId) => paidOf(state.payments, billId),
    payStateOf: (state) => (billId) => {
      const p = state.payables.find((x) => x.id === billId)
      if (!p) return { net: 0, paid: 0, remain: 0, state: '待付款' }
      return payState(state.payments, p)
    },
    payTagOf: (state) => (billId) => {
      const p = state.payables.find((x) => x.id === billId)
      if (!p) return ''
      return payTag(state.payments, p)
    },
    payOfBill: (state) => (billId) => payOfBill(state.payments, billId),
    payPoolList: (state) => state.payables.filter((p) => {
      if (p.status === '已作废') return false
      if (!buildClaimStat(state, p.id).done) return false
      return ['已核对', '待付款', '已付款', '已取票', '付款失败'].indexOf(p.status) >= 0
    }),

    importMetaOf: (state) => (p) => {
      const m = state.importMeta[p.id]
      if (m) return m
      return { no: '—', file: fileNameOf(state, p), size: '—', at: '—', by: '—' }
    },
    fileNameOf: (state) => (p) => fileNameOf(state, p),

    supplierPayablesOf: (state) => (supId) => state.payables
      .filter((x) => x.supplierId === supId && x.status !== '已作废')
      .slice()
      .sort((a, b) => (a.id < b.id ? 1 : -1)),
    supplierPayAggOf: (state) => (supId) => payAggOf(
      state.payables.filter((x) => x.supplierId === supId && x.status !== '已作废'),
      state.payments
    )
  },
  actions: {
    /* ------------------------------ 供应商档案 ------------------------------ */
    addSupplier(payload) {
      let maxNum = 0
      this.suppliers.forEach((s) => {
        const m = /^S(\d+)$/.exec(s.id || '')
        if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10))
      })
      const seq = maxNum + 1
      const year = today().slice(0, 4)
      let maxCode = 0
      this.suppliers.forEach((s) => {
        const m = (s.code || '').match(/^GYS-(\d{4})-(\d+)$/)
        if (m && m[1] === year) maxCode = Math.max(maxCode, parseInt(m[2], 10))
      })
      const sup = {
        name: '',
        type: '社保供应商',
        items: [],
        city: '',
        area: '',
        settle: '月结（账期）',
        cycle: '自然月',
        creditDays: 30,
        billing: '按人头',
        invoice: '增值税专用发票（6%）',
        bankName: '',
        bankNo: '',
        account: '',
        accountName: '',
        creditCode: '',
        contact: '',
        phone: '',
        address: '',
        coopStart: today(),
        remark: '',
        ...payload,
        id: 'S' + pad(seq, 3),
        code: 'GYS-' + year + '-' + pad(maxCode + 1, 3),
        status: '启用',
        creator: '王强',
        createdAt: now()
      }
      this.suppliers.push(sup)
      return sup
    },
    updateSupplier(id, patch) {
      const idx = this.suppliers.findIndex((s) => s.id === id)
      if (idx < 0) return null
      this.suppliers[idx] = { ...this.suppliers[idx], ...patch }
      return this.suppliers[idx]
    },
    setSupplierStatus(id, status) {
      const s = this.suppliers.find((x) => x.id === id)
      if (!s) return null
      s.status = status
      return s
    },

    /* ------------------------------ 跨页定位 ------------------------------ */
    requestOpenBill(billId, tab) {
      this.pendingBillId = billId || ''
      this.pendingBillTab = tab || 'claim'
    },
    consumePendingBill() {
      const out = { billId: this.pendingBillId, tab: this.pendingBillTab || 'claim' }
      this.pendingBillId = ''
      this.pendingBillTab = 'claim'
      return out
    },
    requestOpenSupplier(id) {
      this.pendingSupplierId = id || ''
    },
    consumePendingSupplier() {
      const id = this.pendingSupplierId
      this.pendingSupplierId = ''
      return id
    },
    requestNewSupplier(name) {
      this.pendingNewSupplierName = name || ''
    },
    consumePendingSupplierName() {
      const n = this.pendingNewSupplierName
      this.pendingNewSupplierName = ''
      return n
    },

    /* ------------------------------ 导入账单 ------------------------------ */
    importBill(payload) {
      const sup = this.suppliers.find((x) => x.id === payload.supplierId)
      if (!sup) return { ok: false, field: 'supplierId', msg: '请选择供应商' }
      const month = payload.month || today().slice(0, 7)
      const supplierBillNo = String(payload.supplierBillNo || '').trim()
      if (!supplierBillNo) return { ok: false, field: 'supplierBillNo', msg: '请填写供应商单号' }
      const amount = round2(payload.amount)
      if (!amount || amount <= 0) return { ok: false, field: 'amount', msg: '请填写大于 0 的对账单金额' }
      const dup = this.payables.find((p) => p.month === month && p.supplierBillNo === supplierBillNo && p.status !== '已作废')
      if (dup) {
        return { ok: false, field: 'supplierBillNo', msg: `该账期已有单号 ${supplierBillNo}（${dup.id}），同一供应商单号不能重复导入` }
      }
      const ym = month.replace('-', '')
      let mx = 0
      this.payables.forEach((p) => {
        const m = /^PC-\d{6}-(\d+)$/.exec(p.id)
        if (m && p.id.slice(3, 9) === ym) mx = Math.max(mx, Number(m[1]))
      })
      const id = 'PC-' + ym + '-' + pad(mx + 1, 3)
      const bizRef = payload.bizRef || ''
      const u = unitOf(bizRef)
      let imMax = 0
      Object.keys(this.importMeta).forEach((k) => {
        const m = /^IM-(\d+)$/.exec(this.importMeta[k].no || '')
        if (m) imMax = Math.max(imMax, Number(m[1]))
      })
      const imNo = 'IM-' + pad(imMax + 1, 3)
      const file = payload.fileName || `${sup.name.replace(/有限公司|股份|服务/g, '').slice(0, 6)}_${month.replace('-', '')}.xlsx`
      const fileSize = payload.fileSize || '128 KB'
      const dueDate = payload.dueDate || (sup.creditDays > 0 ? addDays(today(), sup.creditDays) : today())
      const bill = {
        id,
        supplierId: sup.id,
        vendorName: sup.name,
        supplierBillNo,
        month,
        accrualMonth: payload.accrualMonth || month,
        invoiceMonth: '',
        periodStart: month + '-01',
        periodEnd: month + '-31',
        source: payload.source || '社保管理',
        nature: payload.nature || '独立成本',
        bizRef,
        lines: [{
          item: (sup.items && sup.items[0]) || '服务费',
          project: u.projectId === '__NOBIZ__' ? '待补' : u.projectName,
          bizRef,
          qty: 1,
          unit: '项',
          projectGroupId: '',
          projectId: u.projectId === '__NOBIZ__' ? '' : u.projectId,
          allocationBasis: '',
          unitCount: 1,
          price: amount,
          amount,
          taxRate: 6,
          arRef: ''
        }],
        amount,
        diff: 0,
        diffReason: '',
        statementNo: payload.statementNo || '',
        statementAt: today(),
        dueDate,
        status: '待接收',
        invoiceNo: '',
        invoiceType: sup.invoice,
        paymentNo: '',
        paidAt: '',
        bankName: sup.bankName || '',
        bankNo: sup.bankNo || '',
        account: sup.account || '',
        accountName: sup.accountName || sup.name,
        lineCount: 1,
        fileName: file,
        fileSize,
        importedBy: '王强'
      }
      this.payables.unshift(bill)
      this.claimLinesMap[bill.id] = buildClaimLines(bill)
      this.importMeta[bill.id] = { no: imNo, file, size: fileSize, at: now(), by: '王强（成本会计）' }
      return { ok: true, bill }
    },

    /* ------------------------------ 认领 ------------------------------ */
    claimApplyGroup(billId, key, onlyMatched) {
      const p = this.payableById(billId)
      if (!p) return 0
      const g = this.claimGroupsOf(billId).find((x) => x.key === key)
      if (!g) return 0
      let n = 0
      g.rows.forEach((l) => {
        if (onlyMatched && l.matchType !== 'matched' && !l.fixed) return
        if (this.claimStatusOf(l) === 'error') return
        if (!this.claimOverrides[l.id]) n += 1
        this.claimOverrides[l.id] = 'claimed'
      })
      return n
    },
    claimUnclaimGroup(billId, key) {
      const lines = this.claimLinesOf(billId)
      let n = 0
      lines.forEach((l) => {
        if (l.gkey !== key) return
        if (this.claimOverrides[l.id] === 'claimed') {
          delete this.claimOverrides[l.id]
          n += 1
        }
      })
      return n
    },
    claimWhole(billId) {
      const lines = this.claimLinesOf(billId)
      let n = 0
      lines.forEach((l) => {
        if (this.claimStatusOf(l) === 'error') return
        if (this.claimOverrides[l.id] !== 'claimed') n += 1
        this.claimOverrides[l.id] = 'claimed'
      })
      return n
    },
    claimWholeBatch(ids) {
      let bills = 0
      let lines = 0
      let bad = 0
      ;(ids || []).forEach((id) => {
        const p = this.payableById(id)
        if (!p) return
        bills += 1
        this.claimLinesOf(id).forEach((l) => {
          if (this.claimStatusOf(l) === 'error') {
            bad += 1
            return
          }
          if (this.claimOverrides[l.id] !== 'claimed') lines += 1
          this.claimOverrides[l.id] = 'claimed'
        })
      })
      return { bills, lines, bad }
    },
    claimRevoke(billId) {
      let n = 0
      this.claimLinesOf(billId).forEach((l) => {
        if (this.claimOverrides[l.id]) {
          delete this.claimOverrides[l.id]
          n += 1
        }
      })
      return n
    },
    fixClaimLine(lineId, { way = '', bizRef = '', note = '' } = {}) {
      const billId = lineId.split('#')[0]
      const line = this.claimLinesOf(billId).find((l) => l.id === lineId)
      if (!line) return { ok: false, msg: '未找到对应明细行' }
      const trimmedBiz = String(bizRef || '').trim()
      if (trimmedBiz && way.indexOf('指定业务') >= 0) {
        if (!BIZ_UNITS[trimmedBiz]) return { ok: false, field: 'bizRef', msg: '业务批次不存在，请填写有效的业务批次号' }
        const u = unitOf(trimmedBiz)
        line.bizRef = trimmedBiz
        line.accountId = u.accountId
        line.customer = u.customer
        line.svcPlanId = u.svcPlanId
        line.planName = u.planName
        line.projectId = u.projectId
        line.projectName = u.projectName
        line.groupKey = trimmedBiz
        line.gkey = u.projectId === '__NOBIZ__' ? '__NOBIZ__' : `${u.projectId}|${u.svcPlanId}`
      }
      if (note) line.note = String(note).trim()
      if (way.indexOf('反查') >= 0 || way.indexOf('外部人员') >= 0) {
        const hit = CLAIM_PEOPLE.find((x) => x[1] === line.idNo)
        if (way.indexOf('反查') >= 0 && hit) {
          line.personName = hit[0]
        } else if (way.indexOf('外部人员') >= 0) {
          line.personName = (hit ? hit[0] + '（外部）' : '外部人员')
        }
      }
      let status
      if (way.indexOf('挂起') >= 0) status = 'held'
      else if (way.indexOf('个人承担') >= 0) status = 'personal'
      else status = 'claimed'
      line.fixed = true
      this.claimOverrides[lineId] = status
      return { ok: true, status, line }
    },
    assignLineBiz(lineId, bizRef) {
      const trimmed = String(bizRef || '').trim()
      if (!trimmed) return { ok: false, field: 'bizRef', msg: '请指定业务批次' }
      if (!BIZ_UNITS[trimmed]) return { ok: false, field: 'bizRef', msg: '业务批次不存在，请填写有效的业务批次号' }
      const billId = lineId.split('#')[0]
      const line = this.claimLinesOf(billId).find((l) => l.id === lineId)
      if (!line) return { ok: false, msg: '未找到对应明细行' }
      const u = unitOf(trimmed)
      line.bizRef = trimmed
      line.accountId = u.accountId
      line.customer = u.customer
      line.svcPlanId = u.svcPlanId
      line.planName = u.planName
      line.projectId = u.projectId
      line.projectName = u.projectName
      line.groupKey = trimmed
      line.gkey = u.projectId === '__NOBIZ__' ? '__NOBIZ__' : `${u.projectId}|${u.svcPlanId}`
      this.claimOverrides[lineId] = 'claimed'
      delete this.recDecisions[lineId]
      return { ok: true, line }
    },

    /* ------------------------------ 核对 / 差异 ------------------------------ */
    registerDiff(billId, amount, reason) {
      const p = this.payableById(billId)
      if (!p) return { ok: false, msg: '账单不存在' }
      const amt = round2(amount)
      if (!amt) return { ok: false, field: 'amount', msg: '请填写非 0 的差异金额' }
      p.diff = amt
      p.diffReason = String(reason || '').trim() || '未说明'
      p.status = '差异中'
      rebuildLineDiffs(this, p)
      this.claimLinesOf(billId).forEach((l) => {
        delete this.recDecisions[l.id]
      })
      return { ok: true, bill: p }
    },
    adjudicateLines(billId, lineIds, way, reason) {
      const p = this.payableById(billId)
      if (!p) return { ok: false, msg: '账单不存在' }
      const rows = this.recRowsOf(billId)
      let count = 0
      let adjusted = 0
      ;(lineIds || []).forEach((lineId) => {
        const r = rows.find((x) => x.line.id === lineId)
        if (!r) return
        if (r.resolved) return
        const baseDiff = r.baseDiff || 0
        if (way === 'accept') {
          if (baseDiff) {
            p.diff = round2(p.diff - baseDiff)
            this.lineDiffs[lineId] = 0
            adjusted = round2(adjusted + baseDiff)
          }
        }
        this.recDecisions[lineId] = { way, reason: reason || '', baseDiff, at: now() }
        count += 1
      })
      return { ok: true, count, adjusted, bill: p }
    },
    confirmReconcile(billId, { hold = false } = {}) {
      const p = this.payableById(billId)
      if (!p) return { ok: false, msg: '账单不存在' }
      if (['待接收', '待核对', '差异中'].indexOf(p.status) < 0) {
        return { ok: false, msg: `${billId} 当前为「${p.status}」，无需再核对` }
      }
      if (!hold) {
        /* 按净额通过：未逐行裁决的差异随单谈定，保留净额，避免通过后仍显示待裁决 */
        buildRecRows(this, billId).forEach((r) => {
          if ((r.kind === '差异' || r.kind === '无基准') && !r.resolved) {
            this.recDecisions[r.line.id] = {
              way: 'net',
              reason: p.diffReason || '按净额谈定通过',
              baseDiff: r.baseDiff || 0,
              at: now()
            }
          }
        })
      }
      p.status = hold ? '差异中' : '已核对'
      return { ok: true, bill: p }
    },

    /* ------------------------------ 付款 ------------------------------ */
    requestPayment(billId) {
      const p = this.payableById(billId)
      if (!p) return { ok: false, msg: '账单不存在' }
      if (!p.supplierId || !this.supplierById(p.supplierId)) return { ok: false, reason: 'unarchived', msg: '供应商未归档，不允许进入付款流程' }
      if (['已核对', '待付款', '付款失败'].indexOf(p.status) < 0) {
        return { ok: false, msg: `${billId} 当前为「${p.status}」，不能提付款申请` }
      }
      p.status = '待付款'
      return { ok: true, bill: p }
    },
    payBill(billId, { amount, way = '对公转账', payAt = '', account = '' } = {}) {
      const p = this.payableById(billId)
      if (!p) return { ok: false, msg: '账单不存在' }
      const s = p.supplierId ? this.supplierById(p.supplierId) : null
      if (!s) return { ok: false, msg: '供应商未归档，不可付款' }
      if (p.bankName && (s.bankName !== p.bankName || s.account !== p.account)) {
        return {
          ok: false,
          reason: 'account',
          msg: `收款账户与主数据不一致，已阻断付款。账单快照：${p.bankName || '—'} / ${p.account || '—'}；当前档案：${s.bankName} / ${s.account}`
        }
      }
      if (['已核对', '待付款', '付款失败', '已付款', '已取票'].indexOf(p.status) < 0) {
        return { ok: false, msg: `${billId} 当前为「${p.status}」，不能付款` }
      }
      const st = payState(this.payments, p)
      if (st.remain <= 0.005) return { ok: false, msg: '该账单已结清，无需付款' }
      const amt = round2(amount)
      if (!amt || amt <= 0) return { ok: false, field: 'amount', msg: '付款金额必须大于 0' }
      if (amt > st.remain + 0.005) return { ok: false, field: 'amount', msg: `本次付款不能超过待付 ${st.remain}` }
      const day = payAt || today()
      const ym = day.slice(0, 7)
      const ymNum = ym.replace('-', '')
      let mx = 0
      this.payments.forEach((x) => {
        const m = /^PM-\d{6}-(\d+)$/.exec(x.id)
        if (m && x.id.slice(3, 9) === ymNum) mx = Math.max(mx, Number(m[1]))
      })
      const pid = 'PM-' + ymNum + '-' + pad(mx + 1, 4)
      const seqNum = 100 + this.payments.length + 1
      const pmt = {
        id: pid,
        supplierId: p.supplierId,
        month: ym,
        amount: amt,
        payAt: day,
        pays: [billId],
        serial: day.replace(/-/g, '') + pad(seqNum, 5),
        way: way || '对公转账',
        operator: '李静',
        status: '已付',
        account: account || ''
      }
      this.payments.unshift(pmt)
      p.paymentNo = pid
      p.paidAt = day
      p.failReason = ''
      p.failNote = ''
      const newPaid = round2(st.paid + amt)
      const closed = newPaid >= st.net - 0.005
      p.status = closed ? '已付款' : '待付款'
      return {
        ok: true,
        payment: pmt,
        closed,
        partial: !closed,
        remain: round2(Math.max(0, st.net - newPaid))
      }
    },
    markPaymentFailed(billId, { reason = '', note = '' } = {}) {
      const p = this.payableById(billId)
      if (!p) return { ok: false, msg: '账单不存在' }
      const pays = this.payments.filter((x) => x.status === '已付' && (x.pays || []).indexOf(billId) >= 0)
      if (!pays.length) return { ok: false, msg: '该账单没有已付的付款单可退回' }
      pays.forEach((x) => {
        x.status = '失败'
        x.failReason = reason || '银行退票'
        x.failNote = note || ''
        x.failedAt = now()
      })
      p.status = '付款失败'
      p.failReason = reason || '银行退票'
      p.failNote = note || ''
      p.failedAt = now()
      return { ok: true, count: pays.length }
    },
    retryPayment(billId) {
      const p = this.payableById(billId)
      if (!p) return { ok: false, msg: '账单不存在' }
      if (p.status !== '付款失败') return { ok: false, msg: `当前状态为「${p.status}」，无需重试` }
      p.status = '待付款'
      return { ok: true, bill: p }
    },
    registerInvoice(billId, { invoiceNo = '', invoiceDate = '', invoiceType = '' } = {}) {
      const p = this.payableById(billId)
      if (!p) return { ok: false, msg: '账单不存在' }
      const no = String(invoiceNo || '').trim()
      if (!no) return { ok: false, field: 'invoiceNo', msg: '请填写发票号码' }
      if (['已付款', '待付款', '已核对'].indexOf(p.status) < 0) {
        return { ok: false, msg: `${billId} 当前为「${p.status}」，不能登记发票` }
      }
      const day = invoiceDate || today()
      p.invoiceNo = no
      p.invoiceType = invoiceType || p.invoiceType || (this.supplierById(p.supplierId) || {}).invoice || '增值税专用发票（6%）'
      p.invoiceMonth = day.slice(0, 7)
      p.invoiceDate = day
      p.status = '已取票'
      return { ok: true, bill: p }
    },
    applyRed(billId, reason) {
      const p = this.payableById(billId)
      if (!p) return { ok: false, msg: '账单不存在' }
      if (p.status !== '已取票') return { ok: false, msg: `${billId} 当前为「${p.status}」，不能申请红冲` }
      p.redReason = String(reason || '').trim() || '未说明'
      p.status = '待红冲'
      return { ok: true, bill: p }
    },
    confirmRedDone(billId) {
      const p = this.payableById(billId)
      if (!p) return { ok: false, msg: '账单不存在' }
      if (p.status !== '待红冲') return { ok: false, msg: `${billId} 当前为「${p.status}」，无需确认红字票` }
      p.status = '已红冲'
      return { ok: true, bill: p }
    },
    voidBill(billId) {
      const p = this.payableById(billId)
      if (!p) return { ok: false, msg: '账单不存在' }
      if (['待接收', '待核对', '差异中'].indexOf(p.status) < 0) {
        return { ok: false, msg: '仅未付款、未取票的对账单可作废' }
      }
      if (this.paidOf(billId) > 0 || p.invoiceNo) return { ok: false, msg: '已付款或已取票的对账单不可作废' }
      p.status = '已作废'
      return { ok: true, bill: p }
    },
    generatePaymentBatch() {
      const ids = []
      let amount = 0
      this.payables.forEach((p) => {
        if (p.status !== '已核对') return
        if (!buildClaimStat(this, p.id).done) return
        if (!p.supplierId || !this.supplierById(p.supplierId)) return
        p.status = '待付款'
        ids.push(p.id)
        amount = round2(amount + payNet(p))
      })
      return { count: ids.length, ids, amount }
    }
  }
})

function fileNameOf(state, p) {
  if (p.fileName) return p.fileName
  const m = state.importMeta[p.id]
  if (m) return m.file
  return p.vendorName.replace(/有限公司|股份|服务/g, '').slice(0, 6) + '_' + p.month.replace('-', '') + '.xlsx'
}
