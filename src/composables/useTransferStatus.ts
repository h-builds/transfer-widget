import { ref, onUnmounted } from 'vue'
import type { Ref } from 'vue'
import type { TransferStatus, ApiError } from '../types/transfer'
import type { ITransferRepository } from '../repositories/ITransferRepository'
import { useTransferStore } from '../stores/transferStore'

const POLLING_INTERVAL_MS = 4_000
const MAX_CONSECUTIVE_503 = 3

interface UseTransferStatusReturn {
  currentStatus: Ref<TransferStatus | null>
  isPolling: Ref<boolean>
  transferError: Ref<ApiError | null>
  isDegraded: Ref<boolean>
  startStatusPolling: () => void
  stopStatusPolling: () => void
}

export function useTransferStatus(
  transferId: string,
  repository: ITransferRepository
): UseTransferStatusReturn {
  const store = useTransferStore()

  const currentStatus = ref<TransferStatus | null>(null)
  const isPolling = ref(false)
  const transferError = ref<ApiError | null>(null)
  const isDegraded = ref(false)

  let pollingIntervalId: ReturnType<typeof setInterval> | null = null
  let consecutiveServiceUnavailableCount = 0

  async function pollTransferStatus(): Promise<void> {
    try {
      const fetchedStatus = await repository.getStatus(transferId)

      consecutiveServiceUnavailableCount = 0
      transferError.value = null
      currentStatus.value = fetchedStatus

      store.appendStatusSnapshot(fetchedStatus)

      if (fetchedStatus.status === 'completed' || fetchedStatus.status === 'failed') {
        stopStatusPolling()
      }
    } catch (err) {
      const apiError = err as ApiError

      if (apiError.type === 'SERVICE_UNAVAILABLE') {
        consecutiveServiceUnavailableCount++

        if (consecutiveServiceUnavailableCount >= MAX_CONSECUTIVE_503) {
          isDegraded.value = true
          transferError.value = apiError
          stopStatusPolling()
        }
      } else {
        transferError.value = apiError
        consecutiveServiceUnavailableCount = 0
      }
    }
  }

  function startStatusPolling(): void {
    if (isPolling.value) return

    isPolling.value = true
    isDegraded.value = false
    consecutiveServiceUnavailableCount = 0

    pollTransferStatus()

    pollingIntervalId = setInterval(pollTransferStatus, POLLING_INTERVAL_MS)
  }

  function stopStatusPolling(): void {
    if (pollingIntervalId !== null) {
      clearInterval(pollingIntervalId)
      pollingIntervalId = null
    }
    isPolling.value = false
  }

  onUnmounted(() => {
    stopStatusPolling()
  })

  return {
    currentStatus,
    isPolling,
    transferError,
    isDegraded,
    startStatusPolling,
    stopStatusPolling,
  }
}

