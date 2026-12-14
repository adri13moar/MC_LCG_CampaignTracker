import './index.css'
import './features/shared-theme/styles/tokens.css'
import './features/shared-theme/styles/campaigns/001-the-rise-of-red-skull.css'
import './features/shared-theme/styles/campaigns/002-galaxys-most-wanted.css'
import './features/shared-theme/styles/campaigns/003-the-mad-titans-shadow.css'
import './features/shared-theme/styles/campaigns/004-sinister-motives.css'
import './features/shared-theme/styles/campaigns/005-mutant-genesis.css'
import './features/shared-theme/styles/campaigns/006-next-evolution.css'
import './features/shared-theme/styles/campaigns/007-age-of-apocalypse.css'
import './features/shared-theme/styles/campaigns/008-agents-of-shield.css'
import './features/shared-theme/styles/campaigns/010-fear-no-evil.css'
import './features/campaign-selection/ui/campaign-selection.css'
import './features/campaign-run-selection/ui/campaign-run-selection.css'
import './features/campaign-run-detail/ui/run-detail.css'
import './features/campaign-004/ui/campaign-004.css'
import './features/campaign-002/ui/campaign-002.css'
import './features/campaign-003/ui/campaign-003.css'
import './features/campaign-005/ui/campaign-005.css'
import './features/campaign-006/ui/campaign-006.css'
import './features/campaign-007/ui/campaign-007.css'
import './features/campaign-008/ui/campaign-008.css'
import './features/campaign-010/ui/campaign-010.css'
import './features/campaign-run-creation/ui/run-creation.css'
import './features/navigation-shell/ui/navigation-shell.css'
import './features/main-menu/ui/main-menu.css'
import './features/my-runs/ui/my-runs.css'
import './features/statistics/ui/statistics.css'

import { App } from './App.ts'

const root = document.getElementById('root')
if (root) {
  root.appendChild(App())
}
