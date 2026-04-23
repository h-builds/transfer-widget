<template>
  <div style="max-width: 480px; margin: 40px auto; padding: 0 16px;">
    <TransferStatusWidget :transfer-id="transferId" />
  </div>
</template>

<script setup lang="ts">
import TransferStatusWidget from './components/TransferStatusWidget.vue'

const params = new URLSearchParams(window.location.search)
const transferId = params.get('transferId') ?? 'TRF-2024-00441'
</script>
