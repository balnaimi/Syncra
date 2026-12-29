import type { EngineCallbacks, EngineHandle, RsyncEngine } from '../../src/main/engine/engine'
import type { ResolvedRsync } from '../../src/main/engine/resolve'
import type { TransferRequest } from '../../src/shared/types'

export class FakeEngineHandle implements EngineHandle {
  pauseCalls = 0
  resumeCalls = 0
  cancelCalls = 0

  pause(): void {
    this.pauseCalls += 1
  }

  resume(): void {
    this.resumeCalls += 1
  }

  cancel(): void {
    this.cancelCalls += 1
  }
}

export interface FakeRun {
  request: TransferRequest
  callbacks: EngineCallbacks
  handle: FakeEngineHandle
}

export class FakeEngine {
  runs: FakeRun[] = []
  resolved: ResolvedRsync = {
    available: true,
    source: 'system',
    path: '/usr/bin/rsync',
    version: '3.5.2',
    env: {},
  }

  resolve(): ResolvedRsync {
    return this.resolved
  }

  run(request: TransferRequest, callbacks: EngineCallbacks): EngineHandle {
    const handle = new FakeEngineHandle()
    this.runs.push({ request, callbacks, handle })
    callbacks.onPhase('transferring')
    return handle
  }

  asEngine(): RsyncEngine {
    return this as unknown as RsyncEngine
  }
}
