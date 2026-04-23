import axios from 'axios'
import type { ApiError } from '../types/transfer'

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5173',
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Interceptor de request: agrega Bearer token fake para el reto
axiosClient.interceptors.request.use((config) => {
  config.headers.Authorization = 'Bearer mock-token-cobre-2024'
  return config
})

// Interceptor de response: normaliza AxiosError a ApiError tipado
// 404 → NOT_FOUND, 503 → SERVICE_UNAVAILABLE, 409 → ALREADY_PROCESSING, resto → UNKNOWN
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status: number = error.response?.status ?? 0
    const serverMessage: string = error.response?.data?.error ?? error.message ?? 'Unknown error'

    let apiError: ApiError

    if (status === 404) {
      apiError = { type: 'NOT_FOUND', message: serverMessage }
    } else if (status === 503) {
      const retryAfter: number | undefined = error.response?.data?.retryAfter
      apiError = {
        type: 'SERVICE_UNAVAILABLE',
        message: serverMessage,
        ...(retryAfter !== undefined && { retryAfter }),
      }
    } else if (status === 409) {
      apiError = { type: 'ALREADY_PROCESSING', message: serverMessage }
    } else {
      apiError = { type: 'UNKNOWN', message: serverMessage }
    }

    return Promise.reject(apiError)
  }
)

export default axiosClient
