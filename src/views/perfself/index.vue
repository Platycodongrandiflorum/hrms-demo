<template>
  <div>
    <PageHead title="绩效规则" />

    <div class="pr-note ui-card">
      <span class="pr-note__icon">i</span>
      <span>已归档的考核按归档当时的结果快照复算，规则调整不回溯历史；新版本只影响生效日之后归档的考核。</span>
    </div>

    <div class="ui-card">
      <div class="pr-card-head">
        <span class="pr-card-head__title">等级与系数</span>
        <span class="pr-card-head__meta">当前生效版本：2026-V3 · 生效自 2026-01-01</span>
      </div>
      <div class="pv-table-wrap">
        <table class="ui-table">
          <thead>
            <tr>
              <th style="width: 70px">等级</th>
              <th style="width: 100px">名称</th>
              <th style="width: 150px">分数区间</th>
              <th style="width: 100px">绩效系数</th>
              <th style="width: 110px">人数占比</th>
              <th>说明</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="g in grades" :key="g.g">
              <td><UiTag :text="g.g" type="primary" /></td>
              <td class="pr-strong">{{ g.name }}</td>
              <td class="pv-num">{{ g.min }} ~ {{ g.max }}</td>
              <td class="pr-strong">{{ g.coef }}</td>
              <td>{{ g.ratio }}</td>
              <td class="pr-muted">{{ g.note }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="ui-card pr-section">
      <div class="pr-card-head">
        <span class="pr-card-head__title">分布与特殊人群</span>
      </div>
      <div class="ui-card__body">
        <div class="pr-subtitle">分布规则</div>
        <ul class="pr-list">
          <li>部门内 S 与 A 合计人数占比不超过 30%，其中 S 不超过 10%。</li>
          <li>C 与 D 合计人数占比不低于 10%，用于识别需要改进的人员。</li>
          <li>部门人数少于 5 人时，比例限制自动放宽，由 HR 复核后确定。</li>
        </ul>
        <div class="pr-subtitle pr-subtitle--gap">特殊人群折算</div>
        <ul class="pr-list">
          <li>试用期员工：按实际在岗月份折算目标，转正后并入正常考核。</li>
          <li>调岗员工：调岗前后分段考核，由现主管汇总后提交。</li>
          <li>产假 / 长期病假：按实际出勤月份折算，未参与考核的周期标记「无结果」。</li>
          <li>无结果人员不参与当期分布计算，也不生成绩效系数。</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup>
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import { PERF_GRADES } from '@/stores/perfself'

const grades = PERF_GRADES
</script>

<style scoped>
.pr-note {
  display: flex; align-items: flex-start; gap: 8px; padding: 10px 14px; margin-bottom: 12px;
  font-size: 12px; line-height: 1.6; color: var(--palette-primary-7);
  background: var(--palette-primary-1); border-color: var(--palette-primary-3);
}
.pr-note__icon {
  width: 16px; height: 16px; flex: none; display: grid; place-items: center; margin-top: 1px;
  font-size: 11px; font-weight: 700; font-style: normal; color: #fff; background: var(--primary); border-radius: 50%;
}
.pr-card-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 16px; border-bottom: 1px solid var(--divider-color); }
.pr-card-head__title { font-size: 13px; font-weight: 600; }
.pr-card-head__meta { font-size: 12px; color: var(--muted-foreground); }
.pr-strong { font-weight: 600; }
.pr-muted { color: var(--muted-foreground); }
.pr-section { margin-top: 12px; }
.pr-subtitle { font-size: 13px; font-weight: 600; margin-bottom: 6px; }
.pr-subtitle--gap { margin-top: 16px; }
.pr-list { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.9; color: rgba(0, 0, 0, .68); }
</style>
