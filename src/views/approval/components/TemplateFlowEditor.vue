<template>
  <div class="ap-flow-body">
    <div class="ap-form-section__title">审批流程配置</div>
    <div class="ap-desc">节点自上而下依次流转；带条件的节点不满足时自动跳过。发起人、抄送人不参与审批。</div>

    <div class="ap-flow-nodes">
      <template v-for="(n, i) in flow.nodes" :key="i">
        <div class="ap-node">
          <div class="ap-node__head">
            <div class="ap-node__title">
              <span class="ap-node__num">{{ i + 1 }}</span>
              <input class="ui-input ap-node__name" :value="n.name" @change="setNodeName(i, $event.target.value)" />
            </div>
            <div class="ui-space">
              <UiTag :text="n.kind === 'cc' ? '抄送' : '审批'" :type="n.kind === 'cc' ? 'default' : 'primary'" />
              <button type="button" class="fa-btn" title="上移" :disabled="i === 0" @click="moveNode(i, -1)">↑</button>
              <button type="button" class="fa-btn" title="下移" :disabled="i === flow.nodes.length - 1" @click="moveNode(i, 1)">↓</button>
              <button type="button" class="fa-btn fa-btn--danger" title="删除" @click="delNode(i)">×</button>
            </div>
          </div>

          <template v-if="n.kind === 'cc'">
            <div class="ap-rule">
              <div class="ap-rule__title">抄送给</div>
              <div class="ap-rule__row">
                <input
                  class="ui-input ap-grow"
                  :value="n.assignerValue"
                  placeholder="角色或人员，多个用顿号分隔"
                  @change="n.assignerValue = $event.target.value"
                />
              </div>
              <div class="ap-hint">角色按当前组织解析；外部联系人按服务方案绑定</div>
            </div>
            <div class="ap-rule">
              <div class="ap-rule__title">触发时机</div>
              <div class="ap-rule__row">
                <label v-for="o in CC_WHEN" :key="o[0]" class="ui-check">
                  <input type="radio" :name="`ccwhen${i}`" :value="o[0]" :checked="(n.when || 'end') === o[0]" @change="n.when = o[0]" />
                  <span class="ui-check__box ui-check__box--radio"></span>{{ o[1] }}
                </label>
              </div>
            </div>
          </template>

          <template v-else>
            <div class="ap-rule">
              <div class="ap-rule__title">审批人来源</div>
              <div class="ap-rule__row">
                <label v-for="o in ASSIGNERS" :key="o[0]" class="ui-check">
                  <input type="radio" :name="`assigner${i}`" :value="o[0]" :checked="n.assigner === o[0]" @change="setAssigner(i, o[0])" />
                  <span class="ui-check__box ui-check__box--radio"></span>{{ o[1] }}
                </label>
              </div>
              <div v-if="n.assigner === 'manager'" class="ap-hint">系统自动取发起人的直属上级，无需选择具体人</div>
              <select
                v-else
                class="ui-select ap-mt-xs"
                :value="n.assignerValue"
                @change="n.assignerValue = $event.target.value"
              >
                <option v-for="v in poolFor(n)" :key="v" :value="v">{{ v }}</option>
              </select>
            </div>
            <div class="ap-rule">
              <div class="ap-rule__title">多人审批时</div>
              <div class="ap-rule__row">
                <label v-for="o in MULTI_MODES" :key="o[0]" class="ui-check">
                  <input type="radio" :name="`multi${i}`" :value="o[0]" :checked="n.multi === o[0]" @change="n.multi = o[0]" />
                  <span class="ui-check__box ui-check__box--radio"></span>{{ o[1] }}
                </label>
              </div>
            </div>
          </template>

          <div class="ap-rule">
            <div class="ap-rule__title">生效条件</div>
            <div v-if="!n.conds || !n.conds.length" class="ap-hint">始终生效</div>
            <div v-for="(c, ci) in n.conds || []" :key="ci" class="ap-cond">
              <span class="ap-cond__lead">仅当</span>
              <select class="ui-select" :value="c.field" @change="c.field = $event.target.value">
                <option v-for="f in FLOW_FIELDS" :key="f.id" :value="f.id">{{ f.label }}</option>
              </select>
              <select class="ui-select" :value="c.op" @change="c.op = $event.target.value">
                <option v-for="o in FLOW_OPS" :key="o[0]" :value="o[0]">{{ o[1] }}</option>
              </select>
              <input
                class="ui-input ap-grow"
                :value="c.value"
                :placeholder="c.op === 'in' ? '多个值用逗号分隔' : '阈值'"
                @change="c.value = $event.target.value"
              />
              <button type="button" class="fa-btn fa-btn--danger" title="删除条件" @click="n.conds.splice(ci, 1)">×</button>
            </div>
            <button type="button" class="ui-btn ui-btn--default ui-btn--sm ap-mt-xs" @click="addCond(i)">＋ 添加条件</button>
          </div>
        </div>
        <div v-if="i < flow.nodes.length - 1" class="ap-node__arrow" aria-hidden="true"></div>
      </template>
    </div>

    <div class="ui-space ap-mt-xs">
      <button type="button" class="ui-btn ui-btn--default" @click="addNode('approval')">＋ 添加审批节点</button>
      <button type="button" class="ui-btn ui-btn--default" @click="addNode('cc')">＋ 添加抄送节点</button>
    </div>

    <div class="ap-form-section__title ap-mt-lg">全局规则</div>
    <div class="ap-node ap-node--dashed">
      <div class="ap-rule ap-rule--first">
        <div class="ap-rule__title">禁止自审</div>
        <div class="ap-rule__row">
          <label class="ui-check">
            <input type="checkbox" :checked="flow.global.noSelf" @change="setBool('noSelf', $event.target.checked)" />
            <span class="ui-check__box">✓</span>发起人、前序审批人、单据本人不得审批本单
          </label>
        </div>
      </div>
      <div class="ap-rule">
        <div class="ap-rule__title">自动通过</div>
        <div class="ap-rule__row">
          <label class="ui-check">
            <input type="checkbox" :checked="flow.global.autoPass" @change="setBool('autoPass', $event.target.checked)" />
            <span class="ui-check__box">✓</span>全部明细无警告且调薪幅度 &lt;
          </label>
          <input class="ui-input ap-num-input" type="number" :value="flow.global.ratio" @change="setNum('ratio', $event.target.value)" />
          <span>% 时自动通过</span>
        </div>
      </div>
      <div class="ap-rule">
        <div class="ap-rule__title">退回规则</div>
        <div class="ap-rule__row">
          <label v-for="o in BACK_RULES" :key="o[0]" class="ui-check">
            <input type="radio" name="backRule" :value="o[0]" :checked="flow.global.back === o[0]" @change="flow.global.back = o[0]" />
            <span class="ui-check__box ui-check__box--radio"></span>{{ o[1] }}
          </label>
        </div>
      </div>
      <div v-if="detail" class="ap-rule">
        <div class="ap-rule__title">批量粒度</div>
        <div class="ap-rule__row">
          <label v-for="o in GRANULAR" :key="o[0]" class="ui-check">
            <input type="radio" name="granular" :value="o[0]" :checked="flow.global.granular === o[0]" @change="flow.global.granular = o[0]" />
            <span class="ui-check__box ui-check__box--radio"></span>{{ o[1] }}
          </label>
        </div>
      </div>
      <div class="ap-rule">
        <div class="ap-rule__title">超时</div>
        <div class="ap-rule__row">
          <span>节点停留 &gt;</span>
          <input class="ui-input ap-num-input ap-num-sm" type="number" :value="flow.global.remind" @change="setNum('remind', $event.target.value)" />
          <span>小时提醒，&gt;</span>
          <input class="ui-input ap-num-input ap-num-sm" type="number" :value="flow.global.escalate" @change="setNum('escalate', $event.target.value)" />
          <span>小时转交上级</span>
        </div>
      </div>
    </div>
    <div class="fb-hint">字段级权限不在这里配：回到「表单设计」给控件设敏感等级，节点按等级取默认可见性。</div>

    <div class="ap-flow-foot">
      <button type="button" class="ui-btn ui-btn--default" @click="resetFlow">恢复默认流程</button>
    </div>
  </div>
</template>

<script setup>
import UiTag from '@/components/ui/UiTag.vue'
import { toastOk, toastWarn } from '@/utils/toast'
import {
  FLOW_FIELDS, FLOW_OPS, ROLE_POOL, MEMBER_POOL, flowDefaultFor
} from '../data/approvalMeta'

const props = defineProps({
  flow: { type: Object, required: true },
  detail: { type: Boolean, default: false },
  tplId: { type: String, default: '' }
})
const emit = defineEmits(['update:flow'])

const CC_WHEN = [['end', '审批结束'], ['submit', '提交时'], ['step', '每级通过']]
const ASSIGNERS = [['role', '角色'], ['member', '指定成员'], ['manager', '直属上级']]
const MULTI_MODES = [['any', '或签（任一通过）'], ['all', '会签（全部通过）'], ['serial', '依次审批']]
const BACK_RULES = [['all', '任一驳回整单退回'], ['item', '批量单仅退回该明细']]
const GRANULAR = [['item', '按明细逐条判定（支持部分通过）'], ['all', '整单统一判定']]

function poolFor(n) {
  const base = n.assigner === 'role' ? ROLE_POOL : MEMBER_POOL
  if (n.assignerValue && !base.includes(n.assignerValue)) return [n.assignerValue, ...base]
  return base
}

function setNodeName(i, v) {
  const name = String(v || '').trim()
  props.flow.nodes[i].name = name || '审批节点'
}

function setAssigner(i, v) {
  const n = props.flow.nodes[i]
  n.assigner = v
  if (v === 'manager') {
    n.assignerValue = ''
  } else if (!n.assignerValue) {
    n.assignerValue = v === 'role' ? ROLE_POOL[0] : MEMBER_POOL[0]
  }
}

function addCond(i) {
  props.flow.nodes[i].conds.push({ field: 'type', op: 'in', value: '' })
}

function addNode(kind) {
  const node = {
    kind,
    name: kind === 'cc' ? '抄送' : '审批节点',
    assigner: 'role',
    assignerValue: kind === 'cc' ? '财务部' : '人事主管',
    multi: 'any',
    when: 'end',
    conds: []
  }
  if (kind === 'cc') {
    props.flow.nodes.push(node)
  } else {
    const arr = props.flow.nodes
    const last = arr[arr.length - 1]
    if (last && last.kind === 'cc') arr.splice(arr.length - 1, 0, node)
    else arr.push(node)
  }
}

function delNode(i) {
  if (props.flow.nodes.length <= 1) {
    toastWarn('至少保留一个节点')
    return
  }
  props.flow.nodes.splice(i, 1)
}

function moveNode(i, dir) {
  const j = i + dir
  const arr = props.flow.nodes
  if (j < 0 || j >= arr.length) return
  const tmp = arr[i]
  arr[i] = arr[j]
  arr[j] = tmp
}

function setBool(key, v) {
  props.flow.global[key] = !!v
}

function setNum(key, v) {
  props.flow.global[key] = parseInt(v, 10) || 0
}

function resetFlow() {
  const def = flowDefaultFor({ id: props.tplId, detail: props.detail })
  emit('update:flow', def)
  toastOk('已恢复该模板的默认流程')
}
</script>

<style scoped>
.ap-flow-body { max-width: 920px; }
.ap-desc { font-size: 12px; color: var(--muted-foreground); line-height: 1.6; }
.ap-flow-nodes { margin-top: var(--space-md); }
.ap-node {
  border: 1px solid var(--divider-color);
  border-radius: 8px;
  padding: 12px 14px;
  background: var(--background);
}
.ap-node--dashed { border-style: dashed; }
.ap-node__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}
.ap-node__title { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1; }
.ap-node__num {
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--primary);
  color: #fff;
  font-size: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ap-node__name { max-width: 240px; font-weight: 500; }
.ap-node__arrow {
  width: 1px;
  height: 14px;
  margin: 4px auto;
  background: var(--divider-color);
}
.ap-rule { margin-top: 10px; }
.ap-rule--first { margin-top: 0; }
.ap-rule__title { font-size: 12px; color: var(--muted-foreground); margin-bottom: 5px; }
.ap-rule__row { display: flex; align-items: center; flex-wrap: wrap; gap: 10px 14px; font-size: 13px; }
.ap-grow { flex: 1; min-width: 120px; }
.ap-mt-xs { margin-top: var(--space-xs); }
.ap-mt-lg { margin-top: var(--space-lg); }
.ap-num-input { width: 72px; }
.ap-num-sm { width: 64px; }
.ap-cond { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 6px; }
.ap-cond__lead { font-size: 12px; color: var(--muted-foreground); }
.ap-cond .ui-select { min-width: 110px; }
.fa-btn {
  width: 22px;
  height: 22px;
  border: 1px solid var(--divider-color);
  border-radius: 5px;
  background: var(--background);
  font-size: 12px;
  line-height: 1;
  color: var(--muted-foreground);
  cursor: pointer;
}
.fa-btn:hover:not(:disabled) { border-color: var(--primary); color: var(--primary); }
.fa-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.fa-btn--danger:hover:not(:disabled) { border-color: var(--palette-error-6); color: var(--palette-error-6); }
.ap-hint { font-size: 12px; color: var(--muted-foreground); line-height: 1.6; }
.ap-mt-xs.ap-hint { margin-top: 4px; }
.fb-hint { margin-top: 6px; font-size: 12px; color: var(--muted-foreground); line-height: 1.6; }
.ap-flow-foot { display: flex; justify-content: flex-end; margin-top: var(--space-md); }
</style>
