import type { Project, ProjectCategory } from '../types/project'

export type CategoryFilter = 'all' | ProjectCategory
export type ProjectSort = 'recommended' | 'name-asc' | 'name-desc' | 'featured'

export interface CatalogFilters {
  category: CategoryFilter
  search: string
  sort: ProjectSort
  savedOnly: boolean
}

// URL encoding must never receive one half of a surrogate pair at the limit.
export function searchTerm(value: string) {
  return value
    .trim()
    .slice(0, 100)
    .replace(/[\uD800-\uDBFF]$/, '')
    .trimEnd()
}

export function catalogQuery(filters: CatalogFilters) {
  const q = searchTerm(filters.search)
  return {
    ...(filters.category !== 'all' ? { category: filters.category } : {}),
    ...(q ? { q } : {}),
    ...(filters.sort !== 'recommended' ? { sort: filters.sort } : {}),
    ...(filters.savedOnly ? { saved: '1' } : {}),
  }
}

// Query strings are public input. Ignore unknown values and bound search length.
export function parseCatalogQuery(
  query: Record<string, unknown>,
  categories = ['website', 'application', 'open-source'],
): CatalogFilters {
  return {
    category:
      typeof query.category === 'string' && categories.includes(query.category)
        ? (query.category as ProjectCategory)
        : 'all',
    search: typeof query.q === 'string' ? searchTerm(query.q) : '',
    savedOnly: query.saved === '1',
    sort:
      typeof query.sort === 'string' && ['name-asc', 'name-desc', 'featured'].includes(query.sort)
        ? (query.sort as ProjectSort)
        : 'recommended',
  }
}

function normalized(text: string) {
  return text.normalize('NFKC').toLocaleLowerCase('zh-CN')
}

export function projectCatalog(
  projects: Project[],
  filters: CatalogFilters,
  saved: ReadonlySet<string>,
) {
  const terms = normalized(filters.search).split(/\s+/).filter(Boolean)
  const counts = new Map<string, number>()
  let total = 0
  const result = projects.filter((project) => {
    if (filters.savedOnly && !saved.has(project.id)) return false
    if (terms.length) {
      const text = normalized(
        [project.name, project.summary, project.description, ...project.techStack].join(' '),
      )
      if (!terms.every((term) => text.includes(term))) return false
    }
    // Each count predicts the result of switching to that category.
    total++
    counts.set(project.category, (counts.get(project.category) ?? 0) + 1)
    return filters.category === 'all' || project.category === filters.category
  })
  result.sort((a, b) => {
    if (filters.sort === 'name-asc' || filters.sort === 'name-desc') {
      const comparison = a.name.localeCompare(b.name, 'zh-CN', { numeric: true })
      return (filters.sort === 'name-desc' ? -comparison : comparison) || a.order - b.order
    }
    if (filters.sort === 'featured' && a.featured !== b.featured) {
      return Number(b.featured) - Number(a.featured)
    }
    return a.order - b.order || a.id.localeCompare(b.id)
  })
  return { results: result, total, counts }
}

export function parseBookmarks(raw: string | null, projects: Project[]): string[] {
  if (!raw || raw.length > 512_000) return []
  try {
    const values: unknown = JSON.parse(raw)
    if (!Array.isArray(values)) return []
    const saved = new Set(values)
    return projects.filter((project) => saved.has(project.id)).map((project) => project.id)
  } catch {
    return []
  }
}
