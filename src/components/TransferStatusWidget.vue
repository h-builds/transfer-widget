<template>
  <!-- TODO: implementar el widget -->
  <!--
    Props: transferId: string

    Estados a renderizar:
    1. Loading skeleton — mientras carga la transferencia inicial
    2. pending    — "En cola" con tiempo estimado si está disponible
    3. processing — "En proceso" con número de intento y bankRef si existe
    4. completed  — "Completada" con txId y monto confirmado
    5. failed     — "Fallida" con reason y botón "Reintentar" si retryable === true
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
