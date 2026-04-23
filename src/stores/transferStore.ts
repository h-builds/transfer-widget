import { defineStore } from 'pinia'
import type { Transfer, TransferStatus, TransferStatusHistory } from '../types/transfer'
import type { ITransferRepository } from '../repositories/ITransferRepository'

export const useTransferStore = defineStore('transfer', () => {
  // TODO: implementar state
  // - activeTransfer: Transfer | null
  // - statusHistory: TransferStatusHistory | null
  // - isRetrying: boolean

  // TODO: implementar actions
  // setActiveTransfer(transfer: Transfer): void
  // appendStatusSnapshot(status: TransferStatus): void
  //   → solo agrega si el status es diferente al último snapshot
  // triggerRetry(repository: ITransferRepository): Promise<void>
  //   → única acción que tiene lógica de red en el store
  //   → setea isRetrying = true durante la llamada
})
