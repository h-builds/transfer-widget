import axios from 'axios'
import type { ApiError } from '../types/transfer'

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5173',
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
})

axiosClient.interceptors.request.use((config) => {
  config.headers.Authorization = 'Bearer mock-token-cobre-2024'
  return config
})

axiosClient.interceptors.response.use(
  (response) => response,
  (axiosError) => {
    const httpStatusCode: number = axiosError.response?.status ?? 0
    const serverMessage: string = axiosError.response?.data?.error ?? axiosError.message ?? 'Unknown error'

    let transferApiError: ApiError

    if (httpStatusCode === 404) {
      transferApiError = { type: 'NOT_FOUND', message: serverMessage }
    } else if (httpStatusCode === 503) {
      const retryAfter: number | undefined = axiosError.response?.data?.retryAfter
      transferApiError = {
        type: 'SERVICE_UNAVAILABLE',
        message: serverMessage,
        ...(retryAfter !== undefined && { retryAfter }),
      }
    } else if (httpStatusCode === 409) {
      transferApiError = { type: 'ALREADY_PROCESSING', message: serverMessage }
    } else {
      transferApiError = { type: 'UNKNOWN', message: serverMessage }
    }

    return Promise.reject(transferApiError)
  }
)

export default axiosClient
