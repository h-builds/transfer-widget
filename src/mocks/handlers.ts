import { http, HttpResponse } from 'msw'
import type { Transfer, TransferStatus } from '../types/transfer'

const TRANSFER_ID = 'TRF-2024-00441'

let callCount = 0

const statusSequence: TransferStatus[] = [
  {
    status: 'pending',
    createdAt: new Date().toISOString(),
    estimatedAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
  },
  {
    status: 'processing',
    startedAt: new Date().toISOString(),
    attempt: 1,
    bankRef: 'BCO-2024-88821',
  },
  {
    status: 'processing',
    startedAt: new Date().toISOString(),
    attempt: 2,
    bankRef: 'BCO-2024-88822',
  },
  {
    status: 'completed',
    completedAt: new Date().toISOString(),
    txId: 'TXN-2024-00441-CO',
    amount: 4500000,
    currency: 'COP',
  },
]

const mockTransfer: Transfer = {
  id: TRANSFER_ID,
  recipientName: 'Distribuciones Pérez S.A.S',
  recipientAccount: '****3421',
  bankName: 'Bancolombia',
  amount: 4500000,
  currency: 'COP',
  initiatedBy: 'Carlos Mendoza',
  currentStatus: statusSequence[0],
}

export const handlers = [
  // Descomentar en min 20 para el escenario de degraded mode:
  // http.get('/api/v1/transfers/:transferId/status', () => {
  //   return HttpResponse.json(
  //     { error: 'SERVICE_UNAVAILABLE', retryAfter: 30 },
  //     { status: 503 }
  //   )
  // }),

  // GET estado — cicla los estados con cada llamada
  http.get('/api/v1/transfers/:transferId/status', ({ params }) => {
    if (params.transferId !== TRANSFER_ID) {
      return HttpResponse.json({ error: 'TRANSFER_NOT_FOUND' }, { status: 404 })
    }
    const idx = Math.min(callCount, statusSequence.length - 1)
    callCount++
    return HttpResponse.json(statusSequence[idx])
  }),

  // GET transferencia completa
  http.get('/api/v1/transfers/:transferId', ({ params }) => {
    if (params.transferId !== TRANSFER_ID) {
      return HttpResponse.json({ error: 'TRANSFER_NOT_FOUND' }, { status: 404 })
    }
    return HttpResponse.json(mockTransfer)
  }),

  // POST retry — resetea el ciclo a processing
  http.post('/api/v1/transfers/:transferId/retry', ({ params }) => {
    if (params.transferId !== TRANSFER_ID) {
      return HttpResponse.json({ error: 'TRANSFER_NOT_FOUND' }, { status: 404 })
    }
    callCount = 1 // vuelve a processing
    return HttpResponse.json({ queued: true, newAttempt: 2 }, { status: 202 })
  }),
]
