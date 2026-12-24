# Arsitektur Frontend — OUTERA CONNECT

Dokumen ini menjelaskan arsitektur aplikasi frontend OUTERA CONNECT
(omnichannel customer communication platform) dan best practice performa yang
diterapkan agar inbox realtime tetap responsif.

Backend: NestJS di `backend/` — global prefix `/api`, port `3001`,
JWT Bearer auth, Prisma + Redis/BullMQ.

## Tech Stack

| Lapisan | Teknologi | Versi |
|---|---|---|
| Framework | Next.js (App Router) | 15.x |
| UI runtime | React | 19.x |
| Bahasa | TypeScript | 5.x |
| Komponen | Ant Design | 6.x |
| Data fetching | TanStack Query | 5.x |
| Styling | Tailwind CSS v4 + design token `oc-*` | 4.x |
| Ikon | lucide-react + @ant-design/icons | — |
| Tipografi | Poppins (display, wajib) + Inter (body) via `next/font` | — |
| Tanggal | dayjs | — |
| Realtime | React Query polling (interim) → WebSocket/SSE (planned) | — |
| Telemetri | web-vitals (CLS/INP/LCP/TTFB) | 6.x |

## Struktur Direktori

```
frontend/
├── next.config.ts            # distDir terpisah dev/prod + optimizePackageImports
├── src/
│   ├── middleware.ts         # guard: /app butuh cookie AT; /login redirect bila sudah login
│   ├── app/
│   │   ├── layout.tsx        # Poppins + Inter → AntdProvider → Providers, lang="id"
│   │   ├── providers.tsx     # QueryClientProvider
│   │   ├── page.tsx          # redirect ke /app
│   │   ├── login/            # halaman login (brand panel + form) — ref: Wonder "Login"
│   │   ├── onboarding/       # wizard: buat organisasi → workspace → connect WA → invite tim
│   │   ├── api/              # route handler (BFF)
│   │   │   ├── auth/         # login, logout, me (set/unset cookie AT)
│   │   │   └── backend/      # [...path] — proxy terautentikasi ke backend /api/*
│   │   └── app/              # ─── workspace (auth required) ───
│   │       ├── layout.tsx    # guard cookie → AppShell (sidebar + topbar)
│   │       ├── _components/  # app-shell.tsx, nav.ts
│   │       ├── page.tsx      # Overview dashboard (KPI, channel health, activity)
│   │       ├── inbox/        # Unified Inbox — layout 3 kolom (list | thread | context)
│   │       ├── channels/     # connected channels, add WhatsApp, pairing QR, detail
│   │       ├── contacts/     # contact list, detail, tags
│   │       ├── teams/        # departments, agents, availability
│   │       ├── automation/   # quick replies, rules (phase 2+)
│   │       ├── analytics/    # overview, channel/team/agent performance
│   │       ├── activity/     # activity logs / audit trail
│   │       └── settings/     # workspace, members & roles, notifications, billing
│   ├── components/
│   │   ├── antd.tsx          # AntdProvider: tema CONNECT, locale id_ID, cssVar
│   │   └── app-ui.tsx        # PageHeader, Panel, Metric, StatusBadge, ChannelIcon, ModulePlaceholder
│   └── lib/
│       ├── api.ts            # URL API, nama cookie, semua tipe domain
│       ├── fetcher.ts        # api(): proxy + error handling + retry 401
│       ├── hooks.ts          # React Query hooks (data layer)
│       ├── realtime.ts       # invalidasi/patch cache dari event realtime
│       ├── format.ts         # dateFmt(), relativeTime(), phoneFmt()
│       ├── cn.ts             # className join helper
│       └── server/backend.ts # backendFetch: inject Bearer token dari cookie
└── docs/redesign/pages/      # implementation report per halaman
```

## Model Rendering

- **Login & onboarding** — Client Components (form-driven).
- **Workspace `/app/*`** — `app/app/layout.tsx` (server) memvalidasi cookie AT lalu
  membungkus `AppShell` (sidebar kolapsibel + topbar dengan org switcher,
  availability agent, notification center).
- **Halaman workspace** — Client Components (filter, tabel, thread interaktif).
  Data selalu lewat hooks React Query, tidak ada fetch langsung di komponen.
- **Inbox** — tiga kolom client component: `ConversationList` | `MessageThread` |
  `CustomerPanel` (kolapsibel). State URL-driven (`?conv=<id>`) supaya
  conversation bisa di-link dan back/forward bekerja.

```
Browser ──▶ Next.js middleware (auth guard, cepat: cek cookie saja)
        ──▶ /app layout (server, redirect bila tak ada AT)
        ──▶ AppShell + halaman client
              └─▶ api() ──▶ /api/backend/[...path] ──▶ BACKEND_URL/api/…
                      (cookie AT di-attach sebagai Bearer, server-side)
```

## Lapisan API (BFF Proxy)

Semua request backend melewati `src/app/api/backend/[...path]/route.ts`:

- Backend saat ini memakai **JWT Bearer tunggal**: `POST /api/auth/login` →
  `{ accessToken, user }`. Route `app/api/auth/login` memanggilnya lalu
  menyimpan token ke cookie `outera_at` (`httpOnly`, `sameSite=lax`,
  `secure` di prod) — token tidak pernah tersentuh JS client.
- Proxy menyuntik `Authorization: Bearer`, meneruskan method/body apa adanya
  dan membuang hop-by-hop headers. `orgId` sudah tertanam di JWT — tidak perlu
  header tenant terpisah.
- **Belum ada refresh token di backend.** Pada 401, `api()` membersihkan state
  dan redirect ke `/login`. Bila backend menambah `/auth/refresh`, terapkan
  rotasi **single-flight**: satu promise refresh dipakai bersama semua request
  paralel, request di-retry transparan — tidak ada thundering herd.
- Error backend diteruskan apa adanya (`{error: {code, message, details}}`)
  dan dibungkus `ApiRequestError` di client.

### Endpoint backend yang dipakai

| Area | Endpoint |
|---|---|
| Auth | `POST /api/auth/login`, `GET /api/auth/me` |
| Conversations | `GET/POST /api/conversations…`, `:id/messages`, `:id/assign`, `:id/resolve`, `:id/reopen`, `:id/read` |
| Channel accounts | `GET/POST /api/channel-accounts…`, `whatsapp`, `:id/pairing`, `:id/confirm-pairing`, `:id/disconnect`, `:id/reconnect`, `:id/logs` |
| Contacts | `GET/POST /api/contacts`, `:id`, `:id/block` |
| Agents | `GET/POST /api/agents`, `PATCH me/status`, `PATCH :id` |
| Departments | `GET/POST /api/departments`, `:id/members` |
| Tags | `GET/POST/PATCH/DELETE /api/tags` |

## Data Layer — TanStack Query

Satu QueryClient di `providers.tsx` dengan kebijakan global:

```ts
{ staleTime: 60_000, gcTime: 5 * 60_000, retry: 1, refetchOnWindowFocus: false }
```

- Semua akses data terpusat di `src/lib/hooks.ts`: `useMe`, `useConversations`,
  `useConversation`, `useMessages`, `useSendMessage`, `useChannelAccounts`,
  `useContacts`, `useAgents`, `useDepartments`, `useTags`, dst. Mutasi
  meng-`invalidate` query-key terkait lewat helper `invalidate()`.
- `placeholderData: keepPreviousData` dipakai di query ber-paginasi/filter —
  UI tidak flash dan tidak ada layout jump.
- Query-key disiplin: `["conversations", filters]`, `["conversation", id]`,
  `["messages", convId]` — cache reuse maksimal saat pindah antar conversation.
- **Composer optimistic update**: `useSendMessage` menulis pesan "sending"
  langsung ke cache `["messages", convId]` (`onMutate`), rollback pada error,
  status delivery diperbarui saat respons/realtime event tiba.

## Realtime

PRD mensyaratkan pesan masuk muncul realtime; backend gateway WebSocket/SSE
**belum ada** (inbound WAHA diproses via BullMQ). Strategi bertahap:

1. **Interim — polling cerdas**: `refetchInterval` pada query inbox
   (`["conversations"]` ~15–30 s, `["messages", openConvId]` ~5–10 s) hanya
   saat tab visible (`refetchIntervalInBackground: false`).
2. **Target — `lib/realtime.ts`**: satu koneksi WS/SSE per sesi yang memetakan
   event (`message.created`, `conversation.assigned`, `channel.status`,
   `message.status`) ke `queryClient.setQueryData`/invalidate. SetQueryData
   untuk append pesan — bukan refetch penuh.

## Design System

Nilai token **diambil dari file Wonder `connect`** (page `dashboard` +
`brand`) — bukan tebakan. Dipetakan ke `--color-oc-*` di `globals.css` dan
dipakai lewat utility Tailwind (`bg-oc-canvas`, `text-oc-slate`, …):

| Token Wonder | CSS var | Nilai |
|---|---|---|
| brand/navy | `--color-oc-navy` | `#0b1f4d` |
| brand/blue | `--color-oc-blue` | `#1d5aff` |
| brand/accent | `--color-oc-accent` | `#3b61f6` |
| brand/soft | `--color-oc-soft` | `#e5ebfd` |
| neutral/canvas · paper · ink · slate · ash · border · field | `--color-oc-canvas` … | `#f3f4f8` `#fff` `#17191f` `#6b7280` `#999` `#f0f0f0` `#d9d9d9` |
| semantic/success · warning · danger · info (+ `-bg`, `-dot`) | `--color-oc-success` … | `#389e0d` `#d48806` `#ff4d4f` `#3ba6f1` |
| channel/whatsapp · whatsapp-dark | `--color-oc-wa` … | `#25d366` `#128c7e` |

- Hijau WhatsApp **hanya** untuk indikator channel — bukan warna brand utama.
- Font: Poppins = display/heading (`font-display`), Inter = body/UI
  (`font-body`), IBM Plex Mono = identifier/session/phone (`font-mono`).
- **Primitive shared** di `app-ui.tsx`: `PageHeader`, `Panel`, `Metric`,
  `StatusBadge` (conversation & connection status), `ChannelIcon`,
  `ModulePlaceholder`.
- **Tema antd** (`components/antd.tsx`): `cssVar`, locale `id_ID`, token
  warna/radius mengikuti `oc-*` — antd selaras dengan design.
- Icon: `lucide-react`; channel glyph konsisten via `ChannelIcon`.

## Inbox — Catatan Khusus

Unified Inbox adalah surface kritikal (PRD: prioritas CRITICAL):

- **List divirtualisasi** — conversation list & thread panjang dirender
  windowed; tidak ada ribuan node DOM.
- **Composer selalu menampilkan sending account** — agent tidak pernah
  membalas dari akun channel yang salah.
- Internal notes dibedakan visual dari pesan customer dan tidak pernah
  dikirim keluar.
- Search/filter (channel, team, agent, status, unread) semuanya server-side
  lewat query params — tidak ada filter client atas dataset besar.
- Media load progresif; attachment di-upload sebagai draft sebelum send.

## Best Practice Performa (Anti-Lag)

### 1. Bundle & render cost

- `optimizePackageImports: ["antd", "@ant-design/icons", "lucide-react"]`.
- Font via `next/font` (`display: "swap"`, subset latin) — self-hosted.
- Styling Tailwind/token — nol runtime CSS-in-JS untuk UI kustom.
- `useMemo` untuk data turunan berat; state lokal minimal.
- List & tabel server-side + paginasi/virtualisasi — tidak ada tabel raksasa.

### 2. Jaringan & cache

- `staleTime: 60s` + `gcTime: 5 mnt` — navigasi kembali terasa instan.
- `refetchOnWindowFocus: false`; `retry: 1` global; `keepPreviousData`.
- Invalidasi realtime berbasis event, bukan refetch menyeluruh.
- `distDir` terpisah (`.next-dev` dev, `.next` prod) — dev cepat via Turbopack.

### 3. Perceived performance

- Auth gate di middleware + layout server — redirect sebelum render.
- Skeleton render cepat (antd `Skeleton`, Metric pulse, shimmer bubble pesan).
- Optimistic send di composer — pesan tampil instan dengan status "sending".

### 4. Observabilitas

- `web-vitals` — laporkan CLS/INP/LCP/TTFB per path saat pipeline
  `/api/vitals` ditambahkan.

## Peta Wonder → Route

| Artboard Wonder (`connect`/`dashboard`) | Route |
|---|---|
| Login | `/login` |
| Overview Dashboard | `/app` |
| Unified Inbox | `/app/inbox` |
| Channel Management | `/app/channels` |
| Add Whatsapp Account · Whatsapp Pairing QR | `/app/channels` (modal/wizard) |
| Channel Detail | `/app/channels/[id]` |
| Contacts | `/app/contacts` |
| Teams Agents | `/app/teams` |

## Konvensi Pengembangan

- `AGENTS.md` adalah aturan wajib: Wonder design = sumber kebenaran visual;
  antd = fondasi; Poppins wajib; tidak menghapus API/validasi/CRUD/permission/
  filter/paginasi; setiap kontrol interaktif harus berfungsi.
- Endpoint & tipe domain lewat `lib/api.ts` + hooks di `lib/hooks.ts` —
  jangan `fetch` langsung dari komponen.
- Warna lewat token `oc-*` / kelas antd — jangan hex literal bila ada token.
- RBAC UI: sembunyikan/nonaktifkan aksi sesuai `useMe().role` —
  enforcement tetap di backend (`@Roles`), UI hanya mencerminkan.
- Sebelum selesai: `npx tsc --noEmit`, `npm run lint`, `npm run build`,
  + uji interaksi & bandingkan dengan Wonder.

## Perintah

```bash
npm run dev      # dev server (Turbopack, .next-dev)
npm run build    # produksi ke .next — JALANKAN SEQUENTIAL dengan start
npm start        # serve hasil build
npm run lint     # ESLint
```

> Penting: selalu `npm run build && npm start` (berurutan). `&` menjalankan
> keduanya bersamaan → `next start` membaca `.next` yang belum jadi.
