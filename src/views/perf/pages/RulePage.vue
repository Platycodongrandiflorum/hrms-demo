<template>
  <div>
    <!-- ================= 版本列表 ================= -->
    <template v-if="view === 'list'">
      <PageHead title="绩效规则">
        <button type="button" class="ui-btn ui-btn--primary" @click="newVersion">+ 新增规则版本</button>
      </PageHead>

      <div class="ui-alert ui-alert--info" style="margin-bottom: 14px">
        <span class="ui-alert__icon">i</span>
        <span>适用范围越具体越优先：<b>指定考评表 &gt; 全局默认</b>；同一时刻只有一个版本处于「生效中」，发布新版本时旧版本自动转为「已失效」，已归档考核按归档时版本快照复算，不受影响。</span>
      </div>

      <div class="ui-card">
        <div class="pf-card-head">
          <h3>规则版本</h3>
          <div class="pf-card-head__act">
            <select v-model="statusFilter" class="ui-select" style="width: 130px">
              <option value="">全部状态</option><option>生效中</option><option>草稿</option><option>已失效</option>
            </select>
            <input v-model="kw" class="ui-input" style="width: 220px" placeholder="搜索版本号 / 适用范围" />
            <span class="pf-card-head__count">共 <b>{{ filtered.length }}</b> 条</span>
          </div>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr><th>版本号</th><th>适用范围</th><th>生效区间</th><th>状态</th><th>影响人数</th><th>发布人</th><th>发布时间</th><th>操作</th></tr>
            </thead>
            <tbody>
              <tr v-for="v in pageRows" :key="v.id">
                <td class="pv-strong pv-num">{{ v.ver }}</td>
                <td>{{ v.scope }}</td>
                <td class="pv-num">{{ rangeText(v) }}</td>
                <td><UiTag :text="v.status" /></td>
                <td class="pv-num">{{ v.people ? v.people + ' 人' : '—' }}</td>
                <td>{{ v.publisher || '—' }}</td>
                <td class="pv-num">{{ v.publishTime || '—' }}</td>
                <td>
                  <div class="pv-ops">
                    <template v-if="v.status === '草稿'">
                      <button type="button" class="ui-btn ui-btn--link" @click="editVersion(v)">编辑</button>
                      <button type="button" class="ui-btn ui-btn--link" @click="publishFromList(v)">发布</button>
                      <button type="button" class="ui-btn ui-btn--link" style="color: #cf1322" @click="removeDraft(v)">删除</button>
                    </template>
                    <template v-else>
                      <button type="button" class="ui-btn ui-btn--link" @click="snapshot = v">查看快照</button>
                      <button type="button" class="ui-btn ui-btn--link" @click="cloneRow(v)">复用为草稿</button>
                    </template>
                  </div>
                </td>
              </tr>
              <tr v-if="!pageRows.length"><td colspan="8" class="pv-empty-cell">暂无匹配的规则版本</td></tr>
            </tbody>
          </table>
        </div>
        <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
      </div>
    </template>

    <!-- ================= 版本编辑（整页） ================= -->
    <template v-else>
      <PageHead :title="`绩效规则 · ${isNew ? '新增版本' : '编辑 ' + draft.ver}`">
        <button type="button" class="ui-btn ui-btn--default" @click="backToList">返回列表</button>
        <button type="button" class="ui-btn ui-btn--default" @click="saveDraftBtn">保存草稿</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="openPublish">发布新版本</button>
      </PageHead>

      <!-- 基本信息 -->
      <div class="ui-card" style="margin-bottom: 14px">
        <div class="pf-card-head"><h3>规则版本</h3><span class="pf-card-head__count">生效中的版本才会被新归档的考核取用</span></div>
        <div class="ui-card__body">
          <div class="pf-rule-line">
            <label>版本 / 生效自</label>
            <b>{{ draft.ver }}</b>
            <span class="pf-muted">（系统自动生成）</span>
            <input v-model="draft.effectiveFrom" type="date" class="ui-input" style="width: 160px; margin-left: 8px" />
            <UiTag :text="recordStatus" />
          </div>
          <div class="pf-rule-line">
            <label>适用范围</label>
            <span class="pf-radio-row">
              <label><input v-model="draft.scopeType" type="radio" value="global" @change="onScopeChange" /> 全局默认</label>
              <label><input v-model="draft.scopeType" type="radio" value="form" @change="onScopeChange" /> 指定考评表</label>
            </span>
            <select v-model="draft.formName" class="ui-select" style="width: 230px" :disabled="draft.scopeType !== 'form'">
              <option v-for="f in perf.forms" :key="f.id" :value="f.name">{{ f.name }}</option>
            </select>
            <span class="pf-muted">越具体越优先（考评表 &gt; 全局）</span>
          </div>
          <div class="pf-rule-line">
            <label>版本说明</label>
            <input v-model="draft.note" class="ui-input" style="max-width: 520px" placeholder="选填，如：调整 S/A 档比例上限" />
          </div>
        </div>
      </div>

      <!-- 等级表 -->
      <div class="ui-card" style="margin-bottom: 14px">
        <div class="pf-card-head">
          <h3>等级表</h3>
          <span class="pf-card-head__count">只改「下限」，上一档上限自动跟随；区间必须连续覆盖 0~100</span>
        </div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead>
              <tr>
                <th style="width: 64px">等级</th><th style="width: 112px">名称</th><th style="width: 190px">分数区间</th>
                <th style="width: 112px">绩效系数</th><th style="width: 112px">比例上限</th><th style="width: 112px">比例下限</th><th>说明</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(g, i) in draft.grades" :key="g.g">
                <td><span class="pf-grade" :class="'pf-grade--' + g.g">{{ g.g }}</span></td>
                <td><input v-model="g.name" class="ui-input" style="width: 92px" /></td>
                <td style="white-space: nowrap">
                  <input v-model.number="g.min" type="number" step="0.5" min="0" max="100" class="ui-input pv-num" style="width: 78px" />
                  <span class="pf-muted"> ~ {{ upperOf(i) }}</span>
                </td>
                <td><input v-model.number="g.coef" type="number" step="0.01" class="ui-input pv-num" style="width: 82px" /></td>
                <td><input v-model.number="g.ratioMax" type="number" min="0" max="100" class="ui-input pv-num" style="width: 82px" placeholder="—" /></td>
                <td><input v-model.number="g.ratioMin" type="number" min="0" max="100" class="ui-input pv-num" style="width: 82px" placeholder="—" /></td>
                <td><input v-model="g.note" class="ui-input" placeholder="选填" /></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="ui-card__body" style="padding-top: 10px">
          <div class="pf-valid" :class="gradeCheck.err ? 'pf-valid--err' : 'pf-valid--ok'">
            {{ gradeCheck.err ? '✗ ' + gradeCheck.msg : `✓ 区间连续且覆盖 0~100；系数均在 [${capFloorText}] 内` }}
          </div>
        </div>
      </div>

      <!-- 系数来源 -->
      <div class="ui-card" style="margin-bottom: 14px">
        <div class="pf-card-head"><h3>系数来源</h3><span class="pf-card-head__count">同一份规则内只能选一种口径；不同考评表可绑定不同版本</span></div>
        <div class="ui-card__body">
          <div class="pf-rule-line">
            <label>取数口径</label>
            <span class="pf-radio-row">
              <label><input v-model="draft.coefMode" type="radio" value="grade" /> 按等级取系数（推荐）</label>
              <label><input v-model="draft.coefMode" type="radio" value="score" /> 分数直连</label>
            </span>
          </div>
          <div v-if="draft.coefMode === 'score'" class="pf-rule-line">
            <label>中心分 / 灵敏度</label>
            <input v-model.number="draft.scoreCenter" type="number" class="ui-input pv-num" style="width: 84px" />
            <span class="pf-muted">分</span>
            <input v-model.number="draft.scoreSens" type="number" step="0.1" class="ui-input pv-num" style="width: 84px" />
            <span class="pf-muted">（系数 = 1 + (得分 − 中心分) ÷ 100 × 灵敏度）</span>
          </div>
          <div class="pf-rule-line">
            <label>封顶 / 保底</label>
            <input v-model.number="draft.coefCap" type="number" step="0.05" class="ui-input pv-num" style="width: 84px" />
            <span class="pf-muted">上限</span>
            <input v-model.number="draft.coefFloor" type="number" step="0.05" class="ui-input pv-num" style="width: 84px" />
            <span class="pf-muted">下限（不得为 0）</span>
          </div>
          <div class="pf-help">
            无论选哪种口径，落给薪资侧的字段统一是<b>系数</b>；系数只决定发放比例，金额由薪资侧按定薪基数计算。切换为「分数直连」时，等级仍按等级表判定，用于结果展示与强制分布校验。
          </div>
          <div v-if="coefCheck.err" class="ui-field__error" style="margin-top: 8px">{{ coefCheck.msg }}</div>
        </div>
      </div>

      <!-- 影响预览 -->
      <div class="ui-card" style="margin-bottom: 14px">
        <div class="pf-card-head">
          <h3>影响预览</h3>
          <span class="pf-card-head__count">按 2026年9月 已出分的 {{ impact.n }} 条结果回算，只算不落库</span>
        </div>
        <div class="ui-card__body">
          <div class="pf-rule-line">
            <label>调整后</label>
            <div><span v-for="g in GRADES" :key="g" style="margin-right: 14px; font-size: 13px"><span class="pf-grade" :class="'pf-grade--' + g">{{ g }}</span> {{ impact.byN[g] || 0 }} 人 · {{ pctOf(impact.byN[g], impact.n) }}%</span></div>
          </div>
          <div class="pf-rule-line">
            <label>调整前</label>
            <div class="pf-muted"><span v-for="g in GRADES" :key="g" style="margin-right: 14px; font-size: 13px">{{ g }} {{ impact.byO[g] || 0 }} 人 · {{ pctOf(impact.byO[g], impact.n) }}%</span></div>
          </div>
          <div class="pf-rule-line">
            <label>人均系数</label>
            <b>{{ impact.avgO.toFixed(2) }}</b>
            <span class="pf-muted">→</span>
            <b class="pf-ok">{{ impact.avgN.toFixed(2) }}</b>
            <span :class="impact.avgN - impact.avgO > 0 ? 'pf-warn' : 'pf-ok'">{{ impact.avgN - impact.avgO >= 0 ? '+' : '' }}{{ (impact.avgN - impact.avgO).toFixed(2) }}</span>
            <span class="pf-muted">· 等级或系数发生变化的 {{ impact.chg }} 人 · 系数只决定发放比例，金额由薪资侧按定薪基数计算</span>
          </div>
        </div>
      </div>

      <!-- 强制分布 -->
      <div class="ui-card" style="margin-bottom: 14px">
        <div class="pf-card-head"><h3>强制分布</h3><span class="pf-card-head__count">开启后按下方比例校验，容差内不拦截</span></div>
        <div class="ui-card__body">
          <div class="pf-rule-line">
            <label>启用方式</label>
            <span class="pf-radio-row">
              <label><input v-model="distMode" type="radio" value="off" /> 关闭</label>
              <label><input v-model="distMode" type="radio" value="batch" /> 按考核批次</label>
              <label><input v-model="distMode" type="radio" value="dept" /> 按部门</label>
            </span>
          </div>
          <div class="pf-rule-line">
            <label>容差 / 样本</label>
            <span class="pf-muted">允许偏差 ±</span>
            <input v-model.number="draft.dist.tolerance" type="number" min="0" class="ui-input pv-num" style="width: 70px" />
            <span class="pf-muted">pp</span>
            <span class="pf-muted" style="margin-left: 12px">最小样本</span>
            <input v-model.number="draft.dist.minSample" type="number" min="0" class="ui-input pv-num" style="width: 70px" />
            <span class="pf-muted">人（不足则免强制）</span>
          </div>
          <div class="pf-rule-line">
            <label>处理方式</label>
            <span class="pf-radio-row">
              <label><input v-model="draft.dist.action" type="radio" value="warn" /> 只给红灯提示，人工调分</label>
              <label><input v-model="draft.dist.action" type="radio" value="auto" /> 自动按排序调整（会覆盖评分）</label>
            </span>
          </div>

          <div style="font-weight: 600; font-size: 13px; margin: 14px 0 8px">分布校验 <span class="pf-card-head__count">2026年9月月度绩效 · 已出分 {{ distStat.n }} 人</span></div>
          <div class="pf-distbar">
            <i v-for="g in GRADES" :key="g" :style="{ width: distStat.n ? ((distStat.cnt[g] || 0) / distStat.n * 100) + '%' : '0%', background: DIST_COLOR[g] }"></i>
          </div>
          <div class="pv-table-wrap" style="margin-top: 10px">
            <table class="ui-table">
              <thead><tr><th>档位</th><th style="width: 90px">人数</th><th style="width: 96px">实际占比</th><th style="width: 110px">规则</th><th>结论</th></tr></thead>
              <tbody>
                <tr v-for="r in distStat.rows" :key="r.key">
                  <td class="pv-strong">{{ r.label }}</td>
                  <td class="pv-num">{{ r.n }} 人</td>
                  <td class="pv-num">{{ r.pct }}%</td>
                  <td class="pf-muted">{{ r.cap != null ? '≤ ' + r.cap + '%' : (r.floor != null ? '≥ ' + r.floor + '%' : '—') }}</td>
                  <td>
                    <span v-if="!draft.dist.enabled" class="pf-muted">未启用</span>
                    <span v-else-if="r.msg" :class="r.bad ? 'pf-err' : 'pf-muted'">{{ r.bad ? '✗ ' : '' }}{{ r.msg }}</span>
                    <span v-else class="pf-ok">✓ 符合</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="pf-help">
            强制分布仅做校验与红灯提示，不自动修改得分；开启「自动按排序调整」时会覆盖评分结果，需谨慎使用。比例上限/下限取自上方等级表的「比例上限」「比例下限」列。
          </div>
        </div>
      </div>

      <!-- 特殊人群 -->
      <div class="ui-card" style="margin-bottom: 14px">
        <div class="pf-card-head"><h3>特殊人群</h3><span class="pf-card-head__count">命中即按规则折算；「不参与」的人不落结果，薪资侧按默认系数处理</span></div>
        <div class="pv-table-wrap">
          <table class="ui-table ui-table--wide">
            <thead><tr><th style="width: 140px">情形</th><th style="width: 200px">判定门槛</th><th style="width: 200px">系数处理</th><th>说明</th></tr></thead>
            <tbody>
              <tr>
                <td class="pv-strong">当期在岗不足</td>
                <td style="white-space: nowrap"><input v-model.number="draft.special.newHireDays" type="number" min="0" class="ui-input pv-num" style="width: 72px" /><span class="pf-muted"> 天</span></td>
                <td>不参与</td>
                <td class="pf-muted">不生成结果，等级标「—」；薪资侧按默认系数 1.00 预发</td>
              </tr>
              <tr>
                <td class="pv-strong">长期病假 / 产假</td>
                <td style="white-space: nowrap"><input v-model.number="draft.special.longLeaveDays" type="number" min="0" class="ui-input pv-num" style="width: 72px" /><span class="pf-muted"> 天</span></td>
                <td style="white-space: nowrap">保底 <input v-model.number="draft.special.longLeaveCoef" type="number" step="0.05" class="ui-input pv-num" style="width: 72px" /></td>
                <td class="pf-muted">参与考核但系数不吃亏</td>
              </tr>
              <tr>
                <td class="pv-strong">当期转岗</td>
                <td class="pf-muted">—</td>
                <td>{{ draft.special.transfer }}</td>
                <td class="pf-muted">不折算；无新岗位考评表时按「不参与」处理</td>
              </tr>
              <tr>
                <td class="pv-strong">当期离职</td>
                <td class="pf-muted">—</td>
                <td>{{ draft.special.leave }}</td>
                <td class="pf-muted">不生成结果；已生成的自动转「已撤回」</td>
              </tr>
              <tr>
                <td class="pv-strong">连续两期 D</td>
                <td class="pf-muted">2 期</td>
                <td style="white-space: nowrap">
                  <label style="display: inline-flex; align-items: center; gap: 4px"><input v-model="draft.special.twoD" type="checkbox" /> 下期系数</label>
                  <input v-model.number="draft.special.twoDCoef" type="number" step="0.05" class="ui-input pv-num" style="width: 72px; margin-left: 6px" :disabled="!draft.special.twoD" />
                </td>
                <td class="pf-muted">需审批；置 0 等于「绩效奖金为 0」，不等同于不发工资</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="pf-editor-foot">
        <button type="button" class="ui-btn ui-btn--default" @click="backToList">返回列表</button>
        <button type="button" class="ui-btn ui-btn--default" @click="saveDraftBtn">保存草稿</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="openPublish">发布新版本</button>
      </div>
    </template>

    <!-- 发布确认 -->
    <UiModal v-model="publishModal" title="发布确认">
      <template v-if="publishTarget">
        <div class="pf-publish-box">
          <p>确认发布 <b>{{ publishTarget.ver }}</b>？</p>
          <ul>
            <li>生效日：<b>{{ draft.effectiveFrom }}</b> 起，被新归档的考核取用</li>
            <li>原生效版本 <b>{{ activeBefore ? activeBefore.ver : '—' }}</b> 转为「已失效」，失效日回填为 <b>{{ dayBefore }}</b></li>
            <li>影响预览：<b>{{ impact.chg }} 人</b>等级或系数变化，人均系数 {{ impact.avgO.toFixed(2) }} → {{ impact.avgN.toFixed(2) }}</li>
            <li>适用范围：{{ scopeText }}</li>
          </ul>
          <div class="ui-alert ui-alert--info" style="margin-top: 10px">
            <span class="ui-alert__icon">i</span>
            <span>已归档考核按归档时版本快照复算，不受本次发布影响。</span>
          </div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="cancelPublish">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmPublish">确认发布</button>
      </template>
    </UiModal>

    <!-- 规则快照 -->
    <UiModal v-model="snapshotModal" :title="snapshot ? `规则版本快照 · ${snapshot.ver}` : '规则版本快照'" size="lg">
      <template v-if="snapshot">
        <div class="pf-snap-sec">
          <div class="pf-snap-title">基本信息</div>
          <table class="ui-table pf-kv-table">
            <tbody>
              <tr>
                <td class="pf-kv-label">版本号</td><td class="pv-strong">{{ snapshot.ver }}</td>
                <td class="pf-kv-label">状态</td><td><UiTag :text="snapshot.status" /></td>
              </tr>
              <tr>
                <td class="pf-kv-label">适用范围</td><td>{{ snapshot.scope }}</td>
                <td class="pf-kv-label">生效区间</td><td>{{ rangeText(snapshot) }}</td>
              </tr>
              <tr>
                <td class="pf-kv-label">发布人</td><td>{{ snapshot.publisher || '—' }}</td>
                <td class="pf-kv-label">发布时间</td><td>{{ snapshot.publishTime || '—' }}</td>
              </tr>
              <tr>
                <td class="pf-kv-label">影响人数</td><td>{{ snapshot.people ? snapshot.people + ' 人' : '—' }}</td>
                <td class="pf-kv-label">备注</td><td>{{ snapshot.note || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="pf-snap-sec">
          <div class="pf-snap-title">等级表</div>
          <div class="pv-table-wrap">
            <table class="ui-table">
              <thead><tr><th style="width: 56px">等级</th><th style="width: 88px">名称</th><th style="width: 150px">分数区间</th><th style="width: 88px">系数</th><th style="width: 88px">比例上限</th><th style="width: 88px">比例下限</th><th>说明</th></tr></thead>
              <tbody>
                <tr v-for="(g, i) in snapshot.grades" :key="g.g">
                  <td><span class="pf-grade" :class="'pf-grade--' + g.g">{{ g.g }}</span></td>
                  <td>{{ g.name }}</td>
                  <td class="pv-num">{{ g.min }} ~ {{ snapUpper(snapshot.grades, i) }}</td>
                  <td class="pv-num">{{ Number(g.coef).toFixed(2) }}</td>
                  <td class="pv-num">{{ g.ratioMax != null && g.ratioMax !== '' ? g.ratioMax + '%' : '—' }}</td>
                  <td class="pv-num">{{ g.ratioMin != null && g.ratioMin !== '' ? g.ratioMin + '%' : '—' }}</td>
                  <td class="pf-muted">{{ g.note || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="pf-snap-sec">
          <div class="pf-snap-title">系数口径</div>
          <div class="pf-rule-line">
            <label>取数口径</label>
            <span>{{ snapshot.coefMode === 'score' ? `分数直连（中心分 ${snapshot.scoreCenter}，灵敏度 ${snapshot.scoreSens}）` : '按等级取系数' }}</span>
          </div>
          <div class="pf-rule-line">
            <label>封顶 / 保底</label>
            <span>{{ snapshot.coefCap }} / {{ snapshot.coefFloor }}</span>
          </div>
        </div>

        <div class="pf-snap-sec">
          <div class="pf-snap-title">强制分布与特殊人群</div>
          <div class="pf-rule-line"><label>强制分布</label><span>{{ distText(snapshot.dist) }}</span></div>
          <div class="pf-rule-line">
            <label>特殊人群</label>
            <span class="pf-muted">在岗不足 {{ snapshot.special.newHireDays }} 天不参与；长病假/产假 {{ snapshot.special.longLeaveDays }} 天以上保底 {{ Number(snapshot.special.longLeaveCoef).toFixed(2) }}；连续两期 D {{ snapshot.special.twoD ? '下期系数 ' + Number(snapshot.special.twoDCoef).toFixed(2) : '不处理' }}；转岗{{ snapshot.special.transfer }}；离职{{ snapshot.special.leave }}</span>
          </div>
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="snapshot = null">关闭</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="cloneFromSnapshot">复用为草稿</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import { usePerfStore } from '@/stores/perf'
import { toastOk, toastWarn } from '@/utils/toast'

const perf = usePerfStore()
const GRADES = ['S', 'A', 'B', 'C', 'D']
const DIST_COLOR = { S: '#722ed1', A: '#52c41a', B: '#003eb3', C: '#faad14', D: '#f5222d' }

const kw = ref('')
const statusFilter = ref('')
const page = ref(1)
const size = ref(10)
const filtered = computed(() => {
  const k = kw.value.trim().toLowerCase()
  return perf.ruleVersions.filter((v) => (!statusFilter.value || v.status === statusFilter.value) && (!k || v.ver.toLowerCase().includes(k) || (v.scope || '').toLowerCase().includes(k)))
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))
watch([kw, statusFilter], () => { page.value = 1 })

function rangeText(v) {
  if (v.status === '草稿') return `${v.effectiveFrom || '—'} 起（未发布）`
  return v.range || `${v.effectiveFrom || '—'} ~ ${v.effectiveTo || '至今'}`
}
function prevDay(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr + 'T00:00:00')
  d.setDate(d.getDate() - 1)
  return d.toISOString().slice(0, 10)
}
function snapUpper(grades, i) {
  return i === 0 ? '100.00' : (Number(grades[i - 1].min) - 0.01).toFixed(2)
}
function distText(d) {
  if (!d) return '关闭'
  if (!d.enabled) return '关闭'
  return `开启（${d.mode === 'dept' ? '按部门' : '按考核批次'}，容差 ±${d.tolerance}pp，最小样本 ${d.minSample} 人，${d.action === 'auto' ? '自动调分' : '仅红灯提示'}）`
}

/* ================= 编辑器 ================= */
const view = ref('list')
const editingId = ref('')
const isNew = ref(false)
const draft = reactive(cloneRule(perf.activeRule))
const stepError = ref('')
void stepError

function cloneRule(src) {
  const base = {
    ver: '', scopeType: 'global', formName: '', effectiveFrom: '2026-12-15', note: '',
    coefMode: 'grade', scoreCenter: 85, scoreSens: 0.03, coefCap: 1.5, coefFloor: 0.5,
    grades: [
      { g: 'S', name: '卓越', min: 95, coef: 1.3, ratioMax: 10, ratioMin: 0, note: '' },
      { g: 'A', name: '优秀', min: 90, coef: 1.15, ratioMax: 20, ratioMin: 0, note: '' },
      { g: 'B', name: '良好', min: 80, coef: 1, ratioMax: 45, ratioMin: 0, note: '' },
      { g: 'C', name: '待改进', min: 70, coef: 0.85, ratioMax: 20, ratioMin: 0, note: '' },
      { g: 'D', name: '不合格', min: 0, coef: 0.6, ratioMax: 10, ratioMin: 0, note: '' }
    ],
    dist: { enabled: false, mode: 'batch', tolerance: 2, minSample: 10, action: 'warn' },
    special: { newHireDays: 30, longLeaveDays: 30, longLeaveCoef: 0.8, transfer: '按新岗位考评', leave: '不参与本期考核', twoD: false, twoDCoef: 0.5 }
  }
  const s = src || {}
  return {
    ...base,
    ver: s.ver || '', scopeType: s.scopeType || 'global', formName: s.formName || '',
    effectiveFrom: s.effectiveFrom || '2026-12-15', note: s.note || '',
    coefMode: s.coefMode || 'grade', scoreCenter: s.scoreCenter ?? 85, scoreSens: s.scoreSens ?? 0.03,
    coefCap: s.coefCap ?? 1.5, coefFloor: s.coefFloor ?? 0.5,
    grades: (s.grades || base.grades).map((g) => ({ ...g, note: g.note || '' })),
    dist: { ...base.dist, ...(s.dist || {}) },
    special: { ...base.special, ...(s.special || {}) }
  }
}
function applyToDraft(src) {
  const c = cloneRule(src)
  Object.keys(draft).forEach((k) => delete draft[k])
  Object.assign(draft, c)
}
function nextVer() {
  let max = 0
  perf.ruleVersions.forEach((v) => {
    const m = /v(\d{4})\.(\d+)/.exec(v.ver || '')
    if (m) max = Math.max(max, Number(m[2]))
  })
  return `v2026.${max + 1}`
}

function newVersion() {
  const active = perf.activeRule
  applyToDraft(active)
  draft.ver = nextVer()
  draft.effectiveFrom = new Date().toISOString().slice(0, 10)
  draft.note = ''
  editingId.value = ''
  isNew.value = true
  view.value = 'edit'
}
function editVersion(v) {
  applyToDraft(v)
  editingId.value = v.id
  isNew.value = false
  view.value = 'edit'
}
function backToList() {
  view.value = 'list'
}
const recordStatus = computed(() => {
  if (!editingId.value) return '草稿'
  return perf.ruleVersions.find((x) => x.id === editingId.value)?.status || '草稿'
})
const distMode = computed({
  get: () => (draft.dist.enabled ? (draft.dist.mode === 'dept' ? 'dept' : 'batch') : 'off'),
  set: (v) => {
    if (v === 'off') {
      draft.dist.enabled = false
    } else {
      draft.dist.enabled = true
      draft.dist.mode = v
    }
  }
})
function onScopeChange() {
  if (draft.scopeType === 'form' && !draft.formName) draft.formName = perf.forms[0]?.name || ''
}
const upperOf = (i) => snapUpper(draft.grades, i)

function gradeFor(score, grades) {
  const sorted = [...grades].sort((a, b) => Number(b.min) - Number(a.min))
  const hit = sorted.find((g) => score >= Number(g.min))
  return hit || sorted[sorted.length - 1]
}
function clamp(n, floor, cap) {
  return Math.min(Number(cap), Math.max(Number(floor), n))
}
const capFloorText = computed(() => `${draft.coefFloor}, ${draft.coefCap}`)
const gradeCheck = computed(() => {
  const gs = draft.grades
  if (!gs.length) return { err: true, msg: '等级表不能为空' }
  for (const g of gs) {
    if (!(g.name || '').trim()) return { err: true, msg: `${g.g} 档名称不能为空` }
    const min = Number(g.min)
    if (Number.isNaN(min) || min < 0 || min > 100) return { err: true, msg: `${g.g} 档分数下限需在 0~100 之间` }
    if (Number.isNaN(Number(g.coef)) || g.coef === '' || g.coef == null) return { err: true, msg: `${g.g} 档绩效系数不能为空` }
    for (const key of ['ratioMax', 'ratioMin']) {
      const val = g[key]
      if (val !== '' && val != null && (Number(val) < 0 || Number(val) > 100 || Number.isNaN(Number(val)))) return { err: true, msg: `${g.g} 档比例需在 0~100 之间` }
    }
  }
  for (let i = 1; i < gs.length; i++) {
    if (Number(gs[i].min) >= Number(gs[i - 1].min)) return { err: true, msg: `${gs[i - 1].g} 档下限必须高于 ${gs[i].g} 档下限（区间需连续且不重叠）` }
  }
  if (Number(gs[gs.length - 1].min) !== 0) return { err: true, msg: '最低档下限必须为 0，保证覆盖 0 分' }
  if (Number(gs[0].min) > 100) return { err: true, msg: '最高档下限不能大于 100' }
  for (const g of gs) {
    const coef = Number(g.coef)
    if (Number.isNaN(coef) || coef <= 0) return { err: true, msg: `${g.g} 档绩效系数必须大于 0` }
    if (coef < Number(draft.coefFloor) || coef > Number(draft.coefCap)) return { err: true, msg: `${g.g} 档系数 ${coef.toFixed(2)} 超出封顶/保底区间 [${draft.coefFloor}, ${draft.coefCap}]` }
  }
  return { err: false, msg: '' }
})
const coefCheck = computed(() => {
  if (Number(draft.coefFloor) <= 0) return { err: true, msg: '保底系数不得为 0 或负数' }
  if (Number(draft.coefCap) < Number(draft.coefFloor)) return { err: true, msg: '封顶系数不能低于保底系数' }
  if (draft.coefMode === 'score') {
    if (Number.isNaN(Number(draft.scoreCenter)) || Number(draft.scoreCenter) < 0 || Number(draft.scoreCenter) > 100) return { err: true, msg: '中心分需在 0~100 之间' }
    if (Number.isNaN(Number(draft.scoreSens)) || Number(draft.scoreSens) <= 0) return { err: true, msg: '灵敏度需大于 0' }
  }
  return { err: false, msg: '' }
})

const scored = computed(() => perf.results.filter((r) => r.score != null))
const impact = computed(() => {
  const list = scored.value
  const byN = {}
  const byO = {}
  let accN = 0
  let accO = 0
  let chg = 0
  list.forEach((r) => {
    const gN = gradeCheck.value.err ? gradeFor(r.score, draft.grades) : gradeFor(r.score, draft.grades)
    let cN = draft.coefMode === 'score' ? 1 + ((r.score - Number(draft.scoreCenter)) / 100) * Number(draft.scoreSens) : Number(gN.coef)
    cN = clamp(cN, draft.coefFloor, draft.coefCap)
    cN = Math.round(cN * 100) / 100
    byN[gN.g] = (byN[gN.g] || 0) + 1
    byO[r.grade] = (byO[r.grade] || 0) + 1
    accN += cN
    accO += Number(r.coef) || 0
    if (gN.g !== r.grade || Math.abs(cN - Number(r.coef)) > 0.001) chg++
  })
  const n = list.length
  return { n, byN, byO, avgN: n ? accN / n : 0, avgO: n ? accO / n : 0, chg }
})
function pctOf(c, n) {
  return n ? Math.round((c || 0) / n * 1000) / 10 : 0
}

const distStat = computed(() => {
  const list = scored.value
  const n = list.length
  const cnt = {}
  GRADES.forEach((g) => { cnt[g] = 0 })
  list.forEach((r) => {
    const g = gradeCheck.value.err ? r.grade : gradeFor(r.score, draft.grades).g
    if (cnt[g] != null) cnt[g]++
  })
  const pct = (g) => (n ? Math.round(cnt[g] / n * 1000) / 10 : 0)
  const cd = cnt.C + cnt.D
  const tol = Number(draft.dist.tolerance) || 0
  const getGrade = (g) => draft.grades.find((x) => x.g === g) || {}
  const rows = [
    { key: 'S', label: 'S 卓越', n: cnt.S, pct: pct('S'), cap: numOrNull(getGrade('S').ratioMax), floor: null },
    { key: 'A', label: 'A 优秀', n: cnt.A, pct: pct('A'), cap: numOrNull(getGrade('A').ratioMax), floor: null },
    { key: 'CD', label: 'C+D 待改进及以下', n: cd, pct: n ? Math.round(cd / n * 1000) / 10 : 0, cap: null, floor: numOrNull(getGrade('C').ratioMin) },
    { key: 'D', label: 'D 不合格', n: cnt.D, pct: pct('D'), cap: null, floor: numOrNull(getGrade('D').ratioMin) }
  ]
  rows.forEach((r) => {
    r.bad = false
    r.msg = ''
    if (!draft.dist.enabled || !n) return
    if (n < (Number(draft.dist.minSample) || 0)) {
      r.msg = `样本不足 ${draft.dist.minSample} 人，免强制`
      return
    }
    if (r.cap != null && r.pct > r.cap + tol) {
      r.bad = true
      r.msg = `超限 ${Math.round((r.pct - r.cap) * 10) / 10}pp，需下调 ${Math.max(1, Math.ceil((r.pct - r.cap - tol) / 100 * n))} 人`
    }
    if (r.floor != null && r.pct < r.floor - tol) {
      r.bad = true
      r.msg = `低于下限 ${Math.round((r.floor - r.pct) * 10) / 10}pp`
    }
  })
  return { n, cnt, rows }
})
function numOrNull(v) {
  if (v === '' || v == null) return null
  const n = Number(v)
  return Number.isNaN(n) ? null : n
}

const scopeText = computed(() => (draft.scopeType === 'form' ? `指定考评表：${draft.formName || perf.forms[0]?.name || ''}` : '全局默认'))

function validateAll() {
  if (!draft.ver.trim()) return '版本号不能为空'
  if (!draft.effectiveFrom) return '请填写生效日期'
  if (draft.scopeType === 'form' && !draft.formName) return '请选择指定的考评表'
  if (gradeCheck.value.err) return gradeCheck.value.msg
  if (coefCheck.value.err) return coefCheck.value.msg
  if (Number(draft.dist.tolerance) < 0) return '容差不能为负数'
  if (Number(draft.dist.minSample) < 0) return '最小样本不能为负数'
  if (Number(draft.special.newHireDays) < 0 || Number(draft.special.longLeaveDays) < 0) return '特殊人群天数不能为负数'
  if (Number(draft.special.longLeaveCoef) <= 0) return '长期病假/产假保底系数必须大于 0'
  return ''
}
function payload() {
  const p = JSON.parse(JSON.stringify({
    ver: draft.ver.trim(),
    scopeType: draft.scopeType,
    formName: draft.scopeType === 'form' ? draft.formName : '',
    scope: scopeText.value,
    effectiveFrom: draft.effectiveFrom,
    note: draft.note.trim(),
    coefMode: draft.coefMode,
    scoreCenter: Number(draft.scoreCenter),
    scoreSens: Number(draft.scoreSens),
    coefCap: Number(draft.coefCap),
    coefFloor: Number(draft.coefFloor),
    grades: draft.grades.map((g) => ({
      g: g.g, name: g.name.trim(), min: Number(g.min), max: 100, coef: Number(g.coef),
      ratioMax: numOrNull(g.ratioMax), ratioMin: numOrNull(g.ratioMin), note: (g.note || '').trim()
    })),
    dist: { ...draft.dist, tolerance: Number(draft.dist.tolerance), minSample: Number(draft.dist.minSample) },
    special: {
      ...draft.special,
      newHireDays: Number(draft.special.newHireDays), longLeaveDays: Number(draft.special.longLeaveDays),
      longLeaveCoef: Number(draft.special.longLeaveCoef), twoDCoef: Number(draft.special.twoDCoef)
    }
  }))
  p.range = `${p.effectiveFrom} 起（未发布）`
  return p
}
function persistDraft() {
  const err = validateAll()
  if (err) {
    toastWarn(err)
    return ''
  }
  if (editingId.value) {
    perf.updateRule(editingId.value, payload())
    return editingId.value
  }
  perf.addRuleVersion(payload())
  const created = perf.ruleVersions[0]
  editingId.value = created.id
  isNew.value = false
  return created.id
}
function saveDraftBtn() {
  const id = persistDraft()
  if (id) toastOk(`草稿已保存：${draft.ver}`)
}

/* 发布 */
const publishModal = ref(false)
const publishTarget = ref(null)
const publishFromListFlag = ref(false)
const activeBefore = computed(() => {
  if (!publishTarget.value) return null
  return perf.ruleVersions.find((r) => r.status === '生效中' && r.id !== publishTarget.value.id && ((r.scopeType === draft.scopeType && (draft.scopeType === 'global' || r.formName === draft.formName)) || draft.scopeType === 'global')) || null
})
const dayBefore = computed(() => prevDay(draft.effectiveFrom))

function openPublish() {
  const id = persistDraft()
  if (!id) return
  publishFromListFlag.value = false
  publishTarget.value = perf.ruleVersions.find((r) => r.id === id) || { ...draft, id, ver: draft.ver }
  publishModal.value = true
}
function publishFromList(v) {
  editVersion(v)
  const err = validateAll()
  if (err) {
    toastWarn('发布失败：' + err)
    view.value = 'list'
    return
  }
  publishFromListFlag.value = true
  publishTarget.value = v
  publishModal.value = true
}
function cancelPublish() {
  publishModal.value = false
  if (publishFromListFlag.value) {
    view.value = 'list'
    publishFromListFlag.value = false
  }
  publishTarget.value = null
}
function confirmPublish() {
  if (!publishTarget.value) return
  if (!draft.effectiveFrom) return toastWarn('请先填写生效日期')
  const id = persistDraft()
  if (!id) return
  perf.publishRule(id, draft.effectiveFrom)
  publishModal.value = false
  publishTarget.value = null
  publishFromListFlag.value = false
  view.value = 'list'
  toastOk(`${draft.ver} 已发布并生效`)
  page.value = 1
}

/* 删除草稿 */
async function removeDraft(v) {
  try {
    await ElMessageBox.confirm(`确定删除草稿「${v.ver}」吗？删除后不可恢复。`, '删除规则草稿', { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' })
    perf.ruleVersions = perf.ruleVersions.filter((x) => x.id !== v.id)
    toastOk('草稿已删除')
  } catch { /* cancelled */ }
}

/* 复用为草稿 */
function cloneRow(v) {
  const copy = cloneRule(v)
  copy.ver = nextVer()
  copy.effectiveFrom = new Date().toISOString().slice(0, 10)
  copy.range = `${copy.effectiveFrom} 起（未发布）`
  copy.scope = v.scope
  copy.note = `由 ${v.ver} 复制`
  perf.addRuleVersion(copy)
  const created = perf.ruleVersions[0]
  toastOk(`已复制为草稿：${created.ver}`)
  editVersion(created)
}
function cloneFromSnapshot() {
  const v = snapshot.value
  snapshot.value = null
  if (v) cloneRow(v)
}

const snapshot = ref(null)
const snapshotModal = computed({
  get: () => !!snapshot.value,
  set: (v) => { if (!v) snapshot.value = null }
})
</script>

<style scoped>
.pf-rule-line { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 6px 0; font-size: 13px; color: #1f1f1f; }
.pf-rule-line > label { width: 112px; flex-shrink: 0; color: #595959; }
.pf-radio-row { display: inline-flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.pf-radio-row label { display: inline-flex; align-items: center; gap: 5px; cursor: pointer; }
.pf-valid { padding: 9px 12px; border-radius: 6px; font-size: 12px; }
.pf-valid--ok { background: #f6ffed; border: 1px solid #b7eb8f; color: #389e0d; }
.pf-valid--err { background: #fff2f0; border: 1px solid #ffccc7; color: #cf1322; }
.pf-ok { color: #389e0d; }
.pf-err { color: #cf1322; }
.pf-warn { color: #d46b08; }
.pf-help { margin-top: 8px; font-size: 12px; color: #8c8c8c; line-height: 1.7; }
.pf-distbar { display: flex; height: 12px; border-radius: 6px; overflow: hidden; background: #f0f2f5; }
.pf-distbar i { display: block; height: 100%; transition: width 0.2s; }
.pf-editor-foot { display: flex; justify-content: flex-end; gap: 8px; padding: 6px 0 12px; }
.pf-publish-box p { margin: 0 0 8px; font-size: 14px; }
.pf-publish-box ul { margin: 0; padding-left: 18px; font-size: 13px; line-height: 2; color: #595959; }
.pf-snap-sec { margin-bottom: 16px; }
.pf-snap-title { font-size: 13px; font-weight: 600; color: #1f1f1f; margin-bottom: 8px; padding-left: 8px; border-left: 3px solid #003eb3; }
.pf-kv-table td { padding: 8px 10px; }
.pf-kv-label { width: 92px; color: #8c8c8c; background: #fafafa; }
</style>
