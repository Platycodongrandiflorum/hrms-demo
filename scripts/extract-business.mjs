import fs from 'node:fs'

const src = fs.readFileSync(
  'D:/HRMS_Demo/资料/一体化原型成品版/模块原型/38_经营驾驶舱.html',
  'utf8'
)

function grab(name) {
  const start = src.indexOf(`var ${name} = `)
  if (start < 0) throw new Error('missing ' + name)
  const open = src.indexOf('[', start)
  let depth = 0
  let end = -1
  for (let i = open; i < src.length; i++) {
    if (src[i] === '[') depth++
    else if (src[i] === ']') {
      depth--
      if (depth === 0) { end = i; break }
    }
  }
  const literal = src.slice(open, end + 1)
  // eslint-disable-next-line no-new-func
  return new Function('return ' + literal)()
}

const data = {
  MONTHS: grab('MONTHS'),
  BIZ_LINES: grab('BIZ_LINES'),
  PROJECT_GROUPS: grab('PROJECT_GROUPS'),
  GROUP_MEMBERS: grab('GROUP_MEMBERS'),
  SITES: grab('SITES'),
  EXPENSE_CATS: grab('EXPENSE_CATS'),
  EXPENSES: grab('EXPENSES'),
  ALLOC_RULES: grab('ALLOC_RULES'),
  ALLOC_ADJUSTMENTS: grab('ALLOC_ADJUSTMENTS'),
  PROJECTS: grab('PROJECTS'),
  REVENUE: grab('REVENUE'),
  PASS_THROUGH: grab('PASS_THROUGH'),
  COST_ROWS: grab('COST_ROWS'),
  FUNNEL: grab('FUNNEL')
}

fs.writeFileSync(
  'src/data/business-data.json',
  JSON.stringify(data, null, 2),
  'utf8'
)
console.log('rows:', Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.length])))
