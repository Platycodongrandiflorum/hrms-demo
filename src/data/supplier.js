/* 供应商模块基础数据 */
export const SUPPLIER_TYPES = [
 "社保供应商",
 "商险服务商",
 "弹性福利供应商",
 "健康服务供应商",
 "人才测评供应商",
 "其他服务供应商"
]

export const SUPPLIER_TYPE_DESC = {
  "社保供应商": "按城市代缴五险一金，含开户、增减员与申报",
  "商险服务商": "团体意外险、雇主责任险、补充医疗的承保或经纪服务",
  "弹性福利供应商": "福利积分商城、节日礼包等弹性福利履约",
  "健康服务供应商": "入职体检、年度体检、EAP 与健康管理",
  "人才测评供应商": "测评量表授权、题库、测评报告与常模数据",
  "其他服务供应商": "劳务、招聘、薪酬外包等综合服务合作方"
}

export const DEFAULT_SETTLE = {
  "社保供应商": "月结（账期）",
  "商险服务商": "月结（账期）",
  "弹性福利供应商": "预付（先款后服）",
  "健康服务供应商": "后付（服务后结算）",
  "人才测评供应商": "按单结算",
  "其他服务供应商": "月结（账期）"
}

export const SERVICE_ITEMS = {
 "社保供应商": [
  "五险一金代缴",
  "公积金开户",
  "个税申报",
  "残保金申报",
  "社保增减员"
 ],
 "商险服务商": [
  "团体意外险",
  "雇主责任险",
  "补充医疗",
  "保单托管",
  "理赔协助"
 ],
 "弹性福利供应商": [
  "福利积分商城",
  "节日礼包",
  "生日礼券",
  "福利平台 SaaS"
 ],
 "健康服务供应商": [
  "入职体检",
  "年度体检",
  "EAP 心理咨询",
  "健康讲座",
  "体检报告解读"
 ],
 "人才测评供应商": [
  "认知能力量表",
  "性格量表",
  "岗位匹配测评",
  "题库授权",
  "测评报告与常模"
 ],
 "其他服务供应商": [
  "蓝领招聘",
  "劳务派遣",
  "RPO 招聘",
  "校园招聘",
  "薪酬外包"
 ]
}

export const SETTLE_METHODS = [
 "月结（账期）",
 "后付（服务后结算）",
 "预付（先款后服）",
 "按单结算"
]

export const SETTLE_CYCLES = [
 "自然月",
 "季度",
 "半年",
 "一次性"
]

export const BILLING_MODES = [
 "按人头",
 "按单",
 "按比例",
 "固定月费"
]

export const INVOICE_TYPES = [
 "增值税专用发票（6%）",
 "增值税专用发票（3%）",
 "增值税普通发票",
 "收据 / 不开发票"
]

export const PAY_STATUS = [
 "待接收",
 "待核对",
 "差异中",
 "已核对",
 "待付款",
 "已付款",
 "已取票",
 "待红冲",
 "已红冲",
 "已作废"
]

export const SUPPLIERS = [
 {
  "id": "S001",
  "code": "GYS-2025-001",
  "name": "上海锦泰社保服务有限公司",
  "type": "社保供应商",
  "items": [
   "五险一金代缴",
   "公积金开户",
   "个税申报"
  ],
  "city": "上海",
  "area": "上海",
  "settle": "月结（账期）",
  "cycle": "自然月",
  "creditDays": 30,
  "billing": "按人头",
  "invoice": "增值税专用发票（6%）",
  "bankName": "中国工商银行上海张江支行",
  "bankNo": "102100099996",
  "account": "1001234509300",
  "accountName": "上海锦泰社保服务有限公司",
  "creditCode": "91310115MA1K3PQR7X",
  "contact": "刘敏",
  "phone": "13901880032",
  "address": "上海市浦东新区张江路 66 号",
  "status": "启用",
  "creator": "王强",
  "coopStart": "2025-01-01",
  "createdAt": "2025-01-06 14:00",
  "remark": "上海区域主力社保代缴通道，月度申报截止 20 日，需在截止前 3 天提供增减员表。"
 },
 {
  "id": "S002",
  "code": "GYS-2025-002",
  "name": "北京外企人力资源服务有限公司",
  "type": "社保供应商",
  "items": [
   "五险一金代缴",
   "残保金申报"
  ],
  "city": "北京",
  "area": "北京",
  "settle": "月结（账期）",
  "cycle": "自然月",
  "creditDays": 30,
  "billing": "按人头",
  "invoice": "增值税专用发票（6%）",
  "bankName": "中国银行北京朝阳支行",
  "bankNo": "104100004509",
  "account": "340256789012",
  "accountName": "北京外企人力资源服务有限公司",
  "creditCode": "91110105MA01FGH23T",
  "contact": "王雪",
  "phone": "13701010054",
  "address": "北京市朝阳区朝阳门外大街 20 号",
  "status": "启用",
  "creator": "李静",
  "coopStart": "2025-01-01",
  "createdAt": "2024-12-05 16:30",
  "remark": "北京五险一金代缴，月度申报截止 25 日。"
 },
 {
  "id": "S003",
  "code": "GYS-2025-003",
  "name": "广州市友谊对外服务有限公司",
  "type": "社保供应商",
  "items": [
   "五险一金代缴",
   "公积金开户",
   "社保增减员"
  ],
  "city": "广州",
  "area": "广州、深圳",
  "settle": "月结（账期）",
  "cycle": "自然月",
  "creditDays": 45,
  "billing": "按人头",
  "invoice": "增值税专用发票（6%）",
  "bankName": "中国建设银行广州天河支行",
  "bankNo": "105581000014",
  "account": "44050168720800000",
  "accountName": "广州市友谊对外服务有限公司",
  "creditCode": "91440101MA59ABCD1K",
  "contact": "陈志强",
  "phone": "13600220043",
  "address": "广州市天河区体育西路 103 号",
  "status": "启用",
  "creator": "赵敏",
  "coopStart": "2025-03-01",
  "createdAt": "2025-03-02 09:10",
  "remark": "广州、深圳两地代缴，含公积金开户。"
 },
 {
  "id": "S004",
  "code": "GYS-2026-004",
  "name": "杭州千汇人力资源有限公司",
  "type": "社保供应商",
  "items": [
   "五险一金代缴",
   "个税申报"
  ],
  "city": "杭州",
  "area": "杭州、苏州、南京",
  "settle": "月结（账期）",
  "cycle": "自然月",
  "creditDays": 30,
  "billing": "按人头",
  "invoice": "增值税专用发票（6%）",
  "bankName": "中国农业银行杭州西湖支行",
  "bankNo": "103331000018",
  "account": "19050101040012",
  "accountName": "杭州千汇人力资源有限公司",
  "creditCode": "91330106MA2CDEF45P",
  "contact": "周琳",
  "phone": "13805710065",
  "address": "杭州市西湖区文三路 90 号",
  "status": "启用",
  "creator": "王强",
  "coopStart": "2026-05-01",
  "createdAt": "2026-05-08 11:20",
  "remark": "浙江与苏南区域社保代缴，可承接异地参保。"
 },
 {
  "id": "S005",
  "code": "GYS-2025-005",
  "name": "平安养老保险股份有限公司上海分公司",
  "type": "商险服务商",
  "items": [
   "团体意外险",
   "雇主责任险",
   "补充医疗"
  ],
  "city": "上海",
  "area": "全国",
  "settle": "月结（账期）",
  "cycle": "自然月",
  "creditDays": 30,
  "billing": "按人头",
  "invoice": "增值税专用发票（6%）",
  "bankName": "中国工商银行上海分行营业部",
  "bankNo": "102290000015",
  "account": "1001254319000123",
  "accountName": "平安养老保险股份有限公司上海分公司",
  "creditCode": "91310000MA1FL2XY4C",
  "contact": "张海",
  "phone": "13611880091",
  "address": "上海市浦东新区陆家嘴环路 1333 号",
  "status": "启用",
  "creator": "李静",
  "coopStart": "2025-06-01",
  "createdAt": "2025-05-28 10:30",
  "remark": "团意险与雇主责任险主力承保方，保费按月出单、次月结算。"
 },
 {
  "id": "S006",
  "code": "GYS-2026-006",
  "name": "江泰保险经纪股份有限公司",
  "type": "商险服务商",
  "items": [
   "保单托管",
   "理赔协助",
   "团体意外险"
  ],
  "city": "北京",
  "area": "全国",
  "settle": "后付（服务后结算）",
  "cycle": "季度",
  "creditDays": 15,
  "billing": "按比例",
  "invoice": "增值税专用发票（6%）",
  "bankName": "招商银行北京分行营业部",
  "bankNo": "308100005013",
  "account": "110901234567801",
  "accountName": "江泰保险经纪股份有限公司",
  "creditCode": "91110108600001234M",
  "contact": "孙立",
  "phone": "13801010076",
  "address": "北京市海淀区中关村南大街 2 号",
  "status": "启用",
  "creator": "赵敏",
  "coopStart": "2026-02-01",
  "createdAt": "2026-02-09 15:40",
  "remark": "多家保险公司比价与理赔协助，按保费比例收取经纪费。"
 },
 {
  "id": "S007",
  "code": "GYS-2026-007",
  "name": "上海弹性福利网络科技有限公司",
  "type": "弹性福利供应商",
  "items": [
   "福利积分商城",
   "节日礼包",
   "生日礼券"
  ],
  "city": "上海",
  "area": "全国",
  "settle": "预付（先款后服）",
  "cycle": "一次性",
  "creditDays": 0,
  "billing": "按人头",
  "invoice": "增值税专用发票（6%）",
  "bankName": "中国银行上海徐汇支行",
  "bankNo": "104290003006",
  "account": "441209876543210",
  "accountName": "上海弹性福利网络科技有限公司",
  "creditCode": "91310104MA1FR8KL2Y",
  "contact": "许悦",
  "phone": "13917001234",
  "address": "上海市徐汇区宜山路 700 号",
  "status": "启用",
  "creator": "王强",
  "coopStart": "2026-04-01",
  "createdAt": "2026-04-03 09:50",
  "remark": "积分商城预充值模式，额度按客户员工人数配置，消耗后按月对账。"
 },
 {
  "id": "S008",
  "code": "GYS-2025-008",
  "name": "北京福瑞堂健康管理有限公司",
  "type": "健康服务供应商",
  "items": [
   "入职体检",
   "年度体检",
   "EAP 心理咨询"
  ],
  "city": "北京",
  "area": "北京、天津",
  "settle": "后付（服务后结算）",
  "cycle": "自然月",
  "creditDays": 30,
  "billing": "按单",
  "invoice": "增值税专用发票（6%）",
  "bankName": "中国建设银行北京海淀支行",
  "bankNo": "105100012015",
  "account": "11001234500053001",
  "accountName": "北京福瑞堂健康管理有限公司",
  "creditCode": "91110108MA00XYZ45R",
  "contact": "刘芳",
  "phone": "13701020088",
  "address": "北京市海淀区西三环北路 100 号",
  "status": "启用",
  "creator": "李静",
  "coopStart": "2025-09-01",
  "createdAt": "2025-08-26 16:10",
  "remark": "入职体检按人到检结算，年度体检按套餐打包，需提前 3 个工作日预约。"
 },
 {
  "id": "S009",
  "code": "GYS-2026-009",
  "name": "上海美众健康体检门诊部有限公司",
  "type": "健康服务供应商",
  "items": [
   "入职体检",
   "年度体检",
   "体检报告解读"
  ],
  "city": "上海",
  "area": "上海、苏州",
  "settle": "后付（服务后结算）",
  "cycle": "自然月",
  "creditDays": 45,
  "billing": "按单",
  "invoice": "增值税普通发票",
  "bankName": "交通银行上海分行营业部",
  "bankNo": "301290000007",
  "account": "310066123456789",
  "accountName": "上海美众健康体检门诊部有限公司",
  "creditCode": "91310106MA1GX9TY3N",
  "contact": "钱蕾",
  "phone": "13501660077",
  "address": "上海市静安区南京西路 1266 号",
  "status": "启用",
  "creator": "赵敏",
  "coopStart": "2026-06-01",
  "createdAt": "2026-06-02 10:20",
  "remark": "华东区域体检门店 6 家，支持员工自选门店。"
 },
 {
  "id": "S010",
  "code": "GYS-2026-010",
  "name": "北京智鼎优源测评技术有限公司",
  "type": "人才测评供应商",
  "items": [
   "认知能力量表",
   "性格量表",
   "题库授权"
  ],
  "city": "北京",
  "area": "全国",
  "settle": "按单结算",
  "cycle": "一次性",
  "creditDays": 0,
  "billing": "按单",
  "invoice": "增值税专用发票（6%）",
  "bankName": "中国银行北京中关村支行",
  "bankNo": "104100005012",
  "account": "341256780123456",
  "accountName": "北京智鼎优源测评技术有限公司",
  "creditCode": "91110108MA01PQRS7K",
  "contact": "周涛",
  "phone": "13801030055",
  "address": "北京市海淀区中关村东路 66 号",
  "status": "启用",
  "creator": "王强",
  "coopStart": "2026-03-01",
  "createdAt": "2026-03-04 11:00",
  "remark": "按份购买测评点数，量表授权含常模更新；点数有效期 12 个月。"
 },
 {
  "id": "S011",
  "code": "GYS-2026-011",
  "name": "上海倍智测评咨询有限公司",
  "type": "人才测评供应商",
  "items": [
   "岗位匹配测评",
   "测评报告与常模",
   "性格量表"
  ],
  "city": "上海",
  "area": "全国",
  "settle": "按单结算",
  "cycle": "一次性",
  "creditDays": 0,
  "billing": "按单",
  "invoice": "增值税专用发票（6%）",
  "bankName": "招商银行上海分行营业部",
  "bankNo": "308290000018",
  "account": "121901234567890",
  "accountName": "上海倍智测评咨询有限公司",
  "creditCode": "91310115MA1K9WXY2P",
  "contact": "吴敏",
  "phone": "13918001122",
  "address": "上海市浦东新区世纪大道 88 号",
  "status": "启用",
  "creator": "李静",
  "coopStart": "2026-07-01",
  "createdAt": "2026-07-02 14:30",
  "remark": "校招批量测评，按份结算，报告 24 小时出具。"
 },
 {
  "id": "S012",
  "code": "GYS-2025-012",
  "name": "苏州蓝领之家劳务派遣有限公司",
  "type": "其他服务供应商",
  "items": [
   "蓝领招聘",
   "劳务派遣"
  ],
  "city": "苏州",
  "area": "苏州、无锡",
  "settle": "月结（账期）",
  "cycle": "自然月",
  "creditDays": 30,
  "billing": "按人头",
  "invoice": "增值税专用发票（6%）",
  "bankName": "交通银行苏州工业园区支行",
  "bankNo": "301290000017",
  "account": "322501987654321",
  "accountName": "苏州蓝领之家劳务派遣有限公司",
  "creditCode": "91320594MA1WXYZ08N",
  "contact": "吴刚",
  "phone": "13701230076",
  "address": "苏州市工业园区星湖街 328 号",
  "status": "禁用",
  "creator": "赵敏",
  "coopStart": "2025-11-20",
  "createdAt": "2025-11-20 10:00",
  "remark": "2026 年 9 月起因结算纠纷暂停合作，历史账单保留。"
 },
 {
  "id": "S013",
  "code": "GYS-2026-013",
  "name": "成都天府人才服务有限公司",
  "type": "其他服务供应商",
  "items": [
   "RPO 招聘",
   "校园招聘"
  ],
  "city": "成都",
  "area": "成都、重庆",
  "settle": "后付（服务后结算）",
  "cycle": "季度",
  "creditDays": 30,
  "billing": "按单",
  "invoice": "增值税专用发票（6%）",
  "bankName": "成都银行高新支行",
  "bankNo": "313651000013",
  "account": "510501012345678",
  "accountName": "成都天府人才服务有限公司",
  "creditCode": "91510100MA6B7CD89Q",
  "contact": "杨帆",
  "phone": "13908010087",
  "address": "成都市高新区天府三街 199 号",
  "status": "启用",
  "creator": "李静",
  "coopStart": "2026-07-15",
  "createdAt": "2026-07-14 09:40",
  "remark": "西南区域招聘支持，按到岗人数结算。"
 }
]

export const PAYABLES = [
 {
  "id": "SP-202609-001",
  "supplierId": "S001",
  "vendorName": "上海锦泰社保服务有限公司",
  "supplierBillNo": "JT-2609-01",
  "month": "2026-09",
  "accrualMonth": "2026-09",
  "invoiceMonth": "2026-10",
  "periodStart": "2026-09-01",
  "periodEnd": "2026-09-30",
  "source": "社保管理",
  "nature": "背靠背",
  "bizRef": "SB-202609-上海",
  "lines": [
   {
    "item": "五险一金代缴",
    "project": "上海区域 6 个派遣项目",
    "bizRef": "SB-202609-上海",
    "qty": 128,
    "unit": "人",
    "projectGroupId": "SG-SB-0007",
    "projectId": "",
    "allocationBasis": "按人头",
    "unitCount": 128,
    "price": 1440,
    "amount": 184320,
    "taxRate": 6,
    "arRef": "AR-202609-001"
   },
   {
    "item": "残保金申报",
    "project": "上海区域 6 个派遣项目",
    "bizRef": "SB-202609-上海",
    "qty": 1,
    "unit": "次",
    "projectGroupId": "SG-SB-0007",
    "projectId": "",
    "allocationBasis": "按人头",
    "unitCount": 1,
    "price": 2080,
    "amount": 2080,
    "taxRate": 6,
    "arRef": "AR-202609-001"
   }
  ],
  "amount": 186400,
  "diff": 0,
  "diffReason": "",
  "statementNo": "DZ-JT-20260930",
  "statementAt": "2026-10-08",
  "dueDate": "2026-11-07",
  "status": "已取票",
  "invoiceNo": "04512011",
  "invoiceType": "增值税专用发票（6%）",
  "paymentNo": "PM-202610-0001",
  "paidAt": "2026-10-09",
  "bankName": "中国工商银行上海张江支行",
  "bankNo": "102100099996",
  "account": "1001234509300",
  "accountName": "上海锦泰社保服务有限公司",
  "lineCount": 2
 },
 {
  "id": "SP-202609-002",
  "supplierId": "S005",
  "vendorName": "平安养老保险股份有限公司上海分公司",
  "supplierBillNo": "PA-2609-01",
  "month": "2026-09",
  "accrualMonth": "2026-09",
  "invoiceMonth": "2026-10",
  "periodStart": "2026-09-01",
  "periodEnd": "2026-09-30",
  "source": "福利管理",
  "nature": "独立成本",
  "bizRef": "PB-2026-005",
  "lines": [
   {
    "item": "团体意外险",
    "project": "华宇电子-员工福利",
    "bizRef": "PB-2026-005",
    "qty": 8,
    "unit": "人",
    "projectGroupId": "",
    "projectId": "WJ-2026-0007",
    "allocationBasis": "",
    "unitCount": 8,
    "price": 1520,
    "amount": 12160,
    "taxRate": 6,
    "arRef": "AR-202609-005"
   },
   {
    "item": "雇主责任险",
    "project": "华宇电子-员工福利",
    "bizRef": "PB-2026-005",
    "qty": 2,
    "unit": "人",
    "projectGroupId": "",
    "projectId": "WJ-2026-0007",
    "allocationBasis": "",
    "unitCount": 2,
    "price": 350,
    "amount": 700,
    "taxRate": 6,
    "arRef": "AR-202609-005"
   }
  ],
  "amount": 12860,
  "diff": 0,
  "diffReason": "",
  "statementNo": "DZ-PA-20260930",
  "statementAt": "2026-10-10",
  "dueDate": "2026-11-09",
  "status": "已取票",
  "invoiceNo": "04512015",
  "invoiceType": "增值税专用发票（6%）",
  "paymentNo": "PM-202610-0002",
  "paidAt": "2026-10-12",
  "bankName": "中国工商银行上海分行营业部",
  "bankNo": "102290000015",
  "account": "1001254319000123",
  "accountName": "平安养老保险股份有限公司上海分公司",
  "lineCount": 2
 },
 {
  "id": "SP-202610-001",
  "supplierId": "S001",
  "vendorName": "上海锦泰社保服务有限公司",
  "supplierBillNo": "JT-2610-01",
  "month": "2026-10",
  "accrualMonth": "2026-10",
  "invoiceMonth": "",
  "periodStart": "2026-10-01",
  "periodEnd": "2026-10-31",
  "source": "社保管理",
  "nature": "背靠背",
  "bizRef": "SB-202610-上海",
  "lines": [
   {
    "item": "五险一金代缴",
    "project": "上海区域 6 个派遣项目",
    "bizRef": "SB-202610-上海",
    "qty": 132,
    "unit": "人",
    "projectGroupId": "SG-SB-0007",
    "projectId": "",
    "allocationBasis": "按人头",
    "unitCount": 132,
    "price": 1440,
    "amount": 190080,
    "taxRate": 6,
    "arRef": "AR-202610-001"
   },
   {
    "item": "残保金申报",
    "project": "上海区域 6 个派遣项目",
    "bizRef": "SB-202610-上海",
    "qty": 1,
    "unit": "次",
    "projectGroupId": "SG-SB-0007",
    "projectId": "",
    "allocationBasis": "按人头",
    "unitCount": 1,
    "price": 2720,
    "amount": 2720,
    "taxRate": 6,
    "arRef": "AR-202610-001"
   }
  ],
  "amount": 192800,
  "diff": 0,
  "diffReason": "",
  "statementNo": "DZ-JT-20261031",
  "statementAt": "2026-11-06",
  "dueDate": "2026-12-06",
  "status": "已付款",
  "invoiceNo": "",
  "invoiceType": "增值税专用发票（6%）",
  "paymentNo": "PM-202611-0001",
  "paidAt": "2026-11-06",
  "bankName": "中国工商银行上海张江支行",
  "bankNo": "102100099996",
  "account": "1001234509300",
  "accountName": "上海锦泰社保服务有限公司",
  "lineCount": 2
 },
 {
  "id": "SP-202610-002",
  "supplierId": "S005",
  "vendorName": "平安养老保险股份有限公司上海分公司",
  "supplierBillNo": "PA-2610-02",
  "month": "2026-10",
  "accrualMonth": "2026-10",
  "invoiceMonth": "",
  "periodStart": "2026-10-01",
  "periodEnd": "2026-10-31",
  "source": "福利管理",
  "nature": "独立成本",
  "bizRef": "FO-202610-001",
  "lines": [
   {
    "item": "团体意外险（批单承保）",
    "project": "华宇电子-员工福利",
    "bizRef": "FO-202610-001",
    "qty": 12,
    "unit": "人",
    "projectGroupId": "",
    "projectId": "WJ-2026-0007",
    "allocationBasis": "",
    "unitCount": 12,
    "price": 1520,
    "amount": 18240,
    "taxRate": 6,
    "arRef": "TS-2026-0201"
   },
   {
    "item": "团体意外险（批单退费）",
    "project": "华宇电子-员工福利",
    "bizRef": "FO-202610-004",
    "qty": -3,
    "unit": "人",
    "projectGroupId": "",
    "projectId": "WJ-2026-0007",
    "allocationBasis": "",
    "unitCount": 3,
    "price": 380,
    "amount": -1140,
    "taxRate": 6,
    "arRef": "TS-2026-0201"
   }
  ],
  "amount": 17100,
  "diff": -450,
  "diffReason": "退费按未满月折算，供应商按整月退 1,140、我方按未满期退 1,590，差 450；供应商已书面确认按我方口径调整",
  "statementNo": "DZ-PA-20261031",
  "statementAt": "2026-11-08",
  "dueDate": "2026-12-08",
  "status": "待付款",
  "invoiceNo": "",
  "invoiceType": "增值税专用发票（6%）",
  "paymentNo": "",
  "paidAt": "",
  "bankName": "中国工商银行上海分行营业部",
  "bankNo": "102290000015",
  "account": "1001254319000123",
  "accountName": "平安养老保险股份有限公司上海分公司",
  "lineCount": 2
 },
 {
  "id": "SP-202610-003",
  "supplierId": "",
  "vendorName": "美年大健康",
  "supplierBillNo": "MZ-2610-01",
  "month": "2026-10",
  "accrualMonth": "2026-10",
  "invoiceMonth": "",
  "periodStart": "2026-10-01",
  "periodEnd": "2026-10-31",
  "source": "福利管理",
  "nature": "独立成本",
  "bizRef": "FO-202610-002",
  "lines": [
   {
    "item": "年度体检（到检结算）",
    "project": "明德医疗-员工福利",
    "bizRef": "FO-202610-002",
    "qty": 7,
    "unit": "人",
    "projectGroupId": "",
    "projectId": "WJ-2026-0011",
    "allocationBasis": "",
    "unitCount": 7,
    "price": 450,
    "amount": 3150,
    "taxRate": 0,
    "arRef": "TS-2026-0202"
   }
  ],
  "amount": 3150,
  "diff": -450,
  "diffReason": "爽约 1 人（孙倩）未到检，供应商按 7 人计费，我方按 6 人确认；供应商尚未回复，差异挂账不付款",
  "statementNo": "DZ-MN-20261031",
  "statementAt": "2026-11-10",
  "dueDate": "2026-12-25",
  "status": "差异中",
  "invoiceNo": "",
  "invoiceType": "增值税普通发票",
  "paymentNo": "",
  "paidAt": "",
  "bankName": "",
  "bankNo": "",
  "account": "",
  "accountName": "美年大健康",
  "lineCount": 1
 },
 {
  "id": "SP-202610-004",
  "supplierId": "S007",
  "vendorName": "上海弹性福利网络科技有限公司",
  "supplierBillNo": "JD-2610-01",
  "month": "2026-10",
  "accrualMonth": "2026-10",
  "invoiceMonth": "",
  "periodStart": "2026-10-01",
  "periodEnd": "2026-10-31",
  "source": "福利管理",
  "nature": "预付核销",
  "bizRef": "PU-2026091",
  "lines": [
   {
    "item": "福利积分商城（核销 116 份）",
    "project": "华宇电子-员工福利",
    "bizRef": "PU-2026091",
    "qty": 120,
    "unit": "份",
    "projectGroupId": "",
    "projectId": "WJ-2026-0007",
    "allocationBasis": "",
    "unitCount": 120,
    "price": 300,
    "amount": 36000,
    "taxRate": 6,
    "arRef": "TS-2026-0203"
   }
  ],
  "amount": 36000,
  "diff": 0,
  "diffReason": "",
  "statementNo": "DZ-JD-20261031",
  "statementAt": "2026-11-09",
  "dueDate": "2026-11-09",
  "status": "已核对",
  "invoiceNo": "",
  "invoiceType": "增值税专用发票（6%）",
  "paymentNo": "",
  "paidAt": "",
  "prepaid": 50000,
  "prepaidAt": "2026-09-25",
  "unitPrice": 300,
  "totalQty": 120,
  "consumedQty": 116,
  "consumedAmount": 34800,
  "costRecognized": 34800,
  "prepaidBalance": 15200,
  "lastConsumeAt": "2026-10-31",
  "bankName": "",
  "bankNo": "",
  "account": "",
  "accountName": "上海弹性福利网络科技有限公司",
  "lineCount": 1
 },
 {
  "id": "SP-202609-003",
  "supplierId": "S012",
  "vendorName": "苏州蓝领之家劳务派遣有限公司",
  "supplierBillNo": "LH-2608-01",
  "month": "2026-09",
  "accrualMonth": "2026-08",
  "invoiceMonth": "2026-09",
  "periodStart": "2026-08-01",
  "periodEnd": "2026-08-31",
  "source": "社保管理",
  "nature": "背靠背",
  "bizRef": "SB-202608-苏州",
  "lines": [
   {
    "item": "劳务派遣服务费",
    "project": "星辉精密-产线外包",
    "bizRef": "SB-202608-苏州",
    "qty": 148,
    "unit": "人",
    "projectGroupId": "SG-SB-0011",
    "projectId": "",
    "allocationBasis": "按人头",
    "unitCount": 148,
    "price": 500,
    "amount": 74000,
    "taxRate": 6,
    "arRef": "AR-202608-004"
   },
   {
    "item": "招聘支持",
    "project": "星辉精密-产线外包",
    "bizRef": "SB-202608-苏州",
    "qty": 1,
    "unit": "次",
    "projectGroupId": "SG-SB-0011",
    "projectId": "",
    "allocationBasis": "按人头",
    "unitCount": 1,
    "price": 200,
    "amount": 200,
    "taxRate": 6,
    "arRef": "AR-202608-004"
   }
  ],
  "amount": 74200,
  "diff": 0,
  "diffReason": "",
  "statementNo": "DZ-LL-20260831",
  "statementAt": "2026-09-05",
  "dueDate": "2026-10-05",
  "status": "待红冲",
  "invoiceNo": "04511877",
  "invoiceType": "增值税专用发票（6%）",
  "redReason": "9 月起因结算纠纷暂停合作，已付 74,200 需供应商开红字发票冲回；供应商拒开，已转法务",
  "paymentNo": "PM-202609-0001",
  "paidAt": "2026-09-28",
  "bankName": "苏州银行工业园区支行",
  "bankNo": "313305000012",
  "account": "7066012345678",
  "accountName": "苏州蓝领之家劳务派遣有限公司",
  "lineCount": 2
 },
 {
  "id": "SP-202611-001",
  "supplierId": "S011",
  "vendorName": "上海倍智测评咨询有限公司",
  "supplierBillNo": "BZ-2611-01",
  "month": "2026-11",
  "accrualMonth": "2026-10",
  "invoiceMonth": "",
  "periodStart": "2026-10-01",
  "periodEnd": "2026-10-31",
  "source": "测评管理",
  "nature": "独立成本",
  "bizRef": "AS-202610-003",
  "lines": [
   {
    "item": "LP-360 量表（96 人次）",
    "project": "星辰文化-区域经理晋升选拔",
    "bizRef": "AS-202610-003",
    "qty": 96,
    "unit": "人次",
    "projectGroupId": "",
    "projectId": "AS-2026-0003",
    "allocationBasis": "",
    "unitCount": 96,
    "price": 200,
    "amount": 19200,
    "taxRate": 6,
    "arRef": "TS-AS-2026-0002"
   }
  ],
  "amount": 19200,
  "diff": 0,
  "diffReason": "",
  "statementNo": "DZ-BZ-20261031",
  "statementAt": "2026-11-12",
  "dueDate": "2026-11-12",
  "status": "待核对",
  "invoiceNo": "",
  "invoiceType": "增值税专用发票（6%）",
  "paymentNo": "",
  "paidAt": "",
  "bankName": "",
  "bankNo": "",
  "account": "",
  "accountName": "上海倍智测评咨询有限公司",
  "lineCount": 1
 },
 {
  "id": "SP-202611-002",
  "supplierId": "S009",
  "vendorName": "上海美众健康体检门诊部有限公司",
  "supplierBillNo": "MZ-2611-02",
  "month": "2026-11",
  "accrualMonth": "2026-10",
  "invoiceMonth": "",
  "periodStart": "2026-10-01",
  "periodEnd": "2026-10-31",
  "source": "福利管理",
  "nature": "独立成本",
  "bizRef": "FO-202611-006",
  "lines": [
   {
    "item": "年度体检套餐 B（名单报送 62 人）",
    "project": "明德医疗-员工福利",
    "bizRef": "FO-202611-006",
    "qty": 62,
    "unit": "人",
    "projectGroupId": "",
    "projectId": "WJ-2026-0011",
    "allocationBasis": "",
    "unitCount": 62,
    "price": 450,
    "amount": 27900,
    "taxRate": 0,
    "arRef": "TS-2026-0204"
   }
  ],
  "amount": 27900,
  "diff": 0,
  "diffReason": "",
  "statementNo": "DZ-MZ-20261031",
  "statementAt": "2026-11-13",
  "dueDate": "2026-12-28",
  "status": "待核对",
  "invoiceNo": "",
  "invoiceType": "增值税普通发票",
  "paymentNo": "",
  "paidAt": "",
  "bankName": "",
  "bankNo": "",
  "account": "",
  "accountName": "上海美众健康体检门诊部有限公司",
  "lineCount": 1
 },
 {
  "id": "SP-202611-003",
  "supplierId": "S007",
  "vendorName": "上海弹性福利网络科技有限公司",
  "supplierBillNo": "JD-2611-01",
  "month": "2026-11",
  "accrualMonth": "2026-11",
  "invoiceMonth": "",
  "periodStart": "2026-11-01",
  "periodEnd": "2026-11-30",
  "source": "福利管理",
  "nature": "预付核销",
  "bizRef": "PU-2026102",
  "lines": [
   {
    "item": "春节年货包（120 份）",
    "project": "华宇电子-员工福利",
    "bizRef": "PU-2026102",
    "qty": 120,
    "unit": "份",
    "projectGroupId": "",
    "projectId": "WJ-2026-0007",
    "allocationBasis": "",
    "unitCount": 120,
    "price": 800,
    "amount": 96000,
    "taxRate": 6,
    "arRef": ""
   }
  ],
  "amount": 96000,
  "diff": 0,
  "diffReason": "",
  "statementNo": "",
  "statementAt": "",
  "dueDate": "",
  "status": "待接收",
  "invoiceNo": "",
  "invoiceType": "增值税专用发票（6%）",
  "paymentNo": "",
  "paidAt": "",
  "prepaid": 96000,
  "prepaidAt": "2026-11-15",
  "unitPrice": 800,
  "totalQty": 120,
  "consumedQty": 0,
  "consumedAmount": 0,
  "costRecognized": 0,
  "prepaidBalance": 96000,
  "lastConsumeAt": "",
  "bankName": "",
  "bankNo": "",
  "account": "",
  "accountName": "上海弹性福利网络科技有限公司",
  "lineCount": 1
 }
]

export const PAYMENTS = [
 {
  "id": "PM-202609-0001",
  "supplierId": "S012",
  "month": "2026-09",
  "amount": 74200,
  "payAt": "2026-09-28",
  "pays": [
   "SP-202609-003"
  ],
  "serial": "2026092800114",
  "way": "对公转账",
  "operator": "李静",
  "status": "已付"
 },
 {
  "id": "PM-202610-0001",
  "supplierId": "S001",
  "month": "2026-10",
  "amount": 186400,
  "payAt": "2026-10-09",
  "pays": [
   "SP-202609-001"
  ],
  "serial": "2026100900123",
  "way": "对公转账",
  "operator": "李静",
  "status": "已付"
 },
 {
  "id": "PM-202610-0002",
  "supplierId": "S005",
  "month": "2026-10",
  "amount": 12860,
  "payAt": "2026-10-12",
  "pays": [
   "SP-202609-002"
  ],
  "serial": "2026101200087",
  "way": "对公转账",
  "operator": "李静",
  "status": "已付"
 },
 {
  "id": "PM-202611-0001",
  "supplierId": "S001",
  "month": "2026-11",
  "amount": 192800,
  "payAt": "2026-11-06",
  "pays": [
   "SP-202610-001"
  ],
  "serial": "2026110600156",
  "way": "对公转账",
  "operator": "李静",
  "status": "已付"
 }
]

export const PROJECT_GROUPS = [
 {
  "id": "SG-SB-0007",
  "code": "PRJ-SB-0007",
  "name": "上海区域 6 个派遣项目",
  "customer": "华宇电子股份有限公司",
  "planName": "劳务派遣标准方案（上海）",
  "billingMode": "按组对账",
  "allocBasisDefault": "按人头",
  "status": "启用",
  "note": "社保与残保金由上海区域统一申报，供应商按区域出单"
 },
 {
  "id": "SG-SB-0011",
  "code": "PRJ-SB-0011",
  "name": "星辉精密-产线外包",
  "customer": "星辉精密制造有限公司",
  "planName": "产线外包方案（苏州）",
  "billingMode": "按项目对账",
  "allocBasisDefault": "按人头",
  "status": "停用",
  "note": "2026-09 起暂停合作，待红冲"
 },
 {
  "id": "SG-WF-0003",
  "code": "PRJ-WF-0003",
  "name": "华宇电子-员工福利",
  "customer": "华宇电子股份有限公司",
  "planName": "员工福利标准包",
  "billingMode": "按项目对账",
  "allocBasisDefault": "按收入",
  "status": "启用",
  "note": ""
 },
 {
  "id": "SG-FL-0001",
  "code": "PRJ-FL-0001",
  "name": "华宇电子-灵工项目群",
  "customer": "华宇电子股份有限公司",
  "planName": "华宇电子-灵工标准方案",
  "billingMode": "按项目对账",
  "allocBasisDefault": "按人头",
  "status": "启用",
  "note": ""
 }
]

export const GROUP_MEMBERS = [
 {
  "groupId": "SG-SB-0007",
  "projectId": "PRJ-SB-0007-01",
  "name": "华宇电子·产线派遣（上海浦东）",
  "headcount": 46
 },
 {
  "groupId": "SG-SB-0007",
  "projectId": "PRJ-SB-0007-02",
  "name": "华宇电子·仓储派遣（上海松江）",
  "headcount": 32
 },
 {
  "groupId": "SG-SB-0007",
  "projectId": "PRJ-SB-0007-03",
  "name": "华宇电子·质检派遣（上海嘉定）",
  "headcount": 21
 },
 {
  "groupId": "SG-SB-0007",
  "projectId": "PRJ-SB-0007-04",
  "name": "华宇电子·客服派遣（上海徐汇）",
  "headcount": 16
 },
 {
  "groupId": "SG-SB-0007",
  "projectId": "PRJ-SB-0007-05",
  "name": "华宇电子·行政派遣（上海静安）",
  "headcount": 9
 },
 {
  "groupId": "SG-SB-0007",
  "projectId": "PRJ-SB-0007-06",
  "name": "华宇电子·包装派遣（上海奉贤）",
  "headcount": 4
 },
 {
  "groupId": "SG-SB-0011",
  "projectId": "PRJ-SB-0011-01",
  "name": "星辉精密·总装产线外包",
  "headcount": 148
 },
 {
  "groupId": "SG-WF-0003",
  "projectId": "WJ-2026-0007",
  "name": "华宇电子 2026 年度福利",
  "headcount": 256
 },
 {
  "groupId": "SG-FL-0001",
  "projectId": "FLP-101",
  "name": "华宇电子·客服灵活用工",
  "headcount": 50
 }
]

export const BIZ_UNITS = {
 "SB-202609-上海": {
  "accountId": "A01",
  "customer": "华宇电子股份有限公司",
  "svcPlanId": "SVC-2026-0007",
  "planName": "劳务派遣标准方案（上海）",
  "projectId": "PRJ-SB-0007",
  "projectName": "上海区域 6 个派遣项目"
 },
 "SB-202610-上海": {
  "accountId": "A01",
  "customer": "华宇电子股份有限公司",
  "svcPlanId": "SVC-2026-0007",
  "planName": "劳务派遣标准方案（上海）",
  "projectId": "PRJ-SB-0007",
  "projectName": "上海区域 6 个派遣项目"
 },
 "SB-202608-苏州": {
  "accountId": "A08",
  "customer": "星辉精密制造有限公司",
  "svcPlanId": "SVC-2026-0011",
  "planName": "产线外包方案（苏州）",
  "projectId": "PRJ-SB-0011",
  "projectName": "星辉精密-产线外包"
 },
 "PB-2026-005": {
  "accountId": "A01-W",
  "customer": "华宇电子股份有限公司",
  "svcPlanId": "SVC-2026-0003",
  "planName": "员工福利标准包",
  "projectId": "PRJ-WF-0003",
  "projectName": "华宇电子-员工福利"
 },
 "FO-202610-001": {
  "accountId": "A01-W",
  "customer": "华宇电子股份有限公司",
  "svcPlanId": "SVC-2026-0003",
  "planName": "员工福利标准包",
  "projectId": "PRJ-WF-0003",
  "projectName": "华宇电子-员工福利"
 },
 "FO-202610-004": {
  "accountId": "A01-W",
  "customer": "华宇电子股份有限公司",
  "svcPlanId": "SVC-2026-0003",
  "planName": "员工福利标准包",
  "projectId": "PRJ-WF-0003",
  "projectName": "华宇电子-员工福利"
 },
 "PU-2026091": {
  "accountId": "A01-W",
  "customer": "华宇电子股份有限公司",
  "svcPlanId": "SVC-2026-0003",
  "planName": "员工福利标准包",
  "projectId": "PRJ-WF-0003",
  "projectName": "华宇电子-员工福利"
 },
 "PU-2026102": {
  "accountId": "A01-W",
  "customer": "华宇电子股份有限公司",
  "svcPlanId": "SVC-2026-0003",
  "planName": "员工福利标准包",
  "projectId": "PRJ-WF-0003",
  "projectName": "华宇电子-员工福利"
 },
 "FO-202610-002": {
  "accountId": "A04-W",
  "customer": "明德医疗器械有限公司",
  "svcPlanId": "SVC-2026-0005",
  "planName": "员工福利标准包",
  "projectId": "PRJ-WF-0005",
  "projectName": "明德医疗-员工福利"
 },
 "FO-202611-006": {
  "accountId": "A04-W",
  "customer": "明德医疗器械有限公司",
  "svcPlanId": "SVC-2026-0005",
  "planName": "员工福利标准包",
  "projectId": "PRJ-WF-0005",
  "projectName": "明德医疗-员工福利"
 },
 "AS-202610-003": {
  "accountId": "A02-A",
  "customer": "星辰文化传媒有限公司",
  "svcPlanId": "SVC-2026-0002",
  "planName": "人才测评标准方案",
  "projectId": "PRJ-AS-0002",
  "projectName": "星辰文化-区域经理晋升选拔"
 }
}


export const NATURES = ['背靠背', '独立成本', '预付核销', '内部核算']

export const NATURE_DESC = {
  '背靠背': '代收代付，金额锁死等于客户应收对应行；只核笔数与人数，不核金额',
  '独立成本': '我方采购再销售，供应商合同价 × 实际量；必须逐项核对',
  '预付核销': '先款后服，付款时记预付资产，消耗后按量生成应付行核销',
  '内部核算': '集团内部分摊，不产生对外付款——不进本模块'
}

export const CLAIM_PEOPLE = [
  ['张伟', '330106********1234'], ['李娜', '330106********5678'], ['王芳', '310115********2244'],
  ['刘洋', '310115********8831'], ['陈静', '320106********4410'], ['杨帆', '320106********9902'],
  ['赵敏', '330108********3321'], ['黄磊', '330108********7756'], ['周文', '440106********1188'],
  ['吴娟', '440106********6620'], ['徐强', '510107********3305'], ['孙丽', '510107********8842'],
  ['马涛', '370102********2217'], ['朱琳', '370102********5560'], ['胡斌', '420106********9931'],
  ['郭敏', '420106********4418'], ['林峰', '350203********2206'], ['何雯', '350203********7734'],
  ['高翔', '610113********5519'], ['罗雪', '610113********1163'], ['梁宇', '440305********8829'],
  ['宋佳', '440305********4411'], ['唐磊', '320505********3390'], ['冯蕾', '320505********7728']
]

export const CLAIM_DIFF_LINE = { 'SP-202610-002': 1, 'SP-202610-003': 0 }

export const CLAIM_BAD_BILLS = { 'SP-202609-001': 2 }

export const IMPORT_META = {
  'SP-202609-003': { no: 'IM-001', file: '蓝领之家_202608_苏州.xlsx', size: '268 KB', at: '2026-09-06 15:30', by: '张伟（成本会计）' },
  'SP-202609-001': { no: 'IM-002', file: '锦泰社保_202609_上海.xlsx', size: '486 KB', at: '2026-10-08 09:12', by: '王敏（应收会计）' },
  'SP-202609-002': { no: 'IM-003', file: '平安团险_202609_批单.xlsx', size: '312 KB', at: '2026-10-09 14:26', by: '王敏（应收会计）' },
  'SP-202610-001': { no: 'IM-004', file: '锦泰社保_202610_上海.xlsx', size: '502 KB', at: '2026-11-02 09:05', by: '王敏（应收会计）' },
  'SP-202610-002': { no: 'IM-005', file: '平安福利_202610_华宇.xlsx', size: '1.2 MB', at: '2026-11-03 16:41', by: '李强（成本会计）' },
  'SP-202610-003': { no: 'IM-006', file: '美年体检_202610_到检.xlsx', size: '188 KB', at: '2026-11-04 10:18', by: '李强（成本会计）' },
  'SP-202611-001': { no: 'IM-007', file: '倍智测评_202611_星辰.xlsx', size: '96 KB', at: '2026-11-06 09:44', by: '张伟（成本会计）' },
  'SP-202611-002': { no: 'IM-008', file: '美年体检_202611_明德.xlsx', size: '204 KB', at: '2026-11-12 14:10', by: '李强（成本会计）' },
  'SP-202610-004': { no: 'IM-009', file: '京东企业购_202610_积分商城核销.xlsx', size: '0.9 MB', at: '2026-11-14 16:55', by: '李强（成本会计）' },
  'SP-202611-003': { no: 'IM-010', file: '京东企业购_202611_年货包.xlsx', size: '0.7 MB', at: '2026-11-15 09:32', by: '李强（成本会计）' }
}

export const IMPORT_BIZ = [
  { name: '社保', tpl: 'TPL-SB-v1', mod: '社保管理' },
  { name: '福利', tpl: 'TPL-WF-v1', mod: '福利管理' },
  { name: '测评', tpl: 'TPL-AS-v1', mod: '测评管理' },
  { name: '培训', tpl: 'TPL-TR-v1', mod: '培训管理' },
  { name: '招聘', tpl: 'TPL-RC-v1', mod: '招聘管理' },
  { name: '灵活用工', tpl: 'TPL-FL-v1', mod: '灵活用工' },
  { name: '薪资', tpl: 'TPL-PY-v1', mod: '薪资管理' }
]

export const PAY_ACCOUNTS = [
  '招商银行 6225****8831（基本户）',
  '工商银行 6222****1140（一般户）'
]

export const PAY_WAYS = ['对公转账', '银行承兑', '票据']

export const FAIL_REASONS = [
  '账户信息错误（户名/账号不符）',
  '对方拒收',
  '我方撤销',
  '银行退票'
]

export const DIFF_REASONS = [
  '人员增减',
  '缴费基数差异',
  '供应商计价错误',
  '我方规则错误',
  '爽约 / 未到检',
  '退费折算差异'
]
