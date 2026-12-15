import { defineStore } from 'pinia'

export const SURVEY_STATUS = {
  active: '进行中',
  draft: '草稿',
  closed: '已结束'
}

export const QUESTION_TYPES = {
  single: '单选题',
  multi: '多选题',
  dropdown: '下拉题',
  fill: '填空题',
  textarea: '文本题',
  rating: '评分题',
  matrix: '矩阵量表'
}

export const SURVEY_TYPES = ['满意度调研', '培训反馈', '绩效评估', '投票评选', '意向征集', '离职面谈', '其他']

function surveyLink(id) {
  return `https://survey.hrzqzt.com/f/${id}-2026`
}

function seedSurveys() {
  return [
    { id: 1, title: '2026年度员工满意度调研', type: '满意度调研', anonymous: true, minutes: 5, status: 'active', accessStatus: '收集中', collected: 132, target: 200, start: '2026-12-01', end: '2026-12-31', owner: '王芳', scope: '全部员工', scopeEmployeeIds: [], scopeEmployeeNames: [], link: surveyLink(1), desc: '亲爱的同事：为了持续优化工作环境与员工体验，诚邀您参与本次匿名调研，预计用时 5 分钟。' },
    { id: 2, title: '新员工入职培训反馈问卷', type: '培训反馈', anonymous: false, minutes: 4, status: 'active', accessStatus: '收集中', collected: 45, target: 60, start: '2026-12-05', end: '2026-12-20', owner: '刘洋', scope: '指定 12 人', scopeEmployeeIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], scopeEmployeeNames: [], link: surveyLink(2), desc: '请对新员工入职培训课程进行评价，帮助我们持续改进。' },
    { id: 3, title: '2026Q4 绩效自评问卷', type: '绩效评估', anonymous: false, minutes: 6, status: 'draft', accessStatus: '未开始', collected: 0, target: 300, start: '2026-12-20', end: '2027-01-10', owner: '王芳', scope: '未发布', scopeEmployeeIds: [], scopeEmployeeNames: [], link: surveyLink(3), desc: 'Q4 季度绩效自评，请如实填写。' },
    { id: 4, title: '办公环境满意度调查', type: '满意度调研', anonymous: true, minutes: 3, status: 'closed', accessStatus: '已截止', collected: 188, target: 200, start: '2026-11-01', end: '2026-11-30', owner: '赵敏', scope: '全部员工', scopeEmployeeIds: [], scopeEmployeeNames: [], link: surveyLink(4), desc: '收集大家对公司办公环境的真实感受，便于后续针对性改善。' },
    { id: 5, title: '年会节目投票', type: '投票评选', anonymous: false, minutes: 2, status: 'active', accessStatus: '收集中', collected: 96, target: 150, start: '2026-12-01', end: '2026-12-20', owner: '刘洋', scope: '指定 36 人', scopeEmployeeIds: [], scopeEmployeeNames: [], link: surveyLink(5), desc: '为您最期待的年会节目投票。' },
    { id: 6, title: '离职面谈问卷', type: '离职面谈', anonymous: true, minutes: 5, status: 'draft', accessStatus: '未开始', collected: 0, target: 0, start: '', end: '', owner: '赵敏', scope: '未发布', scopeEmployeeIds: [], scopeEmployeeNames: [], link: surveyLink(6), desc: '感谢您在公司期间的付出，请留下宝贵意见，帮助我们持续改进。' },
    { id: 7, title: '部门团建意向征集', type: '意向征集', anonymous: false, minutes: 2, status: 'closed', accessStatus: '已截止', collected: 74, target: 80, start: '2026-10-10', end: '2026-10-20', owner: '王芳', scope: '全部员工', scopeEmployeeIds: [], scopeEmployeeNames: [], link: surveyLink(7), desc: '征集部门团建形式与时间意向，便于统筹安排。' },
    { id: 8, title: '食堂满意度调研', type: '满意度调研', anonymous: true, minutes: 3, status: 'active', accessStatus: '收集中', collected: 210, target: 300, start: '2026-12-08', end: '2026-12-28', owner: '刘洋', scope: '全部员工', scopeEmployeeIds: [], scopeEmployeeNames: [], link: surveyLink(8), desc: '了解大家对食堂菜品与服务的评价，持续提升就餐体验。' }
  ]
}

/* 各问卷题目；主问卷（id=1）含条件显示、跳题与引用变量 */
function seedQuestions() {
  return {
    1: [
      { id: 1, type: 'single', title: '您在本公司的工作年限？', options: ['未满1年', '1-3年', '3-5年', '5年以上'], required: true },
      { id: 2, type: 'single', title: '您对入职适应度整体评价如何？（未满1年员工作答）', options: ['非常满意', '满意', '一般', '不满意'], required: true, showWhen: { q: 1, eq: '未满1年' } },
      { id: 3, type: 'single', title: '您最需要哪方面的培训支持？', options: ['专业技能', '管理能力', '沟通协作', '办公软件'], required: true, showWhen: { q: 1, eq: '未满1年' } },
      { id: 4, type: 'single', title: '您对当前薪酬福利是否满意？', options: ['满意', '不满意'], required: true, jump: { 不满意: 'end' } },
      { id: 5, type: 'textarea', title: '您之前提到不满意的原因是{question_4_answer}，请写下您的改进建议。', required: false, pipe: 4, charLimit: 500, placeholder: '请输入您的改进建议…' },
      { id: 6, type: 'multi', title: '您认为公司在哪些方面可以做得更好？（多选，最多选3项）', options: ['薪酬福利', '职业发展', '工作氛围', '管理沟通', '办公环境'], required: true, max: 3 },
      { id: 7, type: 'matrix', title: '请对以下维度进行评分（1=很不满意，5=很满意）', required: true, rows: ['工作内容', '团队协作', '直属上级', '公司文化'], cols: ['1', '2', '3', '4', '5'] },
      { id: 8, type: 'fill', title: '您的联系方式（选填，仅用于回访）', required: false, placeholder: '请输入手机号', regex: 'phone', charLimit: 11 }
    ],
    2: [
      { id: 1, type: 'single', title: '您对本次培训的整体评价？', options: ['非常满意', '满意', '一般', '不满意'], required: true },
      { id: 2, type: 'multi', title: '您认为哪些培训内容最有帮助？（多选）', options: ['入职流程', '企业文化', '团队融入', '工具使用'], required: true },
      { id: 3, type: 'textarea', title: '您对培训的改进建议（开放题）', required: false, charLimit: 300 },
      { id: 4, type: 'single', title: '您认为本次培训的时长安排是否合适？', options: ['偏长', '合适', '偏短'], required: true },
      { id: 5, type: 'rating', title: '请对培训讲师的整体授课效果打分', required: true, ratingMax: 5, lowLabel: '很不满意', highLabel: '很满意' },
      { id: 6, type: 'textarea', title: '您希望后续增加哪些培训主题？', required: false, charLimit: 200, placeholder: '请输入您期望的培训主题…' }
    ],
    3: [
      { id: 1, type: 'single', title: '您对本人本季度整体绩效表现的评价？', options: ['超出预期', '符合预期', '待改进'], required: true },
      { id: 2, type: 'textarea', title: '本季度主要工作成果与亮点', required: true, charLimit: 500, placeholder: '请简要描述关键成果与业务价值…' },
      { id: 3, type: 'textarea', title: '下季度工作目标与改进计划', required: true, charLimit: 500, placeholder: '请填写下季度目标与行动计划…' },
      { id: 4, type: 'rating', title: '请对本季度个人工作投入度进行自评', required: true, ratingMax: 5, lowLabel: '待提升', highLabel: '非常投入' }
    ],
    4: [
      { id: 1, type: 'single', title: '您对办公环境的整体评价？', options: ['满意', '一般', '不满意'], required: true },
      { id: 2, type: 'multi', title: '哪些方面需要改善？（多选）', options: ['空调温度', '工位噪音', '照明亮度', '绿植布置'], required: false, max: 4 },
      { id: 3, type: 'textarea', title: '其他建议', required: false, charLimit: 300, placeholder: '请输入您对办公环境的其他建议…' },
      { id: 4, type: 'rating', title: '请对工位空间与舒适度打分', required: true, ratingMax: 5, lowLabel: '很不满意', highLabel: '很满意' },
      { id: 5, type: 'single', title: '您对办公设备（电脑 / 网络）的满意度？', options: ['满意', '一般', '不满意'], required: true },
      { id: 6, type: 'multi', title: '您希望增加哪些办公配套设施？（多选）', options: ['休息区', '茶水间', '电话间', '母婴室'], required: false, max: 4 },
      { id: 7, type: 'dropdown', title: '您对通勤便利性的评价？', options: ['非常便利', '比较便利', '一般', '不太便利'], required: true, placeholder: '请选择' },
      { id: 8, type: 'textarea', title: '其他意见或建议', required: false, charLimit: 300, placeholder: '请输入您的意见或建议…' }
    ],
    5: [
      { id: 1, type: 'single', title: '您最期待哪个节目？', options: ['舞蹈串烧', '小品《程序员的春天》', '合唱《星辰大海》', '魔术表演'], required: true },
      { id: 2, type: 'single', title: '您愿意参与年会筹备吗？', options: ['愿意', '视情况而定', '不愿意'], required: true },
      { id: 3, type: 'multi', title: '您希望年会设置哪些互动环节？（多选）', options: ['幸运抽奖', '互动游戏', '才艺展示', '茶歇交流'], required: false, max: 3 },
      { id: 4, type: 'textarea', title: '您对年会的其他建议', required: false, charLimit: 200, placeholder: '请输入您对年会的建议…' }
    ],
    6: [
      { id: 1, type: 'single', title: '您离职的主要原因？', options: ['个人发展', '薪资福利', '团队氛围', '工作强度', '其他'], required: true },
      { id: 2, type: 'rating', title: '请对在职期间的整体工作体验打分', required: true, ratingMax: 5, lowLabel: '很不满意', highLabel: '很满意' },
      { id: 3, type: 'textarea', title: '您对公司管理或团队协作的建议', required: false, charLimit: 500, placeholder: '欢迎留下您的宝贵建议…' }
    ],
    7: [
      { id: 1, type: 'single', title: '您倾向的团建形式？', options: ['户外拓展', '团队聚餐', '短途旅行', '桌游轰趴'], required: true },
      { id: 2, type: 'single', title: '您希望团建安排在？', options: ['工作日', '周末', '均可'], required: true },
      { id: 3, type: 'dropdown', title: '您期望的团建时长？', options: ['半天', '一天', '两天一夜'], required: true, placeholder: '请选择' },
      { id: 4, type: 'multi', title: '您对团建有哪些期待？（多选）', options: ['放松身心', '增进协作', '美食体验', '户外运动'], required: false, max: 2 },
      { id: 5, type: 'textarea', title: '其他建议', required: false, charLimit: 200, placeholder: '请输入您对团建的其他建议…' }
    ],
    8: [
      { id: 1, type: 'single', title: '您对食堂的整体满意度？', options: ['满意', '一般', '不满意'], required: true },
      { id: 2, type: 'matrix', title: '请对以下维度评分（1=很不满意，5=很满意）', required: true, rows: ['菜品口味', '菜品种类', '就餐环境', '服务态度'], cols: ['1', '2', '3', '4', '5'] },
      { id: 3, type: 'textarea', title: '您对食堂的建议（开放题）', required: false, charLimit: 300, placeholder: '请输入您的建议…' }
    ]
  }
}

function seedResponses() {
  return {
    1: [
      { id: 'R20261214001', user: '陈晓东', dept: '技术部', empNo: 'E1005', time: '2026-12-14 10:24', duration: '4分12秒', ip: '10.24.5.18', status: '完整', answers: [ { q: '1. 您在本公司的工作年限？', a: '3-5年' }, { q: '4. 您对当前薪酬福利是否满意？', a: '满意' }, { q: '6. 您认为公司在哪些方面可以做得更好？（多选）', a: '薪酬福利、职业发展' }, { q: '7. 请对以下维度进行评分', a: '工作内容 4 · 团队协作 5 · 直属上级 4 · 公司文化 5' } ] },
      { id: 'R20261214002', user: '吴倩', dept: '市场部', empNo: 'E1018', time: '2026-12-14 09:58', duration: '5分06秒', ip: '10.24.8.33', status: '完整', answers: [ { q: '1. 您在本公司的工作年限？', a: '1-3年' }, { q: '4. 您对当前薪酬福利是否满意？', a: '不满意' }, { q: '5. 请写下您的改进建议', a: '希望绩效反馈更及时' }, { q: '6. 您认为公司在哪些方面可以做得更好？（多选）', a: '管理沟通' }, { q: '7. 请对以下维度进行评分', a: '工作内容 3 · 团队协作 4 · 直属上级 3 · 公司文化 4' } ] },
      { id: 'R20261214003', user: '周航', dept: '产品部', empNo: 'E1021', time: '2026-12-14 09:31', duration: '3分47秒', ip: '10.24.3.102', status: '完整', answers: [ { q: '1. 您在本公司的工作年限？', a: '未满1年' }, { q: '2. 入职适应度整体评价', a: '满意' }, { q: '3. 最需要哪方面的培训支持？', a: '专业技能' }, { q: '4. 您对当前薪酬福利是否满意？', a: '满意' }, { q: '6. 您认为公司在哪些方面可以做得更好？（多选）', a: '工作氛围、办公环境' }, { q: '7. 请对以下维度进行评分', a: '工作内容 5 · 团队协作 5 · 直属上级 5 · 公司文化 4' } ] },
      { id: 'R20261214004', user: '郑雅文', dept: '人力资源部', empNo: 'E1002', time: '2026-12-14 08:47', duration: '6分21秒', ip: '10.24.6.71', status: '完整', answers: [ { q: '1. 您在本公司的工作年限？', a: '5年以上' }, { q: '4. 您对当前薪酬福利是否满意？', a: '满意' }, { q: '6. 您认为公司在哪些方面可以做得更好？（多选）', a: '薪酬福利、管理沟通' }, { q: '7. 请对以下维度进行评分', a: '工作内容 4 · 团队协作 4 · 直属上级 4 · 公司文化 4' } ] },
      { id: 'R20261213005', user: '林宇轩', dept: '技术部', empNo: 'E1008', time: '2026-12-13 22:15', duration: '2分58秒', ip: '10.24.5.202', status: '部分', answers: [ { q: '1. 您在本公司的工作年限？', a: '1-3年' }, { q: '4. 您对当前薪酬福利是否满意？', a: '不满意' }, { q: '5. 请写下您的改进建议', a: '加班强度较高，希望弹性工时' }, { q: '6. 您认为公司在哪些方面可以做得更好？（多选）', a: '薪酬福利' } ] },
      { id: 'R20261213006', user: '匿名', dept: '财务部', empNo: '—', time: '2026-12-13 21:02', duration: '4分40秒', ip: '10.24.7.55', status: '完整', answers: [ { q: '1. 您在本公司的工作年限？', a: '3-5年' }, { q: '4. 您对当前薪酬福利是否满意？', a: '满意' }, { q: '6. 您认为公司在哪些方面可以做得更好？（多选）', a: '职业发展、工作氛围' }, { q: '7. 请对以下维度进行评分', a: '工作内容 4 · 团队协作 5 · 直属上级 4 · 公司文化 5' } ] },
      { id: 'R20261213007', user: '刘思远', dept: '技术部', empNo: 'E1010', time: '2026-12-13 20:36', duration: '5分33秒', ip: '10.24.5.177', status: '完整', answers: [ { q: '1. 您在本公司的工作年限？', a: '1-3年' }, { q: '4. 您对当前薪酬福利是否满意？', a: '满意' }, { q: '6. 您认为公司在哪些方面可以做得更好？（多选）', a: '办公环境、管理沟通' }, { q: '7. 请对以下维度进行评分', a: '工作内容 5 · 团队协作 4 · 直属上级 5 · 公司文化 5' } ] },
      { id: 'R20261213008', user: '黄志强', dept: '销售部', empNo: 'E1013', time: '2026-12-13 19:48', duration: '7分02秒', ip: '10.24.9.13', status: '完整', answers: [ { q: '1. 您在本公司的工作年限？', a: '5年以上' }, { q: '4. 您对当前薪酬福利是否满意？', a: '满意' }, { q: '6. 您认为公司在哪些方面可以做得更好？（多选）', a: '薪酬福利、职业发展、工作氛围' }, { q: '7. 请对以下维度进行评分', a: '工作内容 4 · 团队协作 3 · 直属上级 4 · 公司文化 3' } ] },
      { id: 'R20261213009', user: '匿名', dept: '客服部', empNo: '—', time: '2026-12-13 18:25', duration: '3分19秒', ip: '10.24.10.88', status: '完整', answers: [ { q: '1. 您在本公司的工作年限？', a: '未满1年' }, { q: '2. 入职适应度整体评价', a: '一般' }, { q: '3. 最需要哪方面的培训支持？', a: '沟通协作' }, { q: '4. 您对当前薪酬福利是否满意？', a: '不满意' }, { q: '5. 请写下您的改进建议', a: '入职引导流程可以更清晰' }, { q: '6. 您认为公司在哪些方面可以做得更好？（多选）', a: '管理沟通' } ] },
      { id: 'R20261213010', user: '马俊杰', dept: '技术部', empNo: 'E1004', time: '2026-12-13 17:52', duration: '4分05秒', ip: '10.24.5.144', status: '完整', answers: [ { q: '1. 您在本公司的工作年限？', a: '3-5年' }, { q: '4. 您对当前薪酬福利是否满意？', a: '满意' }, { q: '6. 您认为公司在哪些方面可以做得更好？（多选）', a: '职业发展' }, { q: '7. 请对以下维度进行评分', a: '工作内容 5 · 团队协作 5 · 直属上级 4 · 公司文化 5' } ] }
    ],
    2: [
      { id: 'R20261214011', user: '杨帆', dept: '市场部', empNo: 'E1016', time: '2026-12-14 09:12', duration: '5分40秒', ip: '10.24.3.88', status: '完整', answers: [ { q: '1. 您对本次培训的整体评价？', a: '非常满意' }, { q: '2. 哪些培训内容最有帮助？（多选）', a: '入职流程、企业文化' }, { q: '3. 对培训的改进建议', a: '希望能增加实操演练环节' } ] },
      { id: 'R20261214012', user: '许晴', dept: '人力资源部', empNo: 'E1007', time: '2026-12-14 08:55', duration: '6分12秒', ip: '10.24.6.44', status: '完整', answers: [ { q: '1. 您对本次培训的整体评价？', a: '满意' }, { q: '2. 哪些培训内容最有帮助？（多选）', a: '团队融入、工具使用' }, { q: '3. 对培训的改进建议', a: '课程节奏稍快，建议放慢' } ] },
      { id: 'R20261213013', user: '孙悦', dept: '市场部', empNo: 'E1019', time: '2026-12-13 17:40', duration: '4分18秒', ip: '10.24.8.21', status: '完整', answers: [ { q: '1. 您对本次培训的整体评价？', a: '一般' }, { q: '2. 哪些培训内容最有帮助？（多选）', a: '入职流程' }, { q: '3. 对培训的改进建议', a: '增加部门导师一对一带教' } ] },
      { id: 'R20261213014', user: '何静', dept: '财务部', empNo: 'E1011', time: '2026-12-13 16:28', duration: '7分33秒', ip: '10.24.7.19', status: '完整', answers: [ { q: '1. 您对本次培训的整体评价？', a: '非常满意' }, { q: '2. 哪些培训内容最有帮助？（多选）', a: '企业文化、团队融入' } ] },
      { id: 'R20261213015', user: '高洁', dept: '客服部', empNo: 'E1014', time: '2026-12-13 15:06', duration: '3分56秒', ip: '10.24.10.33', status: '部分', answers: [ { q: '1. 您对本次培训的整体评价？', a: '满意' } ] }
    ],
    4: [
      { id: 'R20261130009', user: '罗伟', dept: '销售部', empNo: 'E1024', time: '2026-11-30 18:02', duration: '2分58秒', ip: '10.24.9.66', status: '完整', answers: [ { q: '1. 您对办公环境的整体评价？', a: '满意' }, { q: '2. 哪些方面需要改善？（多选）', a: '空调温度、工位噪音' } ] },
      { id: 'R20261130010', user: '苏琳', dept: '客服部', empNo: 'E1015', time: '2026-11-30 16:47', duration: '3分11秒', ip: '10.24.10.12', status: '完整', answers: [ { q: '1. 您对办公环境的整体评价？', a: '一般' }, { q: '2. 哪些方面需要改善？（多选）', a: '照明亮度' }, { q: '3. 其他建议', a: '靠窗工位遮光帘需要更换' } ] },
      { id: 'R20261130011', user: '马俊杰', dept: '技术部', empNo: 'E1004', time: '2026-11-30 14:23', duration: '4分02秒', ip: '10.24.5.91', status: '完整', answers: [ { q: '1. 您对办公环境的整体评价？', a: '不满意' }, { q: '2. 哪些方面需要改善？（多选）', a: '工位噪音、空调温度' } ] }
    ],
    5: [
      { id: 'R20261207001', user: '陈晓东', dept: '技术部', empNo: 'E1005', time: '2026-12-07 11:20', duration: '42秒', ip: '10.24.5.18', status: '完整', answers: [ { q: '1. 您最期待哪个节目？', a: '舞蹈串烧' }, { q: '2. 您愿意参与年会筹备吗？', a: '愿意' } ] },
      { id: 'R20261207002', user: '吴倩', dept: '市场部', empNo: 'E1018', time: '2026-12-07 10:58', duration: '1分05秒', ip: '10.24.8.33', status: '完整', answers: [ { q: '1. 您最期待哪个节目？', a: '小品《程序员的春天》' }, { q: '2. 您愿意参与年会筹备吗？', a: '视情况而定' } ] },
      { id: 'R20261207003', user: '郑雅文', dept: '人力资源部', empNo: 'E1002', time: '2026-12-07 09:44', duration: '58秒', ip: '10.24.6.71', status: '完整', answers: [ { q: '1. 您最期待哪个节目？', a: '合唱《星辰大海》' }, { q: '2. 您愿意参与年会筹备吗？', a: '不愿意' } ] },
      { id: 'R20261207004', user: '黄志强', dept: '销售部', empNo: 'E1013', time: '2026-12-07 09:12', duration: '1分22秒', ip: '10.24.9.13', status: '完整', answers: [ { q: '1. 您最期待哪个节目？', a: '魔术表演' }, { q: '2. 您愿意参与年会筹备吗？', a: '愿意' } ] }
    ],
    7: [
      { id: 'R20261020007', user: '刘思远', dept: '技术部', empNo: 'E1010', time: '2026-10-20 15:30', duration: '1分12秒', ip: '10.24.5.177', status: '完整', answers: [ { q: '1. 您倾向的团建形式？', a: '户外拓展' }, { q: '2. 您希望团建安排在？', a: '工作日' } ] },
      { id: 'R20261020008', user: '何静', dept: '财务部', empNo: 'E1011', time: '2026-10-20 14:05', duration: '2分01秒', ip: '10.24.7.55', status: '完整', answers: [ { q: '1. 您倾向的团建形式？', a: '团队聚餐' }, { q: '2. 您希望团建安排在？', a: '周末' } ] },
      { id: 'R20261020009', user: '周航', dept: '产品部', empNo: 'E1021', time: '2026-10-20 11:48', duration: '1分36秒', ip: '10.24.3.102', status: '完整', answers: [ { q: '1. 您倾向的团建形式？', a: '短途旅行' }, { q: '2. 您希望团建安排在？', a: '均可' } ] }
    ],
    8: [
      { id: 'R20261214021', user: '陈晓东', dept: '技术部', empNo: 'E1005', time: '2026-12-14 12:31', duration: '2分42秒', ip: '10.24.5.18', status: '完整', answers: [ { q: '1. 您对食堂的整体满意度？', a: '满意' }, { q: '2. 各维度评分', a: '菜品口味 4 · 菜品种类 3 · 就餐环境 5 · 服务态度 4' }, { q: '3. 您对食堂的建议', a: '希望增加低油低盐窗口' } ] },
      { id: 'R20261214022', user: '林宇轩', dept: '技术部', empNo: 'E1008', time: '2026-12-14 12:05', duration: '3分08秒', ip: '10.24.5.202', status: '完整', answers: [ { q: '1. 您对食堂的整体满意度？', a: '一般' }, { q: '2. 各维度评分', a: '菜品口味 3 · 菜品种类 3 · 就餐环境 4 · 服务态度 4' }, { q: '3. 您对食堂的建议', a: '午餐高峰排队时间较长' } ] },
      { id: 'R20261213023', user: '吴倩', dept: '市场部', empNo: 'E1018', time: '2026-12-13 18:22', duration: '2分15秒', ip: '10.24.8.33', status: '完整', answers: [ { q: '1. 您对食堂的整体满意度？', a: '满意' }, { q: '2. 各维度评分', a: '菜品口味 4 · 菜品种类 4 · 就餐环境 4 · 服务态度 5' }, { q: '3. 您对食堂的建议', a: '建议每周更新特色菜' } ] },
      { id: 'R20261213024', user: '苏琳', dept: '客服部', empNo: 'E1015', time: '2026-12-13 17:46', duration: '3分27秒', ip: '10.24.10.12', status: '完整', answers: [ { q: '1. 您对食堂的整体满意度？', a: '不满意' }, { q: '2. 各维度评分', a: '菜品口味 2 · 菜品种类 3 · 就餐环境 3 · 服务态度 3' }, { q: '3. 您对食堂的建议', a: '晚餐菜品选择偏少' } ] },
      { id: 'R20261213025', user: '黄志强', dept: '销售部', empNo: 'E1013', time: '2026-12-13 12:18', duration: '1分59秒', ip: '10.24.9.13', status: '部分', answers: [ { q: '1. 您对食堂的整体满意度？', a: '一般' } ] }
    ]
  }
}

function seedDashboards() {
  return {
    1: {
      kpis: [
        { label: '已回收', value: 132, sub: '较昨日 +14' },
        { label: '回收率', value: '66.0%', sub: '目标 200 人' },
        { label: '完整答卷', value: 122, sub: '完整率 92.4%' },
        { label: '平均用时', value: '4′38″', sub: '覆盖 12 个部门' }
      ],
      trend: [
        { d: '12-08', v: 12 }, { d: '12-09', v: 18 }, { d: '12-10', v: 15 },
        { d: '12-11', v: 24 }, { d: '12-12', v: 21 }, { d: '12-13', v: 28 }, { d: '12-14', v: 14 }
      ],
      qas: [
        { id: 'q1', type: 'single', title: '您在本公司的工作年限？', count: 132, data: [ { label: '未满1年', pct: 22, count: 29 }, { label: '1-3年', pct: 31, count: 41 }, { label: '3-5年', pct: 28, count: 37 }, { label: '5年以上', pct: 19, count: 25 } ] },
        { id: 'q4', type: 'single', title: '您对当前薪酬福利是否满意？', count: 132, data: [ { label: '满意', pct: 68, count: 90 }, { label: '不满意', pct: 32, count: 42 } ] },
        { id: 'q6', type: 'multi', title: '您认为公司在哪些方面可以做得更好？（多选）', count: 132, data: [ { label: '薪酬福利', pct: 64, count: 84 }, { label: '职业发展', pct: 51, count: 67 }, { label: '工作氛围', pct: 37, count: 49 }, { label: '管理沟通', pct: 29, count: 38 }, { label: '办公环境', pct: 18, count: 24 } ] },
        { id: 'q7', type: 'matrix', title: '请对以下维度进行评分（1=很不满意，5=很满意）', count: 122, matrix: { rows: ['工作内容', '团队协作', '直属上级', '公司文化'], avg: [4.1, 4.5, 4.0, 4.3] } },
        { id: 'q5', type: 'text', title: '您对公司的改进建议（开放题）', count: 23, samples: ['希望绩效反馈更及时', '加班强度较高，希望弹性工时', '入职引导流程可以更清晰', '建议增加跨部门协作机会', '报销流程可以再简化'] }
      ]
    },
    2: {
      kpis: [
        { label: '已回收', value: 45, sub: '较昨日 +8' },
        { label: '回收率', value: '75.0%', sub: '目标 60 人' },
        { label: '完整答卷', value: 43, sub: '完整率 95.6%' },
        { label: '平均用时', value: '6′12″', sub: '本期入职 60 人' }
      ],
      trend: [
        { d: '12-08', v: 3 }, { d: '12-09', v: 6 }, { d: '12-10', v: 9 },
        { d: '12-11', v: 5 }, { d: '12-12', v: 8 }, { d: '12-13', v: 10 }, { d: '12-14', v: 4 }
      ],
      qas: [
        { id: 'q1', type: 'single', title: '您对本次培训的整体评价？', count: 45, data: [ { label: '非常满意', pct: 42, count: 19 }, { label: '满意', pct: 38, count: 17 }, { label: '一般', pct: 16, count: 7 }, { label: '不满意', pct: 4, count: 2 } ] },
        { id: 'q2', type: 'multi', title: '您认为哪些培训内容最有帮助？（多选）', count: 45, data: [ { label: '入职流程', pct: 62, count: 28 }, { label: '企业文化', pct: 56, count: 25 }, { label: '团队融入', pct: 49, count: 22 }, { label: '工具使用', pct: 38, count: 17 } ] },
        { id: 'q3', type: 'text', title: '您对培训的改进建议（开放题）', count: 9, samples: ['希望能增加实操演练环节', '课程节奏稍快，建议放慢', '增加部门导师一对一带教'] }
      ]
    },
    4: {
      kpis: [
        { label: '已回收', value: 188, sub: '已结束收集' },
        { label: '回收率', value: '94.0%', sub: '目标 200 人' },
        { label: '完整答卷', value: 180, sub: '完整率 95.7%' },
        { label: '平均用时', value: '3′22″', sub: '周期 11-01 ~ 11-30' }
      ],
      trend: [
        { d: '11-24', v: 20 }, { d: '11-25', v: 26 }, { d: '11-26', v: 31 },
        { d: '11-27', v: 28 }, { d: '11-28', v: 35 }, { d: '11-29', v: 30 }, { d: '11-30', v: 18 }
      ],
      qas: [
        { id: 'q1', type: 'single', title: '您对办公环境的整体评价？', count: 188, data: [ { label: '满意', pct: 55, count: 103 }, { label: '一般', pct: 30, count: 57 }, { label: '不满意', pct: 15, count: 28 } ] },
        { id: 'q2', type: 'multi', title: '哪些方面需要改善？（多选）', count: 188, data: [ { label: '空调温度', pct: 47, count: 88 }, { label: '工位噪音', pct: 36, count: 68 }, { label: '照明亮度', pct: 22, count: 41 }, { label: '绿植布置', pct: 11, count: 21 } ] },
        { id: 'q3', type: 'text', title: '其他建议（开放题）', count: 15, samples: ['建议增设静音电话间', '茶水间可以增加饮水机', '靠窗工位遮光帘需要更换'] }
      ]
    },
    5: {
      kpis: [
        { label: '已投票', value: 96, sub: '较昨日 +12' },
        { label: '投票率', value: '64.0%', sub: '目标 150 人' },
        { label: '完整投票', value: 96, sub: '单选投票' },
        { label: '平均用时', value: '1′08″', sub: '投票截止 12-20' }
      ],
      trend: [
        { d: '12-01', v: 8 }, { d: '12-02', v: 12 }, { d: '12-03', v: 16 },
        { d: '12-04', v: 10 }, { d: '12-05', v: 14 }, { d: '12-06', v: 22 }, { d: '12-07', v: 14 }
      ],
      qas: [
        { id: 'q1', type: 'single', title: '您最期待哪个节目？', count: 96, data: [ { label: '舞蹈串烧', pct: 32, count: 31 }, { label: '小品《程序员的春天》', pct: 26, count: 25 }, { label: '合唱《星辰大海》', pct: 22, count: 21 }, { label: '魔术表演', pct: 20, count: 19 } ] },
        { id: 'q2', type: 'single', title: '您愿意参与年会筹备吗？', count: 96, data: [ { label: '愿意', pct: 45, count: 43 }, { label: '视情况而定', pct: 38, count: 37 }, { label: '不愿意', pct: 17, count: 16 } ] }
      ]
    },
    7: {
      kpis: [
        { label: '已回收', value: 74, sub: '已结束收集' },
        { label: '回收率', value: '92.5%', sub: '目标 80 人' },
        { label: '完整答卷', value: 74, sub: '完整率 100%' },
        { label: '平均用时', value: '1′45″', sub: '周期 10-10 ~ 10-20' }
      ],
      trend: [
        { d: '10-14', v: 6 }, { d: '10-15', v: 10 }, { d: '10-16', v: 12 },
        { d: '10-17', v: 15 }, { d: '10-18', v: 14 }, { d: '10-19', v: 11 }, { d: '10-20', v: 6 }
      ],
      qas: [
        { id: 'q1', type: 'single', title: '您倾向的团建形式？', count: 74, data: [ { label: '户外拓展', pct: 38, count: 28 }, { label: '团队聚餐', pct: 30, count: 22 }, { label: '短途旅行', pct: 22, count: 16 }, { label: '桌游轰趴', pct: 10, count: 8 } ] },
        { id: 'q2', type: 'single', title: '您希望团建安排在？', count: 74, data: [ { label: '工作日', pct: 50, count: 37 }, { label: '周末', pct: 35, count: 26 }, { label: '均可', pct: 15, count: 11 } ] }
      ]
    },
    8: {
      kpis: [
        { label: '已回收', value: 210, sub: '较昨日 +18' },
        { label: '回收率', value: '70.0%', sub: '目标 300 人' },
        { label: '完整答卷', value: 201, sub: '完整率 95.7%' },
        { label: '平均用时', value: '2′36″', sub: '收集截止 12-28' }
      ],
      trend: [
        { d: '12-08', v: 20 }, { d: '12-09', v: 26 }, { d: '12-10', v: 32 },
        { d: '12-11', v: 28 }, { d: '12-12', v: 35 }, { d: '12-13', v: 30 }, { d: '12-14', v: 39 }
      ],
      qas: [
        { id: 'q1', type: 'single', title: '您对食堂的整体满意度？', count: 210, data: [ { label: '满意', pct: 42, count: 88 }, { label: '一般', pct: 35, count: 74 }, { label: '不满意', pct: 23, count: 48 } ] },
        { id: 'q2', type: 'matrix', title: '请对以下维度评分（1=很不满意，5=很满意）', count: 201, matrix: { rows: ['菜品口味', '菜品种类', '就餐环境', '服务态度'], avg: [3.8, 3.5, 4.2, 4.0] } },
        { id: 'q3', type: 'text', title: '您对食堂的建议（开放题）', count: 31, samples: ['希望增加低油低盐窗口', '午餐高峰排队时间较长', '建议每周更新特色菜', '晚餐菜品选择偏少'] }
      ]
    }
  }
}

function seedMyViews() {
  return {
    1: { status: 'todo', qn: 8, minutes: 5, resumeTip: '检测到您有未提交的作答进度，已自动保存 25%' },
    2: { status: 'todo', qn: 6, minutes: 4 },
    5: { status: 'todo', qn: 4, minutes: 2 },
    8: { status: 'todo', qn: 3, minutes: 3 },
    4: { status: 'done', qn: 8, minutes: 3, submittedAt: '2026-11-25 14:20' },
    7: { status: 'done', qn: 5, minutes: 2, submittedAt: '2026-10-18 10:05' }
  }
}

function seedMyAnswers() {
  return {
    4: {
      submittedAt: '2026-11-25 14:20',
      answers: {
        1: '满意',
        2: ['空调温度', '工位噪音'],
        3: '建议增设静音电话间，靠窗工位遮光帘需要更换',
        4: 4,
        5: '一般',
        6: ['休息区', '电话间'],
        7: '比较便利',
        8: '希望茶水间增加饮水机'
      }
    },
    7: {
      submittedAt: '2026-10-18 10:05',
      answers: {
        1: '户外拓展',
        2: '工作日',
        3: '一天',
        4: ['放松身心', '增进协作'],
        5: '希望安排在工作日周五，便于大家协调时间'
      }
    }
  }
}

function seedDrafts() {
  return {
    1: { 1: '未满1年', 4: '满意' }
  }
}

function isVisible(q, answers) {
  if (!q.showWhen) return true
  return answers[q.showWhen.q] === q.showWhen.eq
}

function isAnsweredValue(q, a) {
  if (q.type === 'matrix') return Array.isArray(q.rows) && q.rows.length > 0 && q.rows.every((r) => a && a[r])
  if (q.type === 'multi') return Array.isArray(a) && a.length > 0
  return a !== undefined && a !== null && String(a).trim() !== ''
}

function draftPercent(qs, answers) {
  if (!qs.length) return 0
  const visible = qs.filter((q) => isVisible(q, answers))
  const answered = visible.filter((q) => isAnsweredValue(q, answers[q.id])).length
  return Math.max(0, Math.min(100, Math.round((answered / qs.length) * 100)))
}

export const useSurveyStore = defineStore('survey', {
  state: () => ({
    surveys: seedSurveys(),
    questions: seedQuestions(),
    responses: seedResponses(),
    dashboards: seedDashboards(),
    myViews: seedMyViews(),
    myAnswers: seedMyAnswers(),
    drafts: seedDrafts()
  }),
  getters: {
    surveyById: (state) => (id) => state.surveys.find((s) => Number(s.id) === Number(id)),
    questionsOf: (state) => (id) => state.questions[id] || [],
    responsesOf: (state) => (id) => state.responses[id] || [],
    dashboardOf: (state) => (id) => state.dashboards[id] || null
  },
  actions: {
    createSurvey({ title, desc, owner, type, anonymous, minutes, start, end }) {
      const id = this.surveys.reduce((m, s) => Math.max(m, s.id), 0) + 1
      this.surveys.unshift({
        id,
        title: title.trim(),
        type: type || '满意度调研',
        anonymous: anonymous !== false,
        minutes: Number(minutes) || 5,
        status: 'draft',
        accessStatus: '未开始',
        collected: 0,
        target: 0,
        start: start || '',
        end: end || '',
        owner: owner || '王芳',
        scope: '未发布',
        scopeEmployeeIds: [],
        scopeEmployeeNames: [],
        link: surveyLink(id),
        desc: (desc || '').trim()
      })
      this.questions[id] = [
        { id: 1, type: 'single', title: '请填写题目内容', options: ['选项一', '选项二', '选项三', '选项四'], required: true }
      ]
      return id
    },
    updateSurvey(id, patch) {
      const s = this.surveyById(id)
      if (s) Object.assign(s, patch)
    },
    saveQuestions(id, list) {
      this.questions[id] = JSON.parse(JSON.stringify(list || []))
      const view = this.myViews[id]
      if (view) {
        view.qn = this.questions[id].length
        const s = this.surveyById(id)
        if (s && s.minutes) view.minutes = s.minutes
      }
    },
    saveSurvey(id, { survey, questions } = {}) {
      const s = this.surveyById(id)
      if (!s) return
      if (survey) {
        const patch = { ...survey }
        if (typeof patch.title === 'string') patch.title = patch.title.trim()
        if (typeof patch.desc === 'string') patch.desc = patch.desc.trim()
        Object.assign(s, patch)
        if (!s.link) s.link = surveyLink(id)
      }
      if (questions) this.saveQuestions(id, questions)
      const view = this.myViews[id]
      if (view) {
        view.qn = this.questionsOf(id).length
        if (s.minutes) view.minutes = s.minutes
      }
    },
    publishSurvey(id, payload = {}) {
      const s = this.surveyById(id)
      if (!s) return
      const { start, end, scope, target, mode = 'link', employees = [], accessStatus, link, status } = payload
      if (start !== undefined) s.start = start
      if (end !== undefined) s.end = end
      const finalAccess = accessStatus || s.accessStatus || '收集中'
      s.accessStatus = finalAccess
      s.status = status || (finalAccess === '已截止' ? 'closed' : 'active')
      if (!s.link) s.link = surveyLink(id)
      if (link) s.link = link
      if (mode === 'emp') {
        const list = Array.isArray(employees) ? employees : []
        s.scopeEmployeeIds = list.map((e) => e.id)
        s.scopeEmployeeNames = list.map((e) => e.name)
        s.scope = scope || (list.length ? `指定 ${list.length} 人` : s.scope)
        s.target = Number(target) || list.length || s.target || 0
        if (!this.myViews[id]) {
          this.myViews[id] = {
            status: 'todo',
            qn: this.questionsOf(id).length,
            minutes: s.minutes || Math.max(1, Math.round(this.questionsOf(id).length / 2)),
            resumeTip: ''
          }
        } else {
          this.myViews[id].qn = this.questionsOf(id).length
          if (s.minutes) this.myViews[id].minutes = s.minutes
        }
      } else {
        s.scopeEmployeeIds = []
        s.scopeEmployeeNames = []
        s.scope = scope || '全部员工'
        if (Number(target)) s.target = Number(target)
        else if (!s.target) s.target = 200
      }
    },
    closeSurvey(id) {
      const s = this.surveyById(id)
      if (s) {
        s.status = 'closed'
        s.accessStatus = '已截止'
      }
    },
    removeSurvey(id) {
      this.surveys = this.surveys.filter((s) => Number(s.id) !== Number(id))
      delete this.questions[id]
      delete this.responses[id]
      delete this.dashboards[id]
      delete this.myViews[id]
      delete this.drafts[id]
      delete this.myAnswers[id]
    },
    saveDraft(id, answers) {
      const qs = this.questionsOf(id)
      const hasAny = qs.some((q) => isAnsweredValue(q, answers[q.id]))
      if (!hasAny) {
        delete this.drafts[id]
        if (this.myViews[id]) this.myViews[id].resumeTip = ''
        return
      }
      this.drafts[id] = JSON.parse(JSON.stringify(answers))
      const pct = draftPercent(qs, answers)
      const s = this.surveyById(id)
      const view = this.myViews[id] || (this.myViews[id] = {
        status: 'todo',
        qn: qs.length,
        minutes: (s && s.minutes) || Math.max(1, Math.round(qs.length / 2)),
        resumeTip: ''
      })
      view.resumeTip = `检测到您有未提交的作答进度，已自动保存 ${pct}%`
    },
    submitResponse(id, answers, meta = {}) {
      const s = this.surveyById(id)
      const list = this.responses[id] || (this.responses[id] = [])
      const now = new Date()
      const p = (n) => String(n).padStart(2, '0')
      const time = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())} ${p(now.getHours())}:${p(now.getMinutes())}`
      const dateKey = `${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}`
      let seq = list.length + 1
      while (list.some((r) => r.id === `R${dateKey}${String(seq).padStart(3, '0')}`)) seq += 1
      const qs = this.questionsOf(id)
      const visible = qs.filter((q) => isVisible(q, answers))
      const qa = visible
        .filter((q) => isAnsweredValue(q, answers[q.id]))
        .map((q) => {
          const a = answers[q.id]
          let text = ''
          if (q.type === 'matrix') {
            text = q.rows.map((r) => `${r} ${(a && a[r]) || '-'}`).join(' · ')
          } else if (Array.isArray(a)) {
            text = a.join('、')
          } else if (q.type === 'rating') {
            text = `${a} 分`
          } else {
            text = String(a ?? '')
          }
          let title = q.title
          if (q.pipe) {
            const pv = answers[q.pipe]
            title = title.replace(`{question_${q.pipe}_answer}`, pv ? String(pv) : '')
          }
          return { q: `${qs.indexOf(q) + 1}. ${title}`, a: text || '未作答' }
        })
      const complete = visible.every((q) => !q.required || isAnsweredValue(q, answers[q.id]))
      list.unshift({
        id: `R${dateKey}${String(seq).padStart(3, '0')}`,
        user: meta.anonymous ? '匿名' : meta.user || '匿名',
        dept: meta.dept || '总公司',
        empNo: meta.empNo || '—',
        time,
        duration: meta.duration || '—',
        ip: '10.24.1.' + (100 + Math.floor(Math.random() * 100)),
        status: complete ? '完整' : '部分',
        answers: qa
      })
      if (s) s.collected += 1
      const v = this.myViews[id] || (this.myViews[id] = {
        qn: qs.length,
        minutes: (s && s.minutes) || Math.max(1, Math.round(qs.length / 2))
      })
      v.qn = qs.length
      v.minutes = (s && s.minutes) || v.minutes || Math.max(1, Math.round(qs.length / 2))
      v.status = 'done'
      v.submittedAt = time
      v.resumeTip = ''
      this.myAnswers[id] = { answers: JSON.parse(JSON.stringify(answers)), submittedAt: time }
      delete this.drafts[id]
    }
  }
})
