<template>
  <div class="im-contacts-page">
    <PageHead title="通讯录" />

    <div class="im-contacts">
      <section class="ui-card im-contacts__tree">
        <div class="im-contacts__search">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8">
            <circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" />
          </svg>
          <input v-model="kw" placeholder="搜索姓名 / 工号 / 岗位" />
          <button v-if="kw" type="button" title="清空" @click="kw = ''">×</button>
        </div>

        <div class="im-contacts__meta">
          <span>{{ kw ? '搜索结果' : '组织架构' }}</span>
          <span>{{ shownCount }} 人</span>
        </div>

        <div class="im-tree">
          <template v-if="kw.trim()">
            <div v-if="!matched.length" class="im-picker__empty">没有匹配的员工</div>
            <button
              v-for="p in matched"
              :key="p.id"
              type="button"
              class="im-tree__member im-tree__member--flat"
              :class="{ 'is-on': selected?.id === p.id }"
              @click="selected = p"
            >
              <span class="im-ava im-ava--s26" :class="gradOf(p.name)">{{ initialOf(p.name) }}</span>
              <span class="im-tree__member-name">{{ p.name }}</span>
              <span class="im-tree__member-sub">{{ p.dept }}</span>
              <span class="im-online" :class="{ 'is-off': p.id % 5 === 0 }"></span>
            </button>
          </template>
          <template v-else>
            <DeptNode
              v-for="node in tree"
              :key="node.name"
              :node="node"
              :selected-id="selected?.id"
              @select="selected = $event"
            />
          </template>
        </div>
      </section>

      <section class="ui-card im-contacts__detail">
        <template v-if="selected">
          <div class="im-profile__head">
            <span class="im-ava im-ava--xl" :class="gradOf(selected.name)">{{ initialOf(selected.name) }}</span>
            <div class="im-profile__title">
              <h3>
                {{ selected.name }}
                <span class="im-online" :class="{ 'is-off': selected.id % 5 === 0 }"></span>
              </h3>
              <p>{{ selected.position }} · {{ selected.dept }}</p>
              <div class="im-profile__tags">
                <span class="im-tag">{{ selected.type }}</span>
                <span class="im-tag im-tag--status">{{ selected.status }}</span>
              </div>
            </div>
          </div>

          <div class="im-profile__actions">
            <button type="button" class="ui-btn ui-btn--primary" @click="chat(selected)">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5Z" />
              </svg>
              发消息
            </button>
            <button type="button" class="ui-btn ui-btn--default" @click="toastInfo('暂不支持语音通话')">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M6.5 3.5 9 4l1 4-2 1.5a12 12 0 0 0 6.5 6.5L16 14l4 1 .5 2.5A2.5 2.5 0 0 1 18 20.5C10 20.5 3.5 14 3.5 6A2.5 2.5 0 0 1 6.5 3.5Z" />
              </svg>
              语音通话
            </button>
          </div>

          <div class="im-profile__block">
            <div class="im-profile__block-title">基本信息</div>
            <div class="im-profile__rows">
              <div class="im-profile__row"><span>工号</span><b>{{ selected.no }}</b></div>
              <div class="im-profile__row"><span>所属部门</span><b>{{ selected.dept }}</b></div>
              <div class="im-profile__row"><span>岗位</span><b>{{ selected.position }}</b></div>
              <div class="im-profile__row"><span>员工类型</span><b>{{ selected.type }}</b></div>
              <div class="im-profile__row"><span>入职日期</span><b>{{ selected.hireDate }}</b></div>
              <div class="im-profile__row"><span>工作地点</span><b>{{ selected.location }}</b></div>
            </div>
          </div>

          <div class="im-profile__block">
            <div class="im-profile__block-title">联系方式</div>
            <div class="im-profile__rows">
              <div class="im-profile__row"><span>手机号</span><b>{{ selected.phone }}</b></div>
              <div class="im-profile__row"><span>企业邮箱</span><b>{{ selected.email }}</b></div>
            </div>
          </div>
        </template>

        <div v-else class="im-empty">
          <div class="im-empty__icon">👥</div>
          <p>从左侧组织架构选择成员</p>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import PageHead from '@/components/ui/PageHead.vue'
import DeptNode from '../DeptNode.vue'
import { usePeopleStore } from '@/stores/people'
import { useImStore } from '@/stores/im'
import { pagePath } from '@/data/menu'
import { toastInfo, toastOk } from '@/utils/toast'
import { gradOf, initialOf } from '../avatar'

const people = usePeopleStore()
const st = useImStore()
const router = useRouter()

const kw = ref('')
const selected = ref(people.employees.find((e) => e.status !== '离职') || null)

function buildChildren(parent, depts) {
  return depts
    .filter((d) => d.parent === parent)
    .map((d) => ({ name: d.name, children: buildChildren(d.name, depts) }))
}
const tree = computed(() => buildChildren('总公司', people.departments))

const matched = computed(() => {
  const q = kw.value.trim().toLowerCase()
  return people.employees.filter((p) => {
    if (p.status === '离职') return false
    return (
      p.name.includes(q) ||
      p.no.toLowerCase().includes(q) ||
      p.position.includes(q) ||
      p.dept.includes(q)
    )
  })
})
const shownCount = computed(() =>
  kw.value.trim()
    ? matched.value.length
    : people.employees.filter((e) => e.status !== '离职').length
)

function chat(emp) {
  const id = st.ensureSingle(emp.id)
  st.setActive(id)
  toastOk(`已打开与 ${emp.name} 的会话`)
  router.push(pagePath('im', '我的消息'))
}
</script>
