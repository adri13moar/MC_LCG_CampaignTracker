import '../index.css'
import '../features/shared-theme/styles/tokens.css'
import '../features/shared-theme/styles/campaigns/001-the-rise-of-red-skull.css'
import '../features/campaign-selection/ui/campaign-selection.css'
import '../features/campaign-run-selection/ui/campaign-run-selection.css'
import '../features/campaign-run-detail/ui/run-detail.css'
import './run-page.css'

import { IndexedDbRunRepository } from '../features/run-lifecycle/data/indexeddb-run-repository'
import { notifyingRunRepository } from '../features/run-lifecycle/data/notifying-run-repository'
import { createTabSync } from '../features/run-lifecycle/data/tab-sync'
import { mountRunPage } from './run-page'
import { DEFAULT_SEED_RUN_ID } from './seed-run'

const root = document.getElementById('root')
if (root === null) throw new Error('Missing root element.')

const runId = new URLSearchParams(window.location.search).get('runId') ?? DEFAULT_SEED_RUN_ID
const tabSync = createTabSync()
const repository = notifyingRunRepository(new IndexedDbRunRepository(), tabSync)

const page = mountRunPage({
  root,
  repository,
  tabSync,
  runId,
  today: new Date().toISOString().slice(0, 10),
  onBack: () => {
    window.location.href = '/'
  },
  campaignName: 'La Tiranía de Cráneo Rojo',
})

void page.load()
