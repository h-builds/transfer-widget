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
