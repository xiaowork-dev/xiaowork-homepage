export type ProjectCategory = string
export type ProjectStatus = 'unconfirmed' | 'planning' | 'in-development' | 'live' | 'maintained'

export interface ProjectCover {
  cover: string
  coverAlt: string
  coverKind: 'placeholder' | 'screenshot'
  coverSources?: { avif?: string; webp?: string }
}

export interface Project {
  id: string
  slug: string
  name: string
  summary: string
  description?: string
  cover: string
  coverAlt: string
  coverKind?: ProjectCover['coverKind']
  coverSources?: ProjectCover['coverSources']
  category: ProjectCategory
  techStack: string[]
  status: ProjectStatus
  featured: boolean
  order: number
  demoUrl?: `https://${string}`
  repositoryUrl?: `https://${string}`
  isPlaceholder?: boolean
}
