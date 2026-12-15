import { defineStore } from 'pinia'

export const LEGAL_CLAUSES = {
  劳务派遣: [
    { t: '服务内容', c: '甲方向乙方提供劳务派遣服务，派遣岗位为【岗位名称】，派遣人数【人数】人，工作地点为【工作地点】。乙方按实际用工需求提交用工需求单，甲方在 5 个工作日内确认到岗。' },
    { t: '合同期限', c: '本合同期限为 ${合同期限}。期满前 30 日内双方未提出书面异议的，可协商续签；续签以新签署的合同为准。' },
    { t: '服务费用与结算', c: '服务费标准为【元/人/月】，按实际在岗人数与在岗天数计算。乙方于每月 5 日前确认上月用工明细，甲方开具增值税专用发票，结算方式为 ${结算方式}。' },
    { t: '双方权利义务', c: '甲方负责派遣人员的招聘、入离职办理、劳动合同签订、社保公积金缴纳与工资发放；乙方负责提供劳动条件、安全生产教育与日常考勤管理，不得将派遣人员再派遣至第三方。' },
    { t: '违约责任', c: '任何一方未按约定履行义务的，应赔偿对方因此遭受的直接损失；乙方逾期付款的，每逾期一日按未付金额的 0.03% 支付违约金，累计不超过合同总额的 5%。' },
    { t: '争议解决', c: '因本合同产生的争议，双方应友好协商解决；协商不成的，提交甲方所在地有管辖权的人民法院诉讼解决。' },
    { t: '生效与签署', c: '本合同自双方签署（电子签名或加盖合同专用章）之日起生效，一式两份，甲乙双方各执一份，具有同等法律效力。' }
  ],
  人事代理: [
    { t: '服务内容', c: '甲方为乙方提供人事代理服务，包括员工入离职手续、社保公积金申报缴纳、薪酬核算与个税申报、人事档案管理等，服务人数【人数】人。' },
    { t: '合同期限', c: '本合同期限为 ${合同期限}。合同期满前 30 日，双方可协商续签。' },
    { t: '服务费用', c: '服务费按【元/人/月】计收，代收代付的社保公积金及税费不计入服务费。结算方式为 ${结算方式}。' },
    { t: '数据与个人信息保护', c: '双方应按照《个人信息保护法》要求处理员工个人信息，仅用于本合同约定目的，不得超范围使用或向第三方提供；合同终止后应按乙方要求归还或删除相关数据。' },
    { t: '违约责任', c: '因甲方申报错误导致乙方产生滞纳金或罚款的，由甲方承担；因乙方未及时提供资料或未按时付款导致的后果由乙方承担。' },
    { t: '争议解决', c: '因本合同产生的争议，双方应友好协商；协商不成的，提交甲方所在地人民法院诉讼解决。' }
  ],
  外包服务: [
    { t: '服务内容', c: '甲方承接乙方【业务名称】的岗位外包服务，配置人数【人数】人，服务地点【工作地点】，按双方确认的作业标准与排班计划执行。' },
    { t: '合同期限', c: '本合同期限为 ${合同期限}，含试运行期 30 日。试运行期内任一方可书面提出终止，据实结算已发生费用。' },
    { t: '服务费用', c: '服务费为【元/人/月】，含人员工资、社保公积金、管理费与税费。结算方式为 ${结算方式}，按月度考核结果结算。' },
    { t: '服务水平与考核', c: '双方约定月度 KPI（出勤率、作业准确率、客户投诉率）。未达标的按考核细则扣减服务费，连续两个月未达标乙方有权要求更换项目负责人。' },
    { t: '安全与合规', c: '甲方负责外包人员的安全生产培训与工伤处理；乙方提供符合国家标准的作业环境与劳动保护用品。' },
    { t: '争议解决', c: '因本合同产生的争议，双方应友好协商；协商不成的，提交合同签订地人民法院诉讼解决。' },
    { t: '生效与签署', c: '本合同自双方签署之日起生效，一式两份，双方各执一份。' }
  ],
  招聘服务: [
    { t: '服务内容', c: '甲方为乙方提供【岗位名称】的招聘流程外包服务，服务周期 ${合同期限}，按成功到岗人数结算。' },
    { t: '服务费用', c: '单个岗位到岗服务费为【元/人】，候选人到岗并稳定在职满 30 日后计费。结算方式为 ${结算方式}。' },
    { t: '保证期与替换', c: '候选人到岗后 90 日内非乙方原因离职的，甲方免费提供一次替换；替换仍不成功的，按 50% 退还该岗位服务费。' },
    { t: '保密与竞业', c: '甲方对乙方提供的岗位信息、薪酬数据承担保密义务，不得将候选人推荐至乙方竞争对手。' },
    { t: '生效与签署', c: '本合同自双方签署之日起生效，一式两份，双方各执一份。' }
  ]
}

function auditTypeOf(c) {
  if (c.signSource === '上传线下合同') return '实质审核'
  return c.clauseEdited ? '实质审核' : '形式审核'
}

function lc(o) {
  const c = {
    id: '',
    no: '',
    customer: '',
    business: '劳务派遣',
    amount: 0,
    settle: '月结 30 天',
    start: '',
    end: '',
    owner: '',
    entity: '上海正华中天人力资源有限公司',
    signWay: '电子签',
    signSource: '标准模板',
    clauseEdited: false,
    submitter: '',
    submittedAt: '',
    stage: '待审核',
    auditBy: '',
    auditAt: '',
    opinion: '',
    files: [],
    remark: ''
  }
  Object.assign(c, o)
  c.auditType = auditTypeOf(c)
  return c
}

const CONTRACTS = [
  lc({
    id: 'L01', no: 'HT-2026-0021', customer: '瑞丰食品有限公司', business: '劳务派遣',
    amount: 1700000, settle: '月结 30 天', start: '2027-01-01', end: '2027-12-31',
    owner: '王强', entity: '上海正华中天人力资源有限公司', signWay: '电子签',
    submitter: '王强', submittedAt: '2026-11-03 09:20', stage: '待审核',
    remark: '原合同续签，条款未调整，仅人数由 110 人增至 120 人。'
  }),
  lc({
    id: 'L02', no: 'HT-2026-0023', customer: '海纳国际贸易有限公司', business: '招聘服务',
    amount: 260000, settle: '按到岗结算', start: '2026-12-01', end: '2027-11-30',
    owner: '赵敏', entity: '上海正华中天人力资源有限公司', signWay: '电子签',
    signSource: '上传线下合同', submitter: '赵敏', submittedAt: '2026-11-02 14:10', stage: '待审核',
    remark: '客户要求使用其自有版本合同，已上传待法务逐条审核。',
    files: [{ name: '海纳国际-招聘服务合同（客户版本）.pdf', size: '1.6 MB', kind: '线下合同' }]
  }),
  lc({
    id: 'L03', no: 'HT-2026-0025', customer: '云图数据科技有限公司', business: '人事代理',
    amount: 540000, settle: '月结 30 天', start: '2026-12-01', end: '2027-11-30',
    owner: '李静', entity: '北京正华中天人力资源有限公司', signWay: '电子签',
    clauseEdited: true, submitter: '李静', submittedAt: '2026-11-04 10:05', stage: '待审核',
    remark: '账期由月结 30 天改为 60 天，违约责任条款同步调整。'
  }),
  lc({
    id: 'L04', no: 'HT-2026-0026', customer: '明德医疗器械有限公司', business: '外包服务',
    amount: 1180000, settle: '月结 60 天', start: '2027-01-01', end: '2029-12-31',
    owner: '李静', entity: '上海正华中天人力资源有限公司', signWay: '纸质签',
    submitter: '李静', submittedAt: '2026-10-31 16:40', stage: '待审核',
    remark: '三年期外包，需确认三年期合同的调价机制与提前终止补偿。'
  }),
  lc({
    id: 'L05', no: 'HT-2026-0027', customer: '智谷软件技术有限公司', business: '招聘服务',
    amount: 320000, settle: '按到岗结算', start: '2026-11-15', end: '2027-11-14',
    owner: '王强', entity: '广州正华中天人力资源有限公司', signWay: '电子签',
    submitter: '王强', submittedAt: '2026-11-04 09:10', stage: '待审核',
    remark: '标准 RPO 合同，条款未改动。'
  }),

  lc({
    id: 'L06', no: 'HT-2026-0020', customer: '恒通物流有限公司', business: '劳务派遣',
    amount: 1080000, settle: '月结 30 天', start: '2026-12-01', end: '2027-11-30',
    owner: '李静', entity: '上海正华中天人力资源有限公司', signWay: '电子签', clauseEdited: true,
    submitter: '李静', submittedAt: '2026-10-26 09:30', stage: '已通过',
    auditBy: '孙倩（法务）', auditAt: '2026-10-26 15:20',
    opinion: '账期 45 天超出信用政策，已要求客户同步提供付款承诺函；其余条款无异议，同意签署。',
    remark: '新客户首单，账期由 30 天改为 45 天。'
  }),
  lc({
    id: 'L07', no: 'HT-2026-0022', customer: '星辰文化传媒有限公司', business: '外包服务',
    amount: 890000, settle: '月结 30 天', start: '2027-01-01', end: '2027-12-31',
    owner: '王强', entity: '北京正华中天人力资源有限公司', signWay: '电子签', clauseEdited: true,
    submitter: '王强', submittedAt: '2026-10-28 10:20', stage: '已通过',
    auditBy: '孙倩（法务）', auditAt: '2026-10-28 16:05',
    opinion: 'SLA 扣款上限由 20% 调整为 10%，已确认不影响我方履约风险，同意。',
    remark: '新项目，30 人起，1 月起执行。'
  }),
  lc({
    id: 'L08', no: 'HT-2026-0018', customer: '智谷软件技术有限公司', business: '招聘服务',
    amount: 420000, settle: '按到岗结算', start: '2026-10-15', end: '2027-10-14',
    owner: '王强', entity: '广州正华中天人力资源有限公司', signWay: '电子签',
    submitter: '王强', submittedAt: '2026-10-09 11:20', stage: '已通过',
    auditBy: '孙倩（法务）', auditAt: '2026-11-04 11:20',
    opinion: '标准条款未改动，用印主体、金额与期限一致，形式审核通过。',
    remark: '按到岗人数结算，保证期 3 个月。'
  }),
  lc({
    id: 'L09', no: 'HT-2026-0016', customer: '优联供应链服务有限公司', business: '外包服务',
    amount: 980000, settle: '月结 30 天', start: '2026-10-01', end: '2027-09-30',
    owner: '赵敏', entity: '广州正华中天人力资源有限公司', signWay: '纸质签', clauseEdited: true,
    submitter: '赵敏', submittedAt: '2026-09-22 15:30', stage: '已通过',
    auditBy: '孙倩（法务）', auditAt: '2026-09-23 10:10',
    opinion: '客户要求纸质原件，已在合同中补充纸质签署与归档约定，其余条款无异议。',
    remark: '客户要求纸质原件，已回收盖章。'
  }),

  lc({
    id: 'L10', no: 'HT-2026-0019', customer: '明德医疗器械有限公司', business: '人事代理',
    amount: 420000, settle: '月结 30 天', start: '2026-11-01', end: '2027-10-31',
    owner: '李静', entity: '上海正华中天人力资源有限公司', signWay: '纸质签', clauseEdited: true,
    submitter: '李静', submittedAt: '2026-10-22 11:00', stage: '已驳回',
    auditBy: '孙倩（法务）', auditAt: '2026-10-24 17:20',
    opinion: '第 5 条违约责任被改为「甲方承担全部损失」，与法务赔偿上限口径不一致；第 3 条服务费未明确调价机制。请修订后重新提交。'
  }),
  lc({
    id: 'L11', no: 'HT-2026-0024', customer: '启明新能源科技有限公司', business: '劳务派遣',
    amount: 640000, settle: '月结 30 天', start: '2026-12-15', end: '2027-12-14',
    owner: '李静', entity: '广州正华中天人力资源有限公司', signWay: '电子签', clauseEdited: true,
    submitter: '李静', submittedAt: '2026-10-29 14:00', stage: '已驳回',
    auditBy: '孙倩（法务）', auditAt: '2026-11-04 15:40',
    opinion: '客户新增「可随时无责退回派遣人员」条款，与《劳务派遣暂行规定》第 12 条不符，须删除或改为法定退回情形。'
  }),
  lc({
    id: 'L12', no: 'HT-2026-0015', customer: '优联供应链服务有限公司', business: '劳务派遣',
    amount: 2050000, settle: '月结 30 天', start: '2026-11-01', end: '2027-10-31',
    owner: '赵敏', entity: '广州正华中天人力资源有限公司', signWay: '电子签',
    submitter: '赵敏', submittedAt: '2026-10-06 16:20', stage: '已驳回',
    auditBy: '孙倩（法务）', auditAt: '2026-10-07 11:00',
    opinion: '合同期限与报价单不一致（合同 12 个月、报价按 10 个月计），请业务先与客户对齐并更新附件后重新提交。'
  })
]

function nowStr() {
  const d = new Date()
  const p = (n) => (n < 10 ? '0' : '') + n
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

export const useLegalStore = defineStore('legal', {
  state: () => ({
    contracts: CONTRACTS.map((c) => ({ ...c, files: c.files.map((f) => ({ ...f })) }))
  }),
  getters: {
    contractById: (state) => (id) => state.contracts.find((c) => c.id === id),
    pending: (state) => state.contracts.filter((c) => c.stage === '待审核'),
    reviewed: (state) => state.contracts.filter((c) => c.stage !== '待审核')
  },
  actions: {
    audit(id, { result, opinion }) {
      const c = this.contractById(id)
      if (!c) return null
      c.stage = result === 'pass' ? '已通过' : '已驳回'
      c.auditBy = '孙倩（法务）'
      c.auditAt = nowStr()
      c.opinion =
        opinion ||
        (c.auditType === '形式审核'
          ? '标准条款未改动，用印主体、金额与期限一致，形式审核通过。'
          : '条款已逐条核对，无异议，实质审核通过。')
      return c
    }
  }
})
