import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  catalogQuery,
  parseBookmarks,
  parseCatalogQuery,
  projectCatalog,
  searchTerm,
} from '../app/utils/project-catalog.ts'
import { normalizeSiteUrl } from '../shared/seo.ts'

const fixtures = [
  {
    id: 'b',
    name: 'Beta 10',
    summary: '网站实践',
    description: '静态生成的页面',
    techStack: ['Nuxt'],
    category: 'website',
    featured: false,
    order: 1,
  },
  {
    id: 'a',
    name: 'Alpha',
    summary: '企业管理',
    techStack: ['Java'],
    category: 'application',
    featured: true,
    order: 2,
  },
  {
    id: 'c',
    name: 'Beta 2',
    summary: '网站学习',
    techStack: ['Vue'],
    category: 'website',
    featured: true,
    order: 3,
  },
]
const select = (query) =>
  projectCatalog(fixtures, parseCatalogQuery(query), new Set()).results.map((p) => p.id)

test('combined filters match terms across name, summary and stack without mutating source', () => {
  assert.deepEqual(select({ category: 'website', q: 'BETA Nuxt' }), ['b'])
  assert.deepEqual(select({ q: '企业' }), ['a'])
  assert.deepEqual(select({ q: '[.*]' }), [])
  assert.deepEqual(select({ category: 'open-source' }), [])
  assert.deepEqual(
    fixtures.map((p) => p.id),
    ['b', 'a', 'c'],
  )
})

test('sorts respect recommendation, featured priority and natural names', () => {
  assert.deepEqual(select({}), ['b', 'a', 'c'])
  assert.deepEqual(select({ sort: 'featured' }), ['a', 'c', 'b'])
  assert.deepEqual(select({ sort: 'name-asc' }), ['a', 'c', 'b'])
  assert.deepEqual(select({ sort: 'name-desc' }), ['b', 'c', 'a'])
})

test('query input rejects unknown and repeated parameters; search is bounded', () => {
  assert.deepEqual(parseCatalogQuery({ category: ['website'], sort: ['featured'], q: ['Nuxt'] }), {
    category: 'all',
    sort: 'recommended',
    search: '',
    savedOnly: false,
  })
  assert.equal(parseCatalogQuery({ q: 'a'.repeat(200) }).search.length, 100)
  assert.deepEqual(select({ category: 'unknown', sort: 'unknown' }), ['b', 'a', 'c'])
})

test('full-width queries match across fields, including project details', () => {
  assert.deepEqual(select({ q: '  ＢＥＴＡ　Ｎｕｘｔ  静态生成  ' }), ['b'])
  assert.deepEqual(select({ q: '项目不存在' }), [])
  assert.equal(searchTerm('a'.repeat(99) + '🌱'), 'a'.repeat(99))
  assert.equal(searchTerm('a'.repeat(98) + '🌱'), 'a'.repeat(98) + '🌱')
})

test('counts include saved/search constraints but not the current category', () => {
  const filters = parseCatalogQuery({ category: 'application', saved: '1', q: 'Beta' })
  const view = projectCatalog(fixtures, filters, new Set(['a', 'c', 'unknown']))
  assert.equal(view.total, 1)
  assert.deepEqual([...view.counts], [['website', 1]])
  assert.deepEqual(view.results, [])
  assert.deepEqual(
    projectCatalog(fixtures, { ...filters, category: 'website' }, new Set(['c'])).results,
    [fixtures[2]],
  )
  assert.equal(projectCatalog(fixtures, filters, new Set()).total, 0)
})

test('URLs round-trip custom categories and the saved flag, never saved IDs', () => {
  const query = { category: 'design', saved: '1', sort: 'featured', q: 'Nuxt' }
  assert.deepEqual(catalogQuery(parseCatalogQuery(query, ['design'])), query)
  for (const saved of ['0', 'true', ['1'], undefined]) {
    assert.deepEqual(catalogQuery(parseCatalogQuery({ saved, q: '  ' })), {})
  }
})

test('browser bookmarks tolerate missing, stale, duplicate and corrupted entries', () => {
  for (const value of [null, 'broken', '{}', '[null,42,{}]', '"b"', ' '.repeat(512001)]) {
    assert.deepEqual(parseBookmarks(value, fixtures), [])
  }
  assert.deepEqual(parseBookmarks('["a","a","c","removed","__proto__"]', fixtures), ['a', 'c'])
})

test('SEO origin accepts empty and loopback but rejects unsafe public origins', () => {
  assert.equal(normalizeSiteUrl(''), '')
  assert.equal(normalizeSiteUrl('http://127.0.0.1:3103'), 'http://127.0.0.1:3103')
  for (const input of [
    'http://example.test',
    'https://user:pass@example.test',
    'https://example.test/path',
    'https://example.test?q=1',
    'javascript:alert(1)',
  ]) {
    assert.throws(() => normalizeSiteUrl(input))
  }
})
