<template>
  <div class="auth">
    <section class="auth__brand">
      <span class="auth__ring auth__ring--1"></span>
      <span class="auth__ring auth__ring--2"></span>
      <span class="auth__ring auth__ring--3"></span>
      <span class="auth__watermark">HR</span>
      <div class="auth__brand-main">
        <div class="auth__logo">
          <img class="auth__logo-img" :src="logo" alt="正华中天" />
          正华中天
          <span class="auth__tag">人力资源管理系统</span>
        </div>
        <div class="auth__slogan">一站式<em>人力资源</em><br />管理平台</div>
        <div class="auth__sub">覆盖组织人事、薪酬社保、绩效考勤与安全合规，<br />并提供人事代理、劳务派遣等外包服务。</div>
        <div class="auth__caps">
          <div class="auth__cap"><span class="auth__cap-ico"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M16 5.5a2.8 2.8 0 0 1 0 5.2"/><path d="M17.5 14.2A4.8 4.8 0 0 1 21 19"/></svg></span><span><b>组织人事</b><small>花名册 · 员工异动 · 电子合同</small></span></div>
          <div class="auth__cap"><span class="auth__cap-ico"><svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/><path d="M16 14.5h2"/></svg></span><span><b>薪酬社保</b><small>一键算薪 · 工资条 · 社保公积金</small></span></div>
          <div class="auth__cap"><span class="auth__cap-ico"><svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="5.6"/><path d="M8.6 13.6 7 21l5-2.6L17 21l-1.6-7.4"/></svg></span><span><b>绩效考勤</b><small>绩效考核 · 智能排班 · 出勤报表</small></span></div>
          <div class="auth__cap"><span class="auth__cap-ico"><svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.4-2.9 7.6-7 9-4.1-1.4-7-4.6-7-9V6z"/><path d="M9.2 12.2l2 2 3.6-4"/></svg></span><span><b>安全合规</b><small>权限分级 · 操作留痕 · 数据加密</small></span></div>
        </div>
      </div>
      <div class="auth__foot">
        <div class="auth__stat"><b>360+</b><span>服务企业</span></div>
        <div class="auth__stat"><b>12,800+</b><span>在服员工</span></div>
        <div class="auth__svc"><b>外包服务</b><br />人事代理 · 劳务派遣 · 薪酬外包 · 招聘外包</div>
      </div>
    </section>

    <section class="auth__panel">
      <div class="auth__card">
        <div class="auth__mobile">
          <img class="auth__logo-img" :src="logo" alt="正华中天" />
          正华中天 · 人力资源管理系统
        </div>

        <div class="auth__eyebrow">Enterprise Workspace</div>
        <h2>欢迎登录</h2>
        <div class="auth__hint">登录后继续使用企业人力资源系统</div>

        <div class="auth__alert" :class="{ 'is-on': !!alert }">{{ alert }}</div>

        <div class="auth__tabs">
          <button type="button" class="auth__tab" :class="{ 'is-on': mode === 'pwd' }" @click="switchMode('pwd')">密码登录</button>
          <button type="button" class="auth__tab" :class="{ 'is-on': mode === 'code' }" @click="switchMode('code')">验证码登录</button>
        </div>

        <div class="auth__field">
          <label class="auth__label" for="loginPhone">手机号<em>*</em></label>
          <input
            id="loginPhone"
            v-model="phone"
            class="auth__input"
            :class="{ 'is-error': errors.phone }"
            maxlength="11"
            inputmode="numeric"
            placeholder="请输入 11 位手机号"
            autocomplete="username"
            @keyup.enter="submit"
          />
          <div class="auth__err" :class="{ 'is-on': errors.phone }">{{ errors.phone }}</div>
        </div>

        <div v-if="mode === 'pwd'" class="auth__field">
          <label class="auth__label" for="loginPwd">密码<em>*</em></label>
          <input
            id="loginPwd"
            v-model="password"
            class="auth__input"
            :class="{ 'is-error': errors.pwd }"
            type="password"
            placeholder="请输入登录密码"
            autocomplete="current-password"
            @keyup.enter="submit"
          />
          <div class="auth__err" :class="{ 'is-on': errors.pwd }">{{ errors.pwd }}</div>
        </div>

        <div v-else class="auth__field">
          <label class="auth__label" for="loginCode">验证码<em>*</em></label>
          <div class="auth__row">
            <input
              id="loginCode"
              v-model="code"
              class="auth__input"
              :class="{ 'is-error': errors.code }"
              maxlength="6"
              inputmode="numeric"
              placeholder="请输入 6 位验证码"
              @keyup.enter="submit"
            />
            <button type="button" class="auth__code" :disabled="countdown > 0" @click="sendCode">
              {{ countdown > 0 ? `${countdown}s 后重发` : '获取验证码' }}
            </button>
          </div>
          <div class="auth__err" :class="{ 'is-on': errors.code }">{{ errors.code }}</div>
        </div>

        <label class="auth__check"><input v-model="remember" type="checkbox" />记住登录状态（7 天）</label>
        <button type="button" class="auth__btn" :disabled="submitting" @click="submit">登 录</button>

        <div class="auth__note">
          <svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>
          安全登录 · 已启用传输加密
        </div>
      </div>
      <div class="auth__copyright">© 2026 正华中天 · 人力资源管理系统</div>
    </section>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import logo from '@/assets/logo.jpg'
import { useAuthStore } from '@/stores/auth'
import { homeRoute } from '@/data/menu'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

const mode = ref('pwd')
const phone = ref('')
const password = ref('')
const code = ref('')
const remember = ref(true)
const alert = ref('')
const submitting = ref(false)
const countdown = ref(0)
const errors = reactive({ phone: '', pwd: '', code: '' })

let timer = null

function switchMode(next) {
  mode.value = next
  alert.value = ''
  errors.phone = ''
  errors.pwd = ''
  errors.code = ''
}

function validate() {
  errors.phone = ''
  errors.pwd = ''
  errors.code = ''
  alert.value = ''
  let ok = true
  if (!/^1\d{10}$/.test(phone.value.trim())) {
    errors.phone = '请输入 11 位手机号'
    ok = false
  }
  if (mode.value === 'pwd' && !password.value) {
    errors.pwd = '请输入登录密码'
    ok = false
  }
  if (mode.value === 'code' && !/^\d{6}$/.test(code.value)) {
    errors.code = '请输入 6 位验证码'
    ok = false
  }
  return ok
}

function sendCode() {
  if (countdown.value > 0) return
  if (!/^1\d{10}$/.test(phone.value.trim())) {
    errors.phone = '请输入 11 位手机号'
    return
  }
  errors.phone = ''
  countdown.value = 60
  ElMessage.success('验证码已发送')
  timer = window.setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0) {
      window.clearInterval(timer)
      timer = null
    }
  }, 1000)
}

function submit() {
  if (submitting.value) return
  if (!validate()) return
  submitting.value = true
  const result = auth.login({
    phone: phone.value.trim(),
    password: password.value,
    code: code.value,
    mode: mode.value,
    remember: remember.value
  })
  submitting.value = false
  if (!result.ok) {
    alert.value = result.message
    return
  }
  const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
  if (redirect && redirect.startsWith('/')) {
    router.replace(redirect)
  } else {
    router.replace(homeRoute(auth.user))
  }
}
</script>
