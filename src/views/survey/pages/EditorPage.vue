<template>
  <div class="sv-editor">
    <!-- 顶部工具栏 -->
    <div class="sv-editor__bar">
      <button type="button" class="ui-btn ui-btn--text ui-btn--sm sv-editor__back" @click="goBack">
        <SurveyIcon name="arrow-left" :size="15" />返回列表
      </button>
      <input
        v-model="form.title"
        class="sv-editor__title"
        maxlength="100"
        placeholder="请输入问卷标题"
        aria-label="问卷标题"
      />
      <span class="sv-editor__hint">标题必填 · 最长100字</span>
      <div class="sv-editor__bar-right">
        <span class="sv-save" :class="{ 'is-dirty': dirty }">
          <span class="sv-save__dot"></span>{{ dirty ? '未保存' : '已保存' }}
        </span>
        <div class="ui-segmented" role="tablist" aria-label="画布宽度">
          <button type="button" role="tab" :aria-selected="device === 'pc'" @click="device = 'pc'">
            <SurveyIcon name="monitor" :size="14" />桌面
          </button>
          <button type="button" role="tab" :aria-selected="device === 'phone'" @click="device = 'phone'">
            <SurveyIcon name="smartphone" :size="14" />手机
          </button>
        </div>
        <button type="button" class="ui-btn ui-btn--default" @click="openPreview">
          <SurveyIcon name="eye" :size="14" />预览
        </button>
        <button type="button" class="ui-btn ui-btn--default" @click="persist(true)">
          <SurveyIcon name="save" :size="14" />保存
        </button>
        <button type="button" class="ui-btn ui-btn--primary" @click="openPublish">
          <SurveyIcon name="send" :size="14" />发布
        </button>
      </div>
    </div>

    <!-- 三栏编辑区 -->
    <div v-if="!previewing" class="sv-editor__grid">
      <!-- 左侧：问卷设置 + 题目列表 -->
      <aside class="sv-editor__pane sv-editor__left">
        <div class="sv-ed-settings">
          <div class="sv-ed-panehead">
            <span><SurveyIcon name="edit" :size="14" />问卷设置</span>
            <UiTag
              :text="SURVEY_STATUS[form.status]"
              :type="form.status === 'active' ? 'primary' : 'default'"
              :class="{ 'sv-tag--closed': form.status === 'closed' }"
            />
          </div>
          <div class="sv-ed-form">
            <div class="sv-ed-field">
              <label>问卷标题 <i>*</i></label>
              <input v-model="form.title" class="ui-input" maxlength="100" placeholder="请输入问卷标题" />
            </div>
            <div class="sv-ed-field">
              <label>问卷说明</label>
              <textarea
                v-model="form.desc"
                class="ui-input sv-ed-textarea"
                rows="2"
                maxlength="300"
                placeholder="向填写人说明问卷目的与注意事项"
              ></textarea>
            </div>
            <div class="sv-ed-row">
              <div class="sv-ed-field">
                <label>问卷类型</label>
                <select v-model="form.type" class="ui-select">
                  <option v-for="t in SURVEY_TYPE_OPTIONS" :key="t" :value="t">{{ t }}</option>
                </select>
              </div>
              <div class="sv-ed-field">
                <label>预计用时（分钟）</label>
                <input v-model.number="form.minutes" type="number" min="1" max="120" class="ui-input" />
              </div>
            </div>
            <div class="sv-ed-anon">
              <div>
                <b>匿名收集</b>
                <span>开启后隐藏填写者身份，仅记录作答内容</span>
              </div>
              <button
                type="button"
                class="ui-switch sv-switch"
                :class="{ 'ui-switch--on': form.anonymous }"
                role="switch"
                :aria-checked="form.anonymous"
                aria-label="匿名收集"
                data-switch="anonymous"
                @click="form.anonymous = !form.anonymous"
              ></button>
            </div>
            <div class="sv-ed-row">
              <div class="sv-ed-field">
                <label>开始时间</label>
                <input v-model="form.start" type="date" class="ui-input" />
              </div>
              <div class="sv-ed-field">
                <label>截止时间</label>
                <input v-model="form.end" type="date" class="ui-input" />
              </div>
            </div>
          </div>
        </div>

        <div class="sv-ed-qhead">
          <span><SurveyIcon name="list" :size="14" />题目列表 <em class="sv-num">{{ questions.length }}</em></span>
          <button type="button" class="sv-ed-iconbtn" title="添加题目" aria-label="添加题目" @click="addQuestion()">
            <SurveyIcon name="plus" :size="16" />
          </button>
        </div>
        <div class="sv-ed-qlist">
          <div
            v-for="(q, idx) in questions"
            :key="q.id"
            class="sv-qcard"
            :class="{ 'is-on': q.id === activeId, 'is-dragging': dragId === q.id }"
            draggable="true"
            :data-qid="q.id"
            @click="selectQuestion(q.id)"
            @dragstart="onDragStart($event, q.id)"
            @dragover.prevent="onDragOver($event, q.id)"
            @drop.prevent="onDrop($event, q.id)"
            @dragend="onDragEnd"
          >
            <span class="sv-qcard__grip" title="拖拽调整顺序"><SurveyIcon name="grip" :size="14" /></span>
            <div class="sv-qcard__body">
              <div class="sv-qcard__top">
                <span class="sv-qcard__no sv-num">Q{{ idx + 1 }}</span>
                <span class="sv-qcard__type">{{ typeLabel(q.type) }}</span>
                <span class="sv-qcard__ops">
                  <button
                    type="button"
                    title="上移"
                    aria-label="上移题目"
                    :disabled="idx === 0"
                    @click.stop="moveQuestion(idx, -1)"
                  ><SurveyIcon name="arrow-up" :size="13" /></button>
                  <button
                    type="button"
                    title="下移"
                    aria-label="下移题目"
                    :disabled="idx === questions.length - 1"
                    @click.stop="moveQuestion(idx, 1)"
                  ><SurveyIcon name="arrow-down" :size="13" /></button>
                  <button type="button" title="复制题目" aria-label="复制题目" @click.stop="copyQuestion(q)">
                    <SurveyIcon name="copy" :size="13" />
                  </button>
                  <button
                    type="button"
                    title="删除题目"
                    aria-label="删除题目"
                    class="sv-danger"
                    @click.stop="removeQuestion(q)"
                  ><SurveyIcon name="trash" :size="13" /></button>
                </span>
              </div>
              <div class="sv-qcard__sum" :title="q.title">{{ q.title || '未填写题干' }}</div>
              <div v-if="q.required || q.showWhen || q.jump" class="sv-qcard__meta">
                <span v-if="q.required" class="sv-qcard__req">必答</span>
                <span v-if="q.showWhen" class="sv-qcard__cond">条件显示</span>
                <span v-if="q.jump" class="sv-qcard__cond">含跳题</span>
              </div>
            </div>
          </div>
          <div v-if="!questions.length" class="sv-ed-qempty">暂无题目，点击下方按钮添加题目</div>
        </div>
        <button type="button" class="sv-ed-addq" @click="addQuestion()">
          <SurveyIcon name="plus" :size="15" />添加题目
        </button>
      </aside>

      <!-- 中间：实时画布 -->
      <section ref="canvasEl" class="sv-editor__canvas">
        <div class="sv-stage" :class="{ 'is-phone': device === 'phone' }">
          <div class="sv-stage__head">
            <h1>{{ form.title || '未命名问卷' }}</h1>
            <p v-if="form.desc">{{ form.desc }}</p>
            <div class="sv-stage__tags">
              <span v-if="form.anonymous" class="sv-stage__tag"><SurveyIcon name="lock" :size="12" />匿名收集</span>
              <span v-else class="sv-stage__tag"><SurveyIcon name="users" :size="12" />实名收集</span>
              <span class="sv-stage__tag">{{ form.type }}</span>
              <span class="sv-stage__tag">预计 {{ form.minutes || 5 }} 分钟</span>
            </div>
          </div>

          <div v-if="questions.length" class="sv-stage__qs">
            <div
              v-for="(q, idx) in questions"
              :key="q.id"
              :ref="(el) => setStageRef(q.id, el)"
              class="sv-stage__q"
              :class="{ 'is-on': q.id === activeId }"
              :data-stage-q="q.id"
              @click="selectQuestion(q.id)"
            >
              <div class="sv-stage__qtitle">
                <span class="sv-qno">Q{{ idx + 1 }}</span>
                <span>{{ displayTitle(q) }}</span>
                <span v-if="q.required" class="sv-req">*</span>
              </div>

              <div v-if="q.type === 'single'" class="sv-stage__opts">
                <div v-for="(opt, oi) in (q.options || [])" :key="oi" class="sv-stage__opt">
                  <span class="sv-opt__dot"></span>{{ opt || '选项 ' + (oi + 1) }}
                </div>
              </div>

              <div v-else-if="q.type === 'multi'" class="sv-stage__opts">
                <div v-for="(opt, oi) in (q.options || [])" :key="oi" class="sv-stage__opt">
                  <span class="sv-opt__box"></span>{{ opt || '选项 ' + (oi + 1) }}
                </div>
                <div v-if="q.max" class="sv-stage__hint">最多选择 {{ q.max }} 项</div>
              </div>

              <div v-else-if="q.type === 'dropdown'" class="sv-stage__select">
                <span>{{ q.placeholder || '请选择' }}</span><SurveyIcon name="chevron-down" :size="14" />
              </div>

              <div v-else-if="q.type === 'fill'" class="sv-stage__input">
                <span>{{ q.placeholder || '请输入' }}</span>
              </div>

              <div v-else-if="q.type === 'textarea'" class="sv-stage__textarea">
                <span>{{ q.placeholder || '请输入您的意见与建议…' }}</span>
                <em class="sv-num">0 / {{ q.charLimit || 500 }}</em>
              </div>

              <div v-else-if="q.type === 'rating'" class="sv-stage__rating">
                <div class="sv-stage__stars">
                  <span v-for="n in (Number(q.ratingMax) || 5)" :key="n" class="sv-stage__star">
                    <SurveyIcon name="star" :size="20" />
                  </span>
                </div>
                <div class="sv-stage__rate-labels">
                  <span>{{ q.lowLabel || '很不满意' }}</span>
                  <span>{{ q.highLabel || '很满意' }}</span>
                </div>
              </div>

              <div v-else-if="q.type === 'matrix'" class="sv-stage__matrix-wrap">
                <table class="sv-stage__matrix">
                  <thead>
                    <tr>
                      <th>维度</th>
                      <th v-for="(c, ci) in (q.cols || [])" :key="ci">{{ c }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(r, ri) in (q.rows || [])" :key="ri">
                      <td>{{ r }}</td>
                      <td v-for="(c, ci) in (q.cols || [])" :key="ci"><span class="sv-dot"></span></td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div v-if="q.showWhen || q.pipe || q.jump" class="sv-stage__logic">
                <span v-if="q.showWhen">显示条件：{{ flowText(q.showWhen) }}</span>
                <span v-if="q.pipe">引用第 {{ indexOfQ(q.pipe) + 1 }} 题答案</span>
                <span v-if="q.jump">跳题：{{ jumpText(q.jump) }}</span>
              </div>
              <div v-if="q.id === activeId" class="sv-stage__edit-tip">
                <SurveyIcon name="edit" :size="12" /> 正在编辑第 {{ idx + 1 }} 题，可在右侧面板调整题型与属性
              </div>
            </div>
          </div>
          <div v-else class="sv-stage__empty">暂无题目，请从左侧添加题目后预览效果</div>

          <div class="sv-stage__note">
            <SurveyIcon name="info" :size="13" /> 画布预览：实时展示问卷效果 · 拖拽左侧题目卡片可调整顺序
          </div>
        </div>
      </section>

      <!-- 右侧：题型 / 属性 / 流程 -->
      <aside class="sv-editor__pane sv-editor__right">
        <div class="sv-ed-tabs" role="tablist">
          <button
            v-for="t in panelTabs"
            :key="t.id"
            type="button"
            role="tab"
            class="sv-ed-tab"
            :class="{ 'is-on': panel === t.id }"
            :aria-selected="panel === t.id"
            :data-panel="t.id"
            @click="panel = t.id"
          >{{ t.label }}</button>
        </div>
        <div class="sv-ed-tabbody">
          <!-- 题型 -->
          <template v-if="panel === 'type'">
            <div v-if="!activeQ" class="sv-ed-tip">请先在左侧选择一个题目，或添加新题目后选择题型。</div>
            <template v-else>
              <div class="sv-ed-blocktitle">当前题目：第 {{ activeIndex + 1 }} 题 · {{ typeLabel(activeQ.type) }}</div>
              <div class="sv-type-grid">
                <button
                  v-for="t in QUESTION_TYPE_OPTIONS"
                  :key="t.type"
                  type="button"
                  class="sv-type-tile"
                  :class="{ 'is-on': activeQ.type === t.type }"
                  :data-type="t.type"
                  @click="changeType(t.type)"
                >
                  <span class="sv-type-tile__ico"><SurveyIcon :name="t.icon" :size="18" /></span>
                  <span class="sv-type-tile__text">
                    <b>{{ t.label }}</b>
                    <small>{{ t.desc }}</small>
                  </span>
                </button>
              </div>
              <div class="sv-ed-tip">选择题型后将保留已填写的题干与选项内容，并补齐该题型所需配置。</div>
            </template>
          </template>

          <!-- 属性 -->
          <template v-else-if="panel === 'prop'">
            <div v-if="!activeQ" class="sv-ed-tip">请先在左侧选择一个题目，再编辑题干、选项与必答设置。</div>
            <template v-else>
              <div class="sv-ed-block">
                <div class="sv-ed-blocktitle">题干</div>
                <textarea
                  v-model="activeQ.title"
                  class="ui-input sv-ed-title-input"
                  rows="2"
                  placeholder="请输入题干内容"
                ></textarea>
              </div>

              <div class="sv-ed-anon sv-ed-anon--prop">
                <div>
                  <b>该题必答</b>
                  <span>未作答时提交被拦截</span>
                </div>
                <button
                  type="button"
                  class="ui-switch sv-switch"
                  :class="{ 'ui-switch--on': activeQ.required }"
                  role="switch"
                  :aria-checked="activeQ.required"
                  aria-label="该题必答"
                  data-switch="required"
                  @click="activeQ.required = !activeQ.required"
                ></button>
              </div>

              <!-- 单选 / 多选 / 下拉 -->
              <template v-if="['single', 'multi', 'dropdown'].includes(activeQ.type)">
                <div class="sv-ed-block">
                  <div class="sv-ed-blocktitle">
                    <span>选项编辑</span>
                    <span class="sv-muted">{{ (activeQ.options || []).length }} 项</span>
                  </div>
                  <div class="sv-ed-optlist">
                    <div v-for="(opt, oi) in (activeQ.options || [])" :key="oi" class="sv-ed-optrow">
                      <span class="sv-ed-optrow__no sv-num">{{ oi + 1 }}</span>
                      <input v-model="activeQ.options[oi]" class="ui-input" :placeholder="'选项 ' + (oi + 1)" />
                      <button
                        type="button"
                        class="sv-ed-iconbtn sv-danger"
                        title="删除选项"
                        aria-label="删除选项"
                        :disabled="(activeQ.options || []).length <= 1"
                        @click="removeOption(oi)"
                      ><SurveyIcon name="trash" :size="14" /></button>
                    </div>
                  </div>
                  <button type="button" class="sv-ed-addopt" @click="addOption">
                    <SurveyIcon name="plus" :size="14" />添加选项
                  </button>
                </div>
                <div v-if="activeQ.type === 'multi'" class="sv-ed-block">
                  <div class="sv-ed-blocktitle">最多可选数量</div>
                  <input
                    v-model.number="activeQ.max"
                    type="number"
                    min="1"
                    :max="(activeQ.options || []).length"
                    class="ui-input"
                    placeholder="不限制"
                  />
                  <div class="sv-ed-helptext">留空表示不限制，设置后填写端超过数量将无法继续勾选。</div>
                </div>
                <div v-if="activeQ.type === 'dropdown'" class="sv-ed-block">
                  <div class="sv-ed-blocktitle">默认提示</div>
                  <input v-model="activeQ.placeholder" class="ui-input" placeholder="请选择" />
                </div>
              </template>

              <!-- 填空 / 文本 -->
              <template v-else-if="activeQ.type === 'fill' || activeQ.type === 'textarea'">
                <div class="sv-ed-block">
                  <div class="sv-ed-blocktitle">字数限制</div>
                  <input v-model.number="activeQ.charLimit" type="number" min="1" class="ui-input" placeholder="不限制" />
                </div>
                <div v-if="activeQ.type === 'fill'" class="sv-ed-block">
                  <div class="sv-ed-blocktitle">正则校验</div>
                  <select v-model="activeQ.regex" class="ui-select">
                    <option value="none">无</option>
                    <option value="phone">手机号（1 开头 11 位）</option>
                    <option value="email">邮箱</option>
                  </select>
                </div>
                <div class="sv-ed-block">
                  <div class="sv-ed-blocktitle">输入提示文字</div>
                  <input v-model="activeQ.placeholder" class="ui-input" placeholder="请输入" />
                </div>
              </template>

              <!-- 评分 -->
              <template v-else-if="activeQ.type === 'rating'">
                <div class="sv-ed-block">
                  <div class="sv-ed-blocktitle">最高分</div>
                  <select v-model.number="activeQ.ratingMax" class="ui-select">
                    <option :value="3">3 分</option>
                    <option :value="5">5 分</option>
                    <option :value="10">10 分</option>
                  </select>
                </div>
                <div class="sv-ed-row">
                  <div class="sv-ed-block">
                    <div class="sv-ed-blocktitle">最低分说明</div>
                    <input v-model="activeQ.lowLabel" class="ui-input" placeholder="很不满意" />
                  </div>
                  <div class="sv-ed-block">
                    <div class="sv-ed-blocktitle">最高分说明</div>
                    <input v-model="activeQ.highLabel" class="ui-input" placeholder="很满意" />
                  </div>
                </div>
              </template>

              <!-- 矩阵 -->
              <template v-else-if="activeQ.type === 'matrix'">
                <div class="sv-ed-block">
                  <div class="sv-ed-blocktitle">
                    <span>行标题（评价维度）</span>
                    <span class="sv-muted">{{ (activeQ.rows || []).length }} 行</span>
                  </div>
                  <div class="sv-ed-optlist">
                    <div v-for="(r, ri) in (activeQ.rows || [])" :key="ri" class="sv-ed-optrow">
                      <span class="sv-ed-optrow__no sv-num">{{ ri + 1 }}</span>
                      <input v-model="activeQ.rows[ri]" class="ui-input" placeholder="维度名称" />
                      <button
                        type="button"
                        class="sv-ed-iconbtn sv-danger"
                        title="删除行"
                        aria-label="删除行"
                        :disabled="(activeQ.rows || []).length <= 1"
                        @click="removeRow(ri)"
                      ><SurveyIcon name="trash" :size="14" /></button>
                    </div>
                  </div>
                  <button type="button" class="sv-ed-addopt" @click="addRow">
                    <SurveyIcon name="plus" :size="14" />添加行
                  </button>
                </div>
                <div class="sv-ed-block">
                  <div class="sv-ed-blocktitle">
                    <span>列标题（评分等级）</span>
                    <span class="sv-muted">{{ (activeQ.cols || []).length }} 列</span>
                  </div>
                  <div class="sv-ed-optlist">
                    <div v-for="(c, ci) in (activeQ.cols || [])" :key="ci" class="sv-ed-optrow">
                      <span class="sv-ed-optrow__no sv-num">{{ ci + 1 }}</span>
                      <input v-model="activeQ.cols[ci]" class="ui-input" placeholder="等级名称" />
                      <button
                        type="button"
                        class="sv-ed-iconbtn sv-danger"
                        title="删除列"
                        aria-label="删除列"
                        :disabled="(activeQ.cols || []).length <= 2"
                        @click="removeCol(ci)"
                      ><SurveyIcon name="trash" :size="14" /></button>
                    </div>
                  </div>
                  <button type="button" class="sv-ed-addopt" @click="addCol">
                    <SurveyIcon name="plus" :size="14" />添加列
                  </button>
                </div>
              </template>
            </template>
          </template>

          <!-- 流程 -->
          <template v-else>
            <div class="sv-ed-block">
              <div class="sv-ed-blocktitle">当前流程规则</div>
              <div v-if="flowRules.length" class="sv-flow-list">
                <div v-for="(r, i) in flowRules" :key="i" class="sv-flow-node">
                  <span class="sv-flow-node__type" :class="'is-' + r.kind">{{ r.kind === 'display' ? '显示' : '跳题' }}</span>
                  <div class="sv-flow-node__body">
                    <b>{{ r.from }}</b>
                    <span>{{ r.desc }}</span>
                  </div>
                </div>
              </div>
              <div v-else class="sv-ed-tip">暂未配置显示或跳题逻辑。可在第 1 题选项中配置条件后，选择对应题目查看规则。</div>
            </div>
            <div class="sv-ed-block">
              <div class="sv-ed-blocktitle">引用变量</div>
              <div v-if="pipeRules.length" class="sv-flow-list">
                <div v-for="(p, i) in pipeRules" :key="i" class="sv-flow-node">
                  <span class="sv-flow-node__type is-pipe">引用</span>
                  <div class="sv-flow-node__body">
                    <b>{{ p.from }}</b>
                    <span>题干中插入 <code>{question_{{ p.ref }}_answer}}</code>，填写时展示第 {{ p.refNo }} 题答案</span>
                  </div>
                </div>
              </div>
              <div v-else class="sv-ed-tip">暂无引用变量。可在题干中使用 {question_题号_answer} 引用前序题目答案。</div>
            </div>
            <div class="sv-ed-block">
              <div class="sv-ed-blocktitle">流程配置示例</div>
              <div class="sv-flow-example">
                <div><span>显示逻辑</span><b>第1题 等于「未满1年」 → 显示 第2、3题</b></div>
                <div><span>跳题逻辑</span><b>第4题 等于「不满意」 → 跳至 结束页</b></div>
              </div>
              <div class="sv-note" style="margin-top: 10px">说明：显示逻辑基于前序题目作答结果判断；跳题逻辑支持单选、多选题选项级跳转；题干可通过引用变量展示前序作答内容。</div>
            </div>
          </template>
        </div>
      </aside>
    </div>

    <!-- 预览模式 -->
    <div v-else class="sv-editor__preview">
      <div class="sv-preview-bar">
        <div class="sv-preview-bar__left">
          <span class="sv-preview-badge"><SurveyIcon name="eye" :size="14" />预览模式</span>
          <span class="sv-muted">当前展示问卷最终填写效果，共 {{ questions.length }} 题</span>
        </div>
        <div class="sv-preview-bar__right">
          <div class="ui-segmented" role="tablist" aria-label="预览宽度">
            <button type="button" role="tab" :aria-selected="device === 'pc'" @click="device = 'pc'">
              <SurveyIcon name="monitor" :size="14" />桌面 640px
            </button>
            <button type="button" role="tab" :aria-selected="device === 'phone'" @click="device = 'phone'">
              <SurveyIcon name="smartphone" :size="14" />手机 375px
            </button>
          </div>
          <button type="button" class="ui-btn ui-btn--default" @click="closePreview">
            <SurveyIcon name="arrow-left" :size="14" />返回编辑
          </button>
        </div>
      </div>
      <div class="sv-editor__canvas sv-editor__canvas--preview">
        <div class="sv-preview-card" :class="{ 'is-phone': device === 'phone' }">
          <div class="sv-fill-head">
            <h1>{{ form.title || '未命名问卷' }}</h1>
            <p v-if="form.desc">{{ form.desc }}</p>
            <span class="sv-note">{{ form.anonymous ? '匿名收集：隐藏填写者身份' : '实名收集：提交时记录填写者身份' }}</span>
          </div>
          <div class="sv-fill-progress">
            <div class="sv-fill-progress__text">
              <span>已作答 {{ previewAnswered }} / {{ previewVisible.length }} 题</span>
              <span>{{ previewProgress }}%</span>
            </div>
            <div class="sv-progress"><span class="sv-progress__bar" :style="{ width: previewProgress + '%' }"></span></div>
          </div>
          <div class="sv-questions">
            <div
              v-for="q in previewVisible"
              :key="q.id"
              class="sv-question"
              :class="{ 'has-error': previewErrors[q.id] }"
            >
              <div class="sv-question__title">
                <span class="sv-qno">Q{{ indexOfQ(q.id) + 1 }}</span>
                <span>{{ displayTitle(q, previewAnswers) }}<span v-if="q.required" class="sv-req">*</span></span>
              </div>
              <QuestionInput :question="q" :answers="previewAnswers" @change="onPreviewChange" />
              <div v-if="previewErrors[q.id]" class="sv-error">{{ previewErrors[q.id] }}</div>
            </div>
            <div v-if="!previewVisible.length" class="sv-stage__empty">暂无题目，返回编辑后添加题目</div>
          </div>
          <div class="sv-fill-submit">
            <button type="button" class="ui-btn ui-btn--primary sv-btn-lg sv-preview-submit" @click="previewSubmit">
              提交问卷
            </button>
          </div>
          <div class="sv-fill-note">{{ form.anonymous ? '匿名提交' : '实名提交' }} · 问卷数据仅用于统计分析</div>
        </div>
      </div>
    </div>

    <PublishModal v-model="publishOpen" :survey-id="surveyId" variant="editor" @published="onPublished" />
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import UiTag from '@/components/ui/UiTag.vue'
import SurveyIcon from './SurveyIcon.vue'
import PublishModal from './PublishModal.vue'
import QuestionInput from './QuestionInput.vue'
import { SURVEY_STATUS, useSurveyStore } from '@/stores/survey'
import {
  QUESTION_TYPE_OPTIONS,
  SURVEY_TYPE_OPTIONS,
  answerValid,
  createQuestion,
  ensureQuestionShape,
  hasAnswer,
  typeLabel
} from '../utils'
import { toastInfo, toastOk, toastWarn } from '@/utils/toast'

const props = defineProps({ surveyId: { type: Number, required: true } })
const emit = defineEmits(['exit'])
const st = useSurveyStore()

const initial = st.surveyById(props.surveyId)
const form = reactive({
  title: initial?.title || '',
  desc: initial?.desc || '',
  type: initial?.type || '满意度调研',
  anonymous: initial?.anonymous !== false,
  minutes: initial?.minutes || 5,
  start: initial?.start || '',
  end: initial?.end || '',
  status: initial?.status || 'draft'
})
const questions = reactive(JSON.parse(JSON.stringify(st.questionsOf(props.surveyId) || [])))

const panelTabs = [
  { id: 'type', label: '题型' },
  { id: 'prop', label: '属性' },
  { id: 'flow', label: '流程' }
]
const panel = ref('prop')
const activeId = ref(questions.length ? questions[0].id : null)
const device = ref('pc')
const dirty = ref(false)
const ready = ref(false)
const autoSavedOnce = ref(false)
const publishOpen = ref(false)
let lastSyncKey = JSON.stringify({ form, questions })
let timer = null
let suppressWatch = false

const activeIndex = computed(() => questions.findIndex((q) => q.id === activeId.value))
const activeQ = computed(() => questions.find((q) => q.id === activeId.value) || null)

function indexOfQ(id) {
  return questions.findIndex((q) => q.id === Number(id))
}
function displayTitle(q, ans = null) {
  const title = q.title || ''
  if (!q.pipe || !ans) return title
  const val = ans[q.pipe]
  if (val === undefined || val === null || val === '') return title
  return title.replace(`{question_${q.pipe}_answer}`, String(val))
}
function flowText(sw) {
  if (!sw) return ''
  const idx = indexOfQ(sw.q)
  return `第${idx >= 0 ? idx + 1 : sw.q}题 等于「${sw.eq}」时显示`
}
function jumpText(jump) {
  if (!jump) return ''
  return Object.entries(jump)
    .map(([opt, target]) => {
      if (target === 'end') return `选择「${opt}」跳至结束页`
      const idx = indexOfQ(target)
      return `选择「${opt}」跳至第${idx >= 0 ? idx + 1 : target}题`
    })
    .join('；')
}

const flowRules = computed(() => {
  const rules = []
  questions.forEach((q, idx) => {
    if (q.showWhen) {
      const refIdx = indexOfQ(q.showWhen.q)
      if (refIdx >= 0) {
        rules.push({
          kind: 'display',
          from: `第${refIdx + 1}题 → 第${idx + 1}题`,
          desc: `当第${refIdx + 1}题选择「${q.showWhen.eq}」时，显示第${idx + 1}题`
        })
      }
    }
    if (q.jump) {
      Object.entries(q.jump).forEach(([opt, target]) => {
        let desc = ''
        if (target === 'end') {
          desc = `第${idx + 1}题选择「${opt}」时，跳至结束页`
        } else {
          const tIdx = indexOfQ(target)
          desc = `第${idx + 1}题选择「${opt}」时，跳至第${tIdx >= 0 ? tIdx + 1 : target}题`
        }
        rules.push({ kind: 'jump', from: `第${idx + 1}题`, desc })
      })
    }
  })
  return rules
})
const pipeRules = computed(() => {
  const rules = []
  questions.forEach((q, idx) => {
    if (q.pipe) {
      const refIdx = indexOfQ(q.pipe)
      rules.push({
        from: `第${idx + 1}题`,
        ref: q.pipe,
        refNo: refIdx >= 0 ? refIdx + 1 : q.pipe
      })
    }
  })
  return rules
})

watch(
  [form, questions],
  () => {
    if (!ready.value || suppressWatch) return
    const key = JSON.stringify({ form, questions })
    if (key === lastSyncKey) return
    lastSyncKey = key
    markDirty()
  },
  { deep: true }
)

function markDirty() {
  dirty.value = true
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    timer = null
    autoSave()
  }, 2500)
}

function autoSave() {
  if (!dirty.value) return
  if (!form.title.trim()) return
  if (form.start && form.end && form.start > form.end) return
  if (!persist(false)) return
  if (!autoSavedOnce.value) {
    autoSavedOnce.value = true
    toastInfo('草稿已自动保存')
  }
}

function persist(showToast = false) {
  if (!form.title.trim()) {
    if (showToast) toastWarn('请输入问卷标题')
    return false
  }
  if (form.start && form.end && form.start > form.end) {
    if (showToast) toastWarn('截止时间不能早于开始时间')
    return false
  }
  st.saveSurvey(props.surveyId, {
    survey: {
      title: form.title.trim(),
      desc: form.desc.trim(),
      type: form.type,
      anonymous: !!form.anonymous,
      minutes: Math.max(1, Number(form.minutes) || 5),
      start: form.start || '',
      end: form.end || '',
      status: form.status
    },
    questions
  })
  if (timer) {
    clearTimeout(timer)
    timer = null
  }
  dirty.value = false
  lastSyncKey = JSON.stringify({ form, questions })
  if (showToast) toastOk('问卷已保存')
  return true
}

function goBack() {
  if (dirty.value) {
    if (!persist(true)) return
  }
  emit('exit')
}

const canvasEl = ref(null)
const stageRefs = new Map()
function setStageRef(id, el) {
  if (el) stageRefs.set(id, el)
  else stageRefs.delete(id)
}
function selectQuestion(id) {
  activeId.value = id
  nextTick(() => {
    const el = stageRefs.get(id)
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  })
}

function addQuestion(type = 'single') {
  const id = questions.reduce((m, q) => Math.max(m, Number(q.id) || 0), 0) + 1
  const q = createQuestion(type, id)
  questions.push(q)
  activeId.value = id
  panel.value = 'prop'
  toastInfo(`已添加${typeLabel(type)}，请在右侧编辑题干与选项`)
}

function copyQuestion(q) {
  const id = questions.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1
  const clone = JSON.parse(JSON.stringify(q))
  clone.id = id
  clone.title = `${q.title || '题目'}（副本）`
  const idx = questions.findIndex((x) => x.id === q.id)
  questions.splice(idx >= 0 ? idx + 1 : questions.length, 0, clone)
  activeId.value = id
  panel.value = 'prop'
  toastInfo('题目已复制')
}

function removeQuestion(q) {
  const idx = questions.findIndex((x) => x.id === q.id)
  if (idx < 0) return
  questions.splice(idx, 1)
  questions.forEach((other) => {
    if (other.showWhen && other.showWhen.q === q.id) delete other.showWhen
    if (other.pipe === q.id) delete other.pipe
    if (other.jump) {
      Object.keys(other.jump).forEach((k) => {
        if (Number(other.jump[k]) === q.id) delete other.jump[k]
      })
      if (!Object.keys(other.jump).length) delete other.jump
    }
  })
  if (activeId.value === q.id) {
    const next = questions[idx] || questions[idx - 1] || null
    activeId.value = next ? next.id : null
  }
  toastInfo('题目已删除')
}

function moveQuestion(idx, dir) {
  const to = idx + dir
  if (to < 0 || to >= questions.length) return
  const [item] = questions.splice(idx, 1)
  questions.splice(to, 0, item)
}

const dragId = ref(null)
let dragMoved = false
function onDragStart(e, id) {
  dragId.value = id
  dragMoved = false
  e.dataTransfer.effectAllowed = 'move'
  try {
    e.dataTransfer.setData('text/plain', String(id))
  } catch {}
}
function onDragOver(e, targetId) {
  if (dragId.value == null || dragId.value === targetId) return
  e.preventDefault()
  e.dataTransfer.dropEffect = 'move'
  const from = questions.findIndex((q) => q.id === dragId.value)
  const to = questions.findIndex((q) => q.id === targetId)
  if (from < 0 || to < 0 || from === to) return
  const [item] = questions.splice(from, 1)
  questions.splice(to, 0, item)
  dragMoved = true
}
function onDrop(e, targetId) {
  e.preventDefault()
  if (dragId.value == null) return
  dragId.value = null
  if (dragMoved) toastInfo('题目顺序已调整')
  dragMoved = false
}
function onDragEnd() {
  dragId.value = null
  dragMoved = false
}

function changeType(type) {
  if (!activeQ.value || activeQ.value.type === type) return
  ensureQuestionShape(activeQ.value, type)
  panel.value = 'prop'
  toastInfo(`已切换为${typeLabel(type)}`)
}
function addOption() {
  if (!activeQ.value) return
  if (!Array.isArray(activeQ.value.options)) activeQ.value.options = []
  activeQ.value.options.push(`选项${activeQ.value.options.length + 1}`)
}
function removeOption(oi) {
  if (!activeQ.value) return
  const opts = activeQ.value.options || []
  if (opts.length <= 1) return
  opts.splice(oi, 1)
  if (activeQ.value.max && activeQ.value.max > opts.length) activeQ.value.max = opts.length
}
function addRow() {
  if (!activeQ.value) return
  if (!Array.isArray(activeQ.value.rows)) activeQ.value.rows = []
  activeQ.value.rows.push(`新维度${activeQ.value.rows.length + 1}`)
}
function removeRow(ri) {
  if (!activeQ.value) return
  const rows = activeQ.value.rows || []
  if (rows.length <= 1) return
  rows.splice(ri, 1)
}
function addCol() {
  if (!activeQ.value) return
  if (!Array.isArray(activeQ.value.cols)) activeQ.value.cols = []
  const nums = activeQ.value.cols.map((c) => Number(c)).filter((n) => Number.isFinite(n))
  const next = nums.length ? Math.max(...nums) + 1 : activeQ.value.cols.length + 1
  activeQ.value.cols.push(String(next))
}
function removeCol(ci) {
  if (!activeQ.value) return
  const cols = activeQ.value.cols || []
  if (cols.length <= 2) return
  cols.splice(ci, 1)
}

/* ---------- 预览模式 ---------- */
const previewing = ref(false)
const previewAnswers = reactive({})
const previewErrors = reactive({})
const previewVisible = computed(() =>
  questions.filter((q) => !q.showWhen || previewAnswers[q.showWhen.q] === q.showWhen.eq)
)
const previewAnswered = computed(() => previewVisible.value.filter((q) => hasAnswer(q, previewAnswers[q.id])).length)
const previewProgress = computed(() => {
  if (!questions.length) return 0
  return Math.round((previewAnswered.value / questions.length) * 100)
})

function openPreview() {
  Object.keys(previewAnswers).forEach((k) => delete previewAnswers[k])
  Object.keys(previewErrors).forEach((k) => delete previewErrors[k])
  previewing.value = true
}
function closePreview() {
  previewing.value = false
}
function onPreviewChange(q) {
  if (!q.jump) return
  const target = q.jump[previewAnswers[q.id]]
  if (!target) return
  if (target === 'end') toastInfo('根据逻辑跳转至结束页')
  else toastInfo(`根据逻辑跳转至第 ${indexOfQ(target) + 1} 题`)
}
function previewSubmit() {
  Object.keys(previewErrors).forEach((k) => delete previewErrors[k])
  const missing = []
  previewVisible.value.forEach((q) => {
    const no = indexOfQ(q.id) + 1
    if (q.required && !hasAnswer(q, previewAnswers[q.id])) {
      previewErrors[q.id] = q.type === 'matrix' ? '请完成全部维度评分' : '此题为必答题'
      missing.push(no)
    } else if (!answerValid(q, previewAnswers[q.id])) {
      previewErrors[q.id] = q.type === 'fill' && q.regex === 'phone' ? '请输入正确的手机号' : '请输入正确的邮箱地址'
      missing.push(no)
    }
  })
  if (missing.length) return toastWarn(`请完成第 ${missing.join('、')} 题后再继续`)
  toastInfo('预览模式不保存作答，返回编辑并发布后即可正式收集')
}

/* ---------- 发布 ---------- */
function openPublish() {
  if (!form.title.trim()) return toastWarn('请输入问卷标题')
  if (!questions.length) return toastWarn('请至少添加一道题目')
  if (form.start && form.end && form.start > form.end) return toastWarn('截止时间不能早于开始时间')
  if (!persist(false)) return
  publishOpen.value = true
}
function onPublished() {
  const s = st.surveyById(props.surveyId)
  if (!s) return
  suppressWatch = true
  form.title = s.title
  form.desc = s.desc || ''
  form.status = s.status
  form.start = s.start || ''
  form.end = s.end || ''
  dirty.value = false
  nextTick(() => {
    lastSyncKey = JSON.stringify({ form, questions })
    suppressWatch = false
  })
}

onMounted(() => {
  if (!initial) {
    toastWarn('问卷不存在或已被删除')
    emit('exit')
    return
  }
  nextTick(() => {
    ready.value = true
  })
})
onBeforeUnmount(() => {
  if (timer) clearTimeout(timer)
})
</script>
