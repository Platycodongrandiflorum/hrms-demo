/* 初始种子数据 */
export const PROJECTS = [
 {
  "id": "FLP-101",
  "planId": "P009",
  "name": "华宇电子·客服灵活用工",
  "customerId": "C001",
  "customer": "华宇电子股份有限公司",
  "contract": "HT-2026-0026",
  "bizType": "灵活用工",
  "owner": "李静",
  "amount": 1860000,
  "taxRate": 6,
  "settleCycle": "月结 30 天",
  "start": "2026-11-01",
  "end": "2027-10-31",
  "status": "执行中",
  "created": "2026-10-12",
  "sites": [
   {
    "id": "FLS-1011",
    "city": "苏州",
    "addr": "工业园区星湖街 218 号 A3 栋 6 层",
    "owner": "李静",
    "quota": 50,
    "status": "执行中"
   },
   {
    "id": "FLS-1012",
    "city": "上海",
    "addr": "浦东新区张江高科园 B2 座 12 层",
    "owner": "王强",
    "quota": 15,
    "status": "招募中"
   },
   {
    "id": "FLS-1013",
    "city": "石家庄",
    "addr": "高新区科技园 5 号楼",
    "owner": "赵敏",
    "quota": 15,
    "status": "招募中"
   }
  ]
 },
 {
  "id": "FLP-102",
  "planId": "P010",
  "name": "优联供应链·仓储分拣",
  "customerId": "C003",
  "customer": "优联供应链服务有限公司",
  "contract": "HT-2026-0033",
  "bizType": "灵活用工",
  "owner": "王强",
  "amount": 1240000,
  "taxRate": 6,
  "settleCycle": "月结 30 天",
  "start": "2026-10-20",
  "end": "2027-08-31",
  "status": "执行中",
  "created": "2026-10-08",
  "sites": [
   {
    "id": "FLS-1021",
    "city": "广州",
    "addr": "黄埔区开发大道 233 号物流园 A3 库",
    "owner": "王强",
    "quota": 60,
    "status": "执行中"
   }
  ]
 },
 {
  "id": "FLP-103",
  "planId": "P011",
  "name": "星辰文化·内容审核众包",
  "customerId": "C002",
  "customer": "星辰文化传媒有限公司",
  "contract": "HT-2026-0038",
  "bizType": "灵活用工",
  "owner": "赵敏",
  "amount": 620000,
  "taxRate": 6,
  "settleCycle": "月结 15 天",
  "start": "2026-11-01",
  "end": "2027-09-30",
  "status": "执行中",
  "created": "2026-10-20",
  "sites": [
   {
    "id": "FLS-1031",
    "city": "北京",
    "addr": "朝阳区建国路 88 号 SOHO 现代城 B 座 1206",
    "owner": "赵敏",
    "quota": 20,
    "status": "执行中"
   }
  ]
 }
]

export const TASKS = [
 {
  "id": "FLT-1011",
  "project": "FLP-101",
  "site": "FLS-1011",
  "post": "客服",
  "acceptUnit": "班次",
  "priceUnit": "班次",
  "periodStart": "2026-11-01",
  "periodEnd": "2026-11-07",
  "shiftStart": "09:00",
  "shiftEnd": "18:00",
  "quota": 20,
  "shiftPrice": 480,
  "qtyUnit": "件",
  "targetQty": 0,
  "piecePrice": 0,
  "minOrder": "按人",
  "need": "客服经验 ≥1 年；普通话标准；需进场报备",
  "agreeType": "劳务协议",
  "devReason": "",
  "settleCycle": "月结 30 天",
  "acceptDeadline": "2026-11-10",
  "status": "招募中",
  "publisher": "李静",
  "publishedAt": "2026-10-25 10:00",
  "filled": 18,
  "accShift": 16,
  "accPiece": 0,
  "skillReq": [
   "客服"
  ],
  "certReq": ""
 },
 {
  "id": "FLT-1012",
  "project": "FLP-101",
  "site": "FLS-1011",
  "post": "客服",
  "acceptUnit": "班次",
  "priceUnit": "班次",
  "periodStart": "2026-10-20",
  "periodEnd": "2026-10-31",
  "shiftStart": "14:00",
  "shiftEnd": "22:00",
  "quota": 10,
  "shiftPrice": 480,
  "qtyUnit": "件",
  "targetQty": 0,
  "piecePrice": 0,
  "minOrder": "按人",
  "need": "晚班，需能连续出勤 10 天",
  "agreeType": "劳务协议",
  "devReason": "",
  "settleCycle": "月结 30 天",
  "acceptDeadline": "2026-11-03",
  "status": "已满员",
  "publisher": "李静",
  "publishedAt": "2026-10-18 09:30",
  "filled": 10,
  "accShift": 10,
  "accPiece": 0,
  "skillReq": [
   "客服"
  ],
  "certReq": ""
 },
 {
  "id": "FLT-1013",
  "project": "FLP-101",
  "site": "FLS-1011",
  "post": "客服",
  "acceptUnit": "班次",
  "priceUnit": "混合",
  "periodStart": "2026-11-01",
  "periodEnd": "2026-11-07",
  "shiftStart": "09:00",
  "shiftEnd": "18:00",
  "quota": 12,
  "shiftPrice": 300,
  "qtyUnit": "件",
  "targetQty": 8000,
  "piecePrice": 2.5,
  "minOrder": "按人",
  "need": "保底 300/班 + 计件 2.5/件，适合话务量波动大的班段",
  "agreeType": "劳务协议",
  "devReason": "客户要求以件量为主，班次价下调以平衡单价",
  "settleCycle": "月结 30 天",
  "acceptDeadline": "2026-11-10",
  "status": "招募中",
  "publisher": "李静",
  "publishedAt": "2026-10-25 10:20",
  "filled": 8,
  "accShift": 6,
  "accPiece": 0,
  "skillReq": [
   "客服"
  ],
  "certReq": ""
 },
 {
  "id": "FLT-1014",
  "project": "FLP-101",
  "site": "FLS-1011",
  "post": "客服",
  "acceptUnit": "班次",
  "priceUnit": "班次",
  "periodStart": "2026-11-08",
  "periodEnd": "2026-11-14",
  "shiftStart": "09:00",
  "shiftEnd": "18:00",
  "quota": 8,
  "shiftPrice": 500,
  "qtyUnit": "件",
  "targetQty": 0,
  "piecePrice": 0,
  "minOrder": "按人",
  "need": "双十一后高峰，需可临时加人",
  "agreeType": "劳务协议",
  "devReason": "旺季加价 4%，客户已口头确认",
  "settleCycle": "月结 30 天",
  "acceptDeadline": "2026-11-17",
  "status": "待发布",
  "publisher": "李静",
  "publishedAt": "",
  "filled": 0,
  "accShift": 0,
  "accPiece": 0,
  "skillReq": [
   "客服"
  ],
  "certReq": ""
 },
 {
  "id": "FLT-1015",
  "project": "FLP-101",
  "site": "FLS-1012",
  "post": "客服",
  "acceptUnit": "班次",
  "priceUnit": "班次",
  "periodStart": "2026-11-01",
  "periodEnd": "2026-11-07",
  "shiftStart": "09:00",
  "shiftEnd": "18:00",
  "quota": 15,
  "shiftPrice": 450,
  "qtyUnit": "件",
  "targetQty": 0,
  "piecePrice": 0,
  "minOrder": "按人",
  "need": "上海本地优先；异地零工需自理住宿",
  "agreeType": "劳务协议",
  "devReason": "与客户确认按 450 执行，低于上海指导价",
  "settleCycle": "月结 30 天",
  "acceptDeadline": "2026-11-10",
  "status": "招募中",
  "publisher": "王强",
  "publishedAt": "2026-10-26 14:00",
  "filled": 12,
  "accShift": 11,
  "accPiece": 0,
  "skillReq": [
   "客服"
  ],
  "certReq": ""
 },
 {
  "id": "FLT-1016",
  "project": "FLP-101",
  "site": "FLS-1013",
  "post": "客服",
  "acceptUnit": "班次",
  "priceUnit": "班次",
  "periodStart": "2026-11-01",
  "periodEnd": "2026-11-07",
  "shiftStart": "09:00",
  "shiftEnd": "18:00",
  "quota": 15,
  "shiftPrice": 420,
  "qtyUnit": "件",
  "targetQty": 0,
  "piecePrice": 0,
  "minOrder": "按人",
  "need": "石家庄本地；结算周期不超过 15 日",
  "agreeType": "劳务协议",
  "devReason": "",
  "settleCycle": "月结 30 天",
  "acceptDeadline": "2026-11-10",
  "status": "招募中",
  "publisher": "赵敏",
  "publishedAt": "2026-10-26 15:10",
  "filled": 10,
  "accShift": 9,
  "accPiece": 0,
  "skillReq": [
   "客服"
  ],
  "certReq": ""
 },
 {
  "id": "FLT-1021",
  "project": "FLP-102",
  "site": "FLS-1021",
  "post": "分拣",
  "acceptUnit": "班次",
  "priceUnit": "件量",
  "periodStart": "2026-10-20",
  "periodEnd": "2026-11-15",
  "shiftStart": "20:00",
  "shiftEnd": "04:00",
  "quota": 30,
  "shiftPrice": 0,
  "qtyUnit": "件",
  "targetQty": 30000,
  "piecePrice": 1.2,
  "minOrder": "整包",
  "need": "夜间作业；验人到岗（班次），按出库件量计价",
  "agreeType": "劳务协议",
  "devReason": "",
  "settleCycle": "月结 30 天",
  "acceptDeadline": "2026-11-18",
  "status": "招募中",
  "publisher": "王强",
  "publishedAt": "2026-10-15 08:30",
  "filled": 24,
  "accShift": 20,
  "accPiece": 24000,
  "skillReq": [
   "分拣"
  ],
  "certReq": "健康证"
 },
 {
  "id": "FLT-1022",
  "project": "FLP-102",
  "site": "FLS-1021",
  "post": "分拣",
  "acceptUnit": "班次",
  "priceUnit": "件量",
  "periodStart": "2026-11-16",
  "periodEnd": "2026-12-15",
  "shiftStart": "20:00",
  "shiftEnd": "04:00",
  "quota": 20,
  "shiftPrice": 0,
  "qtyUnit": "件",
  "targetQty": 20000,
  "piecePrice": 1.35,
  "minOrder": "整包",
  "need": "双十一预热；件量不足 60% 需说明原因",
  "agreeType": "劳务协议",
  "devReason": "旺季件量单价上浮 12.5%",
  "settleCycle": "月结 30 天",
  "acceptDeadline": "2026-12-18",
  "status": "招募中",
  "publisher": "王强",
  "publishedAt": "2026-10-23 16:00",
  "filled": 18,
  "accShift": 20,
  "accPiece": 21000,
  "skillReq": [
   "分拣"
  ],
  "certReq": "健康证"
 },
 {
  "id": "FLT-1023",
  "project": "FLP-102",
  "site": "FLS-1021",
  "post": "包装",
  "acceptUnit": "件量",
  "priceUnit": "件量",
  "periodStart": "2026-10-25",
  "periodEnd": "2026-11-15",
  "shiftStart": "",
  "shiftEnd": "",
  "quota": 10,
  "shiftPrice": 0,
  "qtyUnit": "件",
  "targetQty": 15000,
  "piecePrice": 0.8,
  "minOrder": "整包",
  "need": "纯外包：只验成果，不管人到不到场",
  "agreeType": "劳务协议",
  "devReason": "包装工序简单，执行价低于分拣指导价",
  "settleCycle": "月结 30 天",
  "acceptDeadline": "2026-11-18",
  "status": "招募中",
  "publisher": "王强",
  "publishedAt": "2026-10-24 09:00",
  "filled": 6,
  "accShift": 0,
  "accPiece": 6200,
  "skillReq": [
   "包装"
  ],
  "certReq": "健康证"
 },
 {
  "id": "FLT-1031",
  "project": "FLP-103",
  "site": "FLS-1031",
  "post": "内容审核",
  "acceptUnit": "班次",
  "priceUnit": "班次",
  "periodStart": "2026-11-01",
  "periodEnd": "2026-11-30",
  "shiftStart": "10:00",
  "shiftEnd": "20:00",
  "quota": 20,
  "shiftPrice": 600,
  "qtyUnit": "件",
  "targetQty": 0,
  "piecePrice": 0,
  "minOrder": "按人",
  "need": "内容审核，需签署保密承诺；夜班另议",
  "agreeType": "劳务协议",
  "devReason": "",
  "settleCycle": "月结 15 天",
  "acceptDeadline": "2026-12-03",
  "status": "招募中",
  "publisher": "赵敏",
  "publishedAt": "2026-10-26 10:00",
  "filled": 6,
  "accShift": 26,
  "accPiece": 0,
  "skillReq": [
   "内容审核"
  ],
  "certReq": ""
 }
]

export const WORKERS = [
 {
  "id": "FW-001",
  "name": "李国栋",
  "gender": "男",
  "phone": "13800001234",
  "idNo": "3201**********1234",
  "city": "苏州",
  "entityType": "自然人",
  "realNameStatus": "已认证",
  "piplConsentAt": "2026-01-05 10:05",
  "skills": [
   "客服",
   "收银"
  ],
  "cert": "健康证（有效至 2027-03）",
  "agreeId": "FA-001",
  "orderCount": 46,
  "acceptRate": 96,
  "rating": 4.8,
  "status": "履约中",
  "bank": "招商银行 ****6677",
  "joined": "2026-01-05"
 },
 {
  "id": "FW-002",
  "name": "王芳",
  "gender": "女",
  "phone": "13900002233",
  "idNo": "3101**********4521",
  "city": "苏州",
  "entityType": "自然人",
  "realNameStatus": "已认证",
  "piplConsentAt": "2026-03-18 14:00",
  "skills": [
   "客服"
  ],
  "cert": "健康证（有效至 2026-12）",
  "agreeId": "FA-002",
  "orderCount": 12,
  "acceptRate": 100,
  "rating": 4.5,
  "status": "可接单",
  "bank": "工商银行 ****3312",
  "joined": "2026-03-18"
 },
 {
  "id": "FW-003",
  "name": "张海",
  "gender": "男",
  "phone": "13700003344",
  "idNo": "3101**********7788",
  "city": "上海",
  "entityType": "自然人",
  "realNameStatus": "已认证",
  "piplConsentAt": "2026-02-11 09:35",
  "skills": [
   "客服"
  ],
  "cert": "无",
  "agreeId": "FA-003",
  "orderCount": 21,
  "acceptRate": 91,
  "rating": 4.3,
  "status": "可接单",
  "bank": "建设银行 ****9901",
  "joined": "2026-02-11"
 },
 {
  "id": "FW-004",
  "name": "刘洋",
  "gender": "男",
  "phone": "13600004455",
  "idNo": "1301**********2244",
  "city": "石家庄",
  "entityType": "自然人",
  "realNameStatus": "已认证",
  "piplConsentAt": "2026-05-06 11:05",
  "skills": [
   "客服",
   "仓管"
  ],
  "cert": "健康证（有效至 2027-01）",
  "agreeId": "FA-004",
  "orderCount": 8,
  "acceptRate": 88,
  "rating": 4.1,
  "status": "履约中",
  "bank": "农业银行 ****5520",
  "joined": "2026-05-06"
 },
 {
  "id": "FW-005",
  "name": "陈晓",
  "gender": "女",
  "phone": "13500005566",
  "idNo": "3201**********6633",
  "city": "苏州",
  "entityType": "个体户",
  "realNameStatus": "已认证",
  "piplConsentAt": "2026-04-02 15:20",
  "skills": [
   "客服",
   "理货"
  ],
  "cert": "健康证（有效至 2026-11）",
  "agreeId": "FA-005",
  "orderCount": 17,
  "acceptRate": 82,
  "rating": 3.9,
  "status": "履约中",
  "bank": "招商银行 ****1188（个体户对公）",
  "joined": "2026-04-02"
 },
 {
  "id": "FW-006",
  "name": "赵强",
  "gender": "男",
  "phone": "13400006677",
  "idNo": "4401**********8899",
  "city": "广州",
  "entityType": "个体户",
  "realNameStatus": "已认证",
  "piplConsentAt": "2025-11-20 10:00",
  "skills": [
   "分拣",
   "理货"
  ],
  "cert": "健康证（有效至 2027-05）",
  "agreeId": "FA-006",
  "orderCount": 33,
  "acceptRate": 94,
  "rating": 4.6,
  "status": "可接单",
  "bank": "交通银行 ****7742（个体户对公）",
  "joined": "2025-11-20"
 },
 {
  "id": "FW-007",
  "name": "孙丽",
  "gender": "女",
  "phone": "13300007788",
  "idNo": "4401**********1122",
  "city": "广州",
  "entityType": "自然人",
  "realNameStatus": "已认证",
  "piplConsentAt": "2026-06-15 16:10",
  "skills": [
   "分拣",
   "包装"
  ],
  "cert": "健康证（已过期）",
  "agreeId": "FA-007",
  "orderCount": 9,
  "acceptRate": 67,
  "rating": 3.2,
  "status": "已冻结",
  "bank": "邮储银行 ****2233",
  "joined": "2026-06-15"
 },
 {
  "id": "FW-008",
  "name": "周敏",
  "gender": "女",
  "phone": "13200008899",
  "idNo": "1101**********5566",
  "city": "北京",
  "entityType": "自然人",
  "realNameStatus": "待认证",
  "piplConsentAt": "2026-10-26 09:00",
  "skills": [
   "内容审核",
   "收银"
  ],
  "cert": "健康证（有效至 2027-02）",
  "agreeId": "FA-008",
  "orderCount": 0,
  "acceptRate": 0,
  "rating": 0,
  "status": "已冻结",
  "bank": "北京银行 ****4455",
  "joined": "2026-10-26"
 },
 {
  "id": "FW-009",
  "name": "吴斌",
  "gender": "男",
  "phone": "13100009900",
  "idNo": "4401**********3311",
  "city": "广州",
  "entityType": "自然人",
  "realNameStatus": "已认证",
  "piplConsentAt": "2026-08-09 13:40",
  "skills": [
   "客服",
   "包装"
  ],
  "cert": "无",
  "agreeId": "FA-009",
  "orderCount": 5,
  "acceptRate": 80,
  "rating": 4,
  "status": "可接单",
  "bank": "浦发银行 ****6621",
  "joined": "2026-08-09"
 },
 {
  "id": "FW-010",
  "name": "郑伟",
  "gender": "男",
  "phone": "13000001100",
  "idNo": "1301**********9988",
  "city": "石家庄",
  "entityType": "自然人",
  "realNameStatus": "已认证",
  "piplConsentAt": "2026-02-27 09:10",
  "skills": [
   "客服",
   "仓管"
  ],
  "cert": "健康证（有效至 2027-04）",
  "agreeId": "FA-010",
  "orderCount": 14,
  "acceptRate": 93,
  "rating": 4.4,
  "status": "可接单",
  "bank": "河北银行 ****8833",
  "joined": "2026-02-27"
 },
 {
  "id": "FW-011",
  "name": "孙悦",
  "gender": "女",
  "phone": "13900006677",
  "idNo": "1101**********3322",
  "city": "北京",
  "entityType": "自然人",
  "realNameStatus": "已认证",
  "piplConsentAt": "2026-10-28 10:00",
  "skills": [
   "内容审核"
  ],
  "cert": "无",
  "agreeId": "FA-011",
  "orderCount": 3,
  "acceptRate": 100,
  "rating": 4.6,
  "status": "履约中",
  "bank": "北京银行 ****7788",
  "joined": "2026-10-28"
 },
 {
  "id": "FW-012",
  "name": "何静",
  "gender": "女",
  "phone": "13800007788",
  "idNo": "1101**********6677",
  "city": "北京",
  "entityType": "自然人",
  "realNameStatus": "已认证",
  "piplConsentAt": "2026-10-30 09:20",
  "skills": [
   "内容审核"
  ],
  "cert": "无",
  "agreeId": "FA-012",
  "orderCount": 2,
  "acceptRate": 100,
  "rating": 4.4,
  "status": "履约中",
  "bank": "工商银行 ****9900",
  "joined": "2026-10-30"
 }
]

export const AGREES = [
 {
  "id": "FA-001",
  "worker": "FW-001",
  "agreeType": "劳务协议",
  "tplId": "TPL-FL-01",
  "tplVer": "v3.2",
  "start": "2026-01-01",
  "end": "2026-12-31",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-01-05 10:20",
  "taxWay": "劳务报酬（预扣预缴）",
  "renewFrom": ""
 },
 {
  "id": "FA-002",
  "worker": "FW-002",
  "agreeType": "劳务协议",
  "tplId": "TPL-FL-01",
  "tplVer": "v3.2",
  "start": "2026-03-01",
  "end": "2027-02-28",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-03-18 14:05",
  "taxWay": "劳务报酬（预扣预缴）",
  "renewFrom": ""
 },
 {
  "id": "FA-003",
  "worker": "FW-003",
  "agreeType": "劳务协议",
  "tplId": "TPL-FL-01",
  "tplVer": "v3.2",
  "start": "2026-02-01",
  "end": "2027-01-31",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-02-11 09:40",
  "taxWay": "劳务报酬（预扣预缴）",
  "renewFrom": ""
 },
 {
  "id": "FA-004",
  "worker": "FW-004",
  "agreeType": "劳务协议",
  "tplId": "TPL-FL-01",
  "tplVer": "v3.2",
  "start": "2026-05-01",
  "end": "2027-04-30",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-05-06 11:12",
  "taxWay": "劳务报酬（预扣预缴）",
  "renewFrom": ""
 },
 {
  "id": "FA-005",
  "worker": "FW-005",
  "agreeType": "个体户·委托代征",
  "tplId": "TPL-FL-02",
  "tplVer": "v1.0",
  "start": "2026-04-01",
  "end": "2026-11-25",
  "status": "已过期",
  "signWay": "电子签",
  "signPlatform": "法大大",
  "signedAt": "2026-04-02 15:30",
  "taxWay": "经营所得（核定征收）",
  "renewFrom": ""
 },
 {
  "id": "FA-006",
  "worker": "FW-006",
  "agreeType": "个体户·委托代征",
  "tplId": "TPL-FL-02",
  "tplVer": "v1.0",
  "start": "2025-11-01",
  "end": "2026-10-31",
  "status": "已过期",
  "signWay": "电子签",
  "signPlatform": "法大大",
  "signedAt": "2025-11-20 10:08",
  "taxWay": "经营所得（核定征收）",
  "renewFrom": ""
 },
 {
  "id": "FA-007",
  "worker": "FW-007",
  "agreeType": "劳务协议",
  "tplId": "TPL-FL-01",
  "tplVer": "v3.1",
  "start": "2026-06-01",
  "end": "2026-09-30",
  "status": "已过期",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-06-15 16:22",
  "taxWay": "劳务报酬（预扣预缴）",
  "renewFrom": ""
 },
 {
  "id": "FA-008",
  "worker": "FW-008",
  "agreeType": "劳务协议",
  "tplId": "TPL-FL-01",
  "tplVer": "v3.2",
  "start": "2026-11-01",
  "end": "2027-10-31",
  "status": "待签署",
  "signWay": "待电子签",
  "signPlatform": "e签宝",
  "signedAt": "",
  "taxWay": "劳务报酬（预扣预缴）",
  "renewFrom": ""
 },
 {
  "id": "FA-009",
  "worker": "FW-009",
  "agreeType": "劳务协议",
  "tplId": "TPL-FL-01",
  "tplVer": "v3.2",
  "start": "2026-08-01",
  "end": "2027-07-31",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-08-09 13:50",
  "taxWay": "劳务报酬（预扣预缴）",
  "renewFrom": ""
 },
 {
  "id": "FA-010",
  "worker": "FW-010",
  "agreeType": "劳务协议",
  "tplId": "TPL-FL-01",
  "tplVer": "v3.2",
  "start": "2026-02-01",
  "end": "2027-01-31",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-02-27 09:15",
  "taxWay": "劳务报酬（预扣预缴）",
  "renewFrom": ""
 },
 {
  "id": "FA-A001",
  "worker": "FW-001",
  "agreeType": "实名与电子签授权书",
  "tplId": "TPL-FL-03",
  "tplVer": "v2.1",
  "start": "2026-01-05",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-01-05 09:00",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-P001",
  "worker": "FW-001",
  "agreeType": "个人信息处理同意书",
  "tplId": "TPL-FL-04",
  "tplVer": "v2.0",
  "start": "2026-01-05",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-01-05 10:05",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-A002",
  "worker": "FW-002",
  "agreeType": "实名与电子签授权书",
  "tplId": "TPL-FL-03",
  "tplVer": "v2.1",
  "start": "2026-03-18",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-03-18 09:00",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-P002",
  "worker": "FW-002",
  "agreeType": "个人信息处理同意书",
  "tplId": "TPL-FL-04",
  "tplVer": "v2.0",
  "start": "2026-03-18",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-03-18 14:00",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-A003",
  "worker": "FW-003",
  "agreeType": "实名与电子签授权书",
  "tplId": "TPL-FL-03",
  "tplVer": "v2.1",
  "start": "2026-02-11",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-02-11 09:00",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-P003",
  "worker": "FW-003",
  "agreeType": "个人信息处理同意书",
  "tplId": "TPL-FL-04",
  "tplVer": "v2.0",
  "start": "2026-02-11",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-02-11 09:35",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-A004",
  "worker": "FW-004",
  "agreeType": "实名与电子签授权书",
  "tplId": "TPL-FL-03",
  "tplVer": "v2.1",
  "start": "2026-05-06",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-05-06 09:00",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-P004",
  "worker": "FW-004",
  "agreeType": "个人信息处理同意书",
  "tplId": "TPL-FL-04",
  "tplVer": "v2.0",
  "start": "2026-05-06",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-05-06 11:05",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-A005",
  "worker": "FW-005",
  "agreeType": "实名与电子签授权书",
  "tplId": "TPL-FL-03",
  "tplVer": "v2.1",
  "start": "2026-04-02",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-04-02 09:00",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-P005",
  "worker": "FW-005",
  "agreeType": "个人信息处理同意书",
  "tplId": "TPL-FL-04",
  "tplVer": "v2.0",
  "start": "2026-04-02",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-04-02 15:20",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-A006",
  "worker": "FW-006",
  "agreeType": "实名与电子签授权书",
  "tplId": "TPL-FL-03",
  "tplVer": "v2.1",
  "start": "2025-11-20",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2025-11-20 09:00",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-P006",
  "worker": "FW-006",
  "agreeType": "个人信息处理同意书",
  "tplId": "TPL-FL-04",
  "tplVer": "v2.0",
  "start": "2025-11-20",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2025-11-20 10:00",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-A007",
  "worker": "FW-007",
  "agreeType": "实名与电子签授权书",
  "tplId": "TPL-FL-03",
  "tplVer": "v2.1",
  "start": "2026-06-15",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-06-15 09:00",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-P007",
  "worker": "FW-007",
  "agreeType": "个人信息处理同意书",
  "tplId": "TPL-FL-04",
  "tplVer": "v2.0",
  "start": "2026-06-15",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-06-15 16:10",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-A008",
  "worker": "FW-008",
  "agreeType": "实名与电子签授权书",
  "tplId": "TPL-FL-03",
  "tplVer": "v2.1",
  "start": "2026-10-26",
  "end": "",
  "status": "待签署",
  "signWay": "待电子签",
  "signPlatform": "e签宝",
  "signedAt": "",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-P008",
  "worker": "FW-008",
  "agreeType": "个人信息处理同意书",
  "tplId": "TPL-FL-04",
  "tplVer": "v2.0",
  "start": "2026-10-26",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-10-26 09:00",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-A009",
  "worker": "FW-009",
  "agreeType": "实名与电子签授权书",
  "tplId": "TPL-FL-03",
  "tplVer": "v2.1",
  "start": "2026-08-09",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-08-09 09:00",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-P009",
  "worker": "FW-009",
  "agreeType": "个人信息处理同意书",
  "tplId": "TPL-FL-04",
  "tplVer": "v2.0",
  "start": "2026-08-09",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-08-09 13:40",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-A010",
  "worker": "FW-010",
  "agreeType": "实名与电子签授权书",
  "tplId": "TPL-FL-03",
  "tplVer": "v2.1",
  "start": "2026-02-27",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-02-27 09:00",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-P010",
  "worker": "FW-010",
  "agreeType": "个人信息处理同意书",
  "tplId": "TPL-FL-04",
  "tplVer": "v2.0",
  "start": "2026-02-27",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-02-27 09:10",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-A011",
  "worker": "FW-011",
  "agreeType": "实名与电子签授权书",
  "tplId": "TPL-FL-03",
  "tplVer": "v2.1",
  "start": "2026-10-28",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-10-28 09:00",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-P011",
  "worker": "FW-011",
  "agreeType": "个人信息处理同意书",
  "tplId": "TPL-FL-04",
  "tplVer": "v2.0",
  "start": "2026-10-28",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-10-28 10:00",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-A012",
  "worker": "FW-012",
  "agreeType": "实名与电子签授权书",
  "tplId": "TPL-FL-03",
  "tplVer": "v2.1",
  "start": "2026-10-30",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-10-30 09:00",
  "taxWay": "",
  "renewFrom": ""
 },
 {
  "id": "FA-P012",
  "worker": "FW-012",
  "agreeType": "个人信息处理同意书",
  "tplId": "TPL-FL-04",
  "tplVer": "v2.0",
  "start": "2026-10-30",
  "end": "",
  "status": "生效中",
  "signWay": "电子签",
  "signPlatform": "e签宝",
  "signedAt": "2026-10-30 09:20",
  "taxWay": "",
  "renewFrom": ""
 }
]

export const ORDERS = [
 {
  "id": "FLO-3001",
  "task": "FLT-1011",
  "worker": "FW-001",
  "way": "接单",
  "at": "2026-10-26 09:12",
  "reportShift": 16,
  "reportPiece": 0,
  "proof": "签到表 + 现场照片",
  "files": [
   {
    "name": "FLO-3001-签到表-李国栋.jpg",
    "size": 286
   },
   {
    "name": "FLO-3001-现场照片.png",
    "size": 512
   }
  ],
  "submitAt": "2026-11-07 18:00",
  "acceptStatus": "待验收",
  "verifyShift": 0,
  "verifyPiece": 0,
  "acceptAt": "",
  "rejectNote": "",
  "settleId": "",
  "confirmNo": ""
 },
 {
  "id": "FLO-3002",
  "task": "FLT-1015",
  "worker": "FW-003",
  "way": "指派",
  "at": "2026-10-25 14:20",
  "reportShift": 11,
  "reportPiece": 0,
  "proof": "签到表 + 现场照片",
  "files": [
   {
    "name": "FLO-3002-签到表.jpg",
    "size": 264
   },
   {
    "name": "FLO-3002-现场照片.png",
    "size": 478
   }
  ],
  "submitAt": "2026-11-07 17:40",
  "acceptStatus": "已通过",
  "verifyShift": 11,
  "verifyPiece": 0,
  "acceptAt": "2026-11-08 09:10",
  "rejectNote": "",
  "settleId": "FLS-5007",
  "confirmNo": "QR-2026-11-0004"
 },
 {
  "id": "FLO-3003",
  "task": "FLT-1012",
  "worker": "FW-002",
  "way": "接单",
  "at": "2026-10-20 10:05",
  "reportShift": 10,
  "reportPiece": 0,
  "proof": "签到表",
  "files": [
   {
    "name": "FLO-3003-签到表.jpg",
    "size": 232
   }
  ],
  "submitAt": "2026-10-31 18:10",
  "acceptStatus": "已通过",
  "verifyShift": 10,
  "verifyPiece": 0,
  "acceptAt": "2026-11-01 09:30",
  "rejectNote": "",
  "settleId": "FLS-5012",
  "confirmNo": "QR-2026-11-0001"
 },
 {
  "id": "FLO-3004",
  "task": "FLT-1013",
  "worker": "FW-005",
  "way": "接单",
  "at": "2026-10-22 16:40",
  "reportShift": 6,
  "reportPiece": 2600,
  "proof": "签到表 + 件量截图",
  "files": [
   {
    "name": "FLO-3004-签到表-刘洋.jpg",
    "size": 241
   },
   {
    "name": "FLO-3004-WMS出库2600件.png",
    "size": 340
   },
   {
    "name": "FLO-3004-班次确认单.pdf",
    "size": 118
   }
  ],
  "submitAt": "2026-11-07 18:20",
  "acceptStatus": "退回整改",
  "verifyShift": 0,
  "verifyPiece": 0,
  "acceptAt": "",
  "rejectNote": "3 人未按班次到岗，签到表缺页，需补齐后重报",
  "settleId": "",
  "confirmNo": ""
 },
 {
  "id": "FLO-3005",
  "task": "FLT-1021",
  "worker": "FW-006",
  "way": "接单",
  "at": "2026-10-15 08:30",
  "reportShift": 20,
  "reportPiece": 12000,
  "proof": "出库单 + 件量截图",
  "files": [
   {
    "name": "FLO-3005-出库单.pdf",
    "size": 205
   },
   {
    "name": "FLO-3005-件量截图.png",
    "size": 396
   }
  ],
  "submitAt": "2026-10-31 20:00",
  "acceptStatus": "已通过",
  "verifyShift": 20,
  "verifyPiece": 12000,
  "acceptAt": "2026-11-01 10:00",
  "rejectNote": "",
  "settleId": "FLS-5015",
  "confirmNo": "QR-2026-11-0002"
 },
 {
  "id": "FLO-3006",
  "task": "FLT-1021",
  "worker": "FW-007",
  "way": "指派",
  "at": "2026-10-16 09:00",
  "reportShift": 8,
  "reportPiece": 3600,
  "proof": "出库单",
  "files": [
   {
    "name": "FLO-3006-出库单.pdf",
    "size": 187
   }
  ],
  "submitAt": "2026-10-30 19:30",
  "acceptStatus": "已通过",
  "verifyShift": 8,
  "verifyPiece": 3600,
  "acceptAt": "2026-10-31 11:20",
  "rejectNote": "",
  "settleId": "FLS-5016",
  "confirmNo": "QR-2026-11-0003"
 },
 {
  "id": "FLO-3007",
  "task": "FLT-1023",
  "worker": "FW-008",
  "way": "接单",
  "at": "2026-10-25 09:15",
  "reportShift": 0,
  "reportPiece": 2800,
  "proof": "成品入库单",
  "files": [],
  "submitAt": "2026-11-06 17:00",
  "acceptStatus": "已通过",
  "verifyShift": 0,
  "verifyPiece": 2800,
  "acceptAt": "2026-11-07 10:30",
  "rejectNote": "",
  "settleId": "FLS-5009",
  "confirmNo": "QR-2026-11-0005"
 },
 {
  "id": "FLO-3008",
  "task": "FLT-1016",
  "worker": "FW-010",
  "way": "接单",
  "at": "2026-10-27 10:30",
  "reportShift": 0,
  "reportPiece": 0,
  "proof": "",
  "submitAt": "",
  "acceptStatus": "待报验",
  "verifyShift": 0,
  "verifyPiece": 0,
  "acceptAt": "",
  "rejectNote": "",
  "settleId": "",
  "confirmNo": ""
 },
 {
  "id": "FLO-3009",
  "task": "FLT-1013",
  "worker": "FW-004",
  "way": "接单",
  "at": "2026-10-23 09:20",
  "reportShift": 6,
  "reportPiece": 5200,
  "proof": "签到表 6 人班 + 通话量后台截图",
  "files": [
   {
    "name": "FLO-3009-签到表.jpg",
    "size": 302
   },
   {
    "name": "FLO-3009-通话量后台.png",
    "size": 421
   },
   {
    "name": "FLO-3009-班次排班表.pdf",
    "size": 96
   }
  ],
  "submitAt": "2026-11-07 18:30",
  "acceptStatus": "已通过",
  "verifyShift": 6,
  "verifyPiece": 5200,
  "acceptAt": "2026-11-08 09:10",
  "rejectNote": "",
  "settleId": "FLS-5004",
  "confirmNo": "QR-2026-11-0006"
 },
 {
  "id": "FLO-3010",
  "task": "FLT-1022",
  "worker": "FW-006",
  "way": "指派",
  "at": "2026-10-24 14:00",
  "reportShift": 20,
  "reportPiece": 21000,
  "proof": "出库流水 WMS-2026-11-07",
  "files": [
   {
    "name": "WMS-2026-11-07-出库流水.pdf",
    "size": 386
   }
  ],
  "submitAt": "2026-11-07 20:10",
  "acceptStatus": "已通过",
  "verifyShift": 20,
  "verifyPiece": 21000,
  "acceptAt": "2026-11-08 10:00",
  "rejectNote": "",
  "settleId": "",
  "confirmNo": "QR-2026-11-0007"
 },
 {
  "id": "FLO-3011",
  "task": "FLT-1011",
  "worker": "FW-005",
  "way": "接单",
  "at": "2026-10-28 11:00",
  "reportShift": 6,
  "reportPiece": 2600,
  "proof": "签到表 + 件量截图",
  "files": [
   {
    "name": "FLO-3011-签到表.jpg",
    "size": 258
   },
   {
    "name": "FLO-3011-件量截图.png",
    "size": 364
   }
  ],
  "submitAt": "2026-11-07 19:00",
  "acceptStatus": "待验收",
  "verifyShift": 0,
  "verifyPiece": 0,
  "acceptAt": "",
  "rejectNote": "",
  "settleId": "",
  "confirmNo": ""
 }
]

export const DETAILS = [
 {
  "id": "FLS-5004",
  "billId": "FLPS-2026-11-001",
  "project": "FLP-101",
  "site": "FLS-1011",
  "task": "FLT-1013",
  "worker": "FW-004",
  "period": "2026-11",
  "periodText": "2026-11-01 ~ 2026-11-07",
  "taxWay": "劳务报酬（预扣预缴）",
  "status": "已并入账单",
  "created": "2026-11-08 09:30",
  "creator": "李静",
  "lines": [
   {
    "name": "班次（保底）",
    "qty": 6,
    "unit": "班",
    "price": 300,
    "amount": 1800
   },
   {
    "name": "件量（计件）",
    "qty": 5200,
    "unit": "件",
    "price": 2.5,
    "amount": 13000
   }
  ],
  "basis": [
   {
    "order": "FLO-3009",
    "qty": "6 班 + 5,200 件",
    "at": "2026-11-08 09:10",
    "proof": "签到表 + 通话量截图"
   }
  ],
  "gross": 14800,
  "deduct": 0,
  "tax": 2368,
  "net": 12432
 },
 {
  "id": "FLS-5005",
  "billId": "FLPS-2026-11-001",
  "project": "FLP-101",
  "site": "FLS-1011",
  "task": "FLT-1011",
  "worker": "FW-001",
  "period": "2026-11",
  "periodText": "2026-11-01 ~ 2026-11-07",
  "taxWay": "劳务报酬（预扣预缴）",
  "status": "已并入账单",
  "created": "2026-11-08 09:32",
  "creator": "李静",
  "lines": [
   {
    "name": "验收班次结算",
    "qty": 16,
    "unit": "班",
    "price": 480,
    "amount": 7680
   }
  ],
  "basis": [
   {
    "order": "FLO-2971",
    "qty": "16 班",
    "at": "2026-11-08 09:05",
    "proof": "签到表 + 现场照片"
   }
  ],
  "gross": 7680,
  "deduct": 0,
  "tax": 1228.8,
  "net": 6451.2
 },
 {
  "id": "FLS-5006",
  "billId": "",
  "project": "FLP-101",
  "site": "FLS-1011",
  "task": "FLT-1011",
  "worker": "FW-002",
  "period": "2026-11",
  "periodText": "2026-11-01 ~ 2026-11-07",
  "taxWay": "劳务报酬（预扣预缴）",
  "status": "待结算",
  "created": "2026-11-08 09:34",
  "creator": "李静",
  "lines": [
   {
    "name": "验收班次结算",
    "qty": 12,
    "unit": "班",
    "price": 480,
    "amount": 5760
   }
  ],
  "basis": [
   {
    "order": "FLO-2972",
    "qty": "12 班",
    "at": "2026-11-08 09:06",
    "proof": "签到表"
   }
  ],
  "gross": 5760,
  "deduct": 0,
  "tax": 921.6,
  "net": 4838.4
 },
 {
  "id": "FLS-5007",
  "billId": "",
  "project": "FLP-101",
  "site": "FLS-1012",
  "task": "FLT-1015",
  "worker": "FW-003",
  "period": "2026-11",
  "periodText": "2026-11-01 ~ 2026-11-07",
  "taxWay": "劳务报酬（预扣预缴）",
  "status": "待结算",
  "created": "2026-11-08 09:36",
  "creator": "王强",
  "lines": [
   {
    "name": "验收班次结算",
    "qty": 11,
    "unit": "班",
    "price": 450,
    "amount": 4950
   }
  ],
  "basis": [
   {
    "order": "FLO-3002",
    "qty": "11 班",
    "at": "2026-11-08 09:10",
    "proof": "签到表 + 现场照片"
   }
  ],
  "gross": 4950,
  "deduct": 0,
  "tax": 792,
  "net": 4158
 },
 {
  "id": "FLS-5008",
  "billId": "",
  "project": "FLP-101",
  "site": "FLS-1011",
  "task": "FLT-1013",
  "worker": "FW-005",
  "period": "2026-11",
  "periodText": "2026-11-01 ~ 2026-11-07",
  "taxWay": "经营所得（核定征收）",
  "status": "待结算",
  "created": "2026-11-08 10:10",
  "creator": "李静",
  "lines": [
   {
    "name": "班次（保底）",
    "qty": 6,
    "unit": "班",
    "price": 300,
    "amount": 1800
   },
   {
    "name": "件量（计件）",
    "qty": 2600,
    "unit": "件",
    "price": 2.5,
    "amount": 6500
   }
  ],
  "basis": [
   {
    "order": "FLO-3011",
    "qty": "6 班 + 2,600 件",
    "at": "2026-11-08 10:05",
    "proof": "签到表 + 件量截图"
   }
  ],
  "gross": 8300,
  "deduct": 0,
  "tax": 124.5,
  "net": 8175.5
 },
 {
  "id": "FLS-5009",
  "billId": "",
  "project": "FLP-102",
  "site": "FLS-1021",
  "task": "FLT-1023",
  "worker": "FW-008",
  "period": "2026-11",
  "periodText": "2026-10-25 ~ 2026-11-15",
  "taxWay": "劳务报酬（预扣预缴）",
  "status": "待结算",
  "created": "2026-11-07 10:40",
  "creator": "王强",
  "lines": [
   {
    "name": "验收件量结算",
    "qty": 2800,
    "unit": "件",
    "price": 0.8,
    "amount": 2240
   }
  ],
  "basis": [
   {
    "order": "FLO-3007",
    "qty": "2,800 件",
    "at": "2026-11-07 10:30",
    "proof": "成品入库单"
   }
  ],
  "gross": 2240,
  "deduct": 0,
  "tax": 288,
  "net": 1952
 },
 {
  "id": "FLS-5018",
  "billId": "",
  "project": "FLP-102",
  "site": "FLS-1021",
  "task": "FLT-1021",
  "worker": "FW-008",
  "period": "2026-10",
  "periodText": "2026-10-20 ~ 2026-10-31",
  "taxWay": "劳务报酬（预扣预缴）",
  "status": "待结算",
  "created": "2026-10-31 10:20",
  "creator": "王强",
  "lines": [
   {
    "name": "验收件量结算",
    "qty": 1500,
    "unit": "件",
    "price": 1.2,
    "amount": 1800
   }
  ],
  "basis": [
   {
    "order": "FLO-3008",
    "qty": "1,500 件",
    "at": "2026-10-31 10:10",
    "proof": "出库单"
   }
  ],
  "gross": 1800,
  "deduct": 0,
  "tax": 200,
  "net": 1600
 },
 {
  "id": "FLS-5011",
  "billId": "FLPS-2026-10-001",
  "project": "FLP-101",
  "site": "FLS-1011",
  "task": "FLT-1012",
  "worker": "FW-001",
  "period": "2026-10",
  "periodText": "2026-10-20 ~ 2026-10-31",
  "taxWay": "劳务报酬（预扣预缴）",
  "status": "已并入账单",
  "created": "2026-10-31 10:10",
  "creator": "李静",
  "lines": [
   {
    "name": "验收班次结算",
    "qty": 10,
    "unit": "班",
    "price": 480,
    "amount": 4800
   }
  ],
  "basis": [
   {
    "order": "FLO-2901",
    "qty": "10 班",
    "at": "2026-10-31 09:40",
    "proof": "签到表"
   }
  ],
  "gross": 4800,
  "deduct": 0,
  "tax": 768,
  "net": 4032
 },
 {
  "id": "FLS-5012",
  "billId": "FLPS-2026-10-001",
  "project": "FLP-101",
  "site": "FLS-1011",
  "task": "FLT-1012",
  "worker": "FW-002",
  "period": "2026-10",
  "periodText": "2026-10-20 ~ 2026-10-31",
  "taxWay": "劳务报酬（预扣预缴）",
  "status": "已并入账单",
  "created": "2026-10-31 10:12",
  "creator": "李静",
  "lines": [
   {
    "name": "验收班次结算",
    "qty": 10,
    "unit": "班",
    "price": 480,
    "amount": 4800
   }
  ],
  "basis": [
   {
    "order": "FLO-3003",
    "qty": "10 班",
    "at": "2026-11-01 09:30",
    "proof": "签到表"
   }
  ],
  "gross": 4800,
  "deduct": 0,
  "tax": 768,
  "net": 4032
 },
 {
  "id": "FLS-5013",
  "billId": "FLPS-2026-10-001",
  "project": "FLP-101",
  "site": "FLS-1011",
  "task": "FLT-1012",
  "worker": "FW-003",
  "period": "2026-10",
  "periodText": "2026-10-20 ~ 2026-10-31",
  "taxWay": "劳务报酬（预扣预缴）",
  "status": "已并入账单",
  "created": "2026-10-31 10:14",
  "creator": "李静",
  "lines": [
   {
    "name": "验收班次结算",
    "qty": 8,
    "unit": "班",
    "price": 480,
    "amount": 3840
   }
  ],
  "basis": [
   {
    "order": "FLO-2903",
    "qty": "8 班",
    "at": "2026-10-31 09:50",
    "proof": "签到表"
   }
  ],
  "gross": 3840,
  "deduct": 0,
  "tax": 608,
  "net": 3232
 },
 {
  "id": "FLS-5014",
  "billId": "FLPS-2026-10-001",
  "project": "FLP-101",
  "site": "FLS-1011",
  "task": "FLT-1012",
  "worker": "FW-004",
  "period": "2026-10",
  "periodText": "2026-10-20 ~ 2026-10-31",
  "taxWay": "劳务报酬（预扣预缴）",
  "status": "已并入账单",
  "created": "2026-10-31 10:16",
  "creator": "李静",
  "lines": [
   {
    "name": "验收班次结算",
    "qty": 6,
    "unit": "班",
    "price": 480,
    "amount": 2880
   }
  ],
  "basis": [
   {
    "order": "FLO-2904",
    "qty": "6 班",
    "at": "2026-10-31 09:55",
    "proof": "签到表"
   }
  ],
  "gross": 2880,
  "deduct": 0,
  "tax": 416,
  "net": 2464
 },
 {
  "id": "FLS-5015",
  "billId": "FLPS-2026-10-002",
  "project": "FLP-102",
  "site": "FLS-1021",
  "task": "FLT-1021",
  "worker": "FW-006",
  "period": "2026-10",
  "periodText": "2026-10-20 ~ 2026-10-31",
  "taxWay": "经营所得（核定征收）",
  "status": "已并入账单",
  "created": "2026-10-31 11:10",
  "creator": "王强",
  "lines": [
   {
    "name": "验收件量结算",
    "qty": 12000,
    "unit": "件",
    "price": 1.2,
    "amount": 14400
   }
  ],
  "basis": [
   {
    "order": "FLO-3005",
    "qty": "12,000 件",
    "at": "2026-11-01 10:00",
    "proof": "出库单 + 件量截图"
   }
  ],
  "gross": 14400,
  "deduct": 0,
  "tax": 216,
  "net": 14184
 },
 {
  "id": "FLS-5016",
  "billId": "FLPS-2026-10-002",
  "project": "FLP-102",
  "site": "FLS-1021",
  "task": "FLT-1021",
  "worker": "FW-007",
  "period": "2026-10",
  "periodText": "2026-10-20 ~ 2026-10-31",
  "taxWay": "劳务报酬（预扣预缴）",
  "status": "已并入账单",
  "created": "2026-10-31 11:12",
  "creator": "王强",
  "lines": [
   {
    "name": "验收件量结算",
    "qty": 3600,
    "unit": "件",
    "price": 1.2,
    "amount": 4320
   }
  ],
  "basis": [
   {
    "order": "FLO-3006",
    "qty": "3,600 件",
    "at": "2026-10-31 11:20",
    "proof": "出库单"
   }
  ],
  "gross": 4320,
  "deduct": 0,
  "tax": 691.2,
  "net": 3628.8
 },
 {
  "id": "FLS-5017",
  "billId": "FLPS-2026-10-002",
  "project": "FLP-102",
  "site": "FLS-1021",
  "task": "FLT-1021",
  "worker": "FW-009",
  "period": "2026-10",
  "periodText": "2026-10-20 ~ 2026-10-31",
  "taxWay": "劳务报酬（预扣预缴）",
  "status": "已并入账单",
  "created": "2026-10-31 11:14",
  "creator": "王强",
  "lines": [
   {
    "name": "验收件量结算",
    "qty": 6000,
    "unit": "件",
    "price": 1.2,
    "amount": 7200
   }
  ],
  "basis": [
   {
    "order": "FLO-2907",
    "qty": "6,000 件",
    "at": "2026-10-31 10:30",
    "proof": "出库单"
   }
  ],
  "gross": 7200,
  "deduct": 0,
  "tax": 1152,
  "net": 6048
 },
 {
  "id": "FLS-5018",
  "billId": "FLPS-2026-10-002",
  "project": "FLP-102",
  "site": "FLS-1021",
  "task": "FLT-1021",
  "worker": "FW-010",
  "period": "2026-10",
  "periodText": "2026-10-20 ~ 2026-10-31",
  "taxWay": "劳务报酬（预扣预缴）",
  "status": "已并入账单",
  "created": "2026-10-31 11:16",
  "creator": "王强",
  "lines": [
   {
    "name": "验收件量结算",
    "qty": 4000,
    "unit": "件",
    "price": 1.2,
    "amount": 4800
   }
  ],
  "basis": [
   {
    "order": "FLO-2908",
    "qty": "4,000 件",
    "at": "2026-10-31 10:35",
    "proof": "出库单"
   }
  ],
  "gross": 4800,
  "deduct": 0,
  "tax": 768,
  "net": 4032
 },
 {
  "id": "FLS-5019",
  "billId": "FLPS-2026-10-002",
  "project": "FLP-102",
  "site": "FLS-1021",
  "task": "FLT-1021",
  "worker": "FW-008",
  "period": "2026-10",
  "periodText": "2026-10-20 ~ 2026-10-31",
  "taxWay": "劳务报酬（预扣预缴）",
  "status": "已并入账单",
  "created": "2026-10-31 11:18",
  "creator": "王强",
  "lines": [
   {
    "name": "验收件量结算",
    "qty": 2000,
    "unit": "件",
    "price": 1.2,
    "amount": 2400
   }
  ],
  "basis": [
   {
    "order": "FLO-2909",
    "qty": "2,000 件",
    "at": "2026-10-31 10:40",
    "proof": "出库单"
   }
  ],
  "gross": 2400,
  "deduct": 0,
  "tax": 320,
  "net": 2080
 },
 {
  "id": "FLS-5020",
  "billId": "",
  "project": "FLP-103",
  "site": "FLS-1031",
  "task": "FLT-1031",
  "worker": "FW-011",
  "period": "2026-11",
  "periodText": "2026-11-01 ~ 2026-11-15",
  "taxWay": "劳务报酬（预扣预缴）",
  "status": "待结算",
  "created": "2026-11-16 10:20",
  "creator": "赵敏",
  "lines": [
   {
    "name": "验收班次结算",
    "qty": 14,
    "unit": "班",
    "price": 600,
    "amount": 8400
   }
  ],
  "basis": [
   {
    "order": "FLO-3101",
    "qty": "14 班",
    "at": "2026-11-16 10:10",
    "proof": "签到表"
   }
  ],
  "gross": 8400,
  "deduct": 0,
  "tax": 1344,
  "net": 7056
 },
 {
  "id": "FLS-5021",
  "billId": "",
  "project": "FLP-103",
  "site": "FLS-1031",
  "task": "FLT-1031",
  "worker": "FW-012",
  "period": "2026-11",
  "periodText": "2026-11-01 ~ 2026-11-15",
  "taxWay": "劳务报酬（预扣预缴）",
  "status": "待结算",
  "created": "2026-11-16 10:24",
  "creator": "赵敏",
  "lines": [
   {
    "name": "验收班次结算",
    "qty": 12,
    "unit": "班",
    "price": 600,
    "amount": 7200
   }
  ],
  "basis": [
   {
    "order": "FLO-3102",
    "qty": "12 班",
    "at": "2026-11-16 10:12",
    "proof": "签到表"
   }
  ],
  "gross": 7200,
  "deduct": 0,
  "tax": 1152,
  "net": 6048
 }
]

export const BILLS = [
 {
  "id": "FLPS-2026-10-001",
  "project": "FLP-101",
  "planId": "P009",
  "period": "2026-10",
  "periodStart": "2026-10-20",
  "periodEnd": "2026-10-31",
  "customerId": "C001",
  "customer": "华宇电子股份有限公司",
  "contract": "HT-2026-0026",
  "owner": "李静",
  "planMode": "比例",
  "feeText": "8% × 人员报酬 16,320",
  "taxRate": 6,
  "labor": 16320,
  "serviceFee": 1306,
  "total": 17626,
  "costTotal": 16320,
  "taxSum": 2560,
  "headcount": 4,
  "detailCount": 4,
  "orderCount": 4,
  "status": "已推送",
  "settle": "已开票",
  "settleAt": "2026-11-05 10:12",
  "invoiceNo": "INV-2026-11-0007",
  "settleNo": "FLPS-2026-10-001",
  "pushedAt": "2026-10-31 15:20",
  "created": "2026-10-31 11:10",
  "creator": "李静",
  "confirmer": "周敏",
  "confirmedAt": "2026-10-31 14:02",
  "voidReason": ""
 },
 {
  "id": "FLPS-2026-10-002",
  "project": "FLP-102",
  "planId": "P010",
  "period": "2026-10",
  "periodStart": "2026-10-20",
  "periodEnd": "2026-10-31",
  "customerId": "C003",
  "customer": "优联供应链服务有限公司",
  "contract": "HT-2026-0033",
  "owner": "王强",
  "planMode": "单价",
  "feeText": "120 元/人月 × 5 人",
  "taxRate": 6,
  "labor": 33120,
  "serviceFee": 600,
  "total": 33720,
  "costTotal": 33120,
  "taxSum": 3147.2,
  "headcount": 5,
  "detailCount": 5,
  "orderCount": 5,
  "status": "已推送",
  "settle": "待开票",
  "settleAt": "",
  "invoiceNo": "",
  "settleNo": "FLPS-2026-10-002",
  "pushedAt": "2026-10-31 16:05",
  "created": "2026-10-31 11:30",
  "creator": "王强",
  "confirmer": "周敏",
  "confirmedAt": "2026-10-31 15:40",
  "voidReason": ""
 },
 {
  "id": "FLPS-2026-11-001",
  "project": "FLP-101",
  "planId": "P009",
  "period": "2026-11",
  "periodStart": "2026-11-01",
  "periodEnd": "2026-11-07",
  "customerId": "C001",
  "customer": "华宇电子股份有限公司",
  "contract": "HT-2026-0026",
  "owner": "李静",
  "planMode": "比例",
  "feeText": "8% × 人员报酬 22,480",
  "taxRate": 6,
  "labor": 22480,
  "serviceFee": 857,
  "total": 23337,
  "costTotal": 22480,
  "taxSum": 3596.8,
  "headcount": 2,
  "detailCount": 2,
  "orderCount": 2,
  "status": "待确认",
  "settle": "",
  "settleAt": "",
  "invoiceNo": "",
  "settleNo": "",
  "pushedAt": "",
  "created": "2026-11-08 09:40",
  "creator": "李静",
  "confirmer": "",
  "confirmedAt": "",
  "voidReason": ""
 },
 {
  "id": "FLPS-2026-11-002",
  "project": "FLP-101",
  "planId": "P009",
  "period": "2026-11",
  "periodStart": "2026-11-01",
  "periodEnd": "2026-11-07",
  "customerId": "C001",
  "customer": "华宇电子股份有限公司",
  "contract": "HT-2026-0026",
  "owner": "李静",
  "planMode": "比例",
  "feeText": "8% × 人员报酬 10,710",
  "taxRate": 6,
  "labor": 10710,
  "serviceFee": 857,
  "total": 11567,
  "costTotal": 10710,
  "taxSum": 792,
  "headcount": 2,
  "detailCount": 2,
  "orderCount": 2,
  "status": "已作废",
  "settle": "",
  "settleAt": "",
  "invoiceNo": "",
  "settleNo": "",
  "pushedAt": "",
  "created": "2026-11-08 10:12",
  "creator": "李静",
  "confirmer": "",
  "confirmedAt": "",
  "voidReason": "同项目同账期只允许一张账单，明细已回到待结算并入 11-001；本单占号不复用"
 }
]

export const BILL_META = [
 {
  "id": "FLPS-2026-10-001",
  "project": "FLP-101",
  "period": "2026-10",
  "status": "已推送",
  "fee": 1306,
  "settle": "已开票",
  "invoiceNo": "INV-2026-11-0007",
  "settleAt": "2026-11-05 10:12",
  "pushedAt": "2026-10-31 15:20",
  "created": "2026-10-31 11:10",
  "creator": "李静",
  "confirmer": "周敏",
  "confirmedAt": "2026-10-31 14:02"
 },
 {
  "id": "FLPS-2026-10-002",
  "project": "FLP-102",
  "period": "2026-10",
  "status": "已推送",
  "fee": 600,
  "settle": "待开票",
  "invoiceNo": "",
  "settleAt": "",
  "pushedAt": "2026-10-31 16:05",
  "created": "2026-10-31 11:30",
  "creator": "王强",
  "confirmer": "周敏",
  "confirmedAt": "2026-10-31 15:40"
 },
 {
  "id": "FLPS-2026-11-001",
  "project": "FLP-101",
  "period": "2026-11",
  "status": "待确认",
  "fee": 857,
  "settle": "",
  "invoiceNo": "",
  "settleAt": "",
  "pushedAt": "",
  "created": "2026-11-08 09:40",
  "creator": "李静",
  "confirmer": "",
  "confirmedAt": ""
 },
 {
  "id": "FLPS-2026-11-002",
  "project": "FLP-101",
  "period": "2026-11",
  "status": "已作废",
  "settle": "",
  "invoiceNo": "",
  "settleAt": "",
  "pushedAt": "",
  "created": "2026-11-08 10:12",
  "creator": "李静",
  "confirmer": "",
  "confirmedAt": "",
  "snap": {
   "labor": 10710,
   "serviceFee": 857,
   "total": 11567,
   "taxSum": 792,
   "headcount": 2,
   "detailCount": 2,
   "periodStart": "2026-11-01",
   "periodEnd": "2026-11-07"
  },
  "voidReason": "同项目同账期只允许一张账单，明细已回到待结算并入 11-001；本单占号不复用"
 }
]

export const CUSTOMERS = [
 {
  "id": "C001",
  "name": "华宇电子股份有限公司",
  "city": "苏州"
 },
 {
  "id": "C002",
  "name": "星辰文化传媒有限公司",
  "city": "北京"
 },
 {
  "id": "C003",
  "name": "优联供应链服务有限公司",
  "city": "广州"
 },
 {
  "id": "C004",
  "name": "明德医疗器械有限公司",
  "city": "南京"
 },
 {
  "id": "C005",
  "name": "智谷软件技术有限公司",
  "city": "杭州"
 }
]

export const CONTRACTS = [
 {
  "no": "HT-2026-0026",
  "customerId": "C001",
  "customer": "华宇电子股份有限公司",
  "business": "灵活用工",
  "amount": 1860000,
  "settle": "月结 30 天",
  "start": "2026-01-01",
  "end": "2026-12-31",
  "owner": "李静",
  "status": "履约中"
 },
 {
  "no": "HT-2026-0033",
  "customerId": "C003",
  "customer": "优联供应链服务有限公司",
  "business": "灵活用工",
  "amount": 1240000,
  "settle": "月结 30 天",
  "start": "2026-09-01",
  "end": "2027-08-31",
  "owner": "王强",
  "status": "履约中"
 },
 {
  "no": "HT-2026-0038",
  "customerId": "C002",
  "customer": "星辰文化传媒有限公司",
  "business": "灵活用工",
  "amount": 620000,
  "settle": "月结 15 天",
  "start": "2026-10-01",
  "end": "2027-09-30",
  "owner": "赵敏",
  "status": "履约中"
 }
]

export const FPLANS = [
 {
  "id": "P009",
  "name": "华宇电子-灵工标准方案（客服/包装）",
  "contractNo": "HT-2026-0026",
  "customerId": "C001",
  "customer": "华宇电子股份有限公司",
  "bizType": "灵活用工",
  "owner": "李静",
  "priceMode": "比例",
  "unitPrice": 0,
  "priceUnit": "元/人月",
  "ratio": 8,
  "baseType": "代收代付金额",
  "packagePrice": 0,
  "cycle": "每月",
  "taxRate": 6,
  "settleCycle": "月结 30 天",
  "status": "启用",
  "bills": 2,
  "posts": [
   "客服",
   "包装"
  ],
  "cities": [
   {
    "city": "苏州",
    "shift": 480,
    "piece": 1.2,
    "unit": "件"
   },
   {
    "city": "上海",
    "shift": 520,
    "piece": 1.35,
    "unit": "件"
   },
   {
    "city": "石家庄",
    "shift": 420,
    "piece": 1,
    "unit": "件"
   }
  ]
 },
 {
  "id": "P010",
  "name": "优联供应链-仓储分拣灵工方案",
  "contractNo": "HT-2026-0033",
  "customerId": "C003",
  "customer": "优联供应链服务有限公司",
  "bizType": "灵活用工",
  "owner": "王强",
  "priceMode": "单价",
  "unitPrice": 120,
  "priceUnit": "元/人月",
  "ratio": 0,
  "baseType": "代收代付金额",
  "packagePrice": 0,
  "cycle": "每月",
  "taxRate": 6,
  "settleCycle": "月结 30 天",
  "status": "启用",
  "bills": 1,
  "posts": [
   "分拣",
   "理货",
   "包装"
  ],
  "cities": [
   {
    "city": "广州",
    "shift": 0,
    "piece": 1.2,
    "unit": "件"
   },
   {
    "city": "深圳",
    "shift": 0,
    "piece": 1.35,
    "unit": "件"
   }
  ]
 },
 {
  "id": "P011",
  "name": "星辰文化-内容审核众包方案",
  "contractNo": "HT-2026-0038",
  "customerId": "C002",
  "customer": "星辰文化传媒有限公司",
  "bizType": "灵活用工",
  "owner": "赵敏",
  "priceMode": "综合报价",
  "unitPrice": 0,
  "priceUnit": "元/人月",
  "ratio": 0,
  "baseType": "代收代付金额",
  "packagePrice": 96000,
  "cycle": "每月",
  "taxRate": 6,
  "settleCycle": "月结 15 天",
  "status": "启用",
  "bills": 0,
  "posts": [
   "内容审核"
  ],
  "cities": [
   {
    "city": "北京",
    "shift": 600,
    "piece": 0,
    "unit": "件"
   }
  ]
 }
]

export const TPLS = [
 {
  "id": "TPL-FL-01",
  "name": "灵活用工劳务协议",
  "agreeType": "劳务协议",
  "ver": "v3.2",
  "status": "启用",
  "updatedAt": "2026-09-12",
  "uses": 128
 },
 {
  "id": "TPL-FL-02",
  "name": "个体工商户委托代征协议",
  "agreeType": "个体户·委托代征",
  "ver": "v1.0",
  "status": "启用",
  "updatedAt": "2026-08-20",
  "uses": 32
 },
 {
  "id": "TPL-FL-03",
  "name": "实名认证与电子签授权书",
  "agreeType": "实名与电子签授权书",
  "ver": "v2.1",
  "status": "启用",
  "updatedAt": "2026-06-18",
  "uses": 210
 },
 {
  "id": "TPL-FL-04",
  "name": "个人信息处理告知同意书",
  "agreeType": "个人信息处理同意书",
  "ver": "v2.0",
  "status": "启用",
  "updatedAt": "2026-07-05",
  "uses": 210
 }
]

export const POST_REQ = {
 "客服": {
  "skills": [
   "客服"
  ],
  "cert": ""
 },
 "分拣": {
  "skills": [
   "分拣"
  ],
  "cert": "健康证"
 },
 "包装": {
  "skills": [
   "包装"
  ],
  "cert": "健康证"
 },
 "促销": {
  "skills": [
   "促销"
  ],
  "cert": "健康证"
 },
 "内容审核": {
  "skills": [
   "内容审核"
  ],
  "cert": ""
 }
}

