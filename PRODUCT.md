# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

バンドおよび共同制作チーム。楽曲プロジェクトを非破壊に Fork して各自のパート（Audio / MIDI / Drum）を重ねる非同期コラボレーションを行う。PC（デスクトップ）でのマルチトラック編集と、モバイルでのアイデア出し・確認・軽量操作を横断して利用する。

## Product Purpose

ブラウザ完結の PWA 型 DAW として、バンドや共同制作チームが元曲を壊さずに楽曲を Fork し、パート追加や AI 支援制作（下地生成・ステム分離・マスタリング）を組み合わせながら非同期に楽曲を共作・仕上げできる環境を提供する。

## Positioning

以下の 2 つの仕組みを単一のブラウザ DAW ワークフローに統合する点が核となる。

1. **非破壊 Fork と系譜管理**: 元プロジェクトを変更せず、不変 `assetId` 参照を共有しながら新しいプロジェクト・トラック・クリップ ID を発行して複製し、`forkedFromId` / `forkedFromTitle` / `forkedAt` の系譜を保持したままリミックスやパート追加を派生させられる。
2. **AI 支援制作の DAW 内統合**: Songstarter（楽曲下地生成）・Splitter（ステム分離）・Mastering（最終音圧調整）を外部ツールへ分断せず、DAW 内の制作・書き出しフローと直接つなぐ。

## Operating Context

- 3 ルート構成：`/`（ホーム / デモ楽曲フィード・Fork 起点）、`/projects`（マイプロジェクト一覧・新規作成・安全な Demo Reset）、`/studio/:projectId`（5 ゾーン構成の DAW Studio）。
- オフライン起動可能な PWA として、デスクトップ（1440×900 想定）とモバイル（390×844 想定）を単一ブレイクポイント（`< 768px`）の単一 DOM レスポンシブ構成で運用する。
- 現在は Milestone 0（UI 骨格・ドメイン不変条件・ローカル保存・無音プレビュー）の段階であり、M1（実音声エンジン）〜 M5（クラウド同期・AI 推論・オンライン共同編集）へ段階的に差し替えるロードマップを取る。

## Capabilities and Constraints

- **データ不変条件**: 480 PPQ 整数 `ticks` 時間基準（4/4 拍子固定・最大 128 小節）、`Project -> Track[] -> Clip[]` と不変 `assetId` の分離、高頻度再生クロックの React Context 外隔離、`schemaVersion` 付き `localStorage` 永続化と破損データ隔離・安全フォールバック。
- **誠実な状態表示**: 音声エンジン未接続時は「無音プレビュー（M0 / 音声エンジン未接続）」を常設表示し、ローカル永続化中は「ローカル保存」と明記する。未実装の AI 推論やファイル書き出しで完了や進捗を装う擬似 UI は作らない。
- **言語**: UI の主言語は日本語（`ja`）。
- **未確定事項（Open Decisions）**: 公開提供形態（一般公開 SaaS か限定利用か）、料金・ライセンス体系、認証方式、M1 以降のバックエンド／AI 推論プロバイダの最終仕様は未確定。

## Brand Commitments

- **プロダクト名**: StudioFork
- **言語・ボイス**: 日本語（`ja`）を主軸とし、技術的な制約や保存状態を誤解なく誠実に伝える実直な表現を維持する。
- **既存アイコン資産**: `public/favicon.svg`, `public/pwa-192x192.png`, `public/pwa-512x512.png`, `public/pwa-maskable-512x512.png`, `public/apple-touch-icon.png`

## Evidence on Hand

- 設計仕様書：`docs/designs/milestone0_base_ui.md`（M0 承認済み設計書）
- 初期デモ楽曲 3 件（`src/domain/seedProjects.ts`：`demo-midnight-groove`, `demo-analog-horizon`, `demo-tokyo-sketch`）およびモックループ素材 7 件（Drums / Bass / Synth / Guitar）
- **不在の証拠（捏造禁止）**: 実ユーザーの声・導入事例・ベンチマーク数値・実音声サンプル・公開ドメイン・料金表は現時点で存在しないため、将来の画面やコピーで創作しないこと。

## Product Principles

1. **非破壊の派生を前提にする**: Fork やパート追加が元データや共有アセットを壊さない構造を最優先に守る。
2. **技術的状態を誠実に伝える**: 無音プレビュー・ローカル保存・未接続の AI や書き出し機能を偽装せず、ユーザーの誤認とデータ喪失を防ぐ。
3. **PC とモバイルで作業文脈を切らさない**: 単一 DOM と排他シート設計により、画面幅が変わっても同じプロジェクトを迷わず操作できるようにする。
4. **演奏・再生の軽快さを最優先に保つ**: 高頻度クロックを UI 状態や永続化から分離し、フレームドロップや入力遅延を起こさない。
5. **段階的拡張に耐える最小の境界**: 将来機能の仮実装を膨らませず、差し替えコストの高い時間基準・アセット参照・永続化境界だけを堅牢に保つ。

## Accessibility & Inclusion

- モバイルの主要操作ボタンで `44×44px` 以上のタップ領域を確保し、アプリシェル全体の意図しない横スクロール（`scrollWidth > innerWidth`）を防ぐ。
- ブロッキング操作は標準 HTML `<dialog>`（`showModal()`・`Escape` 閉じ・背景 `inert`）を使用し、ドック／ドロワーは `role="tablist"` / `tab` / `tabpanel`、トグル系は `aria-pressed`、全アイコンボタンに `aria-label` を付与する。
- テキスト入力欄およびモーダル表示中はグローバル `Space` 再生ショートカットを抑止し、非モーダルシート開閉時のフォーカス管理を維持する。
