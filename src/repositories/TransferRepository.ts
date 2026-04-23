import type { ITransferRepository } from './ITransferRepository'
import type { Transfer, TransferStatus } from '../types/transfer'
import axiosClient from '../http/axiosClient'

export class TransferRepository implements ITransferRepository {
  // GET /api/v1/transfers/:transferId/status
  async getStatus(transferId: string): Promise<TransferStatus> {
    // TODO: implementar
    // Hint: axiosClient.get<TransferStatus>(`/api/v1/transfers/${transferId}/status`)
    throw new Error('Not implemented')
  }

  // GET /api/v1/transfers/:transferId
  async getTransfer(transferId: string): Promise<Transfer> {
    // TODO: implementar
    // Hint: axiosClient.get<Transfer>(`/api/v1/transfers/${transferId}`)
    throw new Error('Not implemented')
  }

  // POST /api/v1/transfers/:transferId/retry
  async retryTransfer(transferId: string): Promise<{ queued: boolean; newAttempt: number }> {
    // TODO: implementar
    // Hint: axiosClient.post<{ queued: boolean; newAttempt: number }>(`/api/v1/transfers/${transferId}/retry`)
    throw new Error('Not implemented')
  }
}
