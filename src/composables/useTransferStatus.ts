import type { Ref } from 'vue'
import type { TransferStatus, ApiError } from '../types/transfer'
import type { ITransferRepository } from '../repositories/ITransferRepository'

// El candidato define el tipo de retorno
// Mínimo esperado:
// - currentStatus: Ref<TransferStatus | null>
// - isPolling: Ref<boolean>
// - error: Ref<ApiError | null>
// - isDegraded: Ref<boolean>   ← true después de 3 errores 503 consecutivos
// - startPolling: () => void
// - stopPolling: () => void

export function useTransferStatus(
  transferId: string,
  repository: ITransferRepository
) {
  // TODO: implementar
  // - polling cada 4 segundos con setInterval
  // - cleanup en onUnmounted (clearInterval)
  // - si recibe 3 errores SERVICE_UNAVAILABLE consecutivos → isDegraded = true, stopPolling
  // - cada respuesta exitosa llama a transferStore.appendStatusSnapshot()
  throw new Error('Not implemented')
}
