<template>
  <div class="widget-container">
    <div v-if="isDegraded" class="warning-banner">
      <div class="warning-title">⚠ Servicio temporalmente no disponible</div>
      <div class="warning-subtitle">
        No pudimos actualizar el estado. Mostrando último dato conocido.
      </div>
    </div>

    <div v-if="!transferStore.activeTransfer" class="co-card">
      <div class="skeleton-line" style="width: 40%"></div>
      <div class="skeleton-line" style="width: 70%; height: 28px; margin: 10px 0"></div>
      <div class="skeleton-line" style="width: 55%; height: 8px"></div>
      <div class="progress-track">
        <div class="progress-fill" style="width: 20%; background: var(--co-border)"></div>
      </div>
      <div class="skeleton-line" style="width: 50%"></div>
      <div class="skeleton-line" style="width: 35%; height: 8px"></div>
    </div>

    <template v-else>
      <div
        class="co-card"
        :class="{
          'border-completed': currentStatus?.status === 'completed',
          'border-failed': currentStatus?.status === 'failed',
          'opacity-70': isDegraded,
        }"
      >
        <div class="widget-top">
          <div>
            <div
              class="text-amount"
              :class="{ 'text-amount-green': currentStatus?.status === 'completed' }"
            >
              ${{ formatAmount(transferStore.activeTransfer.amount) }}
            </div>
            <div class="text-currency">
              {{ transferStore.activeTransfer.currency }}
              <span v-if="isDegraded"> · último estado conocido</span>
            </div>
            <div class="text-destination">
              {{ transferStore.activeTransfer.bankName }} ·
              {{ transferStore.activeTransfer.recipientAccount }} ·
              {{ transferStore.activeTransfer.recipientName }}
            </div>
          </div>
          <div
            v-if="currentStatus"
            class="status-pill"
            :class="`sp-${currentStatus.status}`"
          >
            <div class="dot-pill" :class="`dot-${currentStatus.status}`"></div>
            {{ currentStatus.status }}
          </div>
        </div>

        <div class="progress-track">
          <div
            class="progress-fill"
            :class="`pf-${currentStatus?.status ?? 'pending'}`"
          ></div>
        </div>

        <template v-if="currentStatus">
          <template v-if="currentStatus.status === 'pending'">
            <div class="meta-row">
              <span class="meta-label">Creada</span>
              <span class="meta-val">{{ formatTime(currentStatus.createdAt) }}</span>
            </div>
            <div v-if="currentStatus.estimatedAt" class="meta-row">
              <span class="meta-label">Estimado</span>
              <span class="meta-val">{{ formatTime(currentStatus.estimatedAt) }}</span>
            </div>
          </template>

          <template v-else-if="currentStatus.status === 'processing'">
            <div class="meta-row">
              <span class="meta-label">Intento</span>
              <span class="meta-val">{{ currentStatus.attempt }} / 3</span>
            </div>
            <div v-if="currentStatus.bankRef" class="meta-row">
              <span class="meta-label">Ref. banco</span>
              <span class="meta-val">{{ currentStatus.bankRef }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">Iniciado</span>
              <span class="meta-val">{{ formatTime(currentStatus.startedAt) }}</span>
            </div>
          </template>

          <template v-else-if="currentStatus.status === 'completed'">
            <div class="meta-row">
              <span class="meta-label">TX ID</span>
              <span class="meta-val text-amount-green">{{ currentStatus.txId }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">Confirmado</span>
              <span class="meta-val">{{ formatTime(currentStatus.completedAt) }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">Monto</span>
              <span class="meta-val">
                {{ currentStatus.currency }} {{ formatAmount(currentStatus.amount) }}
              </span>
            </div>
          </template>

          <template v-else-if="currentStatus.status === 'failed'">
            <div class="meta-row">
              <span class="meta-label">Razón</span>
              <span class="meta-val meta-val-red">{{ currentStatus.reason }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">Código</span>
              <span class="meta-val meta-val-mono">{{ currentStatus.code }}</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">Reintentable</span>
              <span class="meta-val" :style="currentStatus.retryable ? 'color: var(--co-green)' : 'color: var(--co-red)'">
                {{ currentStatus.retryable ? 'sí' : 'no' }}
              </span>
            </div>
            <button
              v-if="currentStatus.retryable"
              class="co-btn co-btn-retry"
              :disabled="transferStore.isRetrying"
              @click="requestTransferRetry"
            >
              {{ transferStore.isRetrying ? 'Reintentando…' : 'Reintentar transferencia' }}
            </button>
          </template>
        </template>
      </div>

      <div
        v-if="transferStore.statusHistory && transferStore.statusHistory.snapshots.length > 0"
        class="co-card timeline"
      >
        <div class="timeline-header">Historial</div>
        <div
          v-for="(snapshot, index) in reversedSnapshots"
          :key="index"
          class="timeline-item"
        >
          <div class="tl-dot" :class="`dot-${snapshot.status}`"></div>
          <div>
            <div class="tl-text">{{ statusLabel(snapshot.status) }}</div>
            <div class="tl-time">{{ formatTime(snapshot.recordedAt) }}</div>
          </div>
        </div>
      </div>
    </template>

    <button
      v-if="isDegraded"
      class="co-btn co-btn-reconnect"
      @click="resumeStatusPolling"
    >
      Reintentar conexión
    </button>
  </div>
</template>

<script setup lang="ts">
import { onMounted, computed } from 'vue'
import { TransferRepository } from '../repositories/TransferRepository'
import { useTransferStatus } from '../composables/useTransferStatus'
import { useTransferStore } from '../stores/transferStore'
import type { ApiError } from '../types/transfer'

const props = defineProps<{
  transferId: string
}>()

const transferRepository = new TransferRepository()
const transferStore = useTransferStore()

const { currentStatus, isDegraded, startStatusPolling } =
  useTransferStatus(props.transferId, transferRepository)

const reversedSnapshots = computed(() => {
  if (!transferStore.statusHistory) return []
  return [...transferStore.statusHistory.snapshots].reverse()
})

onMounted(async () => {
  try {
    const transferDetails = await transferRepository.getTransfer(props.transferId)
    transferStore.setActiveTransfer(transferDetails)
    startStatusPolling()
  } catch (err) {
    console.error('Failed to load transfer:', err as ApiError)
  }
})

async function requestTransferRetry(): Promise<void> {
  try {
    await transferStore.triggerRetry(transferRepository)
    startStatusPolling()
  } catch (err) {
    console.error('Retry failed:', err as ApiError)
  }
}

function resumeStatusPolling(): void {
  startStatusPolling()
}

function formatAmount(amount: number): string {
  return new Intl.NumberFormat('es-CO').format(amount)
}

function formatTime(isoString: string): string {
  const date = new Date(isoString)
  return date.toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: 'Transferencia creada',
    processing: 'Enviada al banco destino',
    completed: 'Confirmada por banco destino',
    failed: 'Transferencia rechazada',
  }
  return labels[status] ?? status
}
</script>

<style scoped>
.widget-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.timeline-header {
  font-size: 0.75rem;
  color: var(--co-gray);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 1rem;
}

.skeleton-line {
  height: 12px;
  background: var(--co-border);
  border-radius: 4px;
  margin-bottom: 8px;
  animation: shimmer 1.5s infinite;
}

@keyframes shimmer {
  0% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
  }
  100% {
    opacity: 0.5;
  }
}
</style>

