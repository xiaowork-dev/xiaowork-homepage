import { assetURL } from '#shared/content'
import journal from '~/assets/artwork/journal.svg?no-inline'
import compass from '~/assets/artwork/compass.svg?no-inline'
import modules from '~/assets/artwork/modules.svg?no-inline'

// These are editorial illustrations, not screenshots. Only substitute known
// seed placeholders; a custom upload or real screenshot always takes priority.
export const artwork = new Map([
  [assetURL('/images/projects/blog/placeholder.svg'), { src: journal, alt: '笔记本与铅笔插画' }],
  [assetURL('/images/projects/nav/placeholder.svg'), { src: compass, alt: '指南针与星轨插画' }],
  [assetURL('/images/projects/erp/placeholder.svg'), { src: modules, alt: '模块化立方体插画' }],
])
