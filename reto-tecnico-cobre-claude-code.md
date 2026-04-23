# Reto técnico Cobre Financial — Base del proyecto

## Contexto

Estás montando la base de código de un **reto técnico de entrevista** para un candidato a Senior Frontend Engineer. El candidato tiene 30 minutos para implementar el widget sobre esta base. El reto evalúa Vue 3, TypeScript estricto, Pinia, patrón Repository con axios, y composables.

**No implementes el reto completo.** Tu trabajo es dejar la base lista: estructura de carpetas, contratos TypeScript, interfaces, cliente axios configurado, mock del servidor, y el componente vacío listo para que el candidato lo llene.

---

## Stack

- **Vue 3** con Composition API y `<script setup>`
- **TypeScript** en modo estricto (`"strict": true`, sin `any`)
- **Pinia** para estado global
- **Axios** con patrón Repository
- **Vite** como bundler
- **MSW (Mock Service Worker) v2** para simular el backend

---

## Estructura de carpetas a crear

```
src/
├── types/
│   └── transfer.ts          ← CONTRATOS — el candidato no los toca
│
├── http/
│   └── axiosClient.ts       ← instancia base de axios, YA IMPLEMENTADA
│
├── repositories/
│   ├── ITransferRepository.ts   ← interfaz, YA DEFINIDA
│   └── TransferRepository.ts    ← implementación, VACÍA con TODO
│
├── composables/
│   └── useTransferStatus.ts     ← VACÍO con TODO — el candidato lo llena
│
├── stores/
│   └── transferStore.ts         ← VACÍO con TODO — el candidato lo llena
│
├── components/
│   └── TransferStatusWidget.vue ← VACÍO con TODO — el candidato lo llena
│
├── mocks/
│   ├── handlers.ts          ← MSW handlers YA IMPLEMENTADOS
│   └── browser.ts           ← setup de MSW YA IMPLEMENTADO
│
├── App.vue                  ← monta el widget con un transferId de prueba
└── main.ts                  ← inicializa MSW antes de montar Vue
```

---

## Contratos TypeScript — `src/types/transfer.ts`

Implementa exactamente estos tipos, sin cambios:

```typescript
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
```

---

## Cliente axios — `src/http/axiosClient.ts`

Implementa la instancia base **ya funcional**:

```typescript
import axios from 'axios'

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5173',
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Interceptor de request: agrega Bearer token
// El token es fake para el reto — hardcodea "mock-token-cobre-2024"
axiosClient.interceptors.request.use((config) => {
  config.headers.Authorization = 'Bearer mock-token-cobre-2024'
  return config
})

// Interceptor de response: normaliza errores a ApiError
// Convierte AxiosError en un objeto ApiError tipado
// 404 → NOT_FOUND, 503 → SERVICE_UNAVAILABLE, 409 → ALREADY_PROCESSING, resto → UNKNOWN
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // implementa la normalización aquí
    return Promise.reject(/* ApiError normalizado */)
  }
)

export default axiosClient
```

---

## Interfaz del Repository — `src/repositories/ITransferRepository.ts`

```typescript
import type { Transfer, TransferStatus, ApiError } from '../types/transfer'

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
```

---

## Implementación del Repository — `src/repositories/TransferRepository.ts`

Deja el archivo con la estructura y los TODOs, el candidato lo llena:

```typescript
import type { ITransferRepository } from './ITransferRepository'
import type { Transfer, TransferStatus } from '../types/transfer'
import axiosClient from '../http/axiosClient'

export class TransferRepository implements ITransferRepository {
  // GET /api/v1/transfers/:transferId/status
  async getStatus(transferId: string): Promise<TransferStatus> {
    // TODO: implementar
    throw new Error('Not implemented')
  }

  // GET /api/v1/transfers/:transferId
  async getTransfer(transferId: string): Promise<Transfer> {
    // TODO: implementar
    throw new Error('Not implemented')
  }

  // POST /api/v1/transfers/:transferId/retry
  async retryTransfer(transferId: string): Promise<{ queued: boolean; newAttempt: number }> {
    // TODO: implementar
    throw new Error('Not implemented')
  }
}
```

---

## MSW Handlers — `src/mocks/handlers.ts`

Implementa los handlers **ya funcionando**. El mock debe ciclar automáticamente los estados para que el candidato vea la transición en tiempo real durante el reto:

```typescript
import { http, HttpResponse } from 'msw'
import type { Transfer, TransferStatus } from '../types/transfer'

// Estado que cambia cada vez que se llama al endpoint
// Ciclo: pending → processing → processing(attempt 2) → completed
// Si se llama retry: vuelve a processing
const TRANSFER_ID = 'TRF-2024-00441'

let callCount = 0
let forceRetry = false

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
  // GET estado — cicla los estados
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

  // POST retry
  http.post('/api/v1/transfers/:transferId/retry', ({ params }) => {
    if (params.transferId !== TRANSFER_ID) {
      return HttpResponse.json({ error: 'TRANSFER_NOT_FOUND' }, { status: 404 })
    }
    callCount = 1 // vuelve a processing
    return HttpResponse.json({ queued: true, newAttempt: 2 }, { status: 202 })
  }),
]
```

> **Tip para el entrevistador:** Hay un handler comentado de 503 en los handlers. Puedes activarlo en vivo durante la entrevista para probar el modo degradado del candidato.

---

## `src/mocks/browser.ts`

```typescript
import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

export const worker = setupWorker(...handlers)
```

---

## `src/main.ts`

MSW debe arrancar **antes** de montar Vue:

```typescript
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'

async function main() {
  if (import.meta.env.DEV) {
    const { worker } = await import('./mocks/browser')
    await worker.start({ onUnhandledRequest: 'bypass' })
  }

  const app = createApp(App)
  app.use(createPinia())
  app.mount('#app')
}

main()
```

---

## `src/App.vue`

Monta el widget con el ID de prueba para que el candidato vea el resultado de inmediato:

```vue
<template>
  <div style="max-width: 480px; margin: 40px auto; padding: 0 16px;">
    <TransferStatusWidget transfer-id="TRF-2024-00441" />
  </div>
</template>

<script setup lang="ts">
import TransferStatusWidget from './components/TransferStatusWidget.vue'
</script>
```

---

## Archivos que el candidato debe implementar (dejar vacíos con TODOs)

### `src/composables/useTransferStatus.ts`

```typescript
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
```

### `src/stores/transferStore.ts`

```typescript
import { defineStore } from 'pinia'
import type { Transfer, TransferStatus, TransferStatusHistory } from '../types/transfer'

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
```

### `src/components/TransferStatusWidget.vue`

```vue
<template>
  <!-- TODO: implementar el widget -->
  <!-- 
    Props: transferId: string
    
    Estados a renderizar:
    1. Loading skeleton — mientras carga la transferencia inicial
    2. pending — "En cola" con tiempo estimado si está disponible
    3. processing — "En proceso" con número de intento y bankRef si existe
    4. completed — "Completada" con txId y monto confirmado
    5. failed — "Fallida" con reason y botón "Reintentar" si retryable === true
    6. Degradado (isDegraded) — banner de error con último estado conocido
    
    El diseño es libre. Lo que se evalúa es la lógica, el manejo de estados y el TypeScript.
  -->
</template>

<script setup lang="ts">
// TODO: implementar
// - recibe prop transferId: string
// - usa useTransferStatus(transferId, repository)
// - usa useTransferStore()
// - el repository se instancia aquí o se inyecta — el candidato decide
</script>
```

---

## `package.json` — dependencias

```json
{
  "name": "cobre-transfer-widget-reto",
  "private": true,
  "scripts": {
    "dev": "vite",
    "build": "vue-tsc && vite build",
    "type-check": "vue-tsc --noEmit"
  },
  "dependencies": {
    "axios": "^1.7.0",
    "pinia": "^2.2.0",
    "vue": "^3.5.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.1.0",
    "msw": "^2.4.0",
    "typescript": "^5.5.0",
    "vite": "^5.4.0",
    "vue-tsc": "^2.1.0"
  }
}
```

---

## `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": ["ES2022", "DOM"],
    "moduleResolution": "bundler",
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "jsx": "preserve",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "verbatimModuleSyntax": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

---

## `vite.config.ts`

```typescript
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
  },
})
```

---

## Checklist final antes de entregar al candidato

- [ ] `npm install` corre sin errores
- [ ] `npm run dev` levanta en `localhost:5173`
- [ ] MSW intercepta el endpoint (ver consola: `[MSW] Mocking enabled`)
- [ ] `npm run type-check` pasa sin errores en los archivos YA implementados
- [ ] `App.vue` renderiza sin errores (el widget puede estar vacío)
- [ ] Los handlers de MSW responden — verificar en Network tab del browser

---

## Nota para el entrevistador

Durante el reto, en el minuto 20, puedes abrir `src/mocks/handlers.ts` y descomentar el handler de 503 para que algunos requests fallen. Esto activa el escenario de modo degradado sin avisar al candidato.

```typescript
// Descomentar en min 20 para el escenario de degraded mode:
// http.get('/api/v1/transfers/:transferId/status', () => {
//   return HttpResponse.json(
//     { error: 'SERVICE_UNAVAILABLE', retryAfter: 30 },
//     { status: 503 }
//   )
// }),
```
