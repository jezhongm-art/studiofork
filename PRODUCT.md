# Product

<!-- impeccable:product-schema 1 -->

## Platform

web（PWA 対応・Cloudflare Workers + D1 ホスティング）

## Users

バンドおよび共同制作チーム。楽曲プロジェクトをバンド単位またはプロジェクト単位で共有し、元曲を壊さずに非破壊 Fork で各自のパート（Audio / MIDI / Drum）を重ねる非同期コラボレーションを行う。PC（デスクトップ）でのマルチトラック編集と、モバイルでのアイデア出し・試聴・軽量編集を横断して利用する。

## Product Purpose

ブラウザ完結の PWA 型 DAW として、バンドや共同制作チームが元曲を壊さずに楽曲を Fork し、録音・エフェクト処理・AI 支援制作（下地生成・ステム分離・マスタリング）・バンド共有を単一のワークフローで完結できる環境を提供する。

## Positioning

以下の 3 つの仕組みを単一のブラウザ DAW ワークフローに統合する点が核となる。

1. **非破壊 Fork と系譜管理**: 元プロジェクトを変更せず、不変 `assetId` 参照を共有しながら新しいプロジェクト・トラック・クリップ ID を発行して複製し、`forkedFromId` / `forkedFromTitle` / `forkedAt` の系譜を保持したままリミックスやパート追加を派生させられる。
2. **バンド単位の非同期共同制作**: バンド管理ハブ（`/`）と招待リンク（`/band-invite/:token`・`/invite/:token`）により、メンバー間でのプロジェクト共有・タイムスタンプコメント・バージョン競合検知と解決を行う。
3. **本格 DSP と AI 支援の DAW 内統合**: 12 種エフェクト + NAM / カスタム IR + AutoPitch に加え、Songstarter（Workers AI / ローカル音楽理論フォールバック）・Splitter（クライアント HPSS ステム分離）・Mastering を外部ツールへ分断せず制作・書き出しフローと直接つなぐ。

## Operating Context

- **5 ルート構成**:
  - `/`（バンド管理ハブ：バンド作成・招待・メンバー管理・バンド別プロジェクト管理・アカウント認証）
  - `/projects`（マイプロジェクト一覧・試聴再生・バンド/ローカルフィルタ・開く方法選択モーダル・新規作成・アーカイブ入出力・ストレージ管理）
  - `/studio/:projectId`（5 ゾーン構成の DAW Studio：TransportBar / TimelineGrid / BottomDock / RightDrawer / モバイル排他シート）
  - `/invite/:token`（プロジェクト共同編集招待ページ）
  - `/band-invite/:token`（バンド招待受諾ページ）
- **レスポンシブ PWA**: デスクトップ（1440×900 想定）とモバイル（390×844 想定）を単一ブレイクポイント（`< 768px`）の単一 DOM 構成で運用し、`vite-plugin-pwa`（Workbox `generateSW` + オンデマンドキャッシュ）によりオフライン起動とローカル制作に対応する。
- **クラウド & バックエンド構成**: Cloudflare Workers（`worker/index.ts` + `worker/routes/{auth,projects,assets,ai}.ts` + `bands.ts` / `collab.ts`）＋ Cloudflare D1 マルチシャード（メタデータ `DB` + 音声チャンクシャード `DB_AUDIO_1`〜最大 `DB_AUDIO_9`、将来 R2 切替対応）＋ Workers AI。

## Capabilities and Constraints

- **データ不変条件**: 480 PPQ 整数 `ticks` 時間基準（最大 128 小節）、`Project -> Track[] -> Clip[]` と不変 `assetId` の分離、高頻度再生クロック・GR メーター・プレイヘッド更新の React Context 外隔離（60fps DOM ref 直接更新）、`schemaVersion` 付き `localStorage` + IndexedDB 永続化と Write-ahead 補償削除。
- **認証・セキュリティ・CSP**: PBKDF2 パスワードハッシュ + HttpOnly セッション Cookie + CSRF 検証 + D1 ベースレートリミット + `project_audio_assets` によるアセットアクセス権検証 + 音声バイナリ配信の MIME ホワイトリスト＆サンドボックスヘッダ + `public/_headers` の厳格 CSP（`default-src 'self'`, `script-src 'self' 'wasm-unsafe-eval'`, `object-src 'none'`, `frame-ancestors 'none'`）。
- **誠実な状態表示**: ローカル専用モード（`syncMode: 'local'`）、クラウド同期状態、Workers AI 未接続時のローカル理論フォールバック、AutoPitch の 90 秒超過警告、NAM / カスタム IR の欠損時フォールバックなどを誤魔化さず明示する。
- **品質検証体制**: `tsc -b`（app / node / test / worker の 4 tsconfig）、`oxlint --deny-warnings`、`node --test` 単体テスト群（180+ ケース）、および `tests/e2e/smoke.mjs`（Playwright による PC / モバイル主要導線・CSP・コンソールエラー・横はみ出し 0px・Export モーダル収まり自動検証）。
- **言語**: UI の主言語は日本語（`ja`）。
- **未確定事項（Open Decisions）**: 一般公開 SaaS としての提供範囲・料金／課金体系、および外部 GPU ステム分離プロバイダの本番採用有無は未確定。

## Brand Commitments

- **プロダクト名**: StudioFork
- **言語・ボイス**: 日本語（`ja`）を主軸とし、技術的な制約・同期状態・フォールバック挙動を誤解なく誠実に伝える実直な表現を維持する。
- **既存アイコン資産**: `public/favicon.svg`, `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/pwa-maskable-512x512.png`, `public/apple-touch-icon.png`

## Evidence on Hand

- 設計仕様書群：`docs/designs/` 配下のマイルストーン設計書
- 初期デモ楽曲 3 件（`src/domain/seedProjects.ts`：`demo-midnight-groove`, `demo-analog-horizon`, `demo-tokyo-sketch`）および内蔵ループ素材・内蔵シンセ／ドラム音源
- **不在の証拠（捏造禁止）**: 実ユーザーの声・導入事例・外部公開ベンチマーク数値・公開カスタムドメイン・料金表は現時点で存在しないため、画面やコピーで創作しないこと。

## Product Principles

1. **非破壊の派生を前提にする**: Fork やパート追加が元データや共有アセットを壊さない構造を最優先に守る。
2. **技術的状態を誠実に伝える**: 同期状態・ローカル保存・AI や NAM/IR のフォールバックを偽装せず、ユーザーの誤認とデータ喪失を防ぐ。
3. **PC とモバイルで作業文脈を切らさない**: 単一 DOM と排他シート設計により、画面幅が変わっても同じプロジェクトを迷わず操作できるようにする。
4. **演奏・再生の軽快さを最優先に保つ**: 高頻度クロックやメーター更新を React 再レンダリングや永続化から分離し、フレームドロップや入力遅延を起こさない。
5. **最小限の堅牢な境界を保つ**: 時間基準・アセット参照・権限境界・マルチシャード永続化を明確に保ち、過剰な抽象化を避ける。

## Accessibility & Inclusion

- モバイルの主要操作ボタンで `44×44px` 以上のタップ領域を確保し、アプリシェル全体の意図しない横スクロール（`scrollWidth > innerWidth`）を 0px に保つ。
- ブロッキング操作は標準 HTML `<dialog>`（`showModal()`・`Escape` 閉じ・固定フッター収まり）を使用し、ドック／ドロワー／FX カテゴリは `role="tablist"` / `tab` / `tabpanel`、トグル系は `aria-pressed`、全アイコンボタンに `aria-label` を付与する。
- テキスト入力欄およびモーダル表示中はグローバル `Space` 再生ショートカットを抑止し、非モーダルシート開閉時のフォーカス管理を維持する。
