import fs from 'node:fs'

const p = 'src/stores/business.js'
let s = fs.readFileSync(p, 'utf8')
s = s.replace('    allocRuns: {}\n  }),', '    allocRuns: {},\n    revision: 0\n  }),')

const pairs = [
  ['      return projectId\n    },', '      this.revision++\n      return projectId\n    },'],
  ['      Object.assign(p, payload, { headcount: Number(payload.headcount) || 0, contractAmt: Number(payload.contractAmt) || 0 })\n    },', '      Object.assign(p, payload, { headcount: Number(payload.headcount) || 0, contractAmt: Number(payload.contractAmt) || 0 })\n      this.revision++\n    },'],
  ['      if (i >= 0) this.projects.splice(i, 1)\n    },', '      if (i >= 0) this.projects.splice(i, 1)\n      this.revision++\n    },'],
  ['      return id\n    },\n    updateSite', '      this.revision++\n      return id\n    },\n    updateSite'],
  ['        monthlyRent: Number(payload.monthlyRent) || 0, seatCapacity: Number(payload.seatCapacity) || 0\n      })\n    },', '        monthlyRent: Number(payload.monthlyRent) || 0, seatCapacity: Number(payload.seatCapacity) || 0\n      })\n      this.revision++\n    },'],
  ['      if (i >= 0) this.sites.splice(i, 1)\n    },', '      if (i >= 0) this.sites.splice(i, 1)\n      this.revision++\n    },'],
  ['      return id\n    },\n    updateExpense', '      this.revision++\n      return id\n    },\n    updateExpense'],
  ['      if (run) run.stale = true\n    },', '      if (run) run.stale = true\n      this.revision++\n    },'],
  ['      if (this.allocRuns[e.month]) this.allocRuns[e.month].stale = true\n    },', '      if (this.allocRuns[e.month]) this.allocRuns[e.month].stale = true\n      this.revision++\n    },'],
  ['      return id\n    },\n    updateRule', '      this.revision++\n      return id\n    },\n    updateRule'],
  ['        version: (r.version || 1) + 1, updatedAt: nowStr()\n      })\n    },', '        version: (r.version || 1) + 1, updatedAt: nowStr()\n      })\n      this.revision++\n    },'],
  ['      if (i >= 0) this.rules.splice(i, 1)\n    },', '      if (i >= 0) this.rules.splice(i, 1)\n      this.revision++\n    },'],
  ['      a.approvedAt = nowStr()\n    },\n    rejectAdjustment', '      a.approvedAt = nowStr()\n      this.revision++\n    },\n    rejectAdjustment'],
  ["      a.status = '已驳回'\n      a.approvedBy = by\n      a.approvedAt = nowStr()\n    },", "      a.status = '已驳回'\n      a.approvedBy = by\n      a.approvedAt = nowStr()\n      this.revision++\n    },"],
  ['      return id\n    },\n\n    runAllocation', '      this.revision++\n      return id\n    },\n\n    runAllocation'],
  ['      rows.forEach((e) => { e.invalid = false })\n      return total', '      rows.forEach((e) => { e.invalid = false })\n      this.revision++\n      return total'],
  ["      if (this.allocRuns[month]) this.allocRuns[month].status = '已作废'", "      if (this.allocRuns[month]) this.allocRuns[month].status = '已作废'\n      this.revision++"]
]

for (const [a, b] of pairs) {
  if (!s.includes(a)) throw new Error('missing pattern: ' + a.slice(0, 60))
  s = s.replace(a, b)
}
fs.writeFileSync(p, s)
console.log('revision++ count:', (s.match(/revision\+\+/g) || []).length)
