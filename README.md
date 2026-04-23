# Transfer Status Widget

> **COBRE-FE-411** · Senior Frontend Engineer — Technical Challenge

Real-time transfer monitoring widget built with **Vue 3**, **TypeScript (strict)**, and **Pinia**. Allows treasurers to track payment status live — from creation through bank confirmation — without manual intervention.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Visual States](#visual-states)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Design Decisions](#design-decisions)
- [Verification](#verification)

---

## Overview

The widget consumes a REST API to display the lifecycle of a bank transfer in real time. It polls for status updates every 4 seconds, renders 6 distinct visual states, and gracefully handles degraded connectivity (503 errors) by preserving the last known state.

### Key Features

| Feature | Description |
|---|---|
| **Real-time polling** | 4-second interval with automatic stop on terminal states (`completed`, `failed`) |
| **Degraded mode** | After 3 consecutive 503 errors, polling pauses and the last known state is shown at reduced opacity |
| **Retry support** | Failed transfers with `retryable: true` expose a guarded retry button (disabled during request) |
| **Status history** | Pinia store accumulates deduplicated snapshots, rendered as a timeline |
| **Skeleton loading** | Animated placeholders prevent blank screens during initial fetch |
| **Strict TypeScript** | Zero `any` — discriminated unions with proper narrowing throughout |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Vue 3 (`<script setup>`) |
| Language | TypeScript 5 (strict mode) |
| State management | Pinia |
| HTTP client | Axios |
| API mocking | MSW 2 (Mock Service Worker) |
| Build tool | Vite 5 |
| Package manager | pnpm |
| Fonts | IBM Plex Mono · Sora |

---

## Architecture

The codebase follows a **layered architecture** with strict separation of concerns. Each layer has a single responsibility and communicates through typed interfaces — no component ever calls `axios` directly.

```
┌──────────────────────────────────────────────────┐
│               TransferStatusWidget.vue           │  UI Layer
│               (renders 6 visual states)          │
└──────────────┬───────────────────────────────────┘
               │ reads state
┌──────────────▼───────────────────────────────────┐
│             useTransferStatus.ts                 │  Business Logic
│     (polling · cleanup · degraded mode)          │
└──────────────┬───────────────────────────────────┘
               │ dispatches actions
┌──────────────▼───────────────────────────────────┐
│              transferStore.ts                    │  State Management
│     (activeTransfer · statusHistory · retry)     │
└──────────────┬───────────────────────────────────┘
               │ calls methods
┌──────────────▼───────────────────────────────────┐
│           TransferRepository.ts                  │  Data Layer
│       (implements ITransferRepository)           │
└──────────────┬───────────────────────────────────┘
               │ uses
┌──────────────▼───────────────────────────────────┐
│             axiosClient.ts                       │  HTTP Client
│        (base URL · interceptors · ApiError)      │
└──────────────────────────────────────────────────┘
```

### Why this separation?

- **Repository pattern** → The component and composable are decoupled from HTTP details. Swapping Axios for `fetch` or injecting a mock for tests requires zero changes upstream.
- **Composable owns the lifecycle** → Polling logic (`setInterval` / `clearInterval`) lives in `useTransferStatus`, not in the store or component. The composable ensures cleanup on `onUnmounted` to prevent memory leaks.
- **Store is pure state** → Pinia only manages `activeTransfer`, `statusHistory`, and `isRetrying`. It never initiates network requests (except the `triggerRetry` action, which delegates to the repository).

---

## Visual States

The widget renders **6 distinct states**, ensuring no blank screens at any point in the lifecycle:

| # | State | Trigger | Behavior |
|---|---|---|---|
| 1 | **Loading** | Initial mount, before first response | Skeleton placeholders |
| 2 | **Pending** | `status === 'pending'` | Gray pill, 8% progress, creation metadata |
| 3 | **Processing** | `status === 'processing'` | Amber pill with pulsing dot, 55% progress, attempt counter |
| 4 | **Completed** | `status === 'completed'` | Green pill, 100% progress, TX ID — **polling stops** |
| 5 | **Failed** | `status === 'failed'` | Red pill, failure reason, conditional retry button — **polling stops** |
| 6 | **Degraded** | 3× consecutive 503 errors | Amber warning banner, last known state at 70% opacity |

### State Flow

```
                    ┌───────────┐
       mount ──────▶│  loading  │
                    └─────┬─────┘
                          │ first response
                          ▼
                    ┌───────────┐
                    │  pending  │
                    └─────┬─────┘
                          │ polling
                          ▼
                    ┌─────────────┐
               ┌───▶│ processing  │◀──── retry (if retryable)
               │    └──────┬──────┘             │
               │     ┌─────┴─────┐              │
               │     ▼           ▼              │
          ┌──────────┐    ┌──────────┐          │
          │completed │    │  failed  │──────────┘
          │(terminal)│    │(terminal)│
          └──────────┘    └──────────┘

     3× consecutive 503 from any active state:

                    ┌────────────┐
                    │  degraded  │
                    └────────────┘
```

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **pnpm** ≥ 8

### Install & Run

```bash
# Clone the repository
git clone git@github.com:h-builds/transfer-widget.git
cd transfer-widget

# Install dependencies
pnpm install

# Start the dev server (MSW mocks are active by default)
pnpm dev
```

The app will be available at `http://localhost:5173`. The MSW mock automatically cycles through the transfer states: `pending → processing → completed`, so you'll see the real-time transitions in the browser.

### Available Scripts

| Script | Description |
|---|---|
| `pnpm dev` | Start Vite dev server with HMR |
| `pnpm build` | Type-check with `vue-tsc` and build for production |
| `pnpm type-check` | Run TypeScript compiler in check-only mode |

### Environment Variables

| Variable | Default | Description |
|---|---|---|
| `VITE_TRANSFER_ID` | `txf_demo_001` | Transfer identifier to monitor |
| `VITE_API_BASE_URL` | `/api/v1` | Base URL for the transfers API |
| `VITE_ENABLE_MSW` | `true` | Enable/disable Mock Service Worker |

---

## Project Structure

```
src/
├── types/
│   └── transfer.ts               # Discriminated union (TransferStatus) + domain contracts
│
├── http/
│   └── axiosClient.ts            # Pre-configured Axios instance + error interceptors
│
├── repositories/
│   ├── ITransferRepository.ts    # Interface — getTransfer, getStatus, retryTransfer
│   └── TransferRepository.ts     # Implementation using axiosClient
│
├── composables/
│   └── useTransferStatus.ts      # Polling (4s) · auto-stop · degraded mode · cleanup
│
├── stores/
│   └── transferStore.ts          # Pinia store — state, deduplicated history, retry action
│
├── components/
│   └── TransferStatusWidget.vue  # Main widget — 6 visual states, timeline, retry button
│
├── mocks/
│   ├── browser.ts                # MSW browser worker setup
│   └── handlers.ts               # Mock handlers (status cycling, retry simulation)
│
├── design-system.css             # Design tokens, shared UI utilities (pills, progress, timeline)
├── App.vue                       # Root component
├── main.ts                       # Entry point — Pinia + design system + MSW bootstrap
└── vite-env.d.ts                 # Vite type declarations
```

---

## Design Decisions

### 1. Discriminated Union for `TransferStatus`

Each status variant carries its own fields (`createdAt` for pending, `txId` for completed, `reason` for failed). TypeScript narrows the type via the `status` discriminator — no casting, no `any`, no runtime checks beyond a simple `if` or `switch`.

### 2. Deduplication in the Status History

The store only appends a snapshot to `statusHistory` when the status has actually changed. This prevents duplicate timeline entries during polling when the backend returns the same state.

### 3. Degraded Mode (3× 503)

Rather than silently retrying forever, the composable tracks consecutive `SERVICE_UNAVAILABLE` errors. After 3, it halts polling and surfaces a degraded UI — the user sees the last known data dimmed at 70% opacity with an explicit warning banner.

### 4. Lifecycle Cleanup

The composable calls `clearInterval` inside `onUnmounted`. If the component is destroyed mid-poll (e.g., navigation), there are no orphan intervals or dangling requests.

### 5. Retry Guard

The retry button is disabled while `isRetrying === true` in the store, preventing double-click race conditions. On `409 ALREADY_PROCESSING`, the UI handles the conflict gracefully.

---

## Verification

| Check | Method | Result |
|---|---|---|
| **Type safety** | `pnpm type-check` (`vue-tsc --noEmit`) | ✅ Zero errors |
| **State transitions** | Visual verification via MSW mock (`pending → processing → completed`) | ✅ Renders correctly |
| **Polling cleanup** | Component unmount during active interval | ✅ No memory leaks |
| **Degraded mode** | Simulated 3× consecutive 503 responses | ✅ Banner + stale state displayed |
| **Design system** | Global CSS tokens + Google Fonts integration | ✅ Consistent across all states |

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/transfers/:transferId` | Fetch full transfer details (called once on mount) |
| `GET` | `/api/v1/transfers/:transferId/status` | Poll for current status (every 4s) |
| `POST` | `/api/v1/transfers/:transferId/retry` | Retry a failed, retryable transfer |

---

<sub>Built as part of the Cobre Sr. Frontend Engineer technical challenge (COBRE-FE-411).</sub>
