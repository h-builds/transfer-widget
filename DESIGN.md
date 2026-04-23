# Transfer Status Widget — Design Specification

> Reference: `reto_cobre_brief_visual.html` → **Mockup del widget**

This document defines the **6 visual states** the `TransferStatusWidget.vue` component must render. The design is free — these specs define the **data contracts, UI elements, and behavior** each state requires.

---

## Design Tokens

| Token          | Value       | Usage                      |
|----------------|-------------|----------------------------|
| `--co-green`   | `#00D48A`   | completed / success        |
| `--co-amber`   | `#F59E0B`   | processing / warning       |
| `--co-red`     | `#F87171`   | failed / error             |
| `--co-gray`    | `#6B7280`   | pending / neutral          |
| `--co-blue`    | `#60A5FA`   | info / links               |
| `--co-border`  | `#1E2D45`   | card borders / dividers    |
| Font mono      | `IBM Plex Mono` | amounts, codes, status pills |
| Font sans      | `Sora`          | labels, body text            |

---

## State 1 · `loading`

> **When:** Initial fetch — before the first successful response from `getTransfer()`.

### UI Elements

| Element           | Description                                                |
|-------------------|------------------------------------------------------------|
| Skeleton lines    | Animated placeholders mimicking the layout of the main card |
| Progress track    | Dimmed, indeterminate (short fill with `--co-border` color) |

### Behavior

- No real data is shown — everything is a placeholder.
- Displayed **once** on mount, replaced as soon as the first response arrives.
- Must not leave a blank screen.

### Layout Reference

```
┌──────────────────────────────────────────┐
│  ████████░░░░░░░░░░░░   (40% width)     │
│  ████████████████████████  (70%, tall)   │
│  ██████████████░░░░░░░░░   (55%, thin)  │
│  ─── progress track (faint) ──────────  │
│  ██████████████░░░░░░░░░   (50%)        │
│  ████████░░░░░░░░░░░░░░   (35%, thin)  │
└──────────────────────────────────────────┘
```

---

## State 2 · `pending`

> **When:** `status === 'pending'` — transfer created, not yet sent to bank.

### UI Elements

| Element           | Data source                  | Style                             |
|-------------------|------------------------------|-----------------------------------|
| Amount            | `transfer.amount`            | Large mono, white (`$4.500.000`)  |
| Currency          | `transfer.currency`          | Small muted (`COP`)              |
| Destination       | `transfer.destination`       | Muted text (bank · account · name)|
| Status pill       | `"pending"`                  | Gray bg, gray text, gray dot      |
| Progress bar      | —                            | ~8% fill, gray                    |
| Meta: Creada      | `status.createdAt`           | Relative time (`hace 2 min`)      |
| Meta: Estimado    | `status.estimatedAt`         | Relative time (`~15 min`)         |
| Meta: Aprobado por| `transfer.approvedBy`        | Name string                       |
| Timeline          | 1 entry: "Transferencia creada" | Gray dot, timestamp            |

### Status Pill

```
┌─────────────────┐
│  ●  pending     │   bg: --co-gray-dim
└─────────────────┘   text: --co-gray
                      border: #374151
```

### Progress Bar

```
██░░░░░░░░░░░░░░░░░░░░░░░░░  (8%)
   gray fill
```

---

## State 3 · `processing`

> **When:** `status === 'processing'` — transfer is being processed by the bank.

### UI Elements

| Element           | Data source                  | Style                              |
|-------------------|------------------------------|------------------------------------|
| Amount            | `transfer.amount`            | Large mono, white                  |
| Currency          | `transfer.currency`          | Small muted                        |
| Destination       | `transfer.destination`       | Muted text                         |
| Status pill       | `"processing"`               | Amber bg, amber text, **pulsing** dot |
| Progress bar      | —                            | ~55% fill, amber                   |
| Meta: Intento     | `status.attempt`             | `1 / 3` format                     |
| Meta: Ref. banco  | `status.bankRef`             | Optional — show when available     |
| Meta: Iniciado    | `status.startedAt`           | Relative time (`hace 45s`)         |
| Timeline          | 2 entries (newest first)     | Amber dot + Gray dot               |

### Status Pill

```
┌─────────────────────┐
│  ◉  processing      │   bg: --co-amber-dim
└─────────────────────┘   text: --co-amber
                          border: #78350F
                          dot: pulsing animation (1.5s)
```

### Progress Bar

```
████████████████░░░░░░░░░░░  (55%)
   amber fill
```

### Pulsing Dot Animation

```css
@keyframes pulse {
  0%, 100% { opacity: 1 }
  50%      { opacity: 0.4 }
}
/* duration: 1.5s, infinite */
```

---

## State 4 · `completed`

> **When:** `status === 'completed'` — transfer confirmed by destination bank. **Terminal state** — polling stops.

### UI Elements

| Element           | Data source                  | Style                              |
|-------------------|------------------------------|------------------------------------|
| Amount            | `status.amount`              | Large mono, **green** text         |
| Currency          | `transfer.currency`          | Small muted                        |
| Destination       | `transfer.destination`       | Muted text                         |
| Status pill       | `"completed"`                | Green bg, green text, green dot    |
| Progress bar      | —                            | **100%** fill, green               |
| Meta: TX ID       | `status.txId`                | Green text (`TXN-2024-00441-CO`)   |
| Meta: Confirmado  | `status.completedAt`         | Time (`10:37 am`)                  |
| Meta: Monto       | `status.amount + currency`   | Formatted (`COP 4.500.000`)        |
| Timeline          | 3 entries (newest first)     | Green → Amber → Gray dots          |
| Card border       | —                            | `#064E3B` (green accent)           |

### Status Pill

```
┌─────────────────────┐
│  ●  completed       │   bg: --co-green-dim
└─────────────────────┘   text: --co-green
                          border: #064E3B
```

### Progress Bar

```
████████████████████████████  (100%)
   green fill
```

---

## State 5 · `failed` (retryable)

> **When:** `status === 'failed'` — transfer rejected. **Terminal state** — polling stops. If `retryable === true`, a retry button is shown.

### UI Elements

| Element           | Data source                  | Style                               |
|-------------------|------------------------------|--------------------------------------|
| Amount            | `transfer.amount`            | Large mono, white                    |
| Currency          | `transfer.currency`          | Small muted                          |
| Destination       | `transfer.destination`       | Muted text                           |
| Status pill       | `"failed"`                   | Red bg, red text, red dot            |
| Progress bar      | —                            | ~55% fill, **red**                   |
| Meta: Razón       | `status.reason`              | **Red text** — UI-ready message      |
| Meta: Código      | `status.code`                | Mono text (`INSUFFICIENT_FUNDS`)     |
| Meta: Reintentable| `status.retryable`           | Green "sí" / Red "no"               |
| Retry button      | —                            | Full-width, red border, red text     |
| Timeline          | 2 entries (newest first)     | Red dot → Amber dot                 |
| Card border       | —                            | `#7F1D1D` (red accent)              |

### Status Pill

```
┌─────────────────────┐
│  ●  failed          │   bg: --co-red-dim
└─────────────────────┘   text: --co-red
                          border: #7F1D1D
```

### Progress Bar

```
████████████████░░░░░░░░░░░  (55%)
   red fill
```

### Retry Button

```
┌───────────────────────────────────┐
│      Reintentar transferencia     │   border: --co-red
└───────────────────────────────────┘   text: --co-red
                                        bg: transparent
                                        hover bg: --co-red-dim
```

### Retry Button Behavior

- **Only shown** when `status.retryable === true`.
- **Disabled** while `isRetrying === true` in the store (prevents double-click).
- Calls `store.triggerRetry()` → `POST /api/v1/transfers/:id/retry`.
- On success (`202`), resumes polling.
- On `409` (already processing), shows appropriate feedback.

---

## State 6 · `degraded` (503 mode)

> **When:** The composable receives **3 consecutive 503 errors** from `GET /status`. Polling is paused. Last known state is displayed at reduced opacity.

### UI Elements

| Element              | Data source                   | Style                              |
|----------------------|-------------------------------|------------------------------------|
| Warning banner       | —                             | Amber bg + border, top of widget   |
| Banner title         | `"Servicio temporalmente no disponible"` | Amber, bold                |
| Banner subtitle      | Last fetch time               | Dark amber, relative time          |
| Last known card      | Cached `TransferStatus`       | Same as the last status, but at **70% opacity** |
| Reconnect button     | —                             | Full-width, amber border + text    |

### Warning Banner

```
┌──────────────────────────────────────────┐
│  Servicio temporalmente no disponible    │   bg: --co-amber-dim
│  No pudimos actualizar el estado.        │   border: --co-amber
│  Último dato: hace 1 min.               │
└──────────────────────────────────────────┘
```

### Stale Card

- Renders the **last known state** (could be `pending`, `processing`, etc.)
- Applied `opacity: 0.7` to visually indicate stale data.
- Subtitle appends: `"· último estado conocido"`.

### Reconnect Button

```
┌───────────────────────────────────┐
│       Reintentar conexión         │   border: --co-amber
└───────────────────────────────────┘   text: --co-amber
                                        bg: transparent
                                        hover bg: --co-amber-dim
```

---

## Shared Components

### Status Pill

All states share the same pill structure:

```html
<div class="status-pill sp-{status}">
  <div class="dot-pill dot-{status}"></div>
  {status}
</div>
```

| Status       | Dot color     | BG             | Text color     | Border     |
|--------------|---------------|----------------|----------------|------------|
| `pending`    | `--co-gray`   | `--co-gray-dim`| `--co-gray`    | `#374151`  |
| `processing` | `--co-amber`  | `--co-amber-dim`| `--co-amber`  | `#78350F`  |
| `completed`  | `--co-green`  | `--co-green-dim`| `--co-green`  | `#064E3B`  |
| `failed`     | `--co-red`    | `--co-red-dim` | `--co-red`     | `#7F1D1D`  |

### Progress Bar

All states share the same track:

```html
<div class="progress-track">
  <div class="progress-fill pf-{status}"></div>
</div>
```

| Status       | Width | Color         |
|--------------|-------|---------------|
| `pending`    | 8%    | `--co-gray`   |
| `processing` | 55%   | `--co-amber`  |
| `completed`  | 100%  | `--co-green`  |
| `failed`     | 55%   | `--co-red`    |

### Meta Row

Key-value pairs with a bottom border divider:

```html
<div class="meta-row">
  <span class="meta-label">{label}</span>
  <span class="meta-val">{value}</span>
</div>
```

### Timeline / Historial

Vertical list of state transitions (newest first):

```html
<div class="timeline-item">
  <div class="tl-dot" style="background: {status-color}"></div>
  <div>
    <div class="tl-text">{description}</div>
    <div class="tl-time">{timestamp}</div>
  </div>
</div>
```

| Event                          | Dot color     |
|--------------------------------|---------------|
| Transferencia creada           | `--co-gray`   |
| Enviada al banco destino       | `--co-amber`  |
| Confirmada por banco destino   | `--co-green`  |
| Rechazada — {reason}           | `--co-red`    |

---

## State Transition Diagram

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
               │           │                    │
               │     ┌─────┴─────┐              │
               │     ▼           ▼              │
          ┌──────────┐    ┌──────────┐          │
          │completed │    │  failed  │──────────┘
          │(terminal)│    │(terminal)│
          └──────────┘    └──────────┘

     3× consecutive 503 from any active state:

                    ┌────────────┐
                    │  degraded  │  (shows last known state at 0.7 opacity)
                    └────────────┘
```

---

## Key Design Decisions

1. **No blank screens** — every state (loading, error, degraded) has a defined visual output.
2. **Terminal states stop polling** — `completed` and `failed` are terminal; no further requests.
3. **Degraded mode preserves context** — the user always sees the last known data, visually dimmed.
4. **Retry is guarded** — disabled while `isRetrying`, prevents double-click race conditions.
5. **Timeline grows over time** — sourced from `store.statusHistory`, shows newest entries first.
