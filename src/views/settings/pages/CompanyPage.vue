<template>
  <div>
    <PageHead title="企业信息" />

    <div class="st-tabs">
      <button type="button" class="st-tab" :class="{ 'is-on': tab === 'verify' }" @click="tab = 'verify'">企业认证</button>
      <button type="button" class="st-tab" :class="{ 'is-on': tab === 'brand' }" @click="tab = 'brand'">品牌设置</button>
    </div>

    <template v-if="tab === 'verify'">
      <div v-if="st.company.verified" class="st-verify">
        <div class="st-verify__ico">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>
        </div>
        <div>
          <div class="st-verify__title">企业已认证</div>
          <div class="st-verify__sub">认证主体：{{ st.company.verifySubject }} · 统一社会信用代码 {{ st.company.creditCode }} · 认证时间 {{ st.company.verifyTime }}</div>
        </div>
        <div class="st-verify__act">
          <button type="button" class="ui-btn ui-btn--default" @click="reverify">重新认证</button>
        </div>
      </div>
      <div v-else class="ui-alert ui-alert--warning" style="margin-bottom: 14px">
        <span class="ui-alert__icon">!</span>
        <span>企业尚未完成认证，部分功能（薪资发放、电子签约）暂不可用，请完善信息后提交认证。</span>
      </div>

      <div class="st-card">
        <div class="st-card__head">
          <h3>企业认证信息</h3>
          <p>带 <span style="color: #cf1322">*</span> 的为必填项，修改后需重新提交审核</p>
        </div>
        <div class="st-form">
          <div class="ui-field">
            <div class="ui-field__label ui-field__label--required">企业名称</div>
            <input v-model="form.name" class="ui-input" />
          </div>
          <div class="ui-field">
            <div class="ui-field__label ui-field__label--required">统一社会信用代码</div>
            <input v-model="form.creditCode" class="ui-input" />
          </div>
          <div class="ui-field">
            <div class="ui-field__label">企业类型</div>
            <select v-model="form.type" class="ui-select">
              <option>有限责任公司</option><option>股份有限公司</option>
            </select>
          </div>
          <div class="ui-field">
            <div class="ui-field__label ui-field__label--required">法定代表人</div>
            <input v-model="form.legalPerson" class="ui-input" />
          </div>
          <div class="ui-field">
            <div class="ui-field__label ui-field__label--required">联系电话</div>
            <input v-model="form.phone" class="ui-input" />
          </div>
          <div class="ui-field ui-field--full">
            <div class="ui-field__label ui-field__label--required">注册地址</div>
            <input v-model="form.address" class="ui-input" />
          </div>
          <div class="ui-field ui-field--full">
            <div class="ui-field__label ui-field__label--required">营业执照</div>
            <div class="st-license">营业执照.jpg</div>
            <div style="display: flex; align-items: center; gap: 12px">
              <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="uploadLicense">上传文件</button>
              <span class="st-muted">支持 jpg/png，大小不超过 5MB</span>
            </div>
          </div>
        </div>
        <div class="st-form-actions">
          <button type="button" class="ui-btn ui-btn--primary" @click="submitVerify">提交认证</button>
        </div>
      </div>
    </template>

    <template v-else>
      <div class="st-card">
        <div class="st-card__head">
          <h3>品牌元素</h3>
          <p>修改后可在上方预览，保存后同步到顶栏与侧边栏</p>
        </div>

        <div class="st-brand-body">
          <div class="st-brandprev">
            <div class="st-brandprev__bar" :style="{ background: brandForm.theme }">
              <span class="st-brandprev__mark">
                <img v-if="brandForm.logo" :src="brandForm.logo" alt="企业 Logo" />
                <template v-else>{{ previewInitial }}</template>
              </span>
              <span class="st-brandprev__name">{{ brandForm.systemName || '系统名称' }}</span>
              <span class="st-brandprev__company">{{ brandForm.companyName || '企业名称' }}</span>
            </div>
            <div class="st-brandprev__body">
              <div class="st-brandprev__lg">
                <img v-if="brandForm.logo" :src="brandForm.logo" alt="企业 Logo" />
                <template v-else>{{ previewInitial }}</template>
              </div>
              <div>
                <div class="st-brandprev__title">{{ brandForm.systemName || '系统名称' }}</div>
                <div class="st-brandprev__desc">{{ brandForm.slogan || '让组织管理更高效' }}</div>
              </div>
            </div>
          </div>

          <div class="st-form st-form--brand">
            <div class="ui-field ui-field--full">
              <div class="ui-field__label ui-field__label--required">企业 Logo</div>
              <div class="st-avatar-block">
                <div
                  class="st-logozone"
                  :class="{ 'is-uploaded': !!brandForm.logo }"
                  role="button"
                  tabindex="0"
                  @click="pickLogo"
                  @keydown.enter.prevent="pickLogo"
                  @keydown.space.prevent="pickLogo"
                >
                  <template v-if="brandForm.logo">
                    <img :src="brandForm.logo" alt="企业 Logo" />
                    <span class="st-logozone__text">已上传</span>
                  </template>
                  <template v-else>
                    <span class="st-logozone__icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="M7 9l5-5 5 5" /><path d="M12 4v12" /></svg>
                    </span>
                    <span class="st-logozone__text">点击上传</span>
                  </template>
                </div>
                <div class="st-logo-actions">
                  <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="pickLogo">上传 Logo</button>
                  <button type="button" class="ui-btn ui-btn--link ui-btn--sm" @click="resetLogo">恢复默认</button>
                </div>
              </div>
              <div class="ui-field__help">建议尺寸 128x128，支持 PNG/SVG，不超过 2MB</div>
              <input ref="logoInput" type="file" accept="image/png,image/svg+xml,image/*" style="display: none" @change="onLogoFile" />
            </div>

            <div class="st-brand-row">
              <div class="ui-field">
                <div class="ui-field__label ui-field__label--required">系统名称</div>
                <input v-model="brandForm.systemName" class="ui-input" maxlength="30" placeholder="请输入系统名称" />
              </div>
              <div class="ui-field">
                <div class="ui-field__label">系统副标题 / 标语</div>
                <input v-model="brandForm.slogan" class="ui-input" maxlength="40" placeholder="请输入系统副标题或标语" />
              </div>
            </div>

            <div class="st-brand-row st-brand-row--initial">
              <div class="ui-field">
                <div class="ui-field__label">企业名称（侧边栏展示）</div>
                <input v-model="brandForm.companyName" class="ui-input" maxlength="40" placeholder="请输入企业名称" />
              </div>
              <div class="ui-field">
                <div class="ui-field__label">Logo 首字母</div>
                <input v-model="brandForm.logoInitial" class="ui-input" maxlength="2" placeholder="如：正" />
                <div class="ui-field__help">未上传 Logo 时显示，最多 2 个字符</div>
              </div>
            </div>

            <div class="ui-field ui-field--full">
              <div class="ui-field__label">页脚版权信息</div>
              <input v-model="brandForm.footer" class="ui-input" maxlength="60" placeholder="请输入页脚版权信息" />
            </div>

            <div class="ui-field ui-field--full">
              <div class="ui-field__label">主题色</div>
              <div class="st-swatches">
                <button
                  v-for="c in colors"
                  :key="c"
                  type="button"
                  class="st-swatch"
                  :class="{ 'is-on': brandForm.theme === c }"
                  :style="{ background: c }"
                  :title="c"
                  @click="brandForm.theme = c"
                ></button>
              </div>
            </div>
          </div>

          <div class="st-form-actions" style="padding: 0">
            <button type="button" class="ui-btn ui-btn--primary" @click="saveBrand">保存品牌设置</button>
            <button type="button" class="ui-btn ui-btn--default" style="margin-left: 8px" @click="resetBrand">恢复默认设置</button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import PageHead from '@/components/ui/PageHead.vue'
import { useSettingsStore } from '@/stores/settings'
import { toastOk, toastWarn } from '@/utils/toast'

const st = useSettingsStore()
const tab = ref('verify')
const form = reactive({ ...st.company })
const colors = ['#003eb3', '#1677ff', '#0f7b6c', '#722ed1', '#d4380d', '#1f1f1f']

const defaultBrand = {
  systemName: '正华中天 · 人力资源管理系统',
  slogan: '让组织管理更高效',
  companyName: '北京正华中天企业管理有限公司',
  logoInitial: '正',
  footer: '© 2026 北京正华中天企业管理有限公司 版权所有',
  logo: '',
  theme: '#003eb3'
}
const brandForm = reactive({
  systemName: st.brand.systemName || defaultBrand.systemName,
  slogan: st.brand.slogan || '',
  companyName: st.brand.companyName || '',
  logoInitial: st.brand.logoInitial || '正',
  footer: st.brand.footer || '',
  logo: st.brand.logo || '',
  theme: st.brand.theme || '#003eb3'
})
const previewInitial = computed(() => (brandForm.logoInitial || '正').slice(0, 2))
const logoInput = ref(null)

function submitVerify() {
  if (!form.name.trim() || !form.creditCode.trim() || !form.legalPerson.trim() || !form.address.trim()) return toastWarn('请完善带 * 的必填信息')
  st.saveCompany({ ...form })
  Object.assign(form, st.company)
  toastOk('认证信息已提交，等待审核')
}
function reverify() {
  st.company.verified = false
  Object.assign(form, st.company)
  toastOk('已发送重新认证申请')
}
function uploadLicense() {
  toastOk('营业执照.jpg 已上传')
}

function pickLogo() {
  if (logoInput.value) logoInput.value.click()
}
function onLogoFile(e) {
  const f = e.target.files && e.target.files[0]
  e.target.value = ''
  if (!f) return
  const okExt = /\.(png|svg|jpe?g|webp)$/i.test(f.name)
  if (!okExt && !(f.type && f.type.startsWith('image/'))) return toastWarn('仅支持 PNG/SVG 格式的图片')
  if (f.size > 2 * 1024 * 1024) return toastWarn('图片大小不能超过 2MB')
  const reader = new FileReader()
  reader.onload = () => {
    brandForm.logo = String(reader.result || '')
    toastOk('Logo 上传成功')
  }
  reader.onerror = () => toastWarn('图片读取失败，请重新选择')
  reader.readAsDataURL(f)
}
function resetLogo() {
  brandForm.logo = ''
  toastOk('已恢复默认 Logo')
}
function saveBrand() {
  const name = brandForm.systemName.trim()
  if (!name) return toastWarn('请输入系统名称')
  const companyName = brandForm.companyName.trim()
  const slogan = brandForm.slogan.trim()
  const initial = brandForm.logoInitial.trim() || '正'
  const footer = brandForm.footer.trim()
  st.saveBrand({
    systemName: name,
    shortName: companyName || '正华中天',
    slogan,
    companyName,
    logoInitial: initial,
    logo: brandForm.logo || '',
    footer,
    theme: brandForm.theme
  })
  brandForm.systemName = name
  brandForm.companyName = companyName
  brandForm.slogan = slogan
  brandForm.logoInitial = initial
  brandForm.footer = footer
  toastOk('品牌设置已保存，系统名称与 Logo 已更新')
}
function resetBrand() {
  Object.assign(brandForm, defaultBrand)
  st.saveBrand({ ...defaultBrand, shortName: '正华中天' })
  toastOk('已恢复默认品牌设置')
}
</script>
