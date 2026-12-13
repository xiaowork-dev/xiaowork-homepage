<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { admin } from '../lib/admin'
import { canCreatePublication, publicationModeLabel, publicationOperable } from '../lib/publishing'
import type { Dashboard, PublishingStatus } from '../lib/types'
const publishing = ref<PublishingStatus | null>(null)
const data = ref<Dashboard | null>(null),
  loading = ref(false),
  error = ref('')
const labels: Record<string, string> = {
  'project.create': '新增项目',
  'project.update': '编辑项目',
  'project.archive': '归档项目',
  'project.restore': '恢复项目',
  'projects.order': '调整项目顺序',
  'category.create': '新增分类',
  'category.update': '编辑分类',
  'category.delete': '删除分类',
  'categories.order': '调整分类顺序',
  'profile.update': '更新品牌资料',
  'settings.update': '更新网站设置',
  'media.upload': '上传图片',
  'media.update': '更新图片信息',
  'media.delete': '软删除图片',
  'administrator.initialize': '初始化管理员账户',
  'administrator.offline-reset': '离线重置管理员密码',
  'authentication.login': '管理员登录',
  'authentication.logout': '退出登录',
  'authentication.reauthenticate': '再次验证管理员密码',
  'authentication.password-change': '修改管理员密码',
  'authentication.rate-limited': '登录验证触发限速',
  'content.import': '导入初始网站资料',
}
const resources: Record<string, string> = {
  administrator: '管理员账户',
  session: '登录会话',
  workspace: '工作区草稿',
  project: '项目',
  category: '项目分类',
  media: '图片素材',
  profile: '品牌资料',
  settings: '网站设置',
}
async function load() {
  loading.value = true
  error.value = ''
  try {
    data.value = await admin.get<Dashboard>('/dashboard')
    try {
      publishing.value = await admin.get<PublishingStatus>('/publishing-status')
    } catch {
      publishing.value = null
    }
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '读取失败，请重试。'
  } finally {
    loading.value = false
  }
}
function time(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '时间不可用'
    : new Intl.DateTimeFormat('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }).format(date)
}
onMounted(load)
</script>
<template>
  <div class="admin-page">
    <header class="page-header">
      <div>
        <span class="eyebrow">YOUR CREATIVE WORKSPACE</span>
        <h1>工作区概览</h1>
        <p class="muted">
          你好，{{
            admin.session.value?.administrator.username ?? '管理员'
          }}。从这里整理你的下一次更新。
        </p>
      </div>
      <button class="button button--secondary" :disabled="loading" @click="load">
        {{ loading ? '正在刷新…' : '刷新概览' }}
      </button>
    </header>
    <div v-if="error" class="alert alert--error" role="alert">{{ error }}</div>
    <p v-if="loading && !data" class="panel" role="status">正在读取工作区…</p>
    <template v-if="data">
      <div class="workspace-banner">
        <div>
          <span class="badge">私有草稿</span>
          <h2>网站与项目管理</h2>
          <p>
            添加网站或修改已有网址，保存后可在项目管理中继续编辑。草稿只有发布成功后才会对访客生效。
          </p>
          <div class="actions">
            <RouterLink to="/projects?new=website" class="button button--primary"
              >添加网站</RouterLink
            >
            <RouterLink to="/projects" class="button">编辑网站和项目</RouterLink>
            <RouterLink to="/settings" class="button">修改首页内容</RouterLink>
          </div>
        </div>
        <div class="workspace-symbol" aria-hidden="true">
          <span>〈</span><b>X</b><span>〉</span>
        </div>
      </div>
      <section class="stats-grid" aria-label="草稿统计">
        <div class="panel stat">
          <span class="muted">未归档项目</span><strong>{{ data.counts.projects }}</strong
          ><small>草稿项目总数</small>
        </div>
        <div class="panel stat">
          <span class="muted">配置为展示</span><strong>{{ data.counts.visibleProjects }}</strong
          ><small>尚未等同公开发布</small>
        </div>
        <div class="panel stat">
          <span class="muted">精选项目</span><strong>{{ data.counts.featuredProjects }}</strong
          ><small>草稿中可见且精选</small>
        </div>
        <div class="panel stat">
          <span class="muted">项目分类</span><strong>{{ data.counts.categories }}</strong
          ><small>用于项目归类</small>
        </div>
      </section>
      <div class="dashboard-grid">
        <section class="panel form-section">
          <div class="section-heading">
            <h2>公开发布状态</h2>
            <span class="badge" :class="{ 'badge--warning': !canCreatePublication(publishing) }">{{
              !publishing
                ? '状态未知'
                : !publicationOperable(publishing)
                  ? '仅可保存草稿'
                  : publicationModeLabel(publishing)
            }}</span>
          </div>
          <p v-if="!publishing" class="muted">未能读取发布状态，请刷新概览后重试。</p>
          <p v-else-if="!publicationOperable(publishing)" class="muted">
            预览和发布未开启，不影响添加网站或修改草稿。需要上线时，请联系服务器管理员授权，再到发布页核对全站改动。
          </p>
          <p v-else-if="!canCreatePublication(publishing)" class="muted">
            暂时不能新建发布任务。请到发布页检查构建服务、容量、当前版本和进行中的任务。
          </p>
          <p v-else class="muted">请在发布页核对全站改动。任务排队不代表发布成功。</p>
          <dl class="summary-list">
            <div>
              <dt>工作区版本</dt>
              <dd>
                <code>{{ data.revision }}</code>
              </dd>
            </div>
            <div>
              <dt>公开版本</dt>
              <dd>
                <code v-if="publishing?.activeReleaseId">{{ publishing.activeReleaseId }}</code
                ><span v-else>尚未核验</span>
              </dd>
            </div>
            <div>
              <dt>当前版本核验</dt>
              <dd>{{ publishing?.activeVerified ? '已核验一致' : '尚无可信结果' }}</dd>
            </div>
          </dl>
          <RouterLink to="/publishing" class="button button--secondary"
            >查看发布、预览与历史</RouterLink
          >
        </section>
        <section class="panel form-section">
          <h2>内容维护</h2>
          <p class="muted">
            网站标题、首页介绍和页脚在「网站与
            SEO」里修改；个人介绍和联系方式在「品牌与个人资料」里修改。
          </p>
          <nav class="quick-links" aria-label="内容管理快捷入口">
            <RouterLink to="/projects"
              ><span>项目与精选</span><span aria-hidden="true">→</span></RouterLink
            ><RouterLink to="/media"
              ><span>私有图片资源</span><span aria-hidden="true">→</span></RouterLink
            ><RouterLink to="/profile"
              ><span>品牌与个人资料</span><span aria-hidden="true">→</span></RouterLink
            ><RouterLink to="/settings"
              ><span>网站与 SEO</span><span aria-hidden="true">→</span></RouterLink
            >
          </nav>
        </section>
      </div>
      <section class="panel form-section">
        <div class="section-heading">
          <h2>最近操作</h2>
          <span class="muted">最多 20 条</span>
        </div>
        <ol v-if="data.recentEvents.length" class="activity-list">
          <li v-for="(event, index) in data.recentEvents" :key="index">
            <span class="activity-dot" aria-hidden="true" />
            <div>
              <strong>{{ labels[event.action] ?? '其他管理操作' }}</strong>
              <p class="help-text">
                {{ resources[event.resourceType] ?? '管理内容' }}
              </p>
            </div>
            <span class="badge">{{
              event.outcome === 'success' ? '成功' : event.outcome === 'denied' ? '已拒绝' : '失败'
            }}</span
            ><time :datetime="event.createdAt">{{ time(event.createdAt) }}</time>
          </li>
        </ol>
        <p v-else class="empty-state">还没有操作记录。保存内容后，可在这里查看最近修改。</p>
      </section>
    </template>
  </div>
</template>
