# 模块开发规范（内部）

## 目标
用 Vue 3 组件复刻 `资料/一体化原型成品版/模块原型/<模块>.html` 的业务页面与交互。
视觉、文案、字段、状态必须贴近原型；去掉一切解释性/设计说明文字，保留操作提示与状态提醒。

## 目录约定
```
src/views/<module>/index.vue          # 路由入口，按 route.params.page 切换页面组件
src/views/<module>/pages/<Page>.vue   # 每个菜单叶子页面一个组件
src/stores/<module>.js                # 该模块的 Pinia store（自动持久化到 localStorage）
src/data/<module>.js                  # 可选：只读字典/常量
```
- `index.vue` 通过 `useRoute().params.page` 选择页面；菜单键即中文标题（见 `src/data/pages.json`）。
- 不要修改 `src/data/menu.json`、`src/data/pages.json`、`src/router/index.js`、`src/layouts/*`、`src/styles/*`、`package.json`。
  如确需新增全局样式，写到组件 `<style scoped>` 或 `src/styles/overrides.css`（该文件仅允许追加，写入前先读）。
- store 会自动持久化，无需自己写 localStorage。

## 共享资产
- 员工与用工主体：`usePeopleStore`（`src/stores/people.js`）——employees、onboarding、changes、departments、plans。
- 组件：
  - `@/components/ui/PageHead.vue`：页面标题 + 右侧操作区（slot）
  - `@/components/ui/UiTag.vue`：状态标签，自动按文案配色；`type="primary|success|warning|error"` 可强制
  - `@/components/ui/UiPager.vue`：分页，`v-model:page` `v-model:size` `:total`
  - `@/components/ui/UiModal.vue`：弹窗，`v-model` `title` `size(lg|xl)`，footer 用 `<template #footer>`
  - `@/utils/toast.js`：`toastOk / toastErr / toastWarn / toastInfo`
- 复杂控件（日期选择、级联、穿梭框、上传等）可用 Element Plus（已全局注册）。

## 视觉类名（来自原型设计系统，已在全局 CSS 中）
- 页头：`pv-page-head`、`pv-page-head__title`、`pv-page-head__act`（优先用 PageHead 组件）
- 卡片：`ui-card` > `ui-card__body`
- 筛选：`pv-toolbar` > `pv-filters` > `pv-filter` + `pv-filter__label` + `pv-filter__ctrl`（输入用 `ui-input`，下拉用 `ui-select`）
- 表格：`pv-table-wrap` > `table.ui-table.ui-table--wide`；单元格双行用 `pv-cell` > `pv-cell__main` / `pv-cell__sub`；数字加 `pv-num`；强调加 `pv-strong`；操作列 `pv-ops`
- 按钮：`ui-btn` + `ui-btn--primary|default|link|danger|soft|sm`
- 标签：`ui-tag` + `ui-tag--primary|success|warning|error|outline`
- 提示条：`ui-alert` + `ui-alert--info|success|warning|error` > `ui-alert__icon`
- 分页：用 `UiPager`
- 详情页：`pv-detail-back`、`pv-detail-head`、`pv-detail-name`、`pv-detail-sub`、`pv-detail-tabs`（内含 `ui-tabs` / `ui-tabs__tab` + `aria-selected`）
- 字段描述：`ui-desc` > `ui-desc__item` > `ui-desc__label` / `ui-desc__value`；`pv-kv pv-kv--4` 可 4 列
- 表单：`pv-form-grid`（两列）+ `ui-field` > `ui-field__label`（必填加 `ui-field__label--required`）+ `ui-input|ui-select|ui-textarea`
- 页内页签：`page-tabs` > `page-tab` + `is-on`
- 空态：`pv-empty-cell`
- 统计卡：`ui-stat` > `ui-stat__title` / `ui-stat__value`

## 数据与文案规则（重要）
- 系统中不得出现张太亮、王亮、康伟民及真实手机号——他们只用于登录。测试数据沿用虚构人名。
- 不写任何「本页面说明」「真实产品中…」「低保真」「原型」等解释性文字。
- 保留：操作结果提示、状态提醒、字段含义、业务约束（如「提交后进入审批」）。
- 金额用 `toLocaleString('zh-CN')`，日期 `YYYY-MM-DD`。

## 交互深度
- 核心模块（approval/attendance/salary/social/perf/contractcenter/todo/report/relation/settings/notifyall + 驾驶舱）：
  页内所有按钮都要有响应（筛选、分页、新增、编辑、删除、审批、导出提示、状态流转），数据写回 store。
- 业务模块：默认页完整交互（筛选、分页、增改、详情、状态流转），子页做到浏览级（筛选/分页/详情/简单操作）。
- 所有列表都要有筛选 + 分页（数据少时也保留分页条）。

## 自测
```
# 开发服务（若未运行）：npx vite --port 5173 --host 127.0.0.1
node scripts/flow.mjs 15810805380 m/<module>/<page> .shots/<module>-<page>.png
```
用 Read 查看截图，确认无控制台错误、布局与原型一致。逐个页面检查后再交付。

## 参考原型
`D:/HRMS_Demo/资料/一体化原型成品版/模块原型/<NN>_<模块>.html`（取最新版：审批 v2、考勤 v3、供应商 v2、系统设置 v2）。
可先用 `node scripts/shot.mjs file:///.../<文件>.html .shots/ref-<name>.png` 截图对照。
