# StudioFork

ブラウザ完結の PWA 型マルチトラック DAW & 非同期バンド共同制作スタジオです。楽曲プロジェクトを非破壊に Fork しながら、録音・MIDI/ドラム打ち込み・12 種エフェクト + NAM・AI 支援ツール・バンド単位のクラウド共有までを単一の Web アプリで完結できます。

## 主な機能

### マルチトラック DAW（`/studio/:projectId`）
- **タイムライン & 編集**: 480 PPQ 整数 `ticks` 基準、Audio / MIDI / Drum マルチトラック、マグネティック吸着ドラッグ移動、クリップ分割・複製・貼付・フェードイン/アウト、トラック改名・カラー変更・上下並び替え、Volume / Pan オートメーション、Undo / Redo。
- **録音・モニター・インポート**: マイク／楽器多重録音、カウントイン、メトロノーム音量調整、共有 `MediaStream` による低遅延ライブモニター、入出力デバイス・入力チャンネル（Mono / L / R / Stereo）切替、手動レイテンシ補正キャリブレーション、WAV 等のドラッグ＆ドロップ／ファイルインポート。
- **内蔵楽器 & 入力**: ドラムステップシーケンサー、ピアノロール、鍵盤／ドラムパッド試聴、Web MIDI API 外部キーボード入力・録音。
- **書き出し**: オフラインミックスダウン（全体 / 単一トラック / ステム一括）による WAV / MP3 出力、プロジェクトアーカイブ退避・復元。

### 12 種エフェクト + NAM / カスタム IR + AutoPitch
- **Dynamics & EQ**: Noise Gate / Pro Compressor（rAF 直結のリアルタイム GR メーター・自動ゲイン補正）/ 3-Band Parametric EQ（HPF / LPF 付き）
- **Amp & Cab IR**: 内蔵 8 機種アンプモデル + Neural Amp Modeler（`.nam` ローカル読込・AudioWorklet）+ 3 バンドトーンスタック + 実機スピーカー IR / カスタム `.wav` IR
- **Modulation**: Auto-Wah / Chorus / Flanger / Phaser / Tremolo（BPM 同期対応）
- **Space**: Delay（BPM 同期 / Ping-Pong）/ Reverb
- **AutoPitch**: Audio トラック向け音程補正・ピッチシフト（キー / スケール指定、Web Worker 処理）

### AI 支援制作（3 ツール）
- **Songstarter**: Cloudflare Workers AI（`@cf/meta/llama-3.3-70b-instruct-fp8-fast`）によるコード進行・ドラム・ベース・リード下地生成（未接続時・タイムアウト時はローカル音楽理論エンジンへ自動フォールバック）。
- **Splitter**: Web Worker 上で動作するクライアント側 HPSS ステム分離（外部 GPU 連携設定にも対応）。
- **Mastering**: 最終段 EQ・コンプレッサー・リミッター・目標ラウドネス調整。

### バンド管理・共同制作・クラウド同期
- **バンド管理ハブ（`/`）**: バンド作成・名前変更・削除、招待リンク発行・受諾（`/band-invite/:token`）、メンバー管理、バンド紐付けプロジェクトの一覧管理。
- **マイプロジェクト（`/projects`）**: 曲ごとの試聴再生、バンド／ローカルフィルタ、「開く方法を選択」モーダル（そのまま開く / 複製して Fork / クラウド同期切替）、プロジェクトアーカイブ入出力、クラウドストレージ使用量表示＆孤立アセット GC。
- **共同制作 & 公開**: プロジェクト招待（`/invite/:token`）、タイムスタンプコメント、楽観ロック（`version` 競合検知＆解決）、公開リンク・いいね・クラウド Fork。
- **マルチシャード音声ストレージ & ローカル退避**: Cloudflare D1（メタデータ `DB` + 音声チャンク用シャード `DB_AUDIO_1`〜最大 `DB_AUDIO_9`）と IndexedDB ローカル保存を併用。クラウド容量節約のためのローカル専用モード（`syncMode: 'local'`）と無音トリミングに対応。

## 技術スタック

| レイヤー | 採用技術 |
| --- | --- |
| フロントエンド | React 19, TypeScript 7, Vite 8, React Router 7, CSS Modules, Lucide Icons |
| 音声 / DSP | Web Audio API, AudioWorklet, `@happysoftware/nam-web`, `@breezystack/lamejs`, Web Workers, Web MIDI API |
| PWA / ローカル保存 | `vite-plugin-pwa` (Workbox `generateSW`), IndexedDB, `localStorage` |
| バックエンド | Cloudflare Workers (`worker/`), Cloudflare D1（マルチシャード）, Workers AI |
| 品質 / テスト | `tsc -b`（4 tsconfig）, `oxlint --deny-warnings`, Node.js Test Runner (`node --test`), Playwright E2E スモーク |

## ディレクトリ構成（抜粋）

```text
src/
  audio/            # Web Audio エンジン、録音、オフラインミックスダウン、インポート、Web MIDI
  cloud/            # Worker API クライアント・同期ロジック
  components/       # Studio UI (TimelineGrid / TrackHeaderRow / BottomDock / dock/fx/* / RightDrawer / modals)
  domain/           # 480 PPQ 時間基準・FX・オートメーション・コラボ・ストレージ計算の純粋ドメインロジック
  pages/            # HomePage (/), ProjectsPage (/projects), StudioPage (/studio/:id), InvitePage, BandInvitePage
  state/            # ProjectsProvider, AuthSyncProvider, StudioSessionProvider + hooks/*
  storage/          # IndexedDB (録音・カスタム FX アセット) & localStorage ストア
worker/
  index.ts          # 軽量ルーター・CSRF 検証・エラーハンドリング
  routes/           # auth.ts, projects.ts, assets.ts, ai.ts
  bands.ts          # バンド管理・招待 API
  collab.ts         # 共同編集・コメント・公開フィード API
  storage/          # D1 マルチシャード / R2 切替対応オブジェクトストレージ
migrations/         # メタデータ DB マイグレーション (0001〜0004)
migrations_shard/   # 音声チャンクシャード DB マイグレーション
tests/              # ドメイン・音声・クラウド・セキュリティ単体テスト & tests/e2e/smoke.mjs
```

## ローカル開発・テストコマンド

### セットアップ

```bash
npm install
npm run db:migrate:local
```

### 開発サーバー起動

```bash
# フロントエンド（Vite: /api を 127.0.0.1:8787 へプロキシ）
npm run dev

# Cloudflare Worker ローカルエミュレータ（別ターミナル）
npm run dev:worker
```

### 検証・テスト

```bash
# 全 4 tsconfig の型チェック (app / node / test / worker)
npm run typecheck

# Oxlint（警告ゼロ厳格モード）
npm run lint

# ドメイン・音声・クラウド・セキュリティ単体テスト
npm run test:domain

# 本番ビルド（dist/ + PWA Service Worker 生成）
npm run build

# 常設 Playwright スモーク E2E（PC 1440x900 & Mobile 390x844、先に npm run build が必要）
npm run test:e2e
```

> `npm run test:e2e` はプロジェクト内・グローバル・npm `_npx` キャッシュから Playwright と Chromium を自動探索します。環境に Playwright がない場合は `npx -p playwright node tests/e2e/smoke.mjs`（必要に応じて `npx playwright install chromium`）で実行できます。

## D1 マイグレーション & マルチシャード増設

### 初回・通常マイグレーション

```bash
# ローカル D1
npm run db:migrate:local
npx wrangler d1 execute studiofork-audio-1 --local --file=migrations_shard/0001_shard_chunks.sql

# 本番（リモート）D1
npm run db:migrate:remote
npx wrangler d1 execute studiofork-audio-1 --remote --file=migrations_shard/0001_shard_chunks.sql
```

### 音声シャードの無停止増設（`DB_AUDIO_2` 〜 `DB_AUDIO_9`）

`wrangler.jsonc` のテンプレートに従い、最大 10 DB まで無停止で拡張できます。

1. シャード DB を作成:
   ```bash
   npx wrangler d1 create studiofork-audio-2
   ```
2. シャード用スキーマを適用:
   ```bash
   npx wrangler d1 execute studiofork-audio-2 --remote --file=migrations_shard/0001_shard_chunks.sql
   ```
3. `wrangler.jsonc` の該当 `DB_AUDIO_N` ブロックのコメントを解除して `database_id` を設定し、`npm run deploy` を実行。

> 将来 R2 へ移行する場合は `wrangler.jsonc` の `r2_buckets`（`AUDIO_BUCKET`）を有効化してデプロイすることで切り替え可能です。

## 本番デプロイ

```bash
npm run deploy
```

`npm run build`（`tsc -b && vite build`）後に `wrangler deploy` で静的アセット（`dist/` + `public/_headers` の厳格 CSP・セキュリティヘッダ）と API Worker を一括デプロイします。
