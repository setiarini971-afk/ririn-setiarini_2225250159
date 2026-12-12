# API — JejakPola

MVP **tidak memakai server**. "API" di sini adalah kontrak antarmodul internal (agar AI agent dan mahasiswa menulis kode yang konsisten), skema konten dan data, serta rancangan REST opsional untuk pengembangan lanjutan.

## 1. Core API (`src/core/`) — fungsi murni

### `sequence.js`
```js
/** Suku ke-n barisan aritmetika: Un = a + (n − 1)b */
nthTerm(a, b, n) → number            // n bilangan bulat ≥ 1, selain itu melempar RangeError

/** Beda dari daftar suku; null jika bukan barisan aritmetika */
commonDifference(terms: number[]) → number | null

/** Bentuk sederhana rumus: {coef: b, const: a − b, text: "4n + 1"} */
generalFormula(a, b) → { coef, const, text }

/** n suku pertama */
firstTerms(a, b, count) → number[]

/** Banyaknya lompatan dari suku ke-i ke suku ke-j */
jumps(i, j) → number                  // j − i
```

### `checker.js`
```js
checkStep(problem, stepId, input) → {
  correct: boolean,
  errorType: 'N_INSTEAD_OF_N_MINUS_1' | 'WRONG_DIFFERENCE' | 'A_IS_DIFFERENCE'
           | 'ARITHMETIC_SLIP' | 'OFF_BY_INDEX' | 'UNKNOWN' | null,
  partialCredit: number               // 0..1, sesuai pedoman penskoran parsial
}
```

### `hints.js`
```js
nextHint(problem, stepId, usedLevel, errorType?) → { level: 1|2|3, text, exampleId? } | null
maxHintsForLevel(levelId) → number    // L1-L2: 3, L3: 2, L4-L5: 1 (fading)
```

### `progression.js`
```js
evaluate(levelStats) → { action: 'advance' | 'repeat' | 'offerExample', reason }
// Aturan awal: naik level jika 3 soal berturut-turut benar dengan ≤ 1 petunjuk.
// Tawarkan contoh terbimbing jika 2 soal berturut-turut memakai petunjuk level 3.
```

## 2. Data API (`src/data/`)

```js
// content-repo.js
getTerms() → Term[]
getExamples(levelId?) → Example[]
getProblems(levelId) → Problem[]
getProblem(id) → Problem

// progress-repo.js  (Capacitor Preferences) — multi-profil (F16)
listProfiles() → string[]                       // ["S01", "S02", …]
addProfile(code, teacherPin) → void             // validasi pola S\d{2,3}
removeProfile(code, teacherPin) → void
getActiveProfile() → string | null
setActiveProfile(code) → void
getProgress(studentCode) → Progress
saveProgress(studentCode, progress) → void

// log-repo.js  (IndexedDB)
append(event: LogEvent) → Promise<void>
query({ studentCode?, from?, to? }) → Promise<LogEvent[]>
exportFile(format: 'json' | 'csv') → Promise<string /* uri */>   // lalu Share
clear(studentCode) → Promise<void>                              // memerlukan PIN guru
```

## 3. Skema konten (`src/content/*.json`)

### Problem
```json
{
  "id": "L3-02",
  "level": "L3",
  "mlProcess": "employing",
  "context": null,
  "stem": "Tentukan suku ke-12 dari barisan 5, 9, 13, 17, …",
  "given": { "terms": [5, 9, 13, 17] },
  "asked": { "n": 12 },
  "answer": { "a": 5, "b": 4, "n": 12, "un": 49 },
  "steps": ["asked", "a", "b", "n", "substitute"],
  "hints": {
    "b": ["Lihat selisih dua suku yang berdekatan.", "9 − 5 = ?", { "exampleId": "EX-L3-01" }]
  },
  "why": {
    "question": "Mengapa dikali (12 − 1), bukan 12?",
    "options": [
      "Karena dari suku ke-1 ke suku ke-12 ada 11 lompatan",
      "Karena rumusnya memang begitu",
      "Karena 12 terlalu besar"
    ],
    "correctIndex": 0
  }
}
```
`mlProcess` ∈ `reasoning | formulating | employing | interpreting`.

### Term
```json
{ "symbol": "b", "name": "beda", "color": "b", "short": "Selisih tetap antara dua suku yang berdekatan." }
```

## 4. Skema log event (untuk evaluasi ADDIE)

```json
{
  "v": 1,
  "studentCode": "S03",
  "sessionId": "uuid-lokal",
  "t": 183250,
  "type": "step_answer",
  "screen": "S7",
  "problemId": "L3-02",
  "stepId": "b",
  "input": "4",
  "correct": true,
  "errorType": null,
  "hintLevel": 0,
  "durationMs": 7420
}
```
`t` = milidetik sejak sesi dimulai (bukan jam dinding).

| `type` | Kapan dikirim | Kegunaan analisis |
|---|---|---|
| `session_start` / `session_end` | buka/tutup | durasi belajar |
| `screen_view` | masuk layar | alur navigasi (EL3) |
| `step_answer` | setiap jawaban langkah | pola kesalahan (IL) |
| `hint_open` | membuka petunjuk | kebutuhan bantuan dan *fading* (GL3) |
| `glossary_open` | mengetuk simbol | beban simbol (EL1) |
| `replay_step` | menekan "Ulangi langkah" | kebutuhan tempo (EL4) |
| `viz_interact` | interaksi Tangga Pola | pemakaian visual |
| `why_answer` | menjawab "Mengapa?" | *self-explanation* (GL2) |
| `effort_rating` | skala 1–9 (opsional F14) | triangulasi beban kognitif |
| `render_mode` | 3D/2D dipilih | kinerja perangkat |

### Ekspor CSV
Kolom: `v,studentCode,sessionId,t,type,screen,problemId,stepId,input,correct,errorType,hintLevel,durationMs`

## 5. Kontrak Viz (`src/viz/`)

```js
const viz = await createStairs(containerEl, { mode: '3d' | '2d', a, b, n });
viz.setN(n);               // tambah/kurang kolom
viz.highlightJumps();      // sorot panah satu per satu, resolve setelah selesai
viz.resetCamera();
viz.on('interact', cb);    // → log viz_interact
viz.dispose();             // WAJIB saat keluar layar
```
Implementasi 3D dan 2D memakai antarmuka yang **sama**, sehingga layar tidak perlu tahu mode mana yang sedang aktif.

## 6. Sinkronisasi (F15) — kontrak server

Aplikasi berstatus *kadang online*, sehingga sinkronisasi masuk ruang lingkup (P1). Backend yang dipilih: **Google Apps Script Web App → Google Sheets**. Apps Script hanya punya satu URL, jadi jenis permintaan dibedakan lewat field `action`.

```js
// sync.js
syncNow() → Promise<{ sent: number, pending: number, error?: string }>
getStatus() → { pending: number, lastSyncAt: number | null }
```

| Metode | URL | Body / Respons |
|---|---|---|
| `POST` | `{WEB_APP_URL}` | `{ action: "logs.batch", classToken, deviceTag, appVersion, events: LogEvent[≤200] }` → `{ ok: true, accepted: string[] /* id event */ }` |
| `GET` | `{WEB_APP_URL}?action=app.version` | → `{ ok: true, latest: "0.3.0", apkUrl, notes }` |

Galat: `{ ok: false, error: "BAD_TOKEN" | "BAD_PAYLOAD" | "BUSY" }`. Untuk `BUSY`, aplikasi mencoba lagi nanti.

### Struktur Spreadsheet

| Sheet | Kolom |
|---|---|
| `logs` | `receivedAt, deviceTag, appVersion, id, v, studentCode, sessionId, t, type, screen, problemId, stepId, input, correct, errorType, hintLevel, durationMs` |
| `meta` | `latestVersion, apkUrl, notes` (dibaca oleh `app.version`) |

Kode Apps Script disimpan di `server/apps-script/Code.gs` lalu di-*deploy* sebagai **Web App** (Execute as: Me, Who has access: Anyone). Keamanan cukup dengan `classToken` karena data tidak mengandung identitas pribadi.

- Setiap `LogEvent` diberi field `id` (UUID lokal) agar unggahan ulang tidak menggandakan data (idempoten).
- `classToken` dimasukkan guru lewat Pengaturan (PIN).
- Pasca-MVP: `GET /classes/{classId}/summary` untuk dasbor guru.
