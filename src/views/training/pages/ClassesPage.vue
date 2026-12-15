<template>
  <div>
    <PageHead title="班期管理">
      <button type="button" class="ui-btn ui-btn--primary" @click="openCreate">＋ 新建班期</button>
    </PageHead>

    <StatStrip :items="statItems" />

    <div class="ui-card" style="margin-bottom: 12px">
      <div class="ui-card__body" style="padding-bottom: 12px">
        <div class="pv-toolbar">
          <div class="pv-filters">
            <div class="pv-filter">
              <span class="pv-filter__label">课程</span>
              <select v-model="filters.courseId" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="c in store.courses" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">状态</span>
              <select v-model="filters.status" class="ui-select pv-filter__ctrl pv-filter__ctrl--sm" @change="apply">
                <option value="">全部</option>
                <option v-for="s in STATUS" :key="s" :value="s">{{ s }}</option>
              </select>
            </div>
            <div class="pv-filter">
              <span class="pv-filter__label">关键字</span>
              <input v-model="filters.kw" class="ui-input pv-filter__ctrl" placeholder="班期号 / 客户 / 点位" @keyup.enter="apply" />
            </div>
            <button type="button" class="ui-btn ui-btn--primary" @click="apply">查询</button>
            <button type="button" class="ui-btn ui-btn--soft" @click="reset">重置</button>
          </div>
        </div>
      </div>
    </div>

    <div class="ui-card">
      <div class="pv-table-wrap">
        <table class="ui-table ui-table--wide">
          <thead>
            <tr>
              <th>班期号</th>
              <th>课程 / 证书</th>
              <th>客户 / 点位</th>
              <th>起止 / 考核</th>
              <th>讲师</th>
              <th class="pv-num">报名 / 计划</th>
              <th class="pv-num">结业 / 发证</th>
              <th>计费方向</th>
              <th>状态</th>
              <th style="text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in pageRows" :key="c.id">
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main pv-strong">{{ c.id }}</div>
                  <div class="pv-cell__sub">{{ c.projectId || '无项目' }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ courseName(c.courseId) }}</div>
                  <div class="pv-cell__sub">{{ certName(c.courseId) }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ c.client }}</div>
                  <div class="pv-cell__sub">{{ c.site }}</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ c.start }} → {{ c.end }}</div>
                  <div class="pv-cell__sub">考核 {{ c.examDate }} · {{ c.days }} 天</div>
                </div>
              </td>
              <td>
                <div class="pv-cell">
                  <div class="pv-cell__main">{{ instructorName(c.instructorId) }}</div>
                  <div class="pv-cell__sub">{{ instructorType(c.instructorId) }}</div>
                </div>
              </td>
              <td class="pv-num">
                {{ c.enrolled }} / {{ c.planned }}
                <div class="pv-cell__sub">最少 {{ c.min }}</div>
              </td>
              <td class="pv-num">
                {{ c.finished }} / {{ c.certIssued }}
                <div class="pv-cell__sub">结业 / 发证</div>
              </td>
              <td><UiTag :text="c.dir === '客户付费' ? `客户 ¥${c.price}/人` : c.dir" :type="c.dir === '客户付费' ? 'primary' : 'default'" /></td>
              <td>
                <UiTag :text="c.status" :type="tagType(c.status)" />
                <div v-if="c.status === '延期' && c.deferReason" class="pv-cell__sub">{{ c.deferReason }}</div>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDetail(c)">详情</button>
                  <button v-if="['草稿', '报名中', '延期'].includes(c.status)" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="start(c)">
                    {{ c.status === '草稿' ? '开班' : c.status === '延期' ? '开班' : '开班' }}
                  </button>
                  <button v-if="['报名中', '进行中', '待考核', '延期'].includes(c.status)" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openFinish(c)">结课</button>
                  <button v-if="!['已完成', '已取消'].includes(c.status)" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openDefer(c)">延期/并班</button>
                  <button v-if="c.status === '已完成'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="toSettle(c)">{{ c.projectId && store.settleOfProject(c.projectId) ? '已出账' : '去结算' }}</button>
                  <button v-if="!['已完成', '已取消'].includes(c.status)" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="openCancel(c)">取消</button>
                </div>
              </td>
            </tr>
            <tr v-if="!pageRows.length"><td colspan="10" class="pv-empty-cell">没有符合条件的班期</td></tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="page" v-model:size="size" :total="filtered.length" />
    </div>

    <UiModal v-model="createOpen" title="新建班期" size="lg">
      <div class="pv-form-grid">
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">归属项目</span>
          <select v-model="form.projectId" class="ui-select">
            <option v-for="p in store.projects" :key="p.id" :value="p.id">{{ p.id }} · {{ p.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">课程</span>
          <select v-model="form.courseId" class="ui-select">
            <option v-for="c in store.courses" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">开始日期</span>
          <input v-model="form.start" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">结束日期</span>
          <input v-model="form.end" type="date" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">讲师</span>
          <select v-model="form.instructorId" class="ui-select">
            <option v-for="i in store.instructors" :key="i.id" :value="i.id">{{ i.name }}</option>
          </select>
        </label>
        <label class="ui-field">
          <span class="ui-field__label">计划人数</span>
          <input v-model.number="form.planned" type="number" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">培训地点</span>
          <input v-model="form.site" class="ui-input" />
        </label>
        <label class="ui-field">
          <span class="ui-field__label">计费方向</span>
          <select v-model="form.dir" class="ui-select">
            <option value="客户付费">客户付费</option>
            <option value="含在服务费">含在服务费</option>
          </select>
        </label>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="createOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitCreate">创建班期</button>
      </template>
    </UiModal>

    <UiModal v-model="startBlockOpen" title="不满足开班条件" size="sm">
      <div class="ui-alert ui-alert--warning" style="margin: 0">
        当前报名 <b>{{ blockedCls?.enrolled }}</b> 人，低于最小开班人数 <b>{{ blockedCls?.min }}</b> 人。规则：报名人数不足不允许进入「进行中」，只能延期或并班。
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="startBlockOpen = false">关闭</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="goDeferFromBlock">去延期 / 并班</button>
      </template>
    </UiModal>

    <UiModal v-model="deferOpen" title="延期 / 并班" size="md">
      <template v-if="deferCls">
        <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
          班期 <b>{{ deferCls.id }}</b> · 报名 {{ deferCls.enrolled }} 人 / 最小 {{ deferCls.min }} 人
        </div>
        <div class="pv-filters" style="margin-bottom: 12px">
          <label class="ui-check">
            <input v-model="deferForm.way" type="radio" value="延期" />
            <span class="ui-check__box"></span>
            <span>延期（改期）</span>
          </label>
          <label class="ui-check">
            <input v-model="deferForm.way" type="radio" value="并班" />
            <span class="ui-check__box"></span>
            <span>并班（并入其他班期）</span>
          </label>
        </div>
        <div v-if="deferForm.way === '延期'" class="pv-form-grid">
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">新开始日期</span>
            <input v-model="deferForm.start" type="date" class="ui-input" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">新结束日期</span>
            <input v-model="deferForm.end" type="date" class="ui-input" />
          </label>
        </div>
        <div v-else class="pv-form-grid">
          <label class="ui-field" style="grid-column: 1 / -1">
            <span class="ui-field__label ui-field__label--required">并入班期</span>
            <select v-model="deferForm.mergeInto" class="ui-select">
              <option value="">请选择</option>
              <option v-for="o in mergeOptions" :key="o.id" :value="o.id">{{ o.id }} · {{ o.start }} · 已报名 {{ o.enrolled }}/{{ o.planned }}</option>
            </select>
            <span v-if="!mergeOptions.length" class="pv-muted-note">没有可并入的同课程班期</span>
          </label>
        </div>
        <label class="ui-field" style="margin-top: 12px">
          <span class="ui-field__label ui-field__label--required">原因</span>
          <input v-model="deferForm.reason" class="ui-input" placeholder="如 报名不足 / 客户改期" />
        </label>
        <p v-if="deferErr" class="ui-field__error" style="margin-top: 8px">{{ deferErr }}</p>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="deferOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitDefer">确认</button>
      </template>
    </UiModal>

    <UiModal v-model="cancelOpen" title="取消班期" size="sm">
      <template v-if="cancelCls">
        <div v-if="cancelCls.finished > 0" class="ui-alert ui-alert--error" style="margin-bottom: 10px">
          已结业 {{ cancelCls.finished }} 人、已发证 {{ cancelCls.certIssued }} 张：取消将联动作废这些证书，需重新取证。
        </div>
        <div v-if="cancelCls.enrolled - cancelCls.finished > 0" class="ui-alert ui-alert--warning" style="margin-bottom: 10px">
          有 {{ cancelCls.enrolled - cancelCls.finished }} 人已报名未结业，取消后需生成退费单。
        </div>
        <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
          班期 <b>{{ cancelCls.id }}</b> · {{ cancelCls.start }} 至 {{ cancelCls.end }}
        </div>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">取消原因</span>
          <input v-model="cancelForm.reason" class="ui-input" placeholder="如 客户取消 / 人数不足" />
        </label>
        <label class="ui-field" style="margin-top: 10px">
          <span class="ui-field__label">备注</span>
          <textarea v-model="cancelForm.note" class="ui-textarea" rows="2"></textarea>
        </label>
        <p v-if="cancelErr" class="ui-field__error" style="margin-top: 8px">{{ cancelErr }}</p>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="cancelOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitCancel">确认取消</button>
      </template>
    </UiModal>

    <UiModal v-model="finishOpen" :title="`录入结课 · ${finishCls?.id || ''}`" size="lg">
      <template v-if="finishCls">
        <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
          班期 <b>{{ finishCls.id }}</b> · {{ courseName(finishCls.courseId) }} · 报名 {{ finishCls.enrolled }} 人
          <span style="margin-left: 8px; color: #8c8c8c">{{ finishCls.projectId }} · 计费方向 {{ finishCls.dir }}</span>
        </div>
        <div class="pv-form-grid">
          <label class="ui-field">
            <span class="ui-field__label ui-field__label--required">结业人数</span>
            <input v-model.number="finishForm.graduate" type="number" min="0" :max="finishCls.enrolled" class="ui-input" />
          </label>
          <label class="ui-field">
            <span class="ui-field__label">客户确认人数</span>
            <input v-model.number="finishForm.confirm" type="number" min="0" class="ui-input" />
          </label>
        </div>
        <label class="ui-field" style="margin-top: 10px">
          <span class="ui-field__label">差异原因（确认少于结业时必填）</span>
          <select v-model="finishForm.reason" class="ui-select">
            <option value="">请选择</option>
            <option>缺勤超 1/3，未达考核</option>
            <option>未通过考核</option>
            <option>证书未出</option>
            <option>客户名单变动</option>
            <option>学员中途退班</option>
          </select>
        </label>
        <div class="ui-desc pv-kv pv-kv--2" style="margin-top: 12px">
          <div class="ui-desc__item">
            <div class="ui-desc__label">计费人数（min 结业, 确认）</div>
            <div class="ui-desc__value">{{ finishPreview.qty }} 人</div>
          </div>
          <div class="ui-desc__item">
            <div class="ui-desc__label">预计应收（含税）</div>
            <div class="ui-desc__value pv-strong">{{ money(finishPreview.amount) }}</div>
          </div>
        </div>
        <div class="ui-alert ui-alert--info" style="margin-top: 12px">
          <template v-if="finishCls.dir === '客户付费'">
            结课后生成「班期结课」计费事件，归集账期 = 结课日所在月；客户确认少于结业时另生成一条负数「确认差异」事件。
          </template>
          <template v-else>
            本班期计费方向为「{{ finishCls.dir }}」：不生成应收，只把讲师、场地、教材成本计入项目毛利。
          </template>
        </div>
        <p v-if="finishErr" class="ui-field__error" style="margin-top: 8px">{{ finishErr }}</p>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="finishOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitFinish">确认结课并生成事件</button>
      </template>
    </UiModal>

    <UiModal v-model="importOpen" :title="`批量导入学员 · ${cls?.id || ''}`" size="lg">
      <div class="ui-alert ui-alert--info" style="margin-bottom: 10px">
        每行一条：<b>姓名,身份证号,手机号</b>。按身份证校验格式与年龄（18–60 岁），同班期重复报名会被拦截；资格不合格的进入「待审核」。
      </div>
      <label class="ui-field">
        <span class="ui-field__label">粘贴学员名单</span>
        <textarea v-model="importText" class="ui-textarea" rows="6" placeholder="每行：姓名,身份证号,手机号"></textarea>
      </label>
      <div class="ui-alert ui-alert--info" style="margin-top: 10px">
        可导入 <b>{{ importResult.ok.length }}</b> 人
        <template v-if="importResult.bad">，其中资格不合格 <b>{{ importResult.bad }}</b> 人（进待审核）</template>
        <div v-if="importResult.errs.length" style="margin-top: 6px; color: #cf1322">
          <div v-for="(er, i) in importResult.errs" :key="i">{{ er }}</div>
        </div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="importOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitImport">导入</button>
      </template>
    </UiModal>

    <UiModal v-model="resultOpen" :title="resultEdit?.id ? `录入成绩 · ${resultEdit.name}` : ''" size="sm">
      <template v-if="resultEdit">
        <div class="ui-alert ui-alert--info" style="margin-bottom: 10px">
          学员 <b>{{ resultEdit.name }}</b> · 历次成绩 {{ resultEdit.attempts?.length ? resultEdit.attempts.join(' / ') : '—' }}（最多 2 次）
        </div>
        <label class="ui-field">
          <span class="ui-field__label ui-field__label--required">成绩（0–100）</span>
          <input v-model.number="resultForm.score" type="number" min="0" max="100" class="ui-input" />
        </label>
        <label class="ui-field" style="margin-top: 10px">
          <span class="ui-field__label ui-field__label--required">考核结论</span>
          <select v-model="resultForm.conclusion" class="ui-select">
            <option>通过</option>
            <option>不通过</option>
            <option>免考</option>
            <option>缺考</option>
          </select>
        </label>
        <p v-if="resultErr" class="ui-field__error" style="margin-top: 8px">{{ resultErr }}</p>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="resultOpen = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="submitResult">保存成绩</button>
      </template>
    </UiModal>

    <UiModal v-model="detailOpen" :title="cls ? `班期 ${cls.id}` : '班期详情'" size="xl">
      <template v-if="cls">
        <div class="ui-alert ui-alert--warning" v-if="cls.status === '延期'" style="margin-bottom: 10px">
          已从 {{ cls.deferFrom || '原排期' }} 延期至 {{ cls.start }}，原因：{{ cls.deferReason || '—' }}
        </div>
        <div class="ui-alert ui-alert--warning" v-if="['报名中', '延期', '草稿'].includes(cls.status) && cls.enrolled < cls.min" style="margin-bottom: 10px">
          当前报名 {{ cls.enrolled }} 人，低于最小开班人数 {{ cls.min }} 人，不允许开班，请延期或并班。
        </div>
        <div class="ui-desc pv-kv pv-kv--4" style="margin-bottom: 12px">
          <div class="ui-desc__item"><div class="ui-desc__label">所属项目</div><div class="ui-desc__value">{{ cls.projectId || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">关联需求</div><div class="ui-desc__value">{{ cls.needId || '—' }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">课程 / 证书</div><div class="ui-desc__value">{{ courseName(cls.courseId) }} · {{ certName(cls.courseId) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">讲师</div><div class="ui-desc__value">{{ instructorName(cls.instructorId) }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">计费方向</div><div class="ui-desc__value">{{ cls.dir === '客户付费' ? `客户付费 ¥${cls.price}/人` : cls.dir }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">报名 / 计划 / 最小</div><div class="ui-desc__value">{{ cls.enrolled }} / {{ cls.planned }} / {{ cls.min }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">结业 / 发证</div><div class="ui-desc__value">{{ cls.finished }} / {{ cls.certIssued }}</div></div>
          <div class="ui-desc__item"><div class="ui-desc__label">考核日</div><div class="ui-desc__value">{{ cls.examDate }} · {{ cls.start }} ~ {{ cls.end }}</div></div>
        </div>
        <div class="ui-tabs" style="margin-bottom: 14px">
          <button
            v-for="t in DETAIL_TABS"
            :key="t"
            type="button"
            class="ui-tabs__tab"
            :aria-selected="dtab === t"
            @click="dtab = t"
          >{{ t }}</button>
        </div>

        <template v-if="dtab === '学员名单'">
          <div class="ui-alert ui-alert--info" style="margin-bottom: 10px">
            本班期报名 <b>{{ classEnrolls.length }}</b> 人，资格合格 <b>{{ qualifiedCount }}</b> 人，计划 {{ cls.planned }} 人。同一班期不允许重复报名（按身份证去重），不合格不能进入「已报名」。
          </div>
          <div class="pv-toolbar" style="margin-bottom: 10px">
            <div></div>
            <button type="button" class="ui-btn ui-btn--primary" @click="openImport">批量导入学员</button>
          </div>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead><tr><th>学员 / 身份证</th><th>手机</th><th>来源</th><th>资格校验</th><th class="pv-num">应收</th><th>状态</th><th style="text-align: right">操作</th></tr></thead>
              <tbody>
                <tr v-for="e in classEnrolls" :key="e.id">
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">{{ e.name }}</div>
                      <div class="pv-cell__sub">{{ e.idNo }}</div>
                    </div>
                  </td>
                  <td>{{ e.phone || '—' }}</td>
                  <td>{{ e.source }}</td>
                  <td>
                    <UiTag :text="e.qualified ? '资格合格' : '资格不合格'" :type="e.qualified ? 'success' : 'danger'" />
                    <div v-if="!e.qualified && e.qualifyNote" class="pv-cell__sub">{{ e.qualifyNote }}</div>
                  </td>
                  <td class="pv-num">{{ enrollFee(e) ? money(enrollFee(e)) : '免费' }}</td>
                  <td><UiTag :text="e.status" :type="tagType(e.status)" /></td>
                  <td>
                    <div class="pv-ops">
                      <button v-if="e.status === '待审核'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="approveEnroll(e)">通过</button>
                      <button v-if="e.status === '待审核'" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="rejectEnroll(e)">退回</button>
                      <button v-if="!['已结业', '已退班'].includes(e.status)" type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="removeEnroll(e)">退班</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!classEnrolls.length"><td colspan="7" class="pv-empty-cell">尚未导入学员，点右上角「批量导入学员」</td></tr>
              </tbody>
            </table>
          </div>
        </template>

        <template v-else-if="dtab === '签到登记'">
          <div class="ui-alert ui-alert--info" style="margin-bottom: 10px">
            缺勤超过 1/3 课时的学员不能进入「已考核」，需补课后重新签到。当前 <b>{{ lowAttendCount }}</b> 人出勤不足。
          </div>
          <div class="pv-table-wrap">
            <table class="ui-table">
              <thead>
                <tr>
                  <th>学员</th>
                  <th v-for="d in cls.days" :key="d">第 {{ d }} 天<div class="pv-cell__sub">{{ addDaysStr(cls.start, d - 1) }}</div></th>
                  <th class="pv-num">出勤</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="e in activeEnrolls" :key="e.id">
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">{{ e.name }}</div>
                      <div class="pv-cell__sub">{{ e.idNo }}</div>
                    </div>
                  </td>
                  <td v-for="d in cls.days" :key="d">
                    <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="toggleAttend(e, d)">
                      <UiTag :text="isPresent(e, d) ? '已签到' : '未签到'" :type="isPresent(e, d) ? 'success' : 'default'" />
                    </button>
                  </td>
                  <td class="pv-num">{{ attendCount(e) }} / {{ cls.days }}</td>
                </tr>
                <tr v-if="!activeEnrolls.length"><td :colspan="cls.days + 2" class="pv-empty-cell">尚未导入学员</td></tr>
              </tbody>
            </table>
          </div>
        </template>

        <template v-else-if="dtab === '成绩与发证'">
          <div class="ui-alert ui-alert--info" style="margin-bottom: 10px">
            考核方式：<b>{{ courseAssess }}</b>。不通过可补考 1 次（累计 2 次）；通过或免考后才可发证，准入类证书需双人复核。
          </div>
          <div v-if="canFinishCls" class="pv-toolbar" style="margin-bottom: 10px">
            <div></div>
            <button type="button" class="ui-btn ui-btn--primary" @click="openFinish(cls)">结课（转已完成）</button>
          </div>
          <div class="pv-table-wrap pv-table-wrap--fit">
            <table class="ui-table">
              <thead><tr><th>学员 / 身份证</th><th>成绩（历次）</th><th>结论</th><th>证书</th><th style="text-align: right">操作</th></tr></thead>
              <tbody>
                <tr v-for="e in activeEnrolls" :key="e.id">
                  <td>
                    <div class="pv-cell">
                      <div class="pv-cell__main pv-strong">{{ e.name }}</div>
                      <div class="pv-cell__sub">{{ e.idNo }}</div>
                    </div>
                  </td>
                  <td>
                    <div class="pv-cell__main">{{ e.attempts?.length ? e.attempts.join(' / ') : '—' }}</div>
                    <div class="pv-cell__sub">{{ e.attempts?.length || 0 }} / 2 次</div>
                  </td>
                  <td>
                    <UiTag
                      :text="e.conclusion || '未考核'"
                      :type="e.conclusion === '通过' ? 'success' : e.conclusion === '不通过' ? 'danger' : e.conclusion === '免考' ? 'primary' : 'default'"
                    />
                  </td>
                  <td>
                    <template v-if="e.certStatus === '已发证'">
                      <UiTag text="已发证" type="success" />
                      <div class="pv-cell__sub">{{ e.certNo || '—' }}</div>
                    </template>
                    <UiTag v-else-if="e.certStatus === '待发证'" text="待发证" type="warning" />
                    <span v-else style="color: #8c8c8c">—</span>
                  </td>
                  <td>
                    <div class="pv-ops">
                      <button
                        v-if="e.conclusion !== '通过' && e.conclusion !== '免考'"
                        type="button"
                        class="ui-btn ui-btn--link ui-btn--sm"
                        @click="openResult(e)"
                      >{{ e.conclusion === '不通过' && (e.attempts?.length || 0) < 2 ? '补考' : '录入成绩' }}</button>
                      <button
                        v-else-if="e.certStatus !== '已发证'"
                        type="button"
                        class="ui-btn ui-btn--link ui-btn--sm"
                        @click="issueCert(e)"
                      >发证</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!activeEnrolls.length"><td colspan="5" class="pv-empty-cell">尚未导入学员</td></tr>
              </tbody>
            </table>
          </div>
        </template>

        <template v-else>
          <template v-if="!cls.projectId || !clsProject">
            <div class="ui-alert ui-alert--warning" style="margin: 0">该班期未挂培训项目，无法结算。请先在「培训项目」里从服务方案发起项目，再把班期挂进去。</div>
          </template>
          <template v-else>
            <div class="ui-alert ui-alert--info" style="margin-bottom: 12px">
              结算在<b>项目级</b>出账，班期只提供结业人数与成本。本项目下 {{ clsProject.classIds.length }} 个班期合并为一张账单，避免多班期多张单、客户重复对账。
            </div>
            <div class="cls-split">
              <div class="ui-card">
                <div class="ui-card__body">
                  <div class="cls-card-title">本班期</div>
                  <div class="ui-desc pv-kv pv-kv--2">
                    <div class="ui-desc__item"><div class="ui-desc__label">结业人数</div><div class="ui-desc__value">{{ cls.finished }} 人</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">计费方向</div><div class="ui-desc__value">{{ cls.dir }}</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">本班期应收</div><div class="ui-desc__value pv-strong">{{ cls.dir === '客户付费' ? money(classRevenue) : '—' }}</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">讲师 / 机构课酬（税前）</div><div class="ui-desc__value">{{ money(classTeach) }}</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">场地 / 物料</div><div class="ui-desc__value">{{ money(classSiteMat) }}</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">本班期成本</div><div class="ui-desc__value pv-strong">{{ money(classCost) }}</div></div>
                  </div>
                </div>
              </div>
              <div class="ui-card">
                <div class="ui-card__body">
                  <div class="cls-card-title">所属项目 {{ clsProject.id }}</div>
                  <div class="ui-desc pv-kv pv-kv--2">
                    <div class="ui-desc__item"><div class="ui-desc__label">项目应收（含税）</div><div class="ui-desc__value pv-strong">{{ money(projectGross) }}</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">项目成本</div><div class="ui-desc__value">{{ money(projectCost) }}</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">项目毛利</div><div class="ui-desc__value">{{ money(projectProfit) }}</div></div>
                    <div class="ui-desc__item"><div class="ui-desc__label">结算单</div><div class="ui-desc__value">{{ projectSettle ? `${projectSettle.id} · ${projectSettle.status}` : '未生成' }}</div></div>
                  </div>
                  <div class="pv-ops" style="margin-top: 12px">
                    <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="gotoProject">进入项目</button>
                    <button v-if="projectSettle" type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="gotoSettles">查看账单</button>
                    <button v-if="!projectSettle && cls.status === '已完成'" type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="toSettle(cls)">去出账</button>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </template>
      </template>
      <template #footer>
        <button v-if="cls && canFinishCls" type="button" class="ui-btn ui-btn--primary" @click="openFinish(cls)">录入结课</button>
        <button type="button" class="ui-btn ui-btn--default" @click="detailOpen = false">返回班期列表</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import UiTag from '@/components/ui/UiTag.vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import StatStrip from '../components/StatStrip.vue'
import { useTrainingStore } from '@/stores/training'
import { tagType, money, todayStr } from '../status'
import { toastOk, toastWarn, toastErr } from '@/utils/toast'

const store = useTrainingStore()
const router = useRouter()
const STATUS = ['草稿', '报名中', '延期', '进行中', '待考核', '已完成', '已取消']
const DETAIL_TABS = ['学员名单', '签到登记', '成绩与发证', '结算归属']

const filters = reactive({ courseId: '', status: '', kw: '' })
const applied = reactive({ courseId: '', status: '', kw: '' })
const page = ref(1)
const size = ref(10)

const filtered = computed(() => {
  let list = store.classes.slice()
  if (applied.courseId) list = list.filter((c) => c.courseId === applied.courseId)
  if (applied.status) list = list.filter((c) => c.status === applied.status)
  if (applied.kw) {
    const k = applied.kw.toLowerCase()
    list = list.filter((c) => `${c.id} ${c.client} ${c.site}`.toLowerCase().includes(k))
  }
  return list
})
const pageRows = computed(() => filtered.value.slice((page.value - 1) * size.value, page.value * size.value))

function apply() {
  Object.assign(applied, filters)
  page.value = 1
}
function reset() {
  Object.assign(filters, { courseId: '', status: '', kw: '' })
  apply()
}
function courseName(id) {
  return store.courseById(id)?.name || '—'
}
function certName(courseId) {
  const course = store.courseById(courseId)
  return course ? (store.certifyType(course.certCode)?.name || '—') : '—'
}
function instructorName(id) {
  return store.instructorById(id)?.name || '—'
}
function instructorType(id) {
  const i = store.instructorById(id)
  return i ? (i.type === '内部' ? '内部' : '外聘') : '—'
}
function addDaysStr(date, days) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const statItems = computed(() => {
  const open = store.classes.filter((c) => c.status === '报名中').length
  const enrolled = store.classes.filter((c) => ['报名中', '草稿', '进行中', '待考核', '延期'].includes(c.status)).reduce((s, c) => s + (Number(c.enrolled) || 0), 0)
  const toExam = store.classes.filter((c) => ['进行中', '待考核'].includes(c.status) || (c.status === '已完成' && c.finished < c.enrolled)).length
  const toSettle = store.classes.filter((c) => c.status === '已完成' && (store.eventsOfClass(c.id).some((e) => e.status === '待出账') || (!c.projectId || !store.settleOfProject(c.projectId)))).length
  return [
    { label: '报名中班期', value: `${open}<span style="font-size:12px;font-weight:400"> 个</span>`, tone: 'primary' },
    { label: '在册学员', value: `${enrolled}<span style="font-size:12px;font-weight:400"> 人</span>` },
    { label: '待考核', value: `${toExam}<span style="font-size:12px;font-weight:400"> 个</span>` },
    { label: '待生成结算', value: `${toSettle}<span style="font-size:12px;font-weight:400"> 个</span>`, tone: toSettle ? 'warn' : '' }
  ]
})

const createOpen = ref(false)
const form = reactive({ projectId: '', courseId: 'C01', start: todayStr(), end: todayStr(), instructorId: 'I01', planned: 30, site: '', dir: '客户付费' })
function openCreate() {
  Object.assign(form, { projectId: store.projects[0]?.id || '', courseId: 'C01', start: todayStr(), end: todayStr(), instructorId: 'I01', planned: 30, site: '', dir: '客户付费' })
  createOpen.value = true
}
function submitCreate() {
  const p = store.projectById(form.projectId)
  store.addClass({
    ...form,
    client: p?.customer || '',
    planItemId: p?.planItemId || '',
    price: form.dir === '客户付费' ? (store.courseById(form.courseId)?.price || 0) : 0,
    status: '报名中'
  })
  createOpen.value = false
  toastOk('班期已创建')
  page.value = 1
}

/* ---------- 开班 ---------- */
const startBlockOpen = ref(false)
const blockedCls = ref(null)
function start(c) {
  if (c.status === '已完成' || c.status === '已取消') return
  if (c.enrolled < c.min) {
    blockedCls.value = c
    startBlockOpen.value = true
    return
  }
  store.startClass(c.id)
  toastOk(`班期 ${c.id} 已开班`)
}
function goDeferFromBlock() {
  startBlockOpen.value = false
  if (blockedCls.value) openDefer(blockedCls.value)
}

/* ---------- 延期 / 并班 ---------- */
const deferOpen = ref(false)
const deferCls = ref(null)
const deferErr = ref('')
const deferForm = reactive({ way: '延期', start: '', end: '', mergeInto: '', reason: '' })
const mergeOptions = computed(() => {
  if (!deferCls.value) return []
  return store.classes.filter((x) => x.id !== deferCls.value.id && x.courseId === deferCls.value.courseId && ['报名中', '草稿', '延期'].includes(x.status))
})
function openDefer(c) {
  deferCls.value = c
  Object.assign(deferForm, {
    way: '延期',
    start: addDaysStr(c.start, 14),
    end: addDaysStr(c.end, 14),
    mergeInto: '',
    reason: ''
  })
  deferErr.value = ''
  deferOpen.value = true
}
function submitDefer() {
  const c = deferCls.value
  if (!c) return
  deferErr.value = ''
  if (!deferForm.reason.trim()) { deferErr.value = '必须填写原因'; return }
  if (deferForm.way === '延期') {
    if (!deferForm.start || !deferForm.end || deferForm.end < deferForm.start) {
      deferErr.value = '日期不合法'
      return
    }
    store.postponeClass(c.id, { start: deferForm.start, end: deferForm.end, reason: deferForm.reason.trim() })
    toastOk(`班期已延期至 ${deferForm.start}`)
  } else {
    const target = store.classById(deferForm.mergeInto)
    if (!target) { deferErr.value = '没有可并入的班期'; return }
    if (target.enrolled + c.enrolled > target.planned) {
      deferErr.value = '并入后超出目标班期计划人数'
      return
    }
    store.postponeClass(c.id, { mergeInto: target.id, reason: deferForm.reason.trim() })
    toastOk(`已并入 ${target.id}，原班期取消`)
  }
  deferOpen.value = false
}

/* ---------- 取消 ---------- */
const cancelOpen = ref(false)
const cancelCls = ref(null)
const cancelErr = ref('')
const cancelForm = reactive({ reason: '', note: '' })
function openCancel(c) {
  cancelCls.value = c
  Object.assign(cancelForm, { reason: '', note: '' })
  cancelErr.value = ''
  cancelOpen.value = true
}
function submitCancel() {
  const c = cancelCls.value
  if (!c) return
  if (!cancelForm.reason.trim()) { cancelErr.value = '必须填写取消原因'; return }
  if (c.certIssued > 0) {
    store.enrollsOfClass(c.id).forEach((e) => {
      if (e.certNo) store.voidCert(e.certNo, '班期取消联动')
    })
  }
  store.cancelClass(c.id, cancelForm.reason.trim() + (cancelForm.note.trim() ? `（${cancelForm.note.trim()}）` : ''))
  cancelOpen.value = false
  toastWarn(`班期 ${c.id} 已取消`)
}

/* ---------- 结课 ---------- */
const finishOpen = ref(false)
const finishCls = ref(null)
const finishErr = ref('')
const finishForm = reactive({ graduate: 0, confirm: 0, reason: '' })
function openFinish(c) {
  finishCls.value = c
  Object.assign(finishForm, { graduate: c.enrolled, confirm: c.enrolled, reason: '' })
  finishErr.value = ''
  finishOpen.value = true
  detailOpen.value = false
}
const finishItem = computed(() => {
  const c = finishCls.value
  if (!c) return { price: 0, include: 0, overPrice: 0, dir: '含在服务费' }
  const p = store.projectById(c.projectId)
  const plan = p ? store.planById(p.planId) : null
  const it = plan ? (plan.items || []).find((x) => x.id === (c.planItemId || p.planItemId)) : null
  return {
    dir: c.dir || (it ? it.dir : '含在服务费'),
    price: it ? Number(it.price) : (Number(c.price) || 0),
    include: it ? Number(it.include) || 0 : 0,
    overPrice: it ? Number(it.overPrice) || 0 : 0
  }
})
const finishPreview = computed(() => {
  const it = finishItem.value
  const g = Math.max(0, Number(finishForm.graduate) || 0)
  const cf = finishForm.confirm === '' || finishForm.confirm == null ? g : Math.max(0, Number(finishForm.confirm) || 0)
  const qty = Math.max(0, Math.min(g, cf))
  const base = it.include > 0 ? Math.min(qty, it.include) : qty
  const extra = it.include > 0 ? Math.max(0, qty - it.include) : 0
  const over = it.overPrice > 0 ? it.overPrice : it.price
  const amount = it.dir === '客户付费' ? Math.round(base * it.price + extra * over) : 0
  return { qty, amount }
})
function submitFinish() {
  const c = finishCls.value
  if (!c) return
  finishErr.value = ''
  const grad = Number(finishForm.graduate) || 0
  const conf = finishForm.confirm === '' || finishForm.confirm == null ? grad : Number(finishForm.confirm) || 0
  if (grad < 0 || grad > c.enrolled) { finishErr.value = `结业人数应在 0–${c.enrolled} 之间`; return }
  if (conf < grad && !finishForm.reason) { finishErr.value = '确认人数少于结业必须选择原因'; return }
  const period = store.finishClass(c.id, { graduate: grad, confirm: conf, reason: finishForm.reason })
  finishOpen.value = false
  const dir = finishItem.value.dir
  toastOk(dir === '客户付费' ? `已结课，生成计费事件（账期 ${period}）` : '已结课，成本已计入项目，不出应收')
}

/* ---------- 详情 ---------- */
const detailOpen = ref(false)
const cls = ref(null)
const dtab = ref('学员名单')
function openDetail(c) {
  cls.value = c
  dtab.value = '学员名单'
  detailOpen.value = true
}
const classEnrolls = computed(() => (cls.value ? store.enrollsOfClass(cls.value.id) : []))
const activeEnrolls = computed(() => classEnrolls.value.filter((e) => e.status !== '已退班'))
const qualifiedCount = computed(() => classEnrolls.value.filter((e) => e.qualified).length)
const canFinishCls = computed(() => !!cls.value && ['报名中', '进行中', '待考核', '延期'].includes(cls.value.status))
const courseAssess = computed(() => (cls.value ? (store.courseById(cls.value.courseId)?.assess || '—') : '—'))
function enrollFee(e) {
  if (!cls.value) return 0
  return cls.value.dir === '客户付费' ? Number(cls.value.price) || 0 : 0
}
function isPresent(e, day) {
  if (!e.att) {
    const list = []
    if (['已考核', '已结业'].includes(e.status)) {
      for (let i = 1; i <= (cls.value?.days || 0); i++) list.push(i)
    }
    e.att = list
  }
  return e.att.includes(day)
}
function attendCount(e) {
  if (!e.att) isPresent(e, 1)
  return (e.att || []).length
}
function toggleAttend(e, day) {
  const list = (e.att || []).slice()
  const idx = list.indexOf(day)
  if (idx >= 0) list.splice(idx, 1)
  else list.push(day)
  store.updateEnroll(e.id, { att: list })
}
const lowAttendCount = computed(() => {
  if (!cls.value) return 0
  return activeEnrolls.value.filter((e) => attendCount(e) < Math.ceil(cls.value.days * 2 / 3)).length
})

function approveEnroll(e) {
  store.updateEnroll(e.id, { status: '已报名', qualified: true })
  toastOk(`${e.name} 已通过资格审核`)
}
function rejectEnroll(e) {
  store.updateEnroll(e.id, { status: '已退班' })
  toastWarn(`${e.name} 已退回`)
}
function removeEnroll(e) {
  store.updateEnroll(e.id, { status: '已退班' })
  toastWarn(`${e.name} 已退班`)
}

const importOpen = ref(false)
const importText = ref('')
const importResult = computed(() => {
  const c = cls.value
  const lines = importText.value.split(/\n/)
  const ok = []
  const errs = []
  const exists = {}
  const seen = {}
  if (c) {
    store.enrollsOfClass(c.id).forEach((e) => { if (e.status !== '已退班') exists[e.idNo] = true })
  }
  lines.forEach((raw, n) => {
    const line = raw.replace(/\r/g, '').trim()
    if (!line) return
    const p = line.split(/[,，\t]/)
    const name = (p[0] || '').trim()
    const idNo = (p[1] || '').trim().toUpperCase()
    const phone = (p[2] || '').trim()
    if (!name) { errs.push(`第 ${n + 1} 行：姓名缺失`); return }
    if (!/^\d{17}[\dX]$/.test(idNo)) { errs.push(`第 ${n + 1} 行 ${name}：身份证格式错误`); return }
    if (exists[idNo]) { errs.push(`第 ${n + 1} 行 ${name}：该身份证已在本班期报名`); return }
    if (seen[idNo]) { errs.push(`第 ${n + 1} 行 ${name}：本次导入内重复`); return }
    seen[idNo] = true
    const birth = idNo.slice(6, 14)
    const year = Number(birth.slice(0, 4))
    const age = new Date().getFullYear() - year
    const qualified = age >= 18 && age <= 60
    ok.push({ name, idNo, phone, qualified, qualifyNote: qualified ? '' : `年龄 ${age} 岁，不符合 18–60 岁` })
  })
  return { ok, errs, bad: ok.filter((x) => !x.qualified).length }
})
function openImport() {
  importText.value = ''
  importOpen.value = true
}
function submitImport() {
  const c = cls.value
  if (!c) return
  const res = importResult.value
  if (!res.ok.length) {
    toastErr(`没有可导入的有效行${res.errs.length ? '：' + res.errs[0] : ''}`)
    return
  }
  res.ok.forEach((p) => {
    store.addEnroll({
      classId: c.id,
      name: p.name,
      idNo: p.idNo,
      phone: p.phone || '—',
      source: '客户名单',
      qualified: p.qualified,
      qualifyNote: p.qualifyNote,
      status: p.qualified ? '已报名' : '待审核'
    })
  })
  c.enrolled = store.enrollsOfClass(c.id).filter((e) => e.status !== '已退班').length
  importOpen.value = false
  toastOk(`已导入 ${res.ok.length} 人`)
}

/* ---------- 成绩与发证 ---------- */
const resultOpen = ref(false)
const resultEdit = ref(null)
const resultErr = ref('')
const resultForm = reactive({ score: 60, conclusion: '通过' })
function openResult(e) {
  resultEdit.value = e
  if (e.conclusion === '不通过') {
    resultForm.score = 60
    resultForm.conclusion = '通过'
  } else {
    resultForm.score = 60
    resultForm.conclusion = '通过'
  }
  resultErr.value = ''
  resultOpen.value = true
}
function submitResult() {
  const e = resultEdit.value
  if (!e) return
  const score = Number(resultForm.score)
  if (Number.isNaN(score) || score < 0 || score > 100) { resultErr.value = '成绩应在 0–100 之间'; return }
  const attempts = (e.attempts || []).slice()
  if (attempts.length >= 2) { resultErr.value = '累计考试已达 2 次，不能再次录入'; return }
  attempts.push(score)
  const pass = resultForm.conclusion === '通过' || resultForm.conclusion === '免考'
  store.updateEnroll(e.id, {
    attempts,
    conclusion: resultForm.conclusion,
    certStatus: pass ? '待发证' : '—'
  })
  const c = cls.value
  if (c && pass) c.status = c.status === '报名中' || c.status === '进行中' || c.status === '延期' ? '待考核' : c.status
  resultOpen.value = false
  toastOk(`${e.name} 成绩已录入`)
}
function issueCert(e) {
  if (!['通过', '免考'].includes(e.conclusion)) {
    toastWarn('通过或免考后才可发证')
    return
  }
  store.issueClassCert(e.id)
  toastOk(`${e.name} 已发证`)
}
function gotoProject() {
  if (!cls.value?.projectId) return
  detailOpen.value = false
  router.push({ name: 'module-page', params: { module: 'training', page: '培训项目' } })
}
function gotoSettles() {
  detailOpen.value = false
  router.push({ name: 'module-page', params: { module: 'training', page: '培训出账' } })
}

/* ---------- 结算归属 ---------- */
const clsProject = computed(() => (cls.value?.projectId ? store.projectById(cls.value.projectId) : null))
const classEvents = computed(() => (cls.value ? store.eventsOfClass(cls.value.id) : []))
const classRevenue = computed(() => classEvents.value.reduce((a, e) => a + (Number(e.amount) || 0), 0))
const classPay = computed(() => (cls.value ? store.payrollsOfClass(cls.value.id) : []))
const classTeach = computed(() => classPay.value.reduce((a, p) => a + (Number(p.gross) || 0), 0))
const classSiteMat = computed(() => (cls.value ? (Number(cls.value.days) || 0) * 600 + (Number(cls.value.enrolled) || 0) * 40 : 0))
const classCost = computed(() => classTeach.value + classSiteMat.value)
const projectEvents = computed(() => (clsProject.value ? store.eventsOfProject(clsProject.value.id) : []))
const projectGross = computed(() => projectEvents.value.reduce((a, e) => a + (Number(e.amount) || 0), 0))
const projectCost = computed(() => {
  const byPay = clsProject.value ? store.payrollsOfProject(clsProject.value.id).reduce((a, p) => a + (Number(p.gross) || 0), 0) : 0
  const byCls = clsProject.value ? store.classesOfProject(clsProject.value.id).reduce((a, c) => a + (Number(c.days) || 0) * 600 + (Number(c.enrolled) || 0) * 40, 0) : 0
  return byPay + byCls
})
const projectProfit = computed(() => projectGross.value - projectCost.value)
const projectSettle = computed(() => (clsProject.value ? store.settleOfProject(clsProject.value.id) : null))

function toSettle(c) {
  if (!c.projectId) {
    toastWarn('该班期未挂培训项目，无法结算')
    return
  }
  const exists = store.settleOfProject(c.projectId)
  if (exists) {
    toastOk('该项目已生成结算单')
    gotoSettles()
    return
  }
  const periods = store.billablePeriods(c.projectId)
  const id = store.generateSettle(c.projectId, periods[0] || '')
  if (!id) {
    if (!store.projectById(c.projectId)?.settleId) toastWarn('该项目暂无可出账的结课事件')
    gotoSettles()
    return
  }
  toastOk(`结算单 ${id} 已生成`)
  detailOpen.value = false
  router.push({ name: 'module-page', params: { module: 'training', page: '培训出账' } })
}
</script>

<style scoped>
.cls-split { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.cls-card-title { font-size: 14px; font-weight: 600; margin-bottom: 12px; }
@media (max-width: 900px) { .cls-split { grid-template-columns: 1fr; } }
</style>
