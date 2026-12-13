import { publication } from '#shared/content'
import { sortedProjects } from '~/data/projects'
import { parseBookmarks } from '~/utils/project-catalog'

// Preview content must not overwrite bookmarks for the public site.
const key = publication?.preview ? 'xiaowork-preview-bookmarks' : 'xiaowork-bookmarks'

export function useProjectBookmarks() {
  const saved = useState('project-bookmarks', () => new Set<string>())
  const temporary = useState('temporary-bookmarks', () => false)

  function toggle(id: string) {
    if (saved.value.has(id)) saved.value.delete(id)
    else saved.value.add(id)
    try {
      localStorage.setItem(key, JSON.stringify([...saved.value]))
      temporary.value = false
    } catch {
      // Keep the choice available during client-side navigation.
      temporary.value = true
    }
  }

  return { saved, temporary, toggle }
}

// One listener per app, not one for every card. Leave SSR and hydration identical.
export function useBookmarkSync() {
  const { saved, temporary } = useProjectBookmarks()
  function sync(event: StorageEvent) {
    if (event.key !== key && event.key !== null) return
    if (event.storageArea === window.localStorage)
      saved.value = new Set(parseBookmarks(event.newValue, sortedProjects))
  }
  onMounted(() => {
    try {
      saved.value = new Set(parseBookmarks(localStorage.getItem(key), sortedProjects))
      window.addEventListener('storage', sync)
    } catch {
      temporary.value = true
    }
  })
  onUnmounted(() => window.removeEventListener('storage', sync))
}
