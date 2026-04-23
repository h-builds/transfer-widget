import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type {
  Transfer,
  TransferStatus,
  TransferStatusHistory,
  ApiError,
} from '../types/transfer'
import type { ITransferRepository } from '../repositories/ITransferRepository'

export const useTransferStore = defineStore('transfer', () => {
  const activeTransfer = ref<Transfer | null>(null)
  const statusHistory = ref<TransferStatusHistory | null>(null)
  const isRetrying = ref(false)

  const currentStatus = computed<TransferStatus | null>(() => {
    if (!statusHistory.value || statusHistory.value.snapshots.length === 0) {
      return null
    }
    const lastSnapshot =
      statusHistory.value.snapshots[statusHistory.value.snapshots.length - 1]
    return lastSnapshot
  })

  function setActiveTransfer(transferDetails: Transfer): void {
    activeTransfer.value = transferDetails
    statusHistory.value = {
      transferId: transferDetails.id,
      snapshots: [
        {
          ...transferDetails.currentStatus,
          recordedAt: new Date().toISOString(),
        },
      ],
    }
  }

  function appendStatusSnapshot(newStatusSnapshot: TransferStatus): void {
    if (!statusHistory.value) return

    const snapshots = statusHistory.value.snapshots
    const lastSnapshot = snapshots.length > 0 ? snapshots[snapshots.length - 1] : null

    if (lastSnapshot && lastSnapshot.status === newStatusSnapshot.status) return

    statusHistory.value.snapshots.push({
      ...newStatusSnapshot,
      recordedAt: new Date().toISOString(),
    })
  }

  async function triggerRetry(transferRepository: ITransferRepository): Promise<void> {
    if (!activeTransfer.value || isRetrying.value) return

    isRetrying.value = true
    try {
      await transferRepository.retryTransfer(activeTransfer.value.id)
    } catch (retryError) {
      throw retryError as ApiError
    } finally {
      isRetrying.value = false
    }
  }

  return {
    activeTransfer,
    statusHistory,
    isRetrying,
    currentStatus,
    setActiveTransfer,
    appendStatusSnapshot,
    triggerRetry,
  }
})

