// Estados posibles de una transferencia — discriminated union
export type TransferStatus =
  | {
      status: 'pending'
      createdAt: string          // ISO 8601
      estimatedAt?: string       // ISO 8601, puede no estar disponible
    }
  | {
      status: 'processing'
      startedAt: string          // ISO 8601
      attempt: number            // 1, 2 o 3 — máximo 3 intentos
      bankRef?: string           // referencia del banco, puede llegar tarde
    }
  | {
      status: 'completed'
      completedAt: string        // ISO 8601
      txId: string               // ej: "TXN-2024-00441-CO"
      amount: number             // en unidades mayores (no centavos)
      currency: 'COP' | 'USD' | 'MXN'
    }
  | {
      status: 'failed'
      failedAt: string           // ISO 8601
      reason: string             // mensaje legible para el usuario
      code: string               // ej: "INSUFFICIENT_FUNDS", "BANK_REJECTED"
      retryable: boolean         // si true, mostrar botón de reintentar
    }

// Transferencia completa
export interface Transfer {
  id: string
  recipientName: string
  recipientAccount: string       // últimos 4 dígitos enmascarados: "****3421"
  bankName: string               // ej: "Bancolombia"
  amount: number
  currency: 'COP' | 'USD' | 'MXN'
  initiatedBy: string            // nombre del usuario que aprobó
  currentStatus: TransferStatus
}

// Historial acumulado de estados (vive en el store)
export interface TransferStatusHistory {
  transferId: string
  snapshots: Array<TransferStatus & { recordedAt: string }>
}

// Error normalizado de la API
export interface ApiError {
  type: 'NOT_FOUND' | 'SERVICE_UNAVAILABLE' | 'ALREADY_PROCESSING' | 'UNKNOWN'
  message: string
  retryAfter?: number            // segundos, presente en SERVICE_UNAVAILABLE
}
