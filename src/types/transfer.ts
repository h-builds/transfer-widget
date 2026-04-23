export type TransferStatus =
  | {
      status: 'pending'
      createdAt: string
      estimatedAt?: string
    }
  | {
      status: 'processing'
      startedAt: string
      attempt: number            // Máximo 3 intentos
      bankRef?: string           // Puede llegar tarde
    }
  | {
      status: 'completed'
      completedAt: string
      txId: string
      amount: number             // En unidades mayores (no centavos)
      currency: 'COP' | 'USD' | 'MXN'
    }
  | {
      status: 'failed'
      failedAt: string
      reason: string             // Mensaje legible para el usuario
      code: string
      retryable: boolean
    }

export interface Transfer {
  id: string
  recipientName: string
  recipientAccount: string       // Últimos 4 dígitos enmascarados
  bankName: string
  amount: number
  currency: 'COP' | 'USD' | 'MXN'
  initiatedBy: string            // Nombre del usuario que aprobó
  currentStatus: TransferStatus
}

export interface TransferStatusHistory {
  transferId: string
  snapshots: Array<TransferStatus & { recordedAt: string }>
}

export interface ApiError {
  type: 'NOT_FOUND' | 'SERVICE_UNAVAILABLE' | 'ALREADY_PROCESSING' | 'UNKNOWN'
  message: string
  retryAfter?: number            // En segundos. Presente solo en SERVICE_UNAVAILABLE
}
