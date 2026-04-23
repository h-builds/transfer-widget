import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import './design-system.css'

async function main() {
  if (import.meta.env.DEV && import.meta.env.VITE_ENABLE_MOCKS !== 'false') {
    const { worker } = await import('./mocks/browser')
    await worker.start({ onUnhandledRequest: 'bypass' })
  }

  const app = createApp(App)
  app.use(createPinia())
  app.mount('#app')
}

main()
