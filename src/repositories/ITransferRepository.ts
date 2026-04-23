import type { Transfer, TransferStatus } from '../types/transfer'

export interface ITransferRepository {
  getStatus(transferId: string): Promise<TransferStatus>
  getTransfer(transferId: string): Promise<Transfer>
  retryTransfer(transferId: string): Promise<{ queued: boolean; newAttempt: number }>
}
