/// <reference types="vite/client" />

import type { SyncraBridge } from '@shared/api'

declare global {
  interface Window {
    syncra: SyncraBridge
  }
}
