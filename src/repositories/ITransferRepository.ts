import type { Transfer, TransferStatus } from '../types/transfer'

export interface ITransferRepository {
  // Obtiene el estado actual de una transferencia
  // Lanza ApiError si falla
  getStatus(transferId: string): Promise<TransferStatus>

  // Obtiene los datos completos de la transferencia (solo al montar)
  getTransfer(transferId: string): Promise<Transfer>

  // Reintenta una transferencia fallida
  // Solo llamar si currentStatus.retryable === true
  // Lanza ApiError con type ALREADY_PROCESSING si ya está en curso
  retryTransfer(transferId: string): Promise<{ queued: boolean; newAttempt: number }>
}
