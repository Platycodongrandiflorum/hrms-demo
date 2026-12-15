import { defineStore } from 'pinia'
import {
  clone, fieldsToControls, controlsToFields, detailColsOfControl, detailCfgFor, flowDefaultFor,
  makePendingBatchApp, makeDoneBatchApp, makeCcBatchApp, splitByPlan
} from '@/views/approval/data/approvalMeta'

export const APPROVAL_CATS = ['假勤审批', '业务审批', '行政审批', '人事审批', '财务审批']

export const SUB_TYPES = {
  假勤审批: ['请假', '补卡', '加班', '调休', '出差'],
  业务审批: ['报价', '合同', '投标', '其他'],
  行政审批: ['用印', '用车', '采购', '领用', '公文', '会议', '报表'],
  人事审批: ['入职', '离职', '转正', '调岗', '转岗', '调动', '调薪', '主体变更', '批量异动'],
  财务审批: ['日常报销', '差旅报销', '工资审批', '借款', '备用金', '付款']
}

// 每类单据的表单字段：label / type / required / options
const DEPT2 = ['销售部', '技术部']
const DEPT3 = ['销售部', '技术部', '财务部']
const FORM_FIELDS = {
  请假: [
    ['请假人', 'text', true], ['部门', 'select', true, DEPT3], ['请假类型', 'select', true, ['事假', '病假', '年假', '调休', '婚假', '产假']],
    ['开始时间', 'datetime', true], ['结束时间', 'datetime', true], ['请假天数', 'number', true],
    ['工作交接人', 'text', false], ['紧急联系方式', 'text', false], ['备注', 'textarea', false]
  ],
  补卡: [
    ['补卡人', 'text', true], ['部门', 'select', true, DEPT2], ['补卡日期', 'date', true],
    ['应打卡时间', 'time', true], ['缺卡类型', 'select', true, ['上班缺卡', '下班缺卡']], ['补卡原因', 'textarea', true]
  ],
  加班: [
    ['加班人', 'text', true], ['部门', 'select', true, DEPT2], ['加班开始', 'datetime', true], ['加班结束', 'datetime', true],
    ['加班时长(小时)', 'number', true], ['加班事由', 'textarea', true]
  ],
  调休: [
    ['调休人', 'text', true], ['部门', 'select', true, DEPT2], ['调休开始', 'datetime', true], ['调休结束', 'datetime', true],
    ['调休时长(天)', 'number', true], ['关联加班记录', 'text', false], ['备注', 'textarea', false]
  ],
  出差: [
    ['出差人', 'text', true], ['部门', 'select', true, DEPT2], ['目的地', 'text', true],
    ['出差事由', 'select', true, ['客户拜访', '项目实施', '会议', '其他']],
    ['出发日期', 'date', true], ['返回日期', 'date', true], ['预算费用(元)', 'number', false], ['备注', 'textarea', false]
  ],
  报价: [
    ['客户名称', 'text', true], ['业务类型', 'select', true, ['人才派遣', '人才外包', '人事代理', '招聘服务', '灵活用工', '培训服务', '咨询服务']],
    ['项目名称', 'text', true], ['报价模式', 'select', true, ['一口价', '按人头报价']], ['报价金额(元)', 'number', true],
    ['预计周期', 'text', false], ['报价说明', 'textarea', false]
  ],
  合同: [
    ['合同名称', 'text', true], ['客户名称', 'text', true], ['合同类型', 'select', true, ['服务合同', '采购合同', '租赁合同', '其他']],
    ['合同金额(元)', 'number', true], ['签订日期', 'date', true], ['到期日期', 'date', true],
    ['关联合同编号', 'text', false], ['合同说明', 'textarea', false]
  ],
  投标: [
    ['项目名称', 'text', true], ['招标单位', 'text', true], ['投标金额(元)', 'number', true], ['投标截止日期', 'date', true],
    ['投标方式', 'select', true, ['公开招标', '邀请招标', '竞争性谈判']], ['投标说明', 'textarea', false]
  ],
  其他: [['申请标题', 'text', true], ['业务类型', 'text', true], ['申请说明', 'textarea', true]],
  用印: [
    ['用印人', 'text', true], ['部门', 'select', true, DEPT2], ['用印类型', 'select', true, ['公章', '合同章', '财务章', '法人章', '其他']],
    ['文件名称', 'text', true], ['文件类型', 'select', true, ['合同', '证明', '公函', '授权书', '其他']],
    ['用印数量', 'number', true], ['用印事由', 'textarea', true]
  ],
  用车: [
    ['申请人', 'text', true], ['部门', 'select', true, DEPT2], ['出发地', 'text', true], ['目的地', 'text', true],
    ['用车时间', 'datetime', true], ['预计返回', 'datetime', true], ['车型', 'select', false, ['经济轿车', '商务车', 'SUV', '中巴车']], ['用车事由', 'textarea', true]
  ],
  采购: [
    ['申请人', 'text', true], ['部门', 'select', true, DEPT2], ['物品名称', 'text', true], ['规格型号', 'text', false],
    ['数量', 'number', true], ['单价(元)', 'number', true], ['供应商', 'text', false], ['采购事由', 'textarea', true]
  ],
  领用: [
    ['领用人', 'text', true], ['部门', 'select', true, DEPT2], ['物品名称', 'text', true], ['数量', 'number', true], ['领用用途', 'textarea', true]
  ],
  公文: [
    ['拟稿人', 'text', true], ['部门', 'select', true, DEPT2], ['公文标题', 'text', true],
    ['公文类型', 'select', true, ['通知', '决定', '通报', '报告', '批复']], ['公文正文', 'textarea', true]
  ],
  会议: [
    ['申请人', 'text', true], ['会议主题', 'text', true], ['会议时间', 'datetime', true],
    ['会议地点', 'select', true, ['1号会议室', '2号会议室', '多功能厅']], ['参会人数', 'number', false], ['参会人员', 'text', false], ['会议说明', 'textarea', false]
  ],
  报表: [
    ['申请人', 'text', true], ['报表类型', 'select', true, ['财务报表', '业务报表', '人力报表', '项目报表']],
    ['报表周期', 'select', true, ['月度', '季度', '年度']], ['开始日期', 'date', true], ['结束日期', 'date', true], ['用途说明', 'textarea', true]
  ],
  入职: [
    ['姓名', 'text', true], ['所属部门', 'select', true, ['销售部', '技术部', '财务部', '行政部']], ['岗位', 'text', true],
    ['入职日期', 'date', true], ['试用期', 'select', false, ['1个月', '2个月', '3个月', '6个月']], ['薪资(元/月)', 'number', true], ['入职备注', 'textarea', false]
  ],
  离职: [
    ['姓名', 'text', true], ['所属部门', 'select', true, DEPT2], ['离职日期', 'date', true],
    ['离职类型', 'select', true, ['主动离职', '协商离职', '辞退']], ['工作交接人', 'text', true], ['交接情况', 'textarea', true], ['离职原因', 'textarea', true]
  ],
  转正: [['员工姓名', 'text', true], ['转正日期', 'date', true], ['转正后岗位', 'text', false], ['考核结论', 'textarea', false]],
  调岗: [['员工姓名', 'text', true], ['原部门 / 岗位', 'text', true], ['新部门 / 岗位', 'text', true], ['生效日期', 'date', true], ['调岗原因', 'textarea', true]],
  转岗: [
    ['姓名', 'text', true], ['原部门', 'select', true, DEPT2], ['新部门', 'select', true, DEPT2],
    ['原岗位', 'text', true], ['新岗位', 'text', true], ['生效日期', 'date', true], ['转岗原因', 'textarea', true]
  ],
  调动: [
    ['姓名', 'text', true], ['原部门/项目', 'text', true], ['新部门/项目', 'text', true],
    ['调动类型', 'select', true, ['部门内调动', '跨部门调动', '跨项目调动']], ['生效日期', 'date', true], ['调动原因', 'textarea', true]
  ],
  调薪: [['员工姓名', 'text', true], ['调整前月薪（元）', 'number', true], ['调整后月薪（元）', 'number', true], ['生效日期', 'date', true], ['调薪原因', 'textarea', true]],
  主体变更: [['员工姓名', 'text', true], ['原用工主体', 'text', true], ['新用工主体', 'text', true], ['生效日期', 'date', true], ['变更原因', 'textarea', true]],
  批量异动: [['异动类型', 'select', true, ['主体变更', '部门调动', '调薪', '离职']], ['生效日期', 'date', true], ['涉及人数', 'number', true], ['异动原因', 'textarea', true]],
  日常报销: [
    ['报销人', 'text', true], ['所属部门', 'select', true, DEPT2], ['报销事由', 'textarea', true],
    ['报销金额(元)', 'number', true], ['费用明细', 'textarea', false]
  ],
  差旅报销: [
    ['出差人', 'text', true], ['出发地', 'text', true], ['目的地', 'text', true], ['出差日期', 'date', true], ['返回日期', 'date', true],
    ['交通费(元)', 'number', true], ['住宿费(元)', 'number', true], ['其他费用(元)', 'number', false], ['出差事由', 'textarea', true]
  ],
  工资审批: [
    ['工资月份', 'select', true, ['2026年9月', '2026年8月']], ['所属部门', 'select', true, ['全部部门', '销售部', '技术部']],
    ['总人数', 'number', true], ['工资总额(元)', 'number', true], ['备注', 'textarea', false]
  ],
  借款: [['借款人', 'text', true], ['所属部门', 'select', true, DEPT2], ['借款金额(元)', 'number', true], ['借款事由', 'textarea', true], ['预计还款日期', 'date', true]],
  备用金: [['申请人', 'text', true], ['申请金额(元)', 'number', true], ['用途说明', 'textarea', true], ['预计核销日期', 'date', true]],
  付款: [['收款方', 'text', true], ['付款金额(元)', 'number', true], ['付款事由', 'textarea', true], ['关联合同', 'text', false], ['收款账号', 'text', false], ['开户行', 'text', false]]
}

const FIELD_ALIAS = { 报表申请: '报表', 借款申请: '借款', 其他业务: '其他' }

export function fieldsOf(sub) {
  return FORM_FIELDS[sub] || FORM_FIELDS[FIELD_ALIAS[sub]] || [['申请说明', 'textarea', true]]
}

function seedPending() {
  return [
    makePendingBatchApp(),
    { id: 'AP-2026-1201', cat: '假勤审批', sub: '请假', title: '陈嘉宁-年假申请', applicant: '陈嘉宁', dept: '前端组', date: '2026-12-12', node: '部门经理 · 张伟', status: '待处理', value: '3 天', form: [['请假类型', '年假'], ['开始时间', '2026-12-15'], ['结束时间', '2026-12-17'], ['请假天数', '3'], ['工作交接人', '周杰'], ['请假事由', '家中有事，申请年假 3 天。']] },
    { id: 'AP-2026-1202', cat: '假勤审批', sub: '补卡', title: '许文清-漏打卡补卡', applicant: '许文清', dept: '销售一组', date: '2026-12-12', node: '部门经理 · 张伟', status: '待处理', value: '1 次', form: [['补卡日期', '2026-12-11'], ['应打卡时间', '09:00'], ['缺卡类型', '上班缺卡'], ['补卡原因', '地铁故障导致迟到，已在系统提交说明。']] },
    { id: 'AP-2026-1203', cat: '假勤审批', sub: '加班', title: '周杰-版本上线加班', applicant: '周杰', dept: '前端组', date: '2026-12-11', node: '部门经理 · 张伟', status: '待处理', value: '4 小时', form: [['加班开始', '2026-12-11 19:00'], ['加班结束', '2026-12-11 23:00'], ['加班时长（小时）', '4'], ['加班事由', '版本上线值守。']] },
    { id: 'AP-2026-1204', cat: '业务审批', sub: '报价', title: '海纳国际-客服外包报价', applicant: '王强', dept: '销售部', date: '2026-12-10', node: '销售总监 · 曹俊', status: '待处理', value: '¥ 480,000', form: [['客户名称', '海纳国际贸易有限公司'], ['项目名称', '客服外包项目'], ['报价金额（元）', '480000'], ['报价有效期', '2026-12-31'], ['报价说明', '按 40 人规模、12 个月周期报价。']] },
    { id: 'AP-2026-1205', cat: '业务审批', sub: '合同', title: '云图数据-人事代理合同签订', applicant: '李静', dept: '销售部', date: '2026-12-09', node: '法务 · 孙倩', status: '待处理', value: '¥ 960,000', form: [['客户名称', '云图数据科技有限公司'], ['合同名称', '人事代理服务合同'], ['合同金额（元）', '960000'], ['签订日期', '2026-12-20'], ['合同说明', '服务期 2 年，含社保代理与薪酬代发。']] },
    { id: 'AP-2026-1206', cat: '行政审批', sub: '用印', title: '销售合同用印申请', applicant: '张伟', dept: '销售部', date: '2026-12-10', node: '行政经理 · 周敏', status: '待处理', value: '2 份', form: [['用印类型', '合同章'], ['文件名称', '海纳国际客服外包服务合同'], ['用印数量', '2'], ['用印事由', '合同签署需加盖合同章。']] },
    { id: 'AP-2026-1207', cat: '行政审批', sub: '采购', title: '测试组显示器采购', applicant: '范志远', dept: '测试组', date: '2026-12-08', node: '行政经理 · 周敏', status: '待处理', value: '¥ 12,600', form: [['物品名称', '27 英寸显示器'], ['规格型号', '2K / IPS'], ['数量', '6'], ['单价（元）', '2100'], ['供应商', '京东企业购']] },
    { id: 'AP-2026-1208', cat: '人事审批', sub: '转正', title: '周杰-试用期转正', applicant: '王芳', dept: '人力资源部', date: '2026-12-09', node: '人事经理 · 李慧', status: '待处理', value: '1 人', form: [['员工姓名', '周杰'], ['转正日期', '2026-12-10'], ['转正后岗位', '前端工程师'], ['考核结论', '试用期考核通过，同意转正。']] },
    { id: 'AP-2026-1209', cat: '人事审批', sub: '调薪', title: '吴磊-年度调薪', applicant: '陈静', dept: '人力资源部', date: '2026-12-07', node: '人事经理 · 李慧', status: '待处理', value: '2,000 元', form: [['员工姓名', '吴磊'], ['调整前月薪（元）', '25000'], ['调整后月薪（元）', '27000'], ['生效日期', '2027-01-01'], ['调薪原因', '年度绩效 A，按调薪规则上浮。']] },
    { id: 'AP-2026-1210', cat: '财务审批', sub: '差旅报销', title: '上海出差差旅报销', applicant: '李静', dept: '销售部', date: '2026-12-10', node: '财务经理 · 徐蕾', status: '待处理', value: '¥ 3,860', form: [['出差人', '李静'], ['出发地', '北京'], ['目的地', '上海'], ['交通费（元）', '1860'], ['住宿费（元）', '2000'], ['出差事由', '客户拜访与合同洽谈。']] },
    { id: 'AP-2026-1211', cat: '财务审批', sub: '日常报销', title: '市场部物料制作报销', applicant: '林小雨', dept: '市场部', date: '2026-12-09', node: '财务经理 · 徐蕾', status: '待处理', value: '¥ 4,200', form: [['报销事由', '展会物料制作'], ['报销金额（元）', '4200'], ['费用归属部门', '市场部'], ['费用明细', '展架 8 个、宣传册 500 份。']] },
    { id: 'AP-2026-1212', cat: '财务审批', sub: '付款', title: '供应商服务费付款', applicant: '赵敏', dept: '人力资源部', date: '2026-12-08', node: '财务经理 · 徐蕾', status: '待处理', value: '¥ 68,000', form: [['收款单位', '上海睿信人力资源有限公司'], ['付款金额（元）', '68000'], ['付款事由', '11 月外包服务费'], ['付款日期', '2026-12-15']] }
  ]
}

function seedDone() {
  return [
    makeDoneBatchApp(),
    { id: 'AP-2026-1130', cat: '假勤审批', sub: '请假', title: '林小雨-事假申请', applicant: '林小雨', dept: '市场部', date: '2026-11-28', node: '已完成', status: '已通过', value: '1 天', form: [['请假类型', '事假'], ['开始时间', '2026-11-28'], ['结束时间', '2026-11-28'], ['请假天数', '1'], ['请假事由', '个人事务。']], comment: '情况属实，同意。', handledAt: '2026-11-28 16:20' },
    { id: 'AP-2026-1128', cat: '财务审批', sub: '日常报销', title: '团建活动费用报销', applicant: '陈涛', dept: '客服部', date: '2026-11-25', node: '已完成', status: '已通过', value: '¥ 6,800', form: [['报销事由', '部门季度团建'], ['报销金额（元）', '6800'], ['费用归属部门', '客服部'], ['费用明细', '场地、餐饮与活动物料。']], comment: '票据齐全，同意报销。', handledAt: '2026-11-26 10:05' },
    { id: 'AP-2026-1126', cat: '行政审批', sub: '用车', title: '客户拜访用车申请', applicant: '许文清', dept: '销售一组', date: '2026-11-24', node: '已完成', status: '已拒绝', value: '1 天', form: [['用车日期', '2026-11-25'], ['用车事由', '客户拜访'], ['目的地', '亦庄'], ['预计返回时间', '18:00']], comment: '当日车辆已全部预约，请改约。', handledAt: '2026-11-24 15:30' },
    { id: 'AP-2026-1122', cat: '业务审批', sub: '投标', title: '启明新能源产线外包投标', applicant: '赵敏', dept: '销售部', date: '2026-11-20', node: '已完成', status: '已通过', value: '¥ 1,280,000', form: [['项目名称', '产线外包服务'], ['招标单位', '启明新能源科技有限公司'], ['投标金额（元）', '1280000'], ['投标截止日期', '2026-12-05'], ['投标说明', '按 80 人规模测算。']], comment: '报价与毛利测算一致，同意投标。', handledAt: '2026-11-21 09:40' },
    { id: 'AP-2026-1118', cat: '人事审批', sub: '离职', title: '郑爽-离职申请', applicant: '王芳', dept: '人力资源部', date: '2026-11-15', node: '已完成', status: '已通过', value: '1 人', form: [['员工姓名', '郑爽'], ['离职日期', '2026-11-30'], ['离职类型', '主动离职'], ['交接人', '卢婷'], ['离职原因', '个人原因主动离职。']], comment: '已完成交接，同意离职。', handledAt: '2026-11-17 11:00' }
  ]
}

function seedCc() {
  return [
    makeCcBatchApp(),
    { id: 'AP-2026-1206', cat: '行政审批', sub: '用印', title: '销售合同用印申请', applicant: '张伟', dept: '销售部', date: '2026-12-10', node: '行政经理 · 周敏', status: '已抄送', value: '2 份' },
    { id: 'AP-2026-1204', cat: '业务审批', sub: '报价', title: '海纳国际-客服外包报价', applicant: '王强', dept: '销售部', date: '2026-12-10', node: '销售总监 · 曹俊', status: '已抄送', value: '¥ 480,000' },
    { id: 'AP-2026-1130', cat: '假勤审批', sub: '请假', title: '林小雨-事假申请', applicant: '林小雨', dept: '市场部', date: '2026-11-28', node: '已完成', status: '已抄送', value: '1 天' }
  ]
}

function seedMyApps() {
  return [
    { id: 'AP-2026-0907', cat: '人事审批', sub: '批量异动', title: '星辰文化-内容审核项目退场', date: '2026-11-06', node: '人事经理 · 李慧', status: '审批中', detailCount: 213, value: '213 人' },
    { id: 'AP-2026-0899', cat: '人事审批', sub: '批量异动', title: '优联供应链-派遣阶梯价换签', date: '2026-10-28', node: '已完成', status: '部分通过', detailCount: 68, passed: 57, rejected: 11, value: '68 人' },
    { id: 'AP-2026-0891', cat: '人事审批', sub: '批量异动', title: '2026 年度社保基数调整', date: '2026-10-15', node: '已完成', status: '已通过', detailCount: 480, passed: 480, rejected: 0, value: '480 人' },
    { id: 'AP-2026-0831', cat: '假勤审批', sub: '请假', title: '事假申请', date: '2026-08-31', node: '部门经理审批', status: '审批中', value: '2 天' },
    { id: 'AP-2026-0830', cat: '财务审批', sub: '差旅报销', title: '上海出差报销', date: '2026-08-30', node: '财务部审批', status: '审批中', value: '¥ 3,860' },
    { id: 'AP-2026-0825', cat: '行政审批', sub: '采购', title: '电脑采购申请', date: '2026-08-25', node: '已完成', status: '已通过', value: '¥ 21,000' },
    { id: 'AP-2026-0820', cat: '财务审批', sub: '日常报销', title: '团建报销', date: '2026-08-20', node: '已完成', status: '已通过', value: '¥ 6,800' },
    { id: 'AP-2026-0818', cat: '人事审批', sub: '离职', title: '离职申请', date: '2026-08-18', node: '总经理审批', status: '审批中', value: '1 人' },
    { id: 'AP-2026-0815', cat: '假勤审批', sub: '补卡', title: '漏打卡补卡', date: '2026-08-15', node: '已完成', status: '已通过', value: '1 次' },
    { id: 'AP-2026-0810', cat: '财务审批', sub: '借款', title: '项目借款', date: '2026-08-10', node: '已驳回', status: '已拒绝', value: '¥ 10,000' },
    { id: 'AP-2026-0805', cat: '假勤审批', sub: '请假', title: '年假申请', date: '2026-08-05', node: '—', status: '草稿', value: '3 天' },
    { id: 'AP-2026-0801', cat: '行政审批', sub: '用车', title: '客户拜访用车', date: '2026-08-01', node: '已撤回', status: '已撤回', value: '1 天' }
  ].map((a) => ({ ...a, applicant: '杨帆', dept: '市场部' }))
}

function seedRecords() {
  return [
    { id: 'AP-2026-0907', cat: '人事审批', sub: '批量异动', title: '星辰文化-内容审核项目退场', applicant: '王芳', dept: '人力资源部', submitDate: '2026-11-06 10:12', doneDate: '', status: '审批中', hasAttach: true, detailCount: 213 },
    { id: 'AP-2026-0899', cat: '人事审批', sub: '批量异动', title: '优联供应链-派遣阶梯价换签', applicant: '王芳', dept: '人力资源部', submitDate: '2026-10-28 09:40', doneDate: '2026-10-30 16:10', status: '部分通过', hasAttach: true, detailCount: 68, passed: 57, rejected: 11 },
    { id: 'AP-2026-0891', cat: '人事审批', sub: '批量异动', title: '2026 年度社保基数调整', applicant: '陈静', dept: '人力资源部', submitDate: '2026-10-15 14:00', doneDate: '2026-10-17 10:25', status: '已通过', hasAttach: false, detailCount: 480, passed: 480, rejected: 0 },
    { id: 'AP-2026-0831', cat: '假勤审批', sub: '请假', title: '事假申请', applicant: '杨帆', dept: '市场部', submitDate: '2026-08-31 09:15', doneDate: '2026-08-31 16:30', status: '已通过', hasAttach: true },
    { id: 'AP-2026-0830', cat: '财务审批', sub: '差旅报销', title: '上海出差路费报销', applicant: '李静', dept: '销售部', submitDate: '2026-08-30 10:00', doneDate: '2026-09-01 14:20', status: '已通过', hasAttach: true },
    { id: 'AP-2026-0825', cat: '行政审批', sub: '采购', title: '电脑采购申请', applicant: '范志远', dept: '测试组', submitDate: '2026-08-25 14:30', doneDate: '2026-08-28 11:00', status: '已通过', hasAttach: false },
    { id: 'AP-2026-0820', cat: '财务审批', sub: '日常报销', title: '团建活动费用报销', applicant: '陈涛', dept: '客服部', submitDate: '2026-08-20 08:45', doneDate: '2026-08-22 17:00', status: '已通过', hasAttach: true },
    { id: 'AP-2026-0822', cat: '假勤审批', sub: '出差', title: '深圳客户拜访出差', applicant: '杨帆', dept: '市场部', submitDate: '2026-08-22 09:20', doneDate: '2026-08-23 15:00', status: '已通过', hasAttach: true },
    { id: 'AP-2026-0810', cat: '财务审批', sub: '借款', title: '项目预支借款申请', applicant: '赵敏', dept: '人力资源部', submitDate: '2026-08-10 11:20', doneDate: '2026-08-12 15:00', status: '已拒绝', hasAttach: false },
    { id: 'AP-2026-0808', cat: '业务审批', sub: '报价', title: '启明新能源产线外包报价', applicant: '王强', dept: '销售部', submitDate: '2026-08-08 09:00', doneDate: '2026-08-10 10:30', status: '已通过', hasAttach: true },
    { id: 'AP-2026-0805', cat: '假勤审批', sub: '请假', title: '年假申请', applicant: '卢婷', dept: '测试组', submitDate: '2026-08-05 13:00', doneDate: '2026-08-06 09:00', status: '已通过', hasAttach: false },
    { id: 'AP-2026-0806', cat: '财务审批', sub: '日常报销', title: '市场活动物料报销', applicant: '杨帆', dept: '市场部', submitDate: '2026-08-06 10:10', doneDate: '2026-08-07 17:20', status: '已拒绝', hasAttach: true },
    { id: 'AP-2026-0708', cat: '行政审批', sub: '用印', title: '市场推广物料用印', applicant: '杨帆', dept: '市场部', submitDate: '2026-07-08 11:00', doneDate: '2026-07-09 09:30', status: '已通过', hasAttach: false },
    { id: 'AP-2026-0801', cat: '行政审批', sub: '用车', title: '客户拜访用车', applicant: '许文清', dept: '销售一组', submitDate: '2026-08-01 07:30', doneDate: '2026-08-01 16:00', status: '已撤回', hasAttach: false },
    { id: 'AP-2026-0728', cat: '人事审批', sub: '离职', title: '离职申请', applicant: '郑爽', dept: '测试组', submitDate: '2026-07-28 16:00', doneDate: '2026-07-30 11:00', status: '已通过', hasAttach: true },
    { id: 'AP-2026-0725', cat: '假勤审批', sub: '出差', title: '深圳出差申请', applicant: '周杰', dept: '前端组', submitDate: '2026-07-25 10:30', doneDate: '2026-07-26 14:00', status: '已拒绝', hasAttach: false },
    { id: 'AP-2026-0720', cat: '行政审批', sub: '用印', title: '合同用印申请', applicant: '张伟', dept: '销售部', submitDate: '2026-07-20 09:15', doneDate: '2026-07-21 17:30', status: '已通过', hasAttach: true },
    { id: 'AP-2026-0715', cat: '财务审批', sub: '备用金', title: '部门备用金申请', applicant: '徐蕾', dept: '财务部', submitDate: '2026-07-15 08:00', doneDate: '2026-07-16 10:00', status: '已通过', hasAttach: false },
    { id: 'AP-2026-0710', cat: '人事审批', sub: '转岗', title: '吴磊转岗申请', applicant: '陈静', dept: '人力资源部', submitDate: '2026-07-10 14:00', doneDate: '2026-07-12 09:30', status: '已通过', hasAttach: false },
    { id: 'AP-2026-0705', cat: '业务审批', sub: '合同', title: '大客户合同签订', applicant: '李静', dept: '销售部', submitDate: '2026-07-05 10:30', doneDate: '2026-07-08 16:20', status: '已通过', hasAttach: true },
    { id: 'AP-2026-0701', cat: '财务审批', sub: '工资审批', title: '7月份工资发放审批', applicant: '徐蕾', dept: '财务部', submitDate: '2026-07-01 09:00', doneDate: '2026-07-03 15:00', status: '已通过', hasAttach: false }
  ]
}

function buildTemplate(t) {
  const base = { ...t }
  const controls = fieldsToControls(base.fields, base.detail, base.detailCols)
  const detailControl = controls.find((c) => c.ctrl === '明细表')
  const detailCols = detailControl ? detailColsOfControl(detailControl).map((f) => f.label) : (base.detailCols || [])
  return {
    ...base,
    detail: !!base.detail,
    controls,
    detailCols,
    flow: base.flow || flowDefaultFor(base),
    detailCfg: base.detailCfg || detailCfgFor(base),
    initiator: base.initiator || 'biz',
    selfScenes: base.selfScenes || [],
    lockSelf: base.lockSelf !== false,
    lockFields: base.lockFields !== false
  }
}

function seedTemplates() {
  return [
    { id: 'TPL-001', name: '请假审批模板', icon: '📝', group: '假勤审批', fields: '请假人、部门、请假类型、开始时间、结束时间、请假天数', isDefault: true, enabled: true, detail: false },
    { id: 'TPL-002', name: '年假审批模板', icon: '🌴', group: '假勤审批', fields: '请假人、年假天数、开始日期、结束日期', isDefault: false, enabled: true, detail: false },
    { id: 'TPL-003', name: '用印审批模板', icon: '🔖', group: '行政审批', fields: '用印人、用印类型、文件名称、文件类型、用印数量、用印事由', isDefault: true, enabled: true, detail: false },
    { id: 'TPL-004', name: '差旅报销模板', icon: '🧳', group: '财务审批', fields: '出差人、出发地、目的地、交通费、住宿费、出差事由', isDefault: true, enabled: true, detail: false },
    { id: 'TPL-005', name: '采购审批模板', icon: '🛒', group: '行政审批', fields: '申请人、物品名称、规格、数量、单价、供应商', isDefault: true, enabled: true, detail: false },
    { id: 'TPL-006', name: '入职审批模板', icon: '✅', group: '人事审批', fields: '姓名、部门、岗位、入职日期、试用期、薪资', isDefault: true, enabled: true, detail: false },
    { id: 'TPL-007', name: '离职审批模板', icon: '🚪', group: '人事审批', fields: '姓名、部门、离职日期、离职类型、交接人', isDefault: true, enabled: true, detail: false },
    { id: 'TPL-008', name: '日常报销模板', icon: '💵', group: '财务审批', fields: '报销人、部门、报销事由、报销金额、费用明细', isDefault: true, enabled: true, detail: false },
    { id: 'TPL-009', name: '批量人员异动模板', icon: '🔀', group: '人事审批', fields: '经办人、异动类型、生效日期、生效方式、异动原因、附件', isDefault: true, enabled: true, detail: true, detailCols: ['工号', '姓名', '部门', '服务方案', '变更前', '变更后', '生效日期'] },
    { id: 'TPL-010', name: '人员异动（单条）', icon: '👤', group: '人事审批', fields: '员工、异动类型、生效日期、异动原因、附件', isDefault: true, enabled: true, detail: false, initiator: 'self', selfScenes: ['离职', '转正', '调岗'] }
  ].map(buildTemplate)
}

function seedBizTypes() {
  return [
    { id: 'BIZ-01', biz: 'emp_change_single', name: '人员异动 · 单条', obj: 'att_emp_change', key: 'empNo', max: 1, tplId: 'TPL-010', cols: [], on: true, rules: [{ prio: 10, cond: '始终（单条异动统一走单条模板）', tplId: 'TPL-010' }] },
    { id: 'BIZ-02', biz: 'emp_change_batch', name: '人员异动 · 批量', obj: 'emp_change_batch', key: 'empNo', max: 5000, tplId: 'TPL-009', cols: ['empNo', 'name', 'dept', 'planName', 'before', 'after', 'check'], on: true, rules: [{ prio: 10, cond: '明细数 ≥ 50', tplId: 'TPL-009' }, { prio: 9, cond: '明细数 < 50', tplId: 'TPL-001' }] },
    { id: 'BIZ-03', biz: 'emp_hire', name: '入职', obj: 'att_onboard', key: 'empNo', max: 1, tplId: 'TPL-006', cols: [], on: true, rules: [{ prio: 10, cond: '始终', tplId: 'TPL-006' }] },
    { id: 'BIZ-04', biz: 'emp_leave', name: '离职', obj: 'att_emp_change', key: 'empNo', max: 1, tplId: 'TPL-007', cols: [], on: true, rules: [{ prio: 10, cond: '始终', tplId: 'TPL-007' }] },
    { id: 'BIZ-05', biz: 'emp_leave_batch', name: '离职 · 批量', obj: 'emp_change_batch', key: 'empNo', max: 5000, tplId: 'TPL-009', cols: ['empNo', 'name', 'dept', 'before', 'after', 'check'], on: true, rules: [{ prio: 10, cond: '明细数 ≥ 20', tplId: 'TPL-009' }] },
    { id: 'BIZ-06', biz: 'salary_adjust_batch', name: '调薪 · 批量', obj: 'salary_adjust_batch', key: 'empNo', max: 5000, tplId: 'TPL-009', cols: ['empNo', 'name', 'salaryBefore', 'salaryAfter', 'ratio'], on: false, rules: [{ prio: 10, cond: '明细数 ≥ 10', tplId: 'TPL-009' }] }
  ]
}

function nowStamp() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

function today() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export const useApprovalStore = defineStore('approval', {
  state: () => ({
    myApps: seedMyApps(),
    pending: seedPending(),
    done: seedDone(),
    cc: seedCc(),
    records: seedRecords(),
    templates: seedTemplates(),
    bizTypes: seedBizTypes(),
    templateSeq: 10
  }),
  getters: {
    templateById: (state) => (id) => state.templates.find((t) => t.id === id),
    pendingOfCat: (state) => (cat) => state.pending.filter((a) => a.cat === cat),
    appById: (state) => (id) => state.pending.find((a) => a.id === id)
      || state.done.find((a) => a.id === id)
      || state.cc.find((a) => a.id === id)
      || state.records.find((a) => a.id === id)
      || state.myApps.find((a) => a.id === id)
      || null,
    myAppById: (state) => (id) => {
      const rich = state.pending.find((a) => a.id === id) || state.done.find((a) => a.id === id)
      if (rich && rich.items && rich.items.length) return rich
      const my = state.myApps.find((a) => a.id === id)
      const rec = state.records.find((r) => r.id === id)
      if (!my) return rich || rec || null
      const out = { ...my }
      if (rec) {
        out.applicant = out.applicant || rec.applicant
        out.dept = out.dept || rec.dept
        if (rec.detailCount) out.detailCount = rec.detailCount
        if (out.passed == null && rec.passed != null) out.passed = rec.passed
        if (out.rejected == null && rec.rejected != null) out.rejected = rec.rejected
        if (rec.summary) out.summary = rec.summary
      }
      if (out.sub === '批量异动') out.mode = 'batch'
      return out
    },
    recordById: (state) => (id) => {
      const rich = state.pending.find((a) => a.id === id) || state.done.find((a) => a.id === id)
      if (rich && rich.items && rich.items.length) return rich
      const rec = state.records.find((r) => r.id === id)
      if (rec) return { ...rec, mode: rec.sub === '批量异动' ? 'batch' : rec.mode }
      return rich || null
    }
  },
  actions: {
    addApplication({ cat, sub, title, form, value, detailCount, applicant, dept }) {
      const seq = this.myApps.length + 800
      const app = {
        id: `AP-${today().slice(0, 4)}-${String(seq).padStart(4, '0')}`,
        cat,
        sub,
        title: title || `${sub}申请`,
        date: today(),
        node: '部门经理审批',
        status: '审批中',
        value: value || '',
        form,
        applicant: applicant || '杨帆',
        dept: dept || '市场部',
        detailCount: detailCount || 1
      }
      this.myApps.unshift(app)
      this.records.unshift({
        id: app.id, cat, sub, title: app.title, applicant: app.applicant, dept: app.dept,
        submitDate: nowStamp(), doneDate: '', status: '审批中', hasAttach: false,
        detailCount: app.detailCount
      })
      return app
    },
    saveDraft({ cat, sub, title, form, value }) {
      const seq = this.myApps.length + 900
      const app = {
        id: `AP-${today().slice(0, 4)}-${String(seq).padStart(4, '0')}`,
        cat, sub, title: title || `${sub}申请`, date: today(), node: '—', status: '草稿',
        value: value || '', form, applicant: '杨帆', dept: '市场部', detailCount: 1
      }
      this.myApps.unshift(app)
      return app
    },
    withdraw(id) {
      const app = this.myApps.find((a) => a.id === id)
      if (app) {
        app.status = '已撤回'
        app.node = '已撤回'
        const rec = this.records.find((r) => r.id === id)
        if (rec) { rec.status = '已撤回'; rec.doneDate = nowStamp() }
      }
    },
    resubmit(id) {
      const app = this.myApps.find((a) => a.id === id)
      if (app) {
        app.status = '审批中'
        app.node = '部门经理审批'
        app.date = today()
        const rec = this.records.find((r) => r.id === id)
        if (rec) { rec.status = '审批中'; rec.doneDate = '' }
      }
    },
    removeApp(id) {
      this.myApps = this.myApps.filter((a) => a.id !== id)
      this.records = this.records.filter((r) => r.id !== id)
    },
    handle(id, pass, comment) {
      const idx = this.pending.findIndex((a) => a.id === id)
      if (idx < 0) return null
      const app = this.pending.splice(idx, 1)[0]
      const status = pass ? '已通过' : '已拒绝'
      const stamp = nowStamp()
      app.status = status
      app.node = '已完成'
      app.comment = comment || ''
      app.handledAt = stamp
      const my = this.myApps.find((a) => a.id === id)
      if (my) { my.status = status; my.node = '已完成' }
      const rec = this.records.find((r) => r.id === id)
      if (rec) { rec.status = status; rec.doneDate = stamp }
      this.done.unshift(app)
      return app
    },
    handleMany(ids, pass, comment) {
      ids.forEach((id) => this.handle(id, pass, comment))
    },
    handleBatch(id, payload = {}) {
      const idx = this.pending.findIndex((a) => a.id === id)
      if (idx < 0) return null
      const app = this.pending.splice(idx, 1)[0]
      if (payload.items && payload.items.length) app.items = clone(payload.items)
      const items = app.items || []
      let passed = payload.passed
      let rejected = payload.rejected
      if (items.length) {
        passed = items.filter((it) => it.result === 'approved').length
        rejected = items.length - passed
      }
      passed = passed || 0
      rejected = rejected || 0
      const status = payload.status || (passed === 0 ? '已驳回' : rejected === 0 ? '已通过' : '部分通过')
      const node = payload.node || (rejected > 0 ? '已完成（部分明细驳回）' : '已完成')
      const stamp = nowStamp()
      app.passed = passed
      app.rejected = rejected
      app.status = status
      app.node = node
      app.comment = payload.comment || ''
      app.handledAt = stamp
      app.decidedAt = stamp
      if (app.items && app.items.length) app.subOrders = splitByPlan(app.items, 'plan', app.id)
      if (app.nodes) {
        app.nodes = app.nodes.map((n) => ({
          ...n,
          state: 'done',
          time: (!n.time || n.time === '待到达') ? stamp : n.time
        }))
      }
      const my = this.myApps.find((a) => a.id === id)
      if (my) {
        my.status = status
        my.node = node
        my.passed = passed
        my.rejected = rejected
        my.detailCount = app.detailCount || my.detailCount
      }
      const rec = this.records.find((r) => r.id === id)
      if (rec) {
        rec.status = status
        rec.doneDate = stamp
        rec.passed = passed
        rec.rejected = rejected
        rec.detailCount = app.detailCount || rec.detailCount
      }
      this.done.unshift(app)
      return app
    },
    bulkHandle(ids, pass, comment) {
      ;[...ids].forEach((id) => {
        const app = this.pending.find((a) => a.id === id)
        if (!app) return
        if (app.items && app.items.length) {
          const items = clone(app.items).map((it) => ({ ...it, result: pass ? 'approved' : 'rejected' }))
          const passed = pass ? items.length : 0
          this.handleBatch(id, {
            items,
            passed,
            rejected: items.length - passed,
            status: pass ? '已通过' : '已驳回',
            node: '已完成',
            comment
          })
        } else {
          this.handle(id, pass, comment)
        }
      })
    },
    addTemplate(payload) {
      const maxSeq = this.templates.reduce((m, t) => {
        const n = parseInt(String(t.id).replace(/\D/g, ''), 10)
        return Number.isNaN(n) ? m : Math.max(m, n)
      }, this.templateSeq)
      this.templateSeq = maxSeq + 1
      const base = {
        id: `TPL-${String(this.templateSeq).padStart(3, '0')}`,
        icon: payload.icon || '📋',
        enabled: true,
        detail: false,
        isDefault: false,
        initiator: 'biz',
        selfScenes: [],
        lockSelf: true,
        lockFields: true,
        ...payload
      }
      if (base.controls && !payload.fields) base.fields = controlsToFields(base.controls)
      if (!base.controls) base.controls = fieldsToControls(base.fields, base.detail, base.detailCols)
      const dc = base.controls.find((c) => c.ctrl === '明细表')
      if (dc) base.detailCols = detailColsOfControl(dc).map((f) => f.label)
      if (!base.flow) base.flow = flowDefaultFor(base)
      if (!base.detailCfg) base.detailCfg = detailCfgFor(base)
      this.templates.unshift(base)
      return base
    },
    updateTemplate(id, patch) {
      const t = this.templates.find((x) => x.id === id)
      if (!t) return
      Object.assign(t, patch)
      if (patch.controls && patch.fields === undefined) t.fields = controlsToFields(patch.controls)
      const dc = (t.controls || []).find((c) => c.ctrl === '明细表')
      if (dc) t.detailCols = detailColsOfControl(dc).map((f) => f.label)
    },
    removeTemplate(id) {
      this.templates = this.templates.filter((t) => t.id !== id)
      this.bizTypes.forEach((b) => {
        if (b.tplId === id) b.tplId = ''
        b.rules.forEach((r) => { if (r.tplId === id) r.tplId = '' })
      })
    },
    addBizType(payload) {
      this.bizTypes.unshift({
        id: `BIZ-${String(this.bizTypes.length + 1).padStart(2, '0')}`,
        on: true,
        cols: [],
        rules: [{ prio: 10, cond: '始终', tplId: payload.tplId }],
        ...payload
      })
    },
    updateBizType(id, patch) {
      const b = this.bizTypes.find((x) => x.id === id)
      if (b) Object.assign(b, patch)
    },
    toggleBizType(id) {
      const b = this.bizTypes.find((x) => x.id === id)
      if (b) b.on = !b.on
    },
    removeBizType(id) {
      this.bizTypes = this.bizTypes.filter((b) => b.id !== id)
    }
  }
})
