export const DEPARTMENTS = [
  { name: '总公司', parent: '' },
  { name: '人力资源部', parent: '总公司' },
  { name: '技术部', parent: '总公司' },
  { name: '前端组', parent: '技术部' },
  { name: '后端组', parent: '技术部' },
  { name: '测试组', parent: '技术部' },
  { name: '销售部', parent: '总公司' },
  { name: '销售一组', parent: '销售部' },
  { name: '销售二组', parent: '销售部' },
  { name: '财务部', parent: '总公司' },
  { name: '市场部', parent: '总公司' },
  { name: '客服部', parent: '总公司' }
]

export const POSITIONS = [
  '前端工程师', '后端工程师', '测试工程师', '产品经理', '人事专员', '人事主管', '招聘专员',
  '销售经理', '销售代表', '财务专员', '会计', '市场专员', '客服专员', 'UI 设计师', '运维工程师'
]

export const EMP_TYPES = ['正式员工', '劳务派遣', '岗位外包', '实习生', '兼职', '临时工', '返聘', '其他']
export const EMP_STATUS = ['在职', '试用期', '休假', '离职']
export const EMPLOY_ENTITIES = ['本公司', '客户']
export const EMPLOY_FORMS = ['全日制', '非全日制', '劳务派遣', '劳务外包', '实习', '返聘']
export const CONTRACT_TYPES = ['固定期限劳动合同', '无固定期限劳动合同', '实习协议', '劳务协议', '非全日制劳动合同', '以完成一定工作任务为期限的劳动合同', '保密协议', '竞业限制协议']
export const CONTRACT_STATUS = ['未签', '生效中', '即将到期', '已到期', '已终止']
export const MATERIAL_TYPES = [
  { key: '身份证', required: true },
  { key: '学位证', required: false },
  { key: '毕业证', required: false },
  { key: '体检报告', required: false },
  { key: '离职证明', required: true },
  { key: '银行卡', required: true },
  { key: '其他材料', required: false }
]

export const SERVICE_PLANS = [
  { id: 'P001', name: '华宇电子-派遣标准方案（上海）', customer: '华宇电子股份有限公司', customerId: 'C001', biz: '劳务派遣', city: '上海', contractNo: 'HT-2026-0012', owner: '李静', fee: '120 元 / 人 / 月', status: '启用' },
  { id: 'P002', name: '星辰文化-内容审核外包（按月）', customer: '星辰文化传媒有限公司', customerId: 'C002', biz: '外包服务', city: '北京', contractNo: 'HT-2026-0008', owner: '王强', fee: '6,800 元 / 人 / 月', status: '启用' },
  { id: 'P003', name: '优联供应链-派遣（阶梯价）', customer: '优联供应链服务有限公司', customerId: 'C003', biz: '劳务派遣', city: '广州', contractNo: 'HT-2026-0015', owner: '赵敏', fee: '105 元 / 人 / 月', status: '启用' },
  { id: 'P004', name: '明德医疗-薪酬外包（按比例）', customer: '明德医疗器械有限公司', customerId: 'C004', biz: '外包服务', city: '南京', contractNo: 'HT-2026-0003', owner: '李静', fee: '工资总额 3.5%', status: '启用' },
  { id: 'P005', name: '智谷软件-校招 RPO 项目包', customer: '智谷软件技术有限公司', customerId: 'C005', biz: '招聘服务', city: '杭州', contractNo: 'HT-2026-0018', owner: '王强', fee: '项目包干 480,000 元', status: '启用' },
  { id: 'P006', name: '海纳国际-派遣标准方案（广州）', customer: '海纳国际贸易有限公司', customerId: 'C006', biz: '劳务派遣', city: '广州', contractNo: 'HT-2026-0006', owner: '赵敏', fee: '98 元 / 人 / 月', status: '启用' },
  { id: 'P007', name: '云图数据-人事代理（社保+公积金）', customer: '云图数据科技有限公司', customerId: 'C007', biz: '人事代理', city: '上海', contractNo: 'HT-2026-0011', owner: '李静', fee: '80 元 / 人 / 月', status: '启用' },
  { id: 'P008', name: '启明新能源-产线外包（整户保底）', customer: '启明新能源科技有限公司', customerId: 'C008', biz: '外包服务', city: '成都', contractNo: 'HT-2026-0017', owner: '赵敏', fee: '整户保底 30,000 元 / 月', status: '停用' }
]

const EMP_ROWS = [
  ['陈嘉宁', '女', '前端组', '前端工程师', '正式员工', '2021-03-15', '在职', '24000', '王芳'],
  ['张伟', '男', '销售部', '销售经理', '正式员工', '2019-07-01', '在职', '28000', '王芳'],
  ['李娜', '女', '技术部', '产品经理', '正式员工', '2022-05-09', '在职', '26000', '陈静'],
  ['王芳', '女', '人力资源部', '人事主管', '正式员工', '2018-04-02', '在职', '22000', '陈静'],
  ['赵强', '男', '财务部', '会计', '正式员工', '2020-09-14', '休假', '18000', '刘洋'],
  ['孙丽', '女', '销售一组', '销售代表', '正式员工', '2023-02-20', '在职', '15000', '王芳'],
  ['周杰', '男', '前端组', '前端工程师', '正式员工', '2026-09-10', '试用期', '20000', '王芳'],
  ['吴磊', '男', '后端组', '后端工程师', '正式员工', '2022-08-06', '在职', '25000', '陈静'],
  ['马超', '男', '销售二组', '市场专员', '岗位外包', '2024-08-10', '在职', '12000', '刘洋'],
  ['郑爽', '女', '测试组', '测试工程师', '正式员工', '2021-06-15', '离职', '19000', '王芳'],
  ['何静', '女', '人力资源部', '招聘专员', '实习生', '2026-09-20', '试用期', '6000', '王芳'],
  ['林涛', '男', '技术部', '运维工程师', '劳务派遣', '2023-07-25', '在职', '17000', '刘洋'],
  ['高鹏', '男', '销售部', '销售经理', '正式员工', '2026-09-01', '试用期', '23000', '王芳'],
  ['徐蕾', '女', '财务部', '财务专员', '正式员工', '2020-06-01', '在职', '16000', '陈静'],
  ['邓超', '男', '后端组', '后端工程师', '正式员工', '2026-10-06', '试用期', '22000', '王芳'],
  ['罗晓敏', '女', '前端组', '前端工程师', '正式员工', '2026-09-27', '试用期', '20000', '王芳'],
  ['许文清', '女', '销售一组', '销售代表', '正式员工', '2023-11-03', '在职', '14000', '陈静'],
  ['曹俊', '男', '销售部', '销售经理', '正式员工', '2021-04-18', '在职', '27000', '王芳'],
  ['苏晴', '女', '财务部', '财务专员', '兼职', '2025-03-04', '在职', '9000', '刘洋'],
  ['范志远', '男', '测试组', '测试工程师', '岗位外包', '2024-01-08', '在职', '15000', '刘洋'],
  ['杨帆', '男', '后端组', '后端工程师', '临时工', '2025-11-11', '在职', '13000', '陈静'],
  ['卢婷', '女', '测试组', '测试工程师', '实习生', '2026-07-01', '试用期', '7000', '王芳'],
  ['熊磊', '男', '后端组', '后端工程师', '正式员工', '2019-04-25', '离职', '26000', '王芳'],
  ['陈涛', '男', '客服部', '客服专员', '正式员工', '2026-08-17', '试用期', '11000', '陈静'],
  ['林小雨', '女', '市场部', '市场专员', '正式员工', '2026-03-03', '在职', '13000', '刘洋'],
  ['胡明轩', '男', '技术部', 'UI 设计师', '返聘', '2025-05-19', '在职', '21000', '刘洋']
]

function pad(n, w = 2) {
  return String(n).padStart(w, '0')
}

function addDays(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

function fmt(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function contractTerm(hireDate) {
  let start = new Date(hireDate)
  let end = new Date(start)
  end.setFullYear(end.getFullYear() + 3)
  end.setDate(end.getDate() - 1)
  const now = new Date('2026-12-14')
  let guard = 0
  while (end < now && guard++ < 20) {
    start = addDays(end, 1)
    end = new Date(start)
    end.setFullYear(end.getFullYear() + 3)
    end.setDate(end.getDate() - 1)
  }
  return { start: fmt(start), end: fmt(end) }
}

export function buildEmployees() {
  return EMP_ROWS.map((r, i) => {
    const id = i + 1
    const seed = id * 7 + 3
    const [name, gender, dept, position, type, hireDate, status, salary, owner] = r
    const isCustomer = ['劳务派遣', '岗位外包', '兼职', '临时工'].includes(type)
    const entity = isCustomer ? '客户' : '本公司'
    const activePlans = SERVICE_PLANS.filter((p) => p.status === '启用')
    const projectId = isCustomer ? activePlans[seed % activePlans.length].id : ''
    const term = contractTerm(hireDate)
    const created = new Date('2026-08-18T09:00:00')
    created.setDate(created.getDate() - (26 - id) * 11)
    const loc = ['北京', '上海', '深圳', '杭州', '成都'][seed % 5]
    const bankName = ['中国工商银行北京分行', '中国建设银行上海分行', '招商银行深圳分行'][seed % 3]
    const contractType = type === '实习生' ? '实习协议'
      : (type === '返聘' ? '劳务协议'
        : (type === '兼职' ? '非全日制劳动合同'
          : (type === '临时工' ? '以完成一定工作任务为期限的劳动合同' : '固定期限劳动合同')))
    const materials = MATERIAL_TYPES.map((m, idx) => {
      if (m.key === '其他材料') return { type: m.key, file: '', size: '', time: '' }
      const has = m.key === '身份证' || m.key === '银行卡' || (status === '离职' && m.key === '离职证明') || (seed + idx) % 3 !== 0
      if (!has) return { type: m.key, file: '', size: '', time: '' }
      const ext = (m.key === '银行卡' || m.key === '身份证') ? 'jpg' : 'pdf'
      return {
        type: m.key,
        file: m.key + '_' + name + '.' + ext,
        size: (260 + idx * 173) + ' KB',
        time: fmt(created) + ' 09:' + pad(10 + idx)
      }
    })
    return {
      id,
      no: 'E' + (1000 + id),
      name,
      gender,
      dept,
      position,
      type,
      empType: type,
      hireDate,
      status,
      salary: Number(salary),
      owner,
      hrOwner: owner,
      idCard: '310104' + (1985 + (seed % 18)) + pad((seed % 12) + 1) + pad((seed % 27) + 1) + String(1000 + seed * 13).padStart(4, '0'),
      phone: '138****' + pad3(seed + 731),
      email: pinyin(name) + '@zhengzhou-hr.com',
      birthDate: (1985 + (seed % 18)) + '-' + pad((seed % 12) + 1) + '-' + pad((seed % 27) + 1),
      nation: ['汉族', '汉族', '回族', '满族'][seed % 4],
      politics: ['群众', '共青团员', '中共党员'][seed % 3],
      native: ['北京市', '河北省石家庄市', '山东省济南市', '江苏省南京市'][seed % 4],
      household: ['北京市朝阳区', '河北省石家庄市长安区', '山东省济南市历下区'][seed % 3],
      maritalStatus: ['未婚', '已婚', '已婚', '未婚'][seed % 4],
      height: 160 + (seed % 22),
      education: ['本科', '硕士', '大专', '本科'][seed % 4],
      school: ['北京理工大学', '上海交通大学', '华中科技大学', '西安电子科技大学'][seed % 4],
      major: ['计算机科学与技术', '软件工程', '市场营销', '财务管理', '信息管理'][seed % 5],
      graduateDate: (2008 + (seed % 8)) + '-07-01',
      address: ['北京市朝阳区建国路 88 号', '北京市海淀区中关村大街 1 号', '上海市浦东新区世纪大道 100 号'][seed % 3],
      emergency: ['陈父', '李母', '张配偶'][seed % 3],
      emergencyPhone: '139****' + pad3(seed + 173),
      emergencyContact: ['陈父', '李母', '张配偶'][seed % 3] + ' 139****' + pad3(seed + 173),
      location: loc,
      workLocation: loc,
      employEntity: entity,
      employForm: ['全日制', '全日制', '全日制', '非全日制'][seed % 4],
      projectId,
      trialStart: hireDate,
      trialEnd: hireDate.slice(0, 4) + '-12-31',
      contractNo: 'HT-' + hireDate.slice(0, 4) + '-' + (1000 + id),
      contractType,
      contractEntity: '北京正华中天企业管理有限公司',
      contractStatus: status === '离职' ? '已终止' : '生效中',
      contractStart: term.start,
      contractEnd: term.end,
      socialBase: Math.min(8000, Math.round(Number(salary) * 0.6)),
      bank: bankName + ' **** ' + pad3(seed + 217),
      bankName,
      bankAccount: '6222 ' + pad3(seed + 1000) + ' ' + pad3(seed * 3 + 2000) + ' ' + pad3(seed * 5 + 3000),
      leaveDate: status === '离职' ? '2026-09-30' : '',
      leaveReason: status === '离职' ? '个人原因主动离职' : '',
      remark: '',
      source: ['入职流程', '直接建档', '批量导入'][seed % 3],
      materials,
      createdAt: fmt(created) + ' 09:00'
    }
  })
}
function pad3(n) {
  return String(n % 1000).padStart(3, '0')
}

function pinyin(name) {
  const map = {
    陈嘉宁: 'chenjianing', 张伟: 'zhangwei', 李娜: 'lina', 王芳: 'wangfang', 赵强: 'zhaoqiang',
    孙丽: 'sunli', 周杰: 'zhoujie', 吴磊: 'wulei', 马超: 'machao', 郑爽: 'zhengshuang',
    何静: 'hejing', 林涛: 'lintao', 高鹏: 'gaopeng', 徐蕾: 'xulei', 邓超: 'dengchao',
    罗晓敏: 'luoxiaomin', 许文清: 'xuwenqing', 曹俊: 'caojun', 苏晴: 'suqing', 范志远: 'fanzhiyuan',
    杨帆: 'yangfan', 卢婷: 'luting', 熊磊: 'xionglei', 陈涛: 'chentao', 林小雨: 'linxiaoyu', 胡明轩: 'humingxuan'
  }
  return map[name] || 'user'
}

export const ENTITY_OPTIONS = ['本公司', '客户']
export const WORK_LOCATIONS = ['北京', '上海', '深圳', '杭州', '成都', '客户现场']
export const HR_OWNERS = ['王芳', '陈静', '刘洋']
export const USERS = ['王芳', '陈静', '刘洋', '李慧', '周敏', '赵鹏']
