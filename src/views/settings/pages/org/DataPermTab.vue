<template>
  <div>
    <div class="dp-note">
      <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><path d="M12 8h.01M11 12h1v4h1" /></svg>
      <div>本页仅配置「可见范围」，实际过滤在数据查询层执行。<b>未配置任何规则时兜底为「仅本人」</b>；子资源不能突破父资源范围；权限变更将记入操作日志并标记为高危。</div>
    </div>

    <div class="dp2-tabs">
      <button type="button" class="dp2-tab" :class="{ 'is-on': subTab === 'role' }" @click="switchSub('role')">角色权限</button>
      <button type="button" class="dp2-tab" :class="{ 'is-on': subTab === 'matrix' }" @click="switchSub('matrix')">权限矩阵</button>
      <button type="button" class="dp2-tab" :class="{ 'is-on': subTab === 'user' }" @click="switchSub('user')">按用户查看</button>
      <button type="button" class="dp2-tab" :class="{ 'is-on': subTab === 'log' }" @click="switchSub('log')">变更记录<span class="dp2-tab__n">{{ st.dp.logs.length }}</span></button>
    </div>

    <!-- ================= 1. 角色权限 ================= -->
    <div v-if="subTab === 'role'" class="st-card">
      <div class="st-card__head st-card__head--row">
        <div>
          <h3>角色权限配置</h3>
          <p>28 类资源 / 7 个域 · 资源覆盖 = 已授权资源数 / 28</p>
        </div>
        <div class="st-card__act">
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openCopy">复制权限</button>
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="openExport">导出配置</button>
        </div>
      </div>

      <div class="dp2-filters">
        <label>角色名称 <input v-model="roleKw" class="ui-input" placeholder="输入角色名" style="width: 140px" @keyup.enter="rolePage = 1" /></label>
        <label>状态
          <select v-model="roleStatus" class="ui-select" style="width: 96px">
            <option value="">全部</option>
            <option value="启用">启用</option>
            <option value="停用">停用</option>
          </select>
        </label>
        <label>配置
          <select v-model="roleCfg" class="ui-select" style="width: 130px">
            <option value="">全部</option>
            <option value="full">已配置完整</option>
            <option value="part">部分配置</option>
            <option value="none">未配置</option>
          </select>
        </label>
        <div class="dp2-filters__sp"></div>
        <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="rolePage = 1">查询</button>
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="resetRoleFilter">重置</button>
      </div>

      <div class="pv-table-wrap pv-table-wrap--fit">
        <table class="ui-table st-table st-table--dp">
          <thead>
            <tr>
              <th>角色</th>
              <th style="width: 120px; text-align: right">资源覆盖</th>
              <th style="width: 110px; text-align: right">敏感字段</th>
              <th style="width: 170px">最近修改</th>
              <th style="width: 110px">状态</th>
              <th style="width: 110px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in roleRows" :key="r.id" :class="{ 'is-off': r.status !== '启用' }">
              <td :class="r.status === '启用' ? 'pv-strong' : ''">{{ r.name }}</td>
              <td style="text-align: right"><span class="pv-num">{{ grantedCount(r.id) }}</span><span class="st-dim">/28</span></td>
              <td style="text-align: right" class="pv-num">{{ sensitiveCount(r.id) ? sensitiveCount(r.id) + ' 项' : '—' }}</td>
              <td class="st-muted-text">{{ lastLog(r.id) ? `${lastLog(r.id).by} ${lastLog(r.id).ts.slice(5)}` : '系统预置' }}</td>
              <td>
                <div class="st-switch-cell">
                  <label class="st-switch" :title="r.id === SELF_ROLE_ID && r.status === '启用' ? '不能停用当前登录账号所属角色' : ''">
                    <input
                      type="checkbox"
                      :checked="r.status === '启用'"
                      :disabled="r.id === SELF_ROLE_ID && r.status === '启用'"
                      @change="onRoleSwitch(r, $event)"
                    />
                    <span></span>
                  </label>
                  <span class="st-switch-cell__text">{{ r.status }}</span>
                </div>
              </td>
              <td>
                <div class="pv-ops">
                  <button type="button" class="ui-btn ui-btn--link" @click="openDrawer(r.id)">配置</button>
                  <button type="button" class="ui-btn ui-btn--link" @click="resetTarget = r">重置</button>
                </div>
              </td>
            </tr>
            <tr v-if="!roleRows.length">
              <td colspan="6" class="pv-empty-cell">
                <div class="ui-empty">
                  <div class="ui-empty__title">没有符合条件的角色</div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="rolePage" v-model:size="roleSize" :total="filteredRoles.length" />
    </div>

    <!-- ================= 2. 权限矩阵 ================= -->
    <div v-else-if="subTab === 'matrix'" class="st-card">
      <div class="st-card__head">
        <h3>权限矩阵 · 只读对比</h3>
        <p>最多对比 6 类资源，点击任意单元格打开该角色的配置。停用角色不参与并集计算</p>
      </div>
      <div class="dp2-matrix-body">
        <div class="dp2-chips">
          <span class="dp2-chips__l">对比资源</span>
          <div class="dp2-chips__list">
            <span v-for="k in mx" :key="k" class="dp2-chip">
              <b>{{ DP_RES[k].n }}</b>
              <button type="button" aria-label="移除" @click="removeMx(k)">✕</button>
            </span>
          </div>
          <select class="ui-select" style="height: 30px; font-size: 12px; width: auto" :disabled="mx.length >= 6" :value="''" @change="addMx">
            <option value="">{{ mx.length >= 6 ? '已达对比上限' : '+ 添加资源' }}</option>
            <option v-for="k in restRes" :key="k" :value="k">{{ domainOf(k).n }} / {{ DP_RES[k].n }}</option>
          </select>
        </div>

        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table st-table dp2-mx">
            <thead>
              <tr>
                <th style="width: 170px">角色</th>
                <th v-for="k in mx" :key="k">{{ DP_RES[k].n }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in st.roles" :key="r.id" :class="{ 'is-off': r.status !== '启用' }">
                <td>
                  <span class="pv-strong">{{ r.name }}</span>
                  <span v-if="r.status !== '启用'" class="ui-tag ui-tag--outline" style="margin-left: 6px">停用</span>
                </td>
                <td v-for="k in mx" :key="k">
                  <div
                    class="dp2-c"
                    :class="cellClass(r.id, k)"
                    tabindex="0"
                    role="button"
                    @click="openDrawer(r.id, k)"
                    @keydown.enter.prevent="openDrawer(r.id, k)"
                    @keydown.space.prevent="openDrawer(r.id, k)"
                  >
                    <template v-if="cellConfig(r.id, k).scope !== 'none'">
                      <span class="dp2-c__v">{{ scopeShort(cellConfig(r.id, k).scope) }}</span>
                      <i v-if="(cellConfig(r.id, k).acts || []).includes('export')" class="dp2-c__x">导</i>
                    </template>
                    <template v-else>—</template>
                    <span class="dp2-c__edit">配置</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="dp2-lg">
          <span style="color: #185fa5; font-weight: 500">宽 · 全部 / 本法人</span>
          <span style="color: #1f1f1f">中 · 本部门 / 及下级</span>
          <span style="color: #595959">窄 · 下属 / 本人</span>
          <span style="color: #d46b08">导 = 允许导出</span>
          <span class="dp2-lg__sp"></span>
          <span>{{ mxStat }}</span>
        </div>
      </div>
    </div>

    <!-- ================= 3. 按用户查看 ================= -->
    <div v-else-if="subTab === 'user'" class="st-card">
      <div class="st-card__head">
        <h3>合并后可见范围</h3>
        <p>选择成员，查看其全部角色叠加后的实际权限。范围取最宽，字段取最松，动作取并集</p>
      </div>
      <div class="dp2-matrix-body">
        <div class="dp2-filters">
          <label>成员
            <select v-model="userId" class="ui-select" style="min-width: 200px">
              <option v-for="u in st.users" :key="u.id" :value="u.id">{{ u.name }}（{{ u.dept }}）</option>
            </select>
          </label>
          <span class="dp2-filters__sp"></span>
          <span class="dp2-user-meta">{{ userMeta }}</span>
        </div>

        <div class="pv-table-wrap pv-table-wrap--fit">
          <table class="ui-table st-table dp2-user">
            <thead>
              <tr>
                <th>资源</th>
                <th style="width: 140px">可见范围</th>
                <th style="width: 100px; text-align: right">覆盖人数</th>
                <th style="width: 80px">可导出</th>
                <th>脱敏 / 隐藏字段</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="l in userMerge.lines" :key="l.k">
                <td>{{ DP_RES[l.k].n }}</td>
                <td>{{ scopeName(l.scope) }}</td>
                <td style="text-align: right" class="pv-num">{{ l.cover }}</td>
                <td>{{ l.acts.includes('export') ? '是' : '否' }}</td>
                <td class="st-muted-text">{{ fieldSummary(l) }}</td>
              </tr>
              <tr v-if="!userMerge.lines.length">
                <td colspan="5" class="pv-empty-cell">
                  <div class="ui-empty">
                    <div class="ui-empty__title">该成员暂无任何数据权限，按兜底规则仅可见本人数据</div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="dp2-sec" style="margin-top: 16px">
          <div class="dp2-sec__t">来源追溯</div>
          <div class="dp2-src">
            <template v-if="userMerge.froms.length">
              <div v-for="l in userMerge.froms" :key="l.k">
                <b>{{ DP_RES[l.k].n }}</b>　{{ l.froms.map((o) => `${o.roleName}（${scopeName(o.scope)}）`).join(' ∪ ') }} → <em>{{ l.cover }} 人</em>
              </div>
            </template>
            <div v-else>该成员的资源均来自单一角色，无需并集计算</div>
          </div>
        </div>

        <div class="dp2-preview" style="margin-top: 16px">
          <div>
            <div class="dp2-preview__t">生效预览 · {{ userMerge.user ? userMerge.user.name : '—' }} 查看员工档案</div>
            <div class="dp2-preview__d">{{ userPreview }}</div>
          </div>
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="previewUser">打开预览</button>
        </div>
      </div>
    </div>

    <!-- ================= 4. 变更记录 ================= -->
    <div v-else class="st-card">
      <div class="st-card__head st-card__head--row">
        <div>
          <h3>变更记录</h3>
          <p>每次保存记录变更前后值与原因，不可编辑、不可删除</p>
        </div>
        <div class="st-card__act">
          <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="exportLogs">导出</button>
        </div>
      </div>
      <div class="dp2-filters">
        <label>时间
          <select v-model="logRange" class="ui-select" style="width: 106px">
            <option value="7">近 7 天</option>
            <option value="30">近 30 天</option>
            <option value="0">全部</option>
          </select>
        </label>
        <label>角色
          <select v-model="logRoleId" class="ui-select" style="width: 130px">
            <option value="">全部</option>
            <option v-for="r in st.roles" :key="r.id" :value="r.id">{{ r.name }}</option>
          </select>
        </label>
        <label>操作人 <input v-model="logBy" class="ui-input" placeholder="姓名" style="width: 120px" /></label>
        <div class="dp2-filters__sp"></div>
        <button type="button" class="ui-btn ui-btn--primary ui-btn--sm" @click="logPage = 1">查询</button>
        <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="resetLogFilter">重置</button>
      </div>

      <div class="pv-table-wrap pv-table-wrap--fit">
        <table class="ui-table st-table dp2-log">
          <thead>
            <tr>
              <th style="width: 145px">时间</th>
              <th style="width: 110px">角色</th>
              <th style="width: 120px">资源</th>
              <th>变更内容</th>
              <th style="width: 86px">操作人</th>
              <th style="width: 140px">原因</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="l in logRows" :key="l.id">
              <td class="st-muted-text pv-num">{{ l.ts }}</td>
              <td>{{ roleName(l.roleId) }}</td>
              <td>{{ logResName(l) }}</td>
              <td>{{ logContent(l) }}</td>
              <td>{{ l.by || '—' }}</td>
              <td class="st-muted-text">{{ l.reason || '—' }}</td>
            </tr>
            <tr v-if="!logRows.length">
              <td colspan="6" class="pv-empty-cell">
                <div class="ui-empty">
                  <div class="ui-empty__title">暂无变更记录</div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <UiPager v-model:page="logPage" v-model:size="logSize" :total="filteredLogs.length" />
    </div>

    <!-- ================= 数据权限抽屉 ================= -->
    <Teleport to="body">
      <div v-if="drawerVisible" class="dp-mask" @click="tryClose"></div>
      <aside v-if="drawerVisible && drawerRole" class="dp-drawer dp2-drawer" aria-hidden="false">
        <div class="dp-drawer__head">
          <div>
            <div class="dp-drawer__title">{{ drawerRole.name }} · 数据权限</div>
            <div class="dp-drawer__sub">影响 {{ st.roleMemberCount(drawerRole.id) }} 名成员 · 共 28 类资源{{ drawerRole.status === '停用' ? '　·　该角色已停用，配置保存后暂不生效' : '' }}</div>
          </div>
          <button type="button" class="dp-drawer__close" aria-label="关闭" @click="tryClose">✕</button>
        </div>

        <div class="dp-drawer__body">
          <div class="dp2-split">
            <div class="dp2-side">
              <div class="dp2-side__search">
                <input v-model="treeKw" class="ui-input" placeholder="搜索资源名称" />
              </div>
              <div class="dp2-tree">
                <template v-for="d in treeDomains" :key="d.k">
                  <div class="dp2-grp" :class="{ 'is-full': domainGranted(d) === d.res.length }" @click="toggleDomain(d.k)">
                    <span class="dp2-grp__c">{{ isDomainOpen(d.k) ? '▾' : '▸' }}</span>
                    <span class="dp2-grp__n"><b>{{ d.n }}</b></span>
                    <span class="dp2-grp__k">{{ domainGranted(d) }}/{{ d.res.length }}</span>
                  </div>
                  <template v-if="isDomainOpen(d.k)">
                    <div
                      v-for="k in d.items"
                      :key="k"
                      class="dp2-leaf"
                      :class="{ 'is-on': curRes === k, 'is-granted': draftData(k).scope !== 'none' }"
                      @click="curRes = k"
                    >
                      <span class="dp2-leaf__d"></span>
                      <span class="dp2-leaf__n">{{ DP_RES[k].n }}</span>
                    </div>
                  </template>
                </template>
                <div v-if="!treeDomains.length" class="dp2-empty">无匹配资源</div>
              </div>
            </div>

            <div class="dp2-main">
              <div class="dp2-hd">
                <div>
                  <div class="dp2-hd__t">{{ DP_RES[curRes].n }}</div>
                  <div class="dp2-hd__s">{{ domainOf(curRes).n }} · {{ (DP_F[curRes] || []).length }} 个字段</div>
                </div>
                <button type="button" class="ui-btn ui-btn--default ui-btn--sm" @click="resetCurrentRes">恢复默认</button>
              </div>

              <div class="dp2-sec">
                <div class="dp2-sec__t">数据范围</div>
                <div class="dp2-line">
                  <select class="ui-select" style="width: 170px" :value="curConfig.scope" @change="onScopeChange">
                    <option v-for="s in DP_SCOPES" :key="s.k" :value="s.k">{{ s.n }}</option>
                  </select>
                  <span v-if="curConfig.scope === 'none'">不授予该资源</span>
                  <span v-else>覆盖 <b>{{ curCover }}</b> 人 / 全司 <b>{{ curTotal }}</b> 人</span>
                </div>
                <div v-if="curConfig.scope !== 'none'" class="dp2-tip">{{ scopeDesc(curConfig.scope) }}</div>
                <div v-if="depWarn" class="dp2-warn">{{ depWarn }}</div>
              </div>

              <div class="dp2-sec">
                <div class="dp2-sec__t">动作权限 <i>查看为必选，导出与删除受范围约束</i></div>
                <div class="dp-acts">
                  <label
                    v-for="a in DP_ACTS"
                    :key="a.k"
                    class="ui-check"
                    :style="{ opacity: actDisabled(a.k) ? 0.45 : 1, cursor: actDisabled(a.k) ? 'not-allowed' : 'pointer' }"
                  >
                    <input type="checkbox" :checked="(curConfig.acts || []).includes(a.k) && !actDisabled(a.k)" :disabled="actDisabled(a.k)" @change="toggleAct(a.k, $event)" />
                    <span class="ui-check__box">{{ (curConfig.acts || []).includes(a.k) && !actDisabled(a.k) ? '✓' : '' }}</span>
                    {{ a.n }}
                  </label>
                </div>
                <div v-if="curConfig.scope !== 'none'" class="dp2-tip">当前范围最多允许：{{ allowActNames }}</div>
              </div>

              <div class="dp2-sec">
                <div class="dp2-sec__t">字段权限 <i>L3 默认脱敏 · L4 默认不可见</i></div>
                <div v-if="curConfig.scope === 'none'" class="dp2-empty" style="padding: 24px 0">该资源当前无权限，选择范围后可配置字段可见性</div>
                <table v-else class="ui-table st-table dp2-ftb">
                  <thead>
                    <tr>
                      <th style="width: 170px">字段</th>
                      <th style="width: 200px">可见性</th>
                      <th>展示示例</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="f in curFields" :key="f[0]">
                      <td>{{ f[0] }}<span class="dp2-lv">{{ f[3] }}</span></td>
                      <td>
                        <div class="dp2-tri">
                          <button
                            v-for="opt in TRI_OPTS"
                            :key="opt.v"
                            type="button"
                            :class="{ 'is-on': fieldVal(f) === opt.v }"
                            @click="setField(f[0], opt.v)"
                          >{{ opt.n }}</button>
                        </div>
                      </td>
                      <td class="dp2-sample">
                        <span v-if="fieldVal(f) === 'hide'" class="st-muted">—</span>
                        <template v-else>{{ fieldVal(f) === 'mask' ? f[2] : f[1] }}</template>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <div class="dp-drawer__foot">
          <div class="dp2-draft">
            <template v-if="dirtyCount">
              <span class="dp2-draft__dot"></span>有 <b>{{ dirtyCount }}</b> 项修改未保存
            </template>
            <span v-else class="st-muted">未做修改</span>
          </div>
          <div style="flex: 1"></div>
          <button type="button" class="ui-btn ui-btn--default" @click="tryClose">取消</button>
          <button type="button" class="ui-btn ui-btn--primary" @click="trySave">保存并生效</button>
        </div>
      </aside>
    </Teleport>

    <!-- 放弃修改确认 -->
    <UiModal v-model="leaveVisible" title="放弃未保存的修改？">
      <div class="st-modal-text">当前角色有 <b>{{ dirtyCount }}</b> 项修改尚未保存，关闭后不可恢复。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="leaveVisible = false">继续编辑</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="giveUp">放弃修改</button>
      </template>
    </UiModal>

    <!-- 保存确认 / 审批拦截 -->
    <UiModal v-model="saveVisible" :title="saveMode === 'approval' ? '无法直接保存' : '确认保存'">
      <template v-if="saveMode === 'approval'">
        <div class="st-modal-text">
          <div>你正在扩大自己所属角色「{{ drawerRole ? drawerRole.name : '' }}」的数据范围。为避免自我提权，该变更需提交二级审批。</div>
          <div v-for="(line, i) in saveLines" :key="i" style="margin-top: 8px">{{ line }}</div>
          <div style="margin-top: 10px">审批人：企业管理员 · 张总</div>
        </div>
        <div style="margin-top: 14px">
          <div class="st-form-label">变更原因</div>
          <input v-model="saveReason" class="ui-input" style="width: 100%" placeholder="说明业务原因" />
        </div>
      </template>
      <template v-else>
        <div class="st-modal-text">
          <div>本次将修改 <b>{{ saveCount }}</b> 项配置，影响 {{ saveMembers }} 名成员。</div>
          <div v-for="(line, i) in saveLines" :key="i" style="margin-top: 8px">{{ line }}</div>
        </div>
        <div style="margin-top: 14px">
          <div class="st-form-label">变更原因（选填）</div>
          <input v-model="saveReason" class="ui-input" style="width: 100%" placeholder="便于后续审计追溯" />
        </div>
      </template>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="saveVisible = false">取消</button>
        <button v-if="saveMode === 'approval'" type="button" class="ui-btn ui-btn--primary" @click="submitApproval">提交审批</button>
        <button v-else type="button" class="ui-btn ui-btn--primary" @click="confirmSave">确认保存</button>
      </template>
    </UiModal>

    <!-- 重置角色权限 -->
    <UiModal v-model="resetVisible" title="恢复默认配置">
      <div class="st-modal-text">将把「{{ resetTarget ? resetTarget.name : '' }}」的全部资源配置恢复为预设值，当前的自定义将丢失。</div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="resetTarget = null">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="confirmReset">确认恢复</button>
      </template>
    </UiModal>

    <!-- 停用角色确认 -->
    <UiModal v-model="disableVisible" :title="`停用角色「${disableTarget ? disableTarget.name : ''}」`">
      <div class="st-modal-text">
        <div>停用后，该角色<b>不再参与权限并集计算</b>，{{ st.roleMemberCount(disableTarget ? disableTarget.id : '') }} 名成员将失去该角色带来的全部数据权限。</div>
        <div style="margin-top: 8px">已配置的 {{ disableTarget ? disableTarget.granted : 0 }}/28 类资源会保留，重新启用后自动恢复，无需重配。</div>
        <div style="margin-top: 8px; color: #8c8c8c">该状态与「角色管理」中的启用状态同步。</div>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="disableTarget = null">取消</button>
        <button type="button" class="ui-btn ui-btn--danger" @click="confirmDisable">确认停用</button>
      </template>
    </UiModal>

    <!-- 复制权限 -->
    <UiModal v-model="copyVisible" title="复制权限" size="lg">
      <div class="st-modal-text" style="color: #8c8c8c">选择来源角色，将其全部资源配置复制到目标角色。目标角色原有配置将被覆盖。</div>
      <div class="dp2-copy">
        <div
          v-for="r in st.roles"
          :key="r.id"
          class="dp2-copy__r"
          :class="{ 'is-on': copySourceId === r.id }"
          role="button"
          tabindex="0"
          @click="copySourceId = r.id"
          @keydown.enter.prevent="copySourceId = r.id"
        >
          <span style="flex: 1">
            <div class="dp2-copy__n">{{ r.name }}</div>
            <div class="dp2-copy__d">已授权 {{ grantedCount(r.id) }} 类资源 · {{ st.roleMemberCount(r.id) }} 名成员</div>
          </span>
          <span v-if="copySourceId === r.id" class="dp2-copy__ok">✓</span>
        </div>
      </div>
      <div style="margin-top: 14px">
        <div class="st-form-label" style="color: #8c8c8c; margin-bottom: 8px">目标角色</div>
        <select v-model="copyTargetId" class="ui-select" style="width: 100%">
          <option value="">请选择目标角色</option>
          <option v-for="r in st.roles" :key="r.id" :value="r.id">{{ r.name }}</option>
        </select>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="copyVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmCopy">确认复制</button>
      </template>
    </UiModal>

    <!-- 导出权限配置 -->
    <UiModal v-model="exportVisible" title="导出权限配置">
      <div class="st-modal-text">导出内容包含全部 {{ st.roles.length }} 个角色对 28 类资源的可见范围与字段可见性，属于敏感数据。</div>
      <div style="margin-top: 14px">
        <div class="st-form-label" style="color: #8c8c8c; margin-bottom: 6px">导出范围</div>
        <select v-model="exportRange" class="ui-select" style="width: 100%">
          <option>全部角色与资源</option>
          <option>仅当前筛选结果</option>
          <option>仅变更记录</option>
        </select>
      </div>
      <template #footer>
        <button type="button" class="ui-btn ui-btn--default" @click="exportVisible = false">取消</button>
        <button type="button" class="ui-btn ui-btn--primary" @click="confirmExport">确认导出</button>
      </template>
    </UiModal>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import UiPager from '@/components/ui/UiPager.vue'
import UiModal from '@/components/ui/UiModal.vue'
import {
  useSettingsStore,
  SELF_ROLE_ID,
  DP_SCOPES,
  DP_ACTS,
  DP_DOMAINS,
  DP_RES,
  DP_F,
  DP_ORG,
  DP_SCOPE_WEIGHT,
  dpActsFor,
  dpDefaultFields
} from '@/stores/settings'
import { toastOk, toastInfo, toastWarn } from '@/utils/toast'

const st = useSettingsStore()
st.ensureDp()

const RES_KEYS = Object.keys(DP_RES)
const TRI_OPTS = [
  { v: 'view', n: '可见' },
  { v: 'mask', n: '脱敏' },
  { v: 'hide', n: '不可见' }
]
const FIELD_LABEL = { view: '可见', mask: '脱敏', hide: '不可见' }

const subTab = ref('role')
function switchSub(t) {
  subTab.value = t
  if (t === 'role') rolePage.value = 1
  if (t === 'log') logPage.value = 1
}

function scopeOf(k) {
  return DP_SCOPES.find((s) => s.k === k) || DP_SCOPES[DP_SCOPES.length - 1]
}
function scopeName(k) {
  return scopeOf(k).n
}
function scopeDesc(k) {
  return scopeOf(k).d
}
function scopeShort(k) {
  return scopeName(k).replace('本部门及下级', '部门及下级')
}
function domainOf(k) {
  return DP_DOMAINS.find((d) => d.res.includes(k)) || { k: '', n: '', res: [] }
}
function roleName(rid) {
  const r = st.roles.find((x) => x.id === rid)
  return r ? r.name : '—'
}
function coverOf(rid, scope) {
  if (scope === 'none') return 0
  const o = DP_ORG[rid] || DP_ORG[SELF_ROLE_ID]
  return o[scope] === undefined ? 0 : o[scope]
}
function dpConfig(rid, k) {
  const d = (st.dp.data && st.dp.data[rid]) || {}
  return d[k] || { scope: 'none', acts: [], fields: {} }
}
function grantedCount(rid) {
  return RES_KEYS.filter((k) => dpConfig(rid, k).scope !== 'none').length
}
function sensitiveCount(rid) {
  let n = 0
  const d = (st.dp.data && st.dp.data[rid]) || {}
  RES_KEYS.forEach((k) => {
    const f = d[k] && d[k].fields
    if (!f) return
    Object.keys(f).forEach((fn) => {
      if (f[fn] !== 'view') n += 1
    })
  })
  return n
}
function lastLog(rid) {
  return st.dp.logs.find((l) => l.roleId === rid) || null
}

/* ---------------- 角色权限 ---------------- */
const roleKw = ref('')
const roleStatus = ref('')
const roleCfg = ref('')
const rolePage = ref(1)
const roleSize = ref(10)

const filteredRoles = computed(() => {
  const kw = roleKw.value.trim()
  return st.roles.filter((r) => {
    if (kw && !r.name.includes(kw)) return false
    if (roleStatus.value && r.status !== roleStatus.value) return false
    if (roleCfg.value) {
      const g = grantedCount(r.id)
      if (roleCfg.value === 'full' && g < 28) return false
      if (roleCfg.value === 'part' && (g === 0 || g >= 28)) return false
      if (roleCfg.value === 'none' && g > 0) return false
    }
    return true
  })
})
const roleRows = computed(() => filteredRoles.value.slice((rolePage.value - 1) * roleSize.value, rolePage.value * roleSize.value))
function resetRoleFilter() {
  roleKw.value = ''
  roleStatus.value = ''
  roleCfg.value = ''
  rolePage.value = 1
}

const disableTarget = ref(null)
const resetTarget = ref(null)
const disableVisible = computed({
  get: () => !!disableTarget.value,
  set: (v) => { if (!v) disableTarget.value = null }
})
const resetVisible = computed({
  get: () => !!resetTarget.value,
  set: (v) => { if (!v) resetTarget.value = null }
})

function onRoleSwitch(r, e) {
  if (r.status !== '启用') {
    st.setRoleStatus(r.id, true, '启用角色')
    toastOk(`已启用「${r.name}」，${st.roleMemberCount(r.id)} 名成员恢复该角色权限`)
    return
  }
  if (r.id === SELF_ROLE_ID) {
    e.target.checked = true
    toastWarn('不能停用当前登录账号所属角色')
    return
  }
  e.target.checked = true
  disableTarget.value = { id: r.id, name: r.name, granted: grantedCount(r.id) }
}
function confirmDisable() {
  const t = disableTarget.value
  if (!t) return
  const ok = st.setRoleStatus(t.id, false, '停用角色')
  disableTarget.value = null
  if (!ok) return toastWarn('无法停用该角色')
  toastOk(`已停用「${t.name}」`)
}
function confirmReset() {
  const t = resetTarget.value
  if (!t) return
  st.dpResetRole(t.id)
  resetTarget.value = null
  toastOk('已恢复默认配置')
}

/* ---------------- 复制 / 导出 ---------------- */
const copyVisible = ref(false)
const copySourceId = ref('')
const copyTargetId = ref('')
function openCopy() {
  copySourceId.value = ''
  copyTargetId.value = ''
  copyVisible.value = true
}
function confirmCopy() {
  if (!copySourceId.value) return toastWarn('请先选择来源角色')
  if (!copyTargetId.value) return toastWarn('请选择目标角色')
  if (copySourceId.value === copyTargetId.value) return toastWarn('来源与目标不能相同')
  st.dpCopyRole(copySourceId.value, copyTargetId.value)
  copyVisible.value = false
  toastOk('已复制权限配置')
}

const exportVisible = ref(false)
const exportRange = ref('全部角色与资源')
function openExport() {
  exportRange.value = '全部角色与资源'
  exportVisible.value = true
}
function confirmExport() {
  exportVisible.value = false
  toastOk('已导出，本次导出已记入操作日志')
}

/* ---------------- 权限矩阵 ---------------- */
const mx = ref(['emp', 'salary', 'labor', 'resume', 'approval'])
const restRes = computed(() => RES_KEYS.filter((k) => !mx.value.includes(k)))
const mxStat = computed(() => {
  let none = 0
  st.roles.forEach((r) => {
    mx.value.forEach((k) => {
      if (dpConfig(r.id, k).scope === 'none') none += 1
    })
  })
  const total = st.roles.length * mx.value.length
  return `${st.roles.length} 角色 × ${mx.value.length} 资源 · ${total - none} 格已授权 · ${none} 格无权限`
})
function addMx(e) {
  const k = e.target.value
  if (!k) return
  if (mx.value.length >= 6) {
    toastWarn('最多对比 6 类资源')
    e.target.value = ''
    return
  }
  mx.value = [...mx.value, k]
  e.target.value = ''
}
function removeMx(k) {
  if (mx.value.length <= 1) return toastWarn('至少保留一个对比资源')
  mx.value = mx.value.filter((x) => x !== k)
}
function cellConfig(rid, k) {
  return dpConfig(rid, k)
}
function cellClass(rid, k) {
  const sc = dpConfig(rid, k).scope
  if (sc === 'none') return 'dp2-c--none'
  if (sc === 'all' || sc === 'legal') return 'dp2-c--w'
  if (sc === 'sub' || sc === 'dept') return 'dp2-c--m'
  return 'dp2-c--n'
}

/* ---------------- 按用户查看 ---------------- */
const userId = ref(st.users[0] ? st.users[0].id : '')
const userMerge = computed(() => {
  const u = st.users.find((x) => x.id === userId.value) || st.users[0]
  if (!u) return { user: null, activeIds: [], offNames: [], lines: [], froms: [], emp: null }
  const allIds = [...new Set([u.roleId, ...(u.extraRoleIds || [])])].filter((rid) => st.roles.some((r) => r.id === rid))
  const activeIds = allIds.filter((rid) => {
    const r = st.roles.find((x) => x.id === rid)
    return r && r.status === '启用'
  })
  const offNames = allIds.filter((rid) => !activeIds.includes(rid)).map(roleName)
  const lines = []
  RES_KEYS.forEach((k) => {
    let best = null
    let acts = []
    let fields = {}
    const froms = []
    activeIds.forEach((rid) => {
      const c = dpConfig(rid, k)
      if (c.scope === 'none') return
      froms.push({ rid, roleName: roleName(rid), scope: c.scope })
      if (!best || DP_SCOPE_WEIGHT[c.scope] > DP_SCOPE_WEIGHT[best.scope]) best = c
      ;(c.acts || []).forEach((a) => {
        if (!acts.includes(a)) acts.push(a)
      })
      Object.keys(c.fields || {}).forEach((fn) => {
        const cur = fields[fn]
        const nv = c.fields[fn]
        const rank = { view: 2, mask: 1, hide: 0 }
        if (cur === undefined || rank[nv] > rank[cur]) fields[fn] = nv
      })
    })
    if (!best) return
    const masked = []
    const hidden = []
    Object.keys(fields).forEach((fn) => {
      if (fields[fn] === 'mask') masked.push(fn)
      if (fields[fn] === 'hide') hidden.push(fn)
    })
    lines.push({
      k,
      scope: best.scope,
      cover: coverOf(activeIds[0] || u.roleId, best.scope),
      acts,
      masked,
      hidden,
      froms
    })
  })
  return {
    user: u,
    activeIds,
    offNames,
    lines,
    froms: lines.filter((l) => l.froms.length > 1),
    emp: lines.find((l) => l.k === 'emp') || null
  }
})
const userMeta = computed(() => {
  const m = userMerge.value
  if (!m.user) return ''
  const names = m.activeIds.map(roleName).filter(Boolean)
  return `角色：${names.join(' · ') || '无（按兜底规则）'}　部门：${m.user.dept}${m.offNames.length ? '　已停用不计入：' + m.offNames.join('、') : ''}`
})
const userPreview = computed(() => {
  const m = userMerge.value
  if (!m.emp) return '该成员对员工档案无权限'
  return `可见 ${m.emp.cover} 条 / 全司 1,204 条 · 脱敏 ${m.emp.masked.length} 个字段 · 隐藏 ${m.emp.hidden.length} 个字段`
})
function fieldSummary(l) {
  const list = [...l.masked, ...l.hidden.map((x) => x + '（隐藏）')]
  if (!list.length) return '—'
  return list.slice(0, 4).join('、') + (list.length > 4 ? ` 等 ${list.length} 项` : '')
}
function previewUser() {
  const name = userMerge.value.user ? userMerge.value.user.name : ''
  toastInfo(`已生成预览：将以「${name}」的数据权限打开员工档案列表`)
}

/* ---------------- 变更记录 ---------------- */
const logRange = ref('7')
const logRoleId = ref('')
const logBy = ref('')
const logPage = ref(1)
const logSize = ref(20)

function dateShift(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00')
  d.setDate(d.getDate() + days)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
const latestLogDate = computed(() => {
  let latest = ''
  st.dp.logs.forEach((l) => {
    const d = String(l.ts || '').slice(0, 10)
    if (d && d > latest) latest = d
  })
  return latest
})
const filteredLogs = computed(() => {
  const anchor = latestLogDate.value
  let cutoff = ''
  if (logRange.value === '7' && anchor) cutoff = dateShift(anchor, -6)
  if (logRange.value === '30' && anchor) cutoff = dateShift(anchor, -29)
  const by = logBy.value.trim()
  return st.dp.logs.filter((l) => {
    if (logRoleId.value && l.roleId !== logRoleId.value) return false
    if (by && !String(l.by || '').includes(by)) return false
    if (cutoff && String(l.ts || '').slice(0, 10) < cutoff) return false
    return true
  })
})
const logRows = computed(() => filteredLogs.value.slice((logPage.value - 1) * logSize.value, logPage.value * logSize.value))
function resetLogFilter() {
  logRange.value = '7'
  logRoleId.value = ''
  logBy.value = ''
  logPage.value = 1
}
function logResName(l) {
  if (l.act === 'status') return '角色状态'
  if (l.resK === 'all' || !l.resK) return '全部资源'
  return DP_RES[l.resK] ? DP_RES[l.resK].n : l.resK
}
function logContent(l) {
  if (l.act === 'status') return `${l.from === '1' ? '启用' : '停用'} → ${l.to === '1' ? '启用' : '停用'}`
  if (l.text) return l.text
  const isField = FIELD_LABEL[l.from] && FIELD_LABEL[l.to]
  if (isField) return `${FIELD_LABEL[l.from]} → ${FIELD_LABEL[l.to]}`
  return `${scopeName(l.from)} → ${scopeName(l.to)}`
}
function exportLogs() {
  toastOk('已导出变更记录，导出行为已记入操作日志')
}

/* ---------------- 抽屉 ---------------- */
const drawerVisible = ref(false)
const draft = ref(null)
const curRes = ref('emp')
const treeKw = ref('')
const collapsed = reactive({})

const drawerRole = computed(() => {
  if (!draft.value) return null
  return st.roles.find((r) => r.id === draft.value.roleId) || null
})
const treeDomains = computed(() => {
  const kw = treeKw.value.trim()
  return DP_DOMAINS.map((d) => {
    const items = d.res.filter((k) => !kw || DP_RES[k].n.includes(kw))
    return { ...d, items }
  }).filter((d) => d.items.length)
})
function draftData(k) {
  const c = draft.value && draft.value.data ? draft.value.data[k] : null
  return c || { scope: 'none', acts: [], fields: {} }
}
function domainGranted(d) {
  return d.res.filter((k) => draftData(k).scope !== 'none').length
}
function isDomainOpen(k) {
  return !!treeKw.value.trim() || !collapsed[k]
}
function toggleDomain(k) {
  collapsed[k] = !collapsed[k]
}
const curConfig = computed(() => draftData(curRes.value))
const curCover = computed(() => (draft.value ? coverOf(draft.value.roleId, curConfig.value.scope) : 0))
const curTotal = computed(() => {
  if (!draft.value) return 1204
  const o = DP_ORG[draft.value.roleId]
  return o ? o.all : 1204
})
const curFields = computed(() => DP_F[curRes.value] || [])
const allowActs = computed(() => dpActsFor(curConfig.value.scope))
const allowActNames = computed(() => {
  const arr = allowActs.value.map((k) => (DP_ACTS.find((a) => a.k === k) || {}).n).filter(Boolean)
  return arr.length ? arr.join('、') : '无'
})
function actDisabled(k) {
  return curConfig.value.scope === 'none' || !allowActs.value.includes(k)
}
const depWarn = computed(() => {
  if (!draft.value) return ''
  const res = DP_RES[curRes.value]
  if (!res.dep) return ''
  const pc = draftData(res.dep)
  const pOk = pc.scope !== 'none'
  const isNone = curConfig.value.scope === 'none'
  if (!pOk) return `上游「${DP_RES[res.dep].n}」未授权，本资源即使配置也不生效`
  if (!isNone && DP_SCOPE_WEIGHT[pc.scope] < DP_SCOPE_WEIGHT[curConfig.value.scope]) {
    return `受「${DP_RES[res.dep].n}」的${scopeName(pc.scope)}限制，本资源实际生效 ${coverOf(draft.value.roleId, pc.scope)} 人`
  }
  return ''
})
function fieldVal(f) {
  const fs = curConfig.value.fields || {}
  if (fs[f[0]]) return fs[f[0]]
  return f[3] === 'L4' ? 'hide' : (f[3] === 'L3' ? 'mask' : 'view')
}

function openDrawer(roleId, resK) {
  st.ensureDp()
  const role = st.roles.find((r) => r.id === roleId)
  if (!role) return
  const src = st.dpGet(roleId) || {}
  draft.value = { roleId, data: JSON.parse(JSON.stringify(src)) }
  curRes.value = resK || RES_KEYS.find((k) => draftData(k).scope !== 'none') || 'emp'
  treeKw.value = ''
  Object.keys(collapsed).forEach((k) => { delete collapsed[k] })
  drawerVisible.value = true
}

function onScopeChange(e) {
  if (!draft.value) return
  const sc = e.target.value
  const k = curRes.value
  const c = draftData(k)
  const allow = dpActsFor(sc)
  let acts = (c.acts || []).filter((a) => allow.includes(a))
  if (sc !== 'none' && !acts.length && allow.includes('view')) acts = ['view']
  const hasFields = Object.keys(c.fields || {}).length > 0
  const fields = sc === 'none' ? {} : (hasFields ? c.fields : dpDefaultFields(k, draft.value.roleId === SELF_ROLE_ID))
  draft.value.data[k] = { ...c, scope: sc, acts, fields: { ...fields } }
}
function toggleAct(k, e) {
  if (!draft.value) return
  const c = draftData(curRes.value)
  const allow = dpActsFor(c.scope)
  let acts = [...(c.acts || [])]
  if (e.target.checked) {
    if (!acts.includes(k)) acts.push(k)
  } else {
    acts = acts.filter((x) => x !== k)
  }
  acts = acts.filter((a) => allow.includes(a))
  draft.value.data[curRes.value] = { ...c, acts }
}
function setField(name, v) {
  if (!draft.value) return
  const k = curRes.value
  const c = draftData(k)
  const fields = { ...(c.fields || {}), [name]: v }
  draft.value.data[k] = { ...c, fields }
}
function resetCurrentRes() {
  if (!draft.value) return
  const k = curRes.value
  const d = DP_RES[k].d
  draft.value.data[k] = {
    scope: d,
    acts: dpActsFor(d),
    fields: dpDefaultFields(k, draft.value.roleId === SELF_ROLE_ID)
  }
  toastOk('已恢复该资源的默认配置')
}

function fieldsKey(f) {
  const o = f || {}
  return Object.keys(o).sort().map((k) => `${k}:${o[k]}`).join('|')
}
const dirtyCount = computed(() => {
  if (!draft.value) return 0
  const a = draft.value.data
  const b = st.dp.data[draft.value.roleId] || {}
  let n = 0
  RES_KEYS.forEach((k) => {
    const x = a[k] || { scope: 'none', acts: [], fields: {} }
    const y = b[k] || { scope: 'none', acts: [], fields: {} }
    if (x.scope !== y.scope) {
      n += 1
      return
    }
    if ((x.acts || []).join() !== (y.acts || []).join()) {
      n += 1
      return
    }
    if (fieldsKey(x.fields) !== fieldsKey(y.fields)) n += 1
  })
  return n
})
const changes = computed(() => {
  if (!draft.value) return []
  const a = draft.value.data
  const b = st.dp.data[draft.value.roleId] || {}
  const out = []
  RES_KEYS.forEach((k) => {
    const x = a[k] || { scope: 'none', acts: [], fields: {} }
    const y = b[k] || { scope: 'none', acts: [], fields: {} }
    if (x.scope !== y.scope) out.push({ k, type: 'scope', from: y.scope, to: x.scope })
    const xa = x.acts || []
    const ya = y.acts || []
    if (xa.join() !== ya.join()) {
      const add = xa.filter((v) => !ya.includes(v))
      const del = ya.filter((v) => !xa.includes(v))
      const nm = (arr) => arr.map((v) => (DP_ACTS.find((act) => act.k === v) || {}).n || v).join('、')
      out.push({
        k,
        type: 'acts',
        text: (add.length ? `新增「${nm(add)}」` : '') + (del.length ? (add.length ? '，' : '') + `移除「${nm(del)}」` : '')
      })
    }
    const xf = x.fields || {}
    const yf = y.fields || {}
    const diff = []
    Object.keys(xf).forEach((fn) => {
      if (xf[fn] !== yf[fn]) {
        const t = (v) => FIELD_LABEL[v] || v
        diff.push(`${fn} ${t(yf[fn] || 'view')}→${t(xf[fn])}`)
      }
    })
    if (diff.length) {
      out.push({ k, type: 'fields', text: diff.slice(0, 3).join('，') + (diff.length > 3 ? ` 等 ${diff.length} 项` : '') })
    }
  })
  return out
})

const leaveVisible = ref(false)
const saveVisible = ref(false)
const saveMode = ref('save')
const saveReason = ref('')
const saveLines = ref([])
const saveCount = ref(0)
const saveMembers = ref(0)

function tryClose() {
  if (!drawerVisible.value) return
  if (dirtyCount.value === 0) {
    closeDrawer()
    return
  }
  leaveVisible.value = true
}
function closeDrawer() {
  drawerVisible.value = false
  draft.value = null
  leaveVisible.value = false
  saveVisible.value = false
}
function giveUp() {
  leaveVisible.value = false
  closeDrawer()
}
function trySave() {
  if (!draft.value) return
  const ch = changes.value
  if (!ch.length) {
    toastInfo('没有需要保存的修改')
    return
  }
  const rid = draft.value.roleId
  if (rid === SELF_ROLE_ID) {
    const up = ch.filter((c) => c.type === 'scope' && DP_SCOPE_WEIGHT[c.to] > DP_SCOPE_WEIGHT[c.from])
    if (up.length) {
      saveMode.value = 'approval'
      saveLines.value = up.map((c) => `${DP_RES[c.k].n}：${scopeName(c.from)} → ${scopeName(c.to)}（覆盖 ${coverOf(rid, c.from)} → ${coverOf(rid, c.to)} 人）`)
      saveReason.value = ''
      saveVisible.value = true
      return
    }
  }
  saveMode.value = 'save'
  saveCount.value = ch.length
  saveMembers.value = st.roleMemberCount(rid)
  saveLines.value = ch.map((c) => {
    if (c.type === 'scope') {
      return `${DP_RES[c.k].n}：${scopeName(c.from)} → ${scopeName(c.to)}（${coverOf(rid, c.from)} → ${coverOf(rid, c.to)} 人）`
    }
    return `${DP_RES[c.k].n}：${c.text}`
  })
  saveReason.value = ''
  saveVisible.value = true
}
function submitApproval() {
  closeDrawer()
  toastOk('已提交审批，审批通过后生效')
}
function confirmSave() {
  if (!draft.value) return
  const rid = draft.value.roleId
  const payload = JSON.parse(JSON.stringify(draft.value.data))
  const data = changes.value
  const reason = saveReason.value.trim() || '—'
  st.dpSave(rid, payload, data, reason)
  closeDrawer()
  toastOk('已保存，该变更已记入操作日志（高危操作）')
}

const anyModalOpen = computed(() =>
  leaveVisible.value || saveVisible.value || copyVisible.value || exportVisible.value || !!resetTarget.value || !!disableTarget.value
)
function onKeydown(e) {
  if (e.key !== 'Escape' || !drawerVisible.value || anyModalOpen.value) return
  tryClose()
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>
