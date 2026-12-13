<script setup lang="ts">
import { categoryLabels, sortedProjects } from '~/data/projects'
import {
  catalogQuery,
  parseCatalogQuery,
  projectCatalog,
  searchTerm,
} from '~/utils/project-catalog'
import type { CatalogFilters } from '~/utils/project-catalog'

useSiteSeo('projects')

const { saved, temporary } = useProjectBookmarks()
const route = useRoute()
const router = useRouter()
// A static HTML file is shared by every query URL. Restore query state after
// hydration so direct filtered links match the prerendered DOM on first render.
const hydrated = ref(false)
onMounted(() => {
  hydrated.value = true
})
const filters = computed(() =>
  parseCatalogQuery(hydrated.value ? route.query : {}, Object.keys(categoryLabels)),
)
const searchDraft = ref(filters.value.search)
const searchInput = useTemplateRef<HTMLInputElement>('searchInput')
watch(
  () => filters.value.search,
  (value) => {
    searchDraft.value = value
  },
)

function updateFilters(change: Partial<CatalogFilters>) {
  return router.push({ path: '/projects', query: catalogQuery({ ...filters.value, ...change }) })
}
function submitSearch() {
  searchDraft.value = searchTerm(searchDraft.value)
  return updateFilters({ search: searchDraft.value })
}
async function clearSearch() {
  searchDraft.value = ''
  await updateFilters({ search: '' })
  searchInput.value?.focus()
}
async function resetFilters() {
  searchDraft.value = ''
  await updateFilters(parseCatalogQuery({}))
  searchInput.value?.focus()
}
const catalog = computed(() => projectCatalog(sortedProjects, filters.value, saved.value))
const categories = computed(() => [
  { id: 'all', label: '全部项目', count: catalog.value.total },
  ...Object.entries(categoryLabels).map(([id, label]) => ({
    id,
    label,
    count: catalog.value.counts.get(id) ?? 0,
  })),
])
const hasFilters = computed(() => Object.keys(catalogQuery(filters.value)).length > 0)
const noBookmarks = computed(() => filters.value.savedOnly && !saved.value.size)
</script>

<template>
  <section aria-labelledby="projects-title">
    <div class="hero-surface">
      <p class="eyebrow">XIAOWORK / PROJECTS</p>
      <h1 id="projects-title" class="page-title">项目与作品</h1>
      <p class="page-introduction">从网站到应用，把想法写成作品，也把每一次探索留在这里。</p>
      <p v-if="sortedProjects.some((project) => project.isPlaceholder)" class="content-note mt-6">
        部分项目使用主题插画，技术栈和访问入口将在确认后补充。
      </p>
    </div>
    <div class="catalog-toolbar">
      <form
        class="catalog-search"
        role="search"
        aria-label="搜索项目"
        @submit.prevent="submitSearch"
      >
        <label for="project-search" class="sr-only">搜索项目名称、简介、详情或技术栈</label>
        <div class="search-field">
          <AppIcon name="search" />
          <input
            id="project-search"
            ref="searchInput"
            v-model="searchDraft"
            class="catalog-input"
            type="search"
            maxlength="100"
            placeholder="搜索项目或技术栈"
            aria-controls="project-results"
            @keydown.esc="!$event.isComposing && clearSearch()"
          />
          <button
            v-if="searchDraft || filters.search"
            type="button"
            class="search-clear"
            aria-label="清除搜索"
            @click="clearSearch"
          >
            <AppIcon name="close" />
          </button>
        </div>
        <button type="submit" class="button-secondary">搜索</button>
      </form>
      <button
        type="button"
        class="button-secondary bookmark-button saved-filter"
        :aria-pressed="filters.savedOnly"
        aria-controls="project-results"
        @click="updateFilters({ savedOnly: !filters.savedOnly })"
      >
        <AppIcon name="bookmark" />只看收藏 <span>{{ saved.size }}</span>
      </button>
      <label class="catalog-sort" for="project-sort"
        >排序
        <select
          id="project-sort"
          class="catalog-input"
          :value="filters.sort"
          @change="
            updateFilters({
              sort: ($event.target as HTMLSelectElement).value as CatalogFilters['sort'],
            })
          "
        >
          <option value="recommended">推荐顺序</option>
          <option value="featured">精选优先</option>
          <option value="name-asc">名称 A → Z</option>
          <option value="name-desc">名称 Z → A</option>
        </select>
      </label>
    </div>
    <div class="catalog-toolbar mt-0">
      <fieldset class="min-w-0">
        <legend class="sr-only">按项目分类筛选</legend>
        <div class="category-filters">
          <button
            v-for="category in categories"
            :key="category.id"
            type="button"
            class="category-filter"
            :aria-pressed="filters.category === category.id"
            aria-controls="project-results"
            @click="updateFilters({ category: category.id })"
          >
            {{ category.label }} <span>{{ category.count }}</span>
          </button>
        </div>
      </fieldset>
      <p role="status" aria-live="polite" aria-atomic="true" class="catalog-count">
        显示 {{ catalog.results.length }} / {{ sortedProjects.length }} 个项目
        <span v-if="filters.search"> · 搜索“{{ filters.search }}”</span>
      </p>
      <button v-if="hasFilters" type="button" class="text-link" @click="resetFilters">
        重置筛选
      </button>
    </div>
    <p v-if="temporary" class="content-note mb-6" role="status">
      浏览器存储不可用，收藏仅在本次浏览期间保留。
    </p>
    <div v-if="catalog.results.length" id="project-results" class="project-grid">
      <ProjectCard
        v-for="(project, index) in catalog.results"
        :key="project.id"
        :project="project"
        :heading-level="2"
        :eager="index === 0"
      />
    </div>
    <div v-else id="project-results" class="empty-state">
      <template v-if="noBookmarks">
        <AppIcon name="bookmark" />
        <h2>还没有收藏项目</h2>
        <p>点击项目卡片上的“收藏”，就能在这台设备上快速找到它。</p>
      </template>
      <template v-else>
        <AppIcon name="layers" />
        <h2>
          {{ filters.search || filters.savedOnly ? '没有找到匹配的项目' : '这个分类还没有项目' }}
        </h2>
        <p>试试其他关键词或分类，也可以清除筛选查看全部作品。</p>
      </template>
      <button v-if="hasFilters" type="button" class="button-secondary mt-6" @click="resetFilters">
        查看全部项目 <AppIcon name="arrow-right" />
      </button>
    </div>
  </section>
</template>
