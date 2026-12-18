# StudioFork Milestone 0: ベース画面シェル・DAW Studio UI骨格・PWA基盤

*   **Author:** Pq
*   **Status:** Approved
*   **Date:** 2026-12-18

--------------------------------------------------------------------------------

## Overview

StudioFork は、クラウド音楽制作（DAW）・AI 支援制作・オフライン対応同期・オンライン共同制作 / Fork・ソーシャル共有の 5 領域を段階的に構築する Web アプリケーション（PWA）である。

本設計書は、その最初のマイルストーンである **Milestone 0（M0）** を対象とする。現行リポジトリは Vite 8（`vite@8.4`）・React 19・TypeScript 7・React Router 7・`lucide-react`・`vite-plugin-pwa@2.0`・`oxlint` が導入済みの初期テンプレート状態であり、ルート `tsconfig.json` は `"files": []` の Project References 構成、ドメインコードおよびテストは未作成である。M0 では実音声処理（Web Audio API / AudioWorklet）およびクラウドバックエンド（Cloudflare Workers / D1 / R2 / AI API）を除外し、既存スタック＋CSS Modules のみで以下 4 点を構築する。

1. **3 ルートのアプリシェルとレスポンシブナビゲーション**: `/`（ホーム / フィード）、`/projects`（マイプロジェクト）、`/studio/:projectId`（DAW Studio）をデスクトップ（1440×900）とモバイル（390×844）の両方で成立させる。
2. **DAW Studio の 5 ゾーン骨格と共通モーダル 2 種**: トランスポートバー・トラックヘッダ・マルチトラックタイムライン・下部開閉ドック（5 タブ）・右ドロワー（2 タブ）およびモーダル 2 種（新規トラック＆AI 起動 / 書き出し＆共有）を、ドメイン状態連動の **Tier 1** と最小視覚フィードバックのみの **Tier 2** に厳格分離して実装する。
3. **M1–M5 の差し替え境界となる最小 TypeScript 型定義とデータ不変条件**: 480 PPQ（1 拍＝四分音符あたり 480 分割）の整数 `ticks` 時間基準、`Project -> Track[] -> Clip[]` と不変 `assetId` の分離、React Context 外へ隔離したトランスポート契約、薄い永続化境界を固定する。
4. **オフライン起動可能な PWA 基盤と検証ゲート**: App Shell プリキャッシュ、インストール要件を満たす PNG アイコン整備、`localStorage` 永続化と破損復旧、および `npx tsc -b`・`oxlint`・`npm run build`・`node --test`・`vite preview` 上のブラウザ検証を通す。

## The Problem

クラウド DAW を最初から Web Audio DSP・Cloudflare 同期・AI 推論・リアルタイム共同編集と同時並行で開発すると、画面情報設計とプロジェクトのデータ契約が固まらないまま依存関係が増え、後続工程で大幅な設計変更が必要になる。

逆に、静的な画面モックだけを作成すると、以下の構造的な欠陥が Milestone 1 以降の実装を阻害する。

1. **高頻度クロックと UI 状態の衝突**: `requestAnimationFrame` 周期で動く再生ヘッドを通常の React Context や `localStorage` 保存と直結すると、毎フレームの Studio 全体再レンダリングと同期 JSON シリアライズにより、モバイル（390×844）でフレームドロップと入力遅延が発生する。
2. **デスクトップ DAW とモバイル幅の不整合**: 多ペインを幅 390px にそのまま詰め込むと本体横スクロールやタップ不能領域が生じ、PC とモバイルで別々の JSX ツリーを書くと UI 変更のたびに 2 箇所を修正する必要がある。
3. **捨てコード化とデータモデルの不整合**: 音声や AI が未接続の段階で仮の業務ロジックを深く作り込むと将来の実 API 導入時に破棄される一方、時間単位（秒 vs 拍/tick）やクリップと音声バイナリの境界を曖昧にしたまま組むと、録音・BPM 変更・Fork 実装時にタイムライン全体の書き直しが必要になる。
4. **無音状態・ローカル保存の誤認**: 音が出ない初期版で再生や試聴カードを見せたり、`localStorage` のみなのに `Synced` と表示したりすると、ユーザーに故障やクラウド保存済みという誤解を与える。

これらを解決するため、M0 ではルートを 3 画面に限定し、Studio 内パネルを Tier 1 / Tier 2 の 2 層深度に分けたうえで、後から変更コストが高い時間基準・アセット参照分離・クロック隔離・永続化境界・PWA オフライン起動だけを先に確定させる。

## Goals

*   **3 ルート構成と両画面幅のレイアウト成立**: `/`・`/projects`・`/studio/:projectId` の全 3 ルートを PC（1440×900）およびモバイル（390×844）で遷移でき、アプリシェル全体の意図しない横スクロール（`scrollWidth > innerWidth`）を発生させない。
*   **Tier 1（ドメイン状態・永続化連動）の動作保証**:
    *   Studio の再生 / 停止（クリックおよび入力欄外での `Space` キー）・先頭戻し・BPM 変更に、`requestAnimationFrame` 周期で DOM `ref` 更新される再生ヘッドと `1.1.1` 小節表示が追従し、再生ヘッド移動に伴う Studio Context 購読コンポーネントの再レンダリングを 0 回とする。
    *   トラック追加、加算式 Solo 優先の Mute / Solo、Arm + Rec による無音モックオーディオクリップ生成、ループ素材ドロワーからのクリップ追加、ステップシーケンサーの ON/OFF、Mixer との状態連動がすべて即時反映される。
    *   ホーム（`/`）の Fork ボタンで UUID 再採番・`assetId` 共有維持の複製プロジェクトを作成し、そのまま `/studio/:projectId` へ遷移できる。
    *   `/projects` で一覧表示・新規作成・初期デモ ID のみ復元する Demo Reset（ユーザー作成 / Fork 済みプロジェクトは保持）が行える。
*   **Tier 2（共通フレーム＋最小視覚フィードバック）の過剰実装抑止**: 鍵盤・16 パッド（押下ハイライトのみ）、FX・AutoPitch（音程補正: トラック紐づきの ON/OFF・簡易トグルのみ）、AI Tools（Songstarter / Splitter [ステム分離] / Mastering [最終音圧調整] の入力 UI と M4 連携予定プレビューのみ）、Export & Share（設定選択 UI と M3 実エンコード予定プレビューのみ）に留め、仮の業務ロジックを書かない。
*   **誤認防止の明示 UI**: トランスポートバー内の非モーダルバッジとして「無音プレビュー（M0 / 音声エンジン未接続）」を常設表示し、同期ステータス表記は「ローカル保存」に統一する。
*   **PWA オフライン起動とデータ安全性**: `192×192` / `512×512` PNG アイコンを含むインストール要件を満たし、ネットワーク遮断状態でも `/`・`/projects`・`/studio/:projectId` の起動・再読込・編集保持（`schemaVersion` 付き `localStorage`・破損時安全フォールバック・不正 `:projectId` Not Found 画面・Error Boundary）が動作する。
*   **検証ゲートの通過**: `npx tsc -b`・`oxlint`・`npm run build`・追加依存ゼロの `node --test`（`timebase` / `fork` / `storage` / `isTrackAudible` の 1 ファイル検証）・`vite preview` 上での 1440×900 / 390×844 ブラウザ検証をすべて通過する。

## Non-Goals

*   `/explore/loops` の独立ルート作成（M0 ではループ素材を Studio 右ドロワー内へ集約する）。
*   Web Audio API / AudioWorklet による実発音、マイク権限要求（`getUserMedia`）、DSP 処理（EQ / コンプ / アンプ / AutoPitch）、実ファイル書き出しエンコード（WAV / MP3 / MIDI）。
*   Cloudflare Workers / D1 / R2 バックエンド実装、ユーザー認証、実クラウド同期、IndexedDB / OPFS バイナリ格納・独立 `AssetStore` 管理層。
*   実 AI API 連携（Songstarter / Splitter / Mastering 推論）および WebSocket リアルタイム共同編集（CRDT）。
*   拍子変更 UI（M0 は `4/4` 固定表示のみ）および可変 BPM テンポマップ（M0 はプロジェクト単一 BPM 固定、`timebase.ts` 内部に隔離）。
*   Tailwind CSS・Zustand・Vitest 等の新規ランタイム / テストフレームワーク依存の追加。

## Open Questions

*   **Question 1（PWA 実ビルド・オフライン再読込ゲート）**: 現行環境の `vite@8.4` + `vite-plugin-pwa@2.0` 実ビルドおよび `vite preview` 上でのオフライン深層リンク再読込挙動（非互換時の静的 `manifest.webmanifest` + 最小カスタム `sw.js` 切替有無）は、Phase A 着手直後のスパイク検証で実測確定する。
*   **Question 2（Node ネイティブ TS テスト実行確認）**: 現行 Node 24 環境での `node --test tests/domain.test.ts`（相対 `.ts` 拡張子＋type stripping）の動作を Phase A 冒頭で実測確定する。

## Critical User Journeys (CUJs)

### CUJ 1: ホーム画面からデモ楽曲を Fork して Studio で編集を始める

*   **Given**: ユーザーが初回または既存ローカルデータありの状態で `/`（ホーム / フィード）を開いている。初期デモ楽曲カードが表示されている。
*   **When**: ユーザーがデモ楽曲カードの「Fork」ボタンを押す。
*   **Then**: 元プロジェクトを変更せずに新しいプロジェクト ID・トラック ID・クリップ ID が発行され、`assetId` 参照と `forkedFromId` / `forkedFromTitle` / `forkedAt` メタデータを保持した複製プロジェクトが `localStorage` へ保存される。アプリは即座に `/studio/<newProjectId>` へ遷移し、複製されたトラックとクリップがタイムライン上に表示され、`/projects` の一覧にも追加されている。

### CUJ 2: デスクトップ（1440×900）の Studio でタイムライン編集・録音モック・再生を行う

*   **Given**: ユーザーが PC ブラウザ（1440×900）で `/studio/:projectId` を開いており、ヘッダに「無音プレビュー（M0 / 音声エンジン未接続）」が表示されている。
*   **When**: ユーザーが (1) 新規トラックを追加し、右ドロワーの「Loops」からループ素材をタイムラインへ挿入する、(2) 下部ドックで「Sequencer」のステップを ON/OFF し、「Mixer」とトラックヘッダで Mute / Solo を切り替える、(3) トラックの `R (Arm)` をオンにして Rec → 停止する（または Arm 0 個で Rec を押す）、(4) `Space` キーまたは再生ボタンで再生し、再生中に BPM を変更・停止・先頭戻しする。
*   **Then**:
    *   すべての編集操作がドメイン状態へ即時反映され、Mixer とトラックヘッダの Mute / Solo・可聴状態（加算式 Solo 優先）が一致する。
    *   Arm ありの Rec → 停止で対象トラックに開始〜停止尺のモックオーディオクリップが 1 件追加され、Arm 0 個の Rec では録音開始せず案内メッセージが表示される。
    *   再生中は再生ヘッドと `1.1.1` 小節表示が進行し、BPM 変更時に再生位置がワープしない。テキスト入力欄・モーダル内では `Space` で再生が誤発火しない。
    *   ページ全体の横スクロールは発生せず、リロード後も全編集内容が復元される。

### CUJ 3: モバイル（390×844）で排他シートを使い分けてアイデア入力・確認を行う

*   **Given**: ユーザーがモバイル幅（390×844）で `/`・`/projects`・`/studio/:projectId` を操作している。
*   **When**: Studio で下部ドック 5 タブ（`Instrument` [鍵盤 / 16 パッド]・`Sequencer`・`FX・AutoPitch`・`AI Tools`・`Mixer`）や右ドロワー 2 タブ（`Loops`・`Collab・Fork`）、トラック詳細シート、モーダルを切り替えて操作する。
*   **Then**: 下部ドック・右ドロワー・トラック詳細シートは単一の排他オーバーレイとして表示され（同時展開しない）、モーダルはシートより上位で表示される。タイムライン内部のみ横スクロール可能であり、アプリシェル全体の `scrollWidth <= innerWidth` を維持し、主要操作ボタンは 44×44px 以上のタップ領域を確保する。

### CUJ 4: オフライン状態での PWA 起動・深層リンク再読込・安全なデモ復元

*   **Given**: ユーザーが `vite preview` で配信されたアプリを一度読み込み、Service Worker が有効化され、独自プロジェクトの作成または Fork を行っている。
*   **When**: ネットワークをオフラインに遮断した状態で `/studio/:projectId` や `/projects` を直接再読込し、その後 `/projects` から「Demo Reset」を確認ダイアログ経由で実行する。
*   **Then**: オフライン状態でも 404 にならず App Shell が起動し、編集済みプロジェクトが表示・操作できる。Demo Reset 実行後は初期デモプロジェクト ID のみが初期状態へ復元され、ユーザーが新規作成または Fork したプロジェクトは削除されず残る。

### CUJ 5: 不正なプロジェクト URL および保存データ破損からの復旧

*   **Given**: 存在しないプロジェクト ID の URL（例: `/studio/unknown-id`）へアクセスした状態、または `localStorage` に破損 JSON・未知の未来 `schemaVersion` が入っている状態。
*   **When**: アプリを起動または該当 URL を開く。
*   **Then**: 白画面クラッシュを起こさない。不正 `:projectId` では専用の Not Found 画面（`/projects` へ戻る・新規作成の導線）を表示する。JSON 破損時は構造化ログを出力して破損データを退避キーへ隔離し初期デモへ安全フォールバックする。未知の未来 `schemaVersion` 検知時は既存データを破壊上書きせず警告と安全な操作導線を提示する。

## Technical Plan (Architecture)

### 1. ルーティング設計とモバイル / PC ナビゲーション

M0 のルートは `react-router-dom@7` の `BrowserRouter` による **3 ルート限定** とする。ルート全体を最小の `ErrorBoundary` で包み、未知パスおよび存在しない `:projectId` で白画面を起こさない。

| Route | View | Primary Responsibility | Invalid / Empty Handling |
| :--- | :--- | :--- | :--- |
| `/` | `HomePage` | ストア内の `isSeedDemo === true` デモ楽曲カード一覧、**Fork** ボタン（複製して `/studio/:newId` へ遷移）、AI Songstarter クイック起動導線（Props 駆動の `NewTrackModal` を `ai` タブ初期選択でローカル開閉） | デモ未存在時は初期シード再生成 |
| `/projects` | `ProjectsPage` | ローカルプロジェクト一覧、「ローカル保存」バッジ表示、新規作成（既定: タイトル `無題プロジェクト`・BPM `120`・空の `audio` トラック 1 本・ループ `0..7680` で即 `/studio/:newId` 遷移）、Demo Reset（`<dialog>` 確認モーダル後に初期デモ ID のみ復元） | プロジェクト 0 件時は空状態 CTA（「新規作成」「初期デモを復元」） |
| `/studio/:projectId` | `StudioPage` | DAW Studio 5 ゾーン本体（常設の無音プレビュー表示・5 タブ下部ドック・2 タブ右ドロワー・2 共通モーダル）。`key={projectId}` 付き `StudioSessionProvider` でプロジェクトごとにセッションを隔離 | `:projectId` 不一致時は専用 Not Found 画面（`/projects` へ戻る・新規作成 CTA） |
| `*` | `NotFoundPage` | 未知 URL へのフォールバック | `/` または `/projects` への案内画面を表示 |

#### PC / モバイルのナビゲーション切替（単一ブレイクポイント `< 768px`）

*   **全ルート共通ラッパー（`AppShell`）**: `AppShell` を全 3 ルート共通レイアウト（`<Outlet />`）とし、PWA 更新トーストおよびストレージ警告バナー（`future-schema-readonly` / `quota`）を全画面で共通表示する。
*   **`/`・`/projects`（通常画面）**:
    *   **PC（`>= 768px`）**: 高さ 48px の固定トップバー（左: `StudioFork` ロゴ、中央: `ホーム` / `マイプロジェクト`、右: `Studio を開く`・PWA 更新 / オフライン状態バッジ）。
    *   **モバイル（`< 768px`）**: コンパクト上部ヘッダ（ロゴ＋状態バッジ）＋下部固定ナビバー（`ホーム` / `プロジェクト` / `新規作成`、`env(safe-area-inset-bottom)` 対応、各項目 44×44px 以上）。
*   **`/studio/:projectId`（作業画面）**:
    *   作業領域最大化のため `AppShell` 内のグローバルナビのみ非表示とし、Studio 上部のトランスポートバー左端に「`/projects` へ戻る」導線とプロジェクト名表示を統合する。

---

### 2. Studio 画面の 5 ゾーン構成とレスポンシブ投影

PC とモバイルで JSX ツリーを二重化しないため、下部ドック（5 タブ）と右ドロワー（2 タブ）はそれぞれ単一ホストコンポーネント内の静的タブ定義で管理し、CSS メディアクエリと `mobileOverlay` 状態によって配置先を切り替える（別ファイルの抽象レジストリ層は設けない）。

```text
Desktop (>= 768px, 1440x900)                     Mobile (< 768px, 390x844)
+--------------------------------------------+   +-----------------------------+
| Zone 1: Transport Bar (Silent M0 Badge)    |   | Zone 1: Transport (Compact) |
+---------+------------------------+---------+   +------+----------------------+
| Zone 2: | Zone 3: Timeline Grid  | Zone 5: |   | Z2:  | Zone 3: Timeline     |
| Track   | (Sticky Ruler + Lanes  | Right   |   | Comp | (Sticky Ruler/Hdr,   |
| Headers |  + rAF Playhead Ref)   | Drawer  |   | Hdr  |  touch-action pan)   |
| (Sticky |                        | (2 tabs)|   | M/S  |                      |
|  left)  |                        |         |   +------+----------------------+
+---------+------------------------+---------+   | Mobile Action Bar (44px+)   |
| Zone 4: Collapsible Bottom Dock (5 tabs)   |   | [Dock][Drawer][+Track][Exp] |
+--------------------------------------------+   +-----------------------------+
                                                 (Active sheet overlays above:
                                                  Modal > Exclusive Sheet > WS)
```

| Zone | Tier | Desktop (`1440×900`) | Mobile (`390×844`) | State / Behavior Contract |
| :--- | :--- | :--- | :--- | :--- |
| **Zone 1: トランスポートバー** | Tier 1 | 戻る・プロジェクト名・Play/Stop/Rewind/Rec・Loop・Metronome（UI ローカル状態）・BPM 数値入力（`40..240` クランプ）・`4/4` 固定表示・`1.1.1` / `mm:ss`・ズーム・無音プレビュー常設バッジ・書き出し起動 | 2 段コンパクト化（上段: 戻る・タイトル・無音バッジ・書き出し / 下段: Play/Stop/Rec/Rewind・BPM・`1.1.1`） | 離散状態は `useSyncExternalStore` で購読し、タイムコード（`1.1.1` / `mm:ss`）は `subscribeFrame` から前回文字列差分時のみ DOM `ref` の `textContent` を直接更新する。入力欄および `<dialog>` モーダル表示中はグローバル `Space` ショートカットを抑止。 |
| **Zone 2: トラックヘッダ** | Tier 1 | 単一 CSS Grid 内の `position: sticky; left: 0`（幅 220px）。色バー・種別アイコン・トラック名・M / S / R（Arm）・簡易ボリュームバー・`+ トラック` | 同 Grid 内の `position: sticky; left: 0`（幅 88px）。色バー・種別アイコン・M / S のみ表示。ヘッダタップでトラック詳細シートを開く | Track Header・Timeline 透明度・Mixer の可聴表示はすべて純粋関数 `isTrackAudible(track, tracks)` を共有。 |
| **Zone 3: マルチトラックタイムライン** | Tier 1 | 単一スクロールコンテナ（縦: 全トラック共有、横: タイムライン内限定）。上ルーラー `position: sticky; top: 0`。ルーラークリックでシーク（録音中は抑止） | 同一 DOM・同一 Grid。タイムライン内部のみ横スクロール許可（本体は `overflow-x: hidden` で横溢れゼロ）。`touch-action: pan-x pan-y` | `pxPerBeat` は `24..240`（既定 `64`）、スナップは `480 ticks`（1 拍）固定、タイムライン総長は `Math.min(MAX_PROJECT_TICKS, Math.max(16 * 1920, maxClipEndTick + 4 * 1920))`（上限 128 小節）。再生ヘッド線はタイムラインコンテンツ領域内 `x = 0`（`tick = 0`）を原点に `ref` の `transform: translate3d(x, 0, 0)` で直接更新し、停止中の `seek`/`stop`/`pxPerBeat` 変更時にも即時再計算する。 |
| **Zone 4: 下部開閉ドック（5 タブ）** | 混在 | タイムライン下部に開閉表示（高さ `260px` 固定）。タブ: `Instrument` (Tier 2) / `Sequencer` (Tier 1) / `FX・AutoPitch` (Tier 2) / `AI Tools` (Tier 2) / `Mixer` (Tier 1) | 排他スライドシートとして下から重ねて表示（高さ最大 `58dvh`、上部トランスポートを視認・操作可能に維持）。タブ構成は同一 | **Tier 1**: `Sequencer` は選択トラック先頭の `pattern` クリップを編集（未作成時は初期 4 行 `Kick/Snare/Hi-Hat/Clap`・`1920 ticks` の新規パターンクリップ作成 CTA）。`Mixer` は全トラックの Volume / Pan / M / S をドメイン状態と双方向連動。<br>**Tier 2**: `Instrument` は鍵盤・16 パッドの押下ハイライトのみ。`FX・AutoPitch`（音程補正）は選択トラックの ON/OFF トグルのみ。`AI Tools` は Songstarter / Splitter（ステム分離）/ Mastering（最終音圧調整）の入力 UI と「M4 で推論連携予定」プレビューのみ。 |
| **Zone 5: 右ドロワー（2 タブ）** | Tier 1 | タイムライン右側に開閉表示（幅 300px）。タブ: `Loops`（カテゴリ絞り込み＋クリップ追加）/ `Collab・Fork`（Fork 系譜表示・Fork 実行・M5 共同編集予定の静的案内） | 排他スライドシートとして表示（`dock` / `trackDetail` とは排他） | `Loops` の「追加」押下で選択中の `audio` トラック（未選択または非 `audio` トラック選択時は新規 `audio` トラック自動作成）の現在再生位置（`480 ticks` スナップ済）へ不変 `assetId` を持つ `audio` クリップを追加。 |

#### モバイル排他オーバーレイと CSS レイヤー規約

*   **単一状態機械**: `mobileOverlay: 'none' | 'dock' | 'drawer' | 'trackDetail'`。優先順位は `Native <dialog> Top Layer > Mobile Exclusive Sheet > Workspace`。シート切替時に旧シートを閉じ、ドック / ドロワー内のアクティブタブは `StudioUiState` に保持して作業文脈を失わない。リサイズで Desktop から Mobile（`< 768px`）へ遷移した際、ドックとドロワーが両方開いていた場合は `dock` のみを残して単一表示へ縮退する。
*   **ビューポートと `z-index` トークン（`src/styles/tokens.css`）**: ルート高さは `100dvh` とし、全 z-index をトークン管理する（`--z-clip: 1 < --z-playhead: 10 < --z-sticky-header: 20 < --z-sticky-ruler: 30 < --z-sticky-corner: 35 < --z-sheet: 40 < --z-toast: 60`）。モーダルは HTML 標準 `<dialog>` + `showModal()` の Top Layer を使うため `--z-modal` は不要とする。
*   **アクセシビリティ**: ドック・ドロワーのタブは `role="tablist"` / `role="tab"` / `role="tabpanel"`、トグル系（M / S / R / Loop / Metronome）は `aria-pressed`、全アイコンボタンに `aria-label` を付与する。ブロッキング操作（モーダル 2 種および Demo Reset 確認）は標準 `<dialog>` + `showModal()` で `Escape` 閉じ・背景 `inert` を提供する。非モーダル作業シート（モバイル `BottomDock` / `RightDrawer`）にはフォーカストラップを課さず、上部トランスポートバーを操作可能に保ちつつ `Escape` 閉じ・開時初期フォーカス移動・閉時フォーカス復帰を行う。

---

### 3. 共通モーダル設計（2 種）

モーダル 2 種はいずれも標準 HTML `<dialog>` + `showModal()` ベースの Props 駆動コンポーネントとして実装し、`StudioSessionProvider` へ直接結合させない。

| Modal | Tier | Entry Points | Contents & M0 Behavior |
| :--- | :--- | :--- | :--- |
| **`NewTrackModal`**<br>（新規トラック＆AI 起動シート） | Tier 1 + Tier 2 | Studio トラックヘッダ `+ トラック`、モバイル操作バー、`/` の AI Songstarter クイック起動（`HomePage` 側のローカル開閉状態でマウント） | **Tab 1（トラック追加 / Tier 1）**: トラック種別（`audio` / `midi` / `drum`）と名前を選択し、`onCreateTrack` コールバックを発行して即座に Studio へ反映（`/` 起動時は新規プロジェクト作成＋該当トラック付きで `/studio/:id` へ遷移）。<br>**Tab 2（AI Songstarter / Tier 2）**: ジャンル・ムード・テンポの入力 UI を提供し、実行時は「M4 で AI 楽曲生成 API と連携予定」のプレビューフィードバックを表示（実推論・進捗を装う擬似プログレスバーは作らない）。 |
| **`ExportShareModal`**<br>（書き出し＆AI マスタリング＆共有） | Tier 2 | Studio トランスポートバーの「書き出し / 共有」ボタン | フォーマット選択（`WAV` / `MP3` / `MIDI`）、AI マスタリング ON/OFF トグル、公開および Fork 許可トグルを表示。実行ボタン押下時は選択内容を要約した「M3 で実エンコード・共有リンク発行を予定」プレビューフィードバックを表示する。 |

---

### 4. 3 層状態トポロジと高頻度クロック分離

`requestAnimationFrame` 周期の再生ヘッド更新による Studio 全体再レンダリングと `localStorage` 同期書き込みを防ぐため、状態管理を以下 2 つの Provider スコープと 3 層の状態責務へ分離する。

*   **ルートスコープ `ProjectsProvider`**: 全 3 ルート共通の永続データ（`Record<string, Project>`）、`ProjectStorePort` ハイドレーション／300ms デバウンス＋`visibilitychange`/`pagehide` 保存、およびストレージ警告状態を保持する。
*   **Studio セッションスコープ `StudioSessionProvider`**: `/studio/:projectId` 内に `key={projectId}` 付きでマウントし、そのプロジェクト専用の `TransportPort`（rAF クロック）・`StudioUiState`・トランスポートおよび録音確定コマンド群を保持する。ルート離脱や別 `:projectId` への切替時にアンマウント／再マウントにより `transport.dispose()` と UI 状態リセットを自動保証する。

```mermaid
flowchart LR
  subgraph Domain["1. Domain State (ProjectsProvider: useReducer)"]
    PR["Record<string, Project>\n(Project -> Track[] -> Clip[])"]
    ACT["Command Actions\nADD_TRACK / TOGGLE_MUTE /\nADD_CLIP / TOGGLE_STEP / COMMIT_RECORDING"]
  end

  subgraph Clock["2. Transport Clock (StudioSessionProvider: External Store)"]
    RAF["rAF MockTransportClock\n(anchorPerfMs, anchorTick, bpm, loop)"]
    REF["Playhead & Timecode DOM refs\ntranslate3d / textContent"]
    SNAP["Discrete Snapshot\nuseSyncExternalStore (play/rec/bpm/loop)"]
  end

  subgraph UI["3. UI Shell State (StudioSessionProvider)"]
    UIS["selectedTrackId, pxPerBeat,\ndock/drawer tabs, mobileOverlay, modal"]
  end

  subgraph Persist["Persistence Boundary (ProjectStorePort)"]
    LS["localStorage\n(schemaVersion: 1, 300ms debounce + pagehide)"]
  end

  ACT --> PR
  PR -- "debounced doc save\n(never currentTick)" --> LS
  PR -- "bpm, loop sync" --> RAF
  UIS -- "pxPerBeat, track selection" --> REF
  UIS -- "play/stop/rec/seek commands" --> RAF
  RAF -- "rAF direct DOM" --> REF
  RAF -- "discrete state change" --> SNAP
  RAF -- "REC stop commit\n(startTick, durationTicks)" --> ACT
```

*   **ファイル分離規約（`.oxlintrc.json` 対応）**: `react/only-export-components` 警告を防ぐため、Context・Hook 定義（`src/state/projectsContext.ts`, `src/state/studioSessionContext.ts`）と Provider コンポーネント（`src/state/ProjectsProvider.tsx`, `src/state/StudioSessionProvider.tsx`）を別ファイルに分離する。
*   **`MockTransportClock` の時間計算規約（`src/domain/timebase.ts`）**:
    *   再生位置は `anchorTick + Math.floor(((nowMs - anchorPerfMs) / 1000) * (bpm / 60) * PPQ)` のアンカー方式で算出し、再生中の BPM 変更時は `rebaseAnchor(anchorTick, anchorPerfMs, nowMs, currentBpm): { anchorTick: Tick; anchorPerfMs: number }` で現在位置を再基準化してワープを防ぐ。
    *   タブ非アクティブ復帰によるスパイクを防ぐため、前フレーム時刻との差分 `rawDt = nowMs - lastFrameMs` が `100ms` を超えた場合は `anchorPerfMs += rawDt - 100` でアンカーを前進させてから計算する（上限 `100ms` クランプとアンカー方式を両立）。
    *   `wrapLoopTick(tick, loop)` は `!loop.enabled || loop.endTick <= loop.startTick || tick < loop.endTick` のときは `tick` を無変換で返し、`tick >= loop.endTick` の場合のみ `loop.startTick + ((tick - loop.startTick) % (loop.endTick - loop.startTick))` で剰余折り返しを行う。最大小節上限 `MAX_PROJECT_TICKS`（`128 * 1920`）到達時は自動停止する。
    *   `ticksToBarBeatTick(ticks): string` は `4/4` 固定・`1.1.1` 始まりとし、第 3 数値は 16 分音符細分 `1..4`（`Math.floor((ticks % 480) / 120) + 1`）を返す（例: `0 -> "1.1.1"`, `120 -> "1.1.2"`, `360 -> "1.1.4"`, `480 -> "1.2.1"`, `1920 -> "2.1.1"`）。
    *   純粋ドメインモジュールは Vite 固有グローバル（`import.meta.env`）を参照せず、非負整数クランプと `assertValidTick(tick)`（ランタイム非依存ガード）で `node --test` とブラウザ双方で同一挙動とする。
*   **トランスポート操作・Arm + Rec（無音 M0）の統一契約**:
    *   `TransportBar` のボタン操作・`StudioPage` のグローバル `Space` キー・セッションアンマウントはすべて `StudioSessionProvider` の単一コマンド群（`togglePlay` / `stop` / `rewind` / `toggleRecord` / `seek`）を経由する。
    *   操作セマンティクス: `Space` および Play/Pause は再生位置を保持して再生/一時停止、`Stop` は録音確定後に再生停止＋先頭（`0`）へ戻す、`Rewind` は再生位置を `0` へ戻す（録音中は停止確定後に `0` 戻し）。
    *   `getUserMedia` は呼ばない。`Rec` 押下時、現在プロジェクトに `armed === true` のトラックが 0 個なら録音を開始せず、`StudioUiState.notice` で「録音するトラックの R（Arm）をオンにしてください」を表示する。
    *   `armed === true` のトラックが 1 個以上ある場合、開始時の `recordStartTick = transport.getCurrentTick()` をセッション側に保持して録音開始＋再生進行させる。**録音中はループ折り返しとルーラーシークを抑止**し、単調増加する位置差分から尺を算出する。
    *   停止（Stop / Pause / Rec 解除 / 上限到達）時は必ず「`endTick = transport.getCurrentTick()` 取得 → `durationTicks = Math.max(MIN_CLIP_TICKS, endTick - recordStartTick)`（`MIN_CLIP_TICKS = 120`）で `armed === true` の各トラックへ `kind: 'audio'`・新規不変 `assetId` を持つモックオーディオクリップを 1 件ずつ `COMMIT_RECORDING` で追加 → `setRecording(false)` → `pause()` または `stop()`」の順で実行する。
*   **可聴判定（`src/domain/audible.ts`）**:
    *   `isTrackAudible(track, tracks)`: `tracks.some((t) => t.solo)` が真なら `track.solo` を返し（加算式 Solo 優先、`solo` は `muted` より優先）、偽なら `!track.muted` を返す。

---

### 5. 最小限の TypeScript 型定義（`src/types/studio.ts`）

`tsconfig.app.json` の `erasableSyntaxOnly: true`・`verbatimModuleSyntax: true` に準拠するため、`enum` を禁止し `as const` ユニオン型で定義する。未使用の将来フィールド（`Clip.offsetTicks`, `Project.syncStatus`, `StudioUiState.selectedClipId`, `TransportPort.metronomeEnabled`）は M0 型契約から除外する。

```ts
export const PPQ = 480 as const
export const MIN_CLIP_TICKS = 120 as const // 16th note at 480 PPQ
export const DEFAULT_SNAP_TICKS = 480 as const // 1 beat
export const MAX_PROJECT_BARS = 128 as const
export const MAX_PROJECT_TICKS = (MAX_PROJECT_BARS * 4 * PPQ) as number
export const STORAGE_SCHEMA_VERSION = 1 as const

/** 非負整数 tick（480 PPQ、0 始まり） */
export type Tick = number

export type TrackKind = 'audio' | 'midi' | 'drum'
export type ClipKind = 'audio' | 'midi' | 'pattern'

export interface TimeSignature {
  readonly numerator: 4
  readonly denominator: 4
}

export interface LoopRange {
  readonly enabled: boolean
  readonly startTick: Tick
  readonly endTick: Tick
}

export interface StepRow {
  readonly id: string
  readonly label: string // 'Kick' | 'Snare' | 'Hi-Hat' | 'Clap'
  readonly steps: readonly boolean[] // M0: 16 steps (1 bar)
}

export interface StepPattern {
  readonly stepsPerBar: 16
  readonly rows: readonly StepRow[]
}

/**
 * タイムライン上のクリップ。audio は外部バイナリ参照キー assetId を持ち（変更時は新 ID 発行）、
 * インライン JSON 完結の pattern / midi は assetId: null 固定とする。
 */
export interface Clip {
  readonly id: string
  readonly kind: ClipKind
  readonly name: string
  readonly startTick: Tick
  readonly durationTicks: Tick
  readonly assetId: string | null
  readonly pattern?: StepPattern // kind === 'pattern' 時のみ使用
}

/** Tier 2 FX / AutoPitch 用の最小トグル状態（詳細 DSP パラメータ群は M2+ へ送る） */
export interface TrackFxSummary {
  readonly fxEnabled: boolean
  readonly autoPitchEnabled: boolean
}

export interface Track {
  readonly id: string
  readonly name: string
  readonly kind: TrackKind
  readonly color: string
  readonly volume: number // 0.0 .. 1.0
  readonly pan: number // -1.0 .. 1.0
  readonly muted: boolean
  readonly solo: boolean
  readonly armed: boolean
  readonly fx: TrackFxSummary
  readonly clips: readonly Clip[]
}

export interface Project {
  readonly id: string
  readonly title: string
  readonly bpm: number // 40 .. 240
  readonly timeSignature: TimeSignature
  readonly loop: LoopRange
  readonly tracks: readonly Track[]
  readonly isSeedDemo: boolean
  readonly forkedFromId: string | null
  readonly forkedFromTitle: string | null
  readonly forkedAt: number | null
  readonly createdAt: number
  readonly updatedAt: number
}

export interface StorageEnvelopeV1 {
  readonly schemaVersion: typeof STORAGE_SCHEMA_VERSION
  readonly updatedAt: number
  readonly projects: Record<string, Project>
}

/** useSyncExternalStore 用のキャッシュ済み離散スナップショット（currentTick を含めない） */
export interface TransportSnapshot {
  readonly isPlaying: boolean
  readonly isRecording: boolean
  readonly bpm: number
  readonly loop: LoopRange
}

export interface TransportPort {
  getSnapshot(): TransportSnapshot
  getCurrentTick(): Tick
  subscribe(listener: () => void): () => void
  subscribeFrame(listener: (tick: Tick) => void): () => void
  play(): void
  pause(): void
  stop(): void
  seek(tick: Tick): void
  setBpm(bpm: number): void
  setLoop(loop: LoopRange): void
  setRecording(active: boolean): void
  dispose(): void
}

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export interface ProjectStoreLoadResult {
  readonly projects: Record<string, Project>
  readonly status: 'ok' | 'seeded' | 'recovered-corrupt' | 'future-schema-readonly'
  readonly message?: string
}

export interface ProjectStorePort {
  load(): Promise<ProjectStoreLoadResult>
  save(projects: Record<string, Project>): Promise<{ readonly ok: boolean; readonly errorCode?: 'quota' | 'security' | 'readonly' | 'unknown' }>
}

export type DockTab = 'instrument' | 'sequencer' | 'fx' | 'ai' | 'mixer'
export type DrawerTab = 'loops' | 'collab'
export type MobileOverlay = 'none' | 'dock' | 'drawer' | 'trackDetail'
export type ActiveModal = 'none' | 'newTrack' | 'exportShare'

export interface StudioUiState {
  readonly selectedTrackId: string | null
  readonly pxPerBeat: number
  readonly dockOpen: boolean
  readonly activeDockTab: DockTab
  readonly drawerOpen: boolean
  readonly activeDrawerTab: DrawerTab
  readonly mobileOverlay: MobileOverlay
  readonly activeModal: ActiveModal
  readonly notice: string | null
}
```

#### Reducer State / Action 契約（`src/domain/projectReducer.ts`）

純粋 reducer の決定性を保ちつつ `CREATE_PROJECT` / `FORK_PROJECT` 後の即時 `/studio/:newId` 遷移を可能にするため、**UUID・タイムスタンプ・生成済みエンティティは dispatch 前に呼び出し側（`useProjects()` アクションヘルパ）で生成してペイロードで渡す**契約とする。

*   `ProjectsState`: `{ readonly projects: Record<string, Project>; readonly loadStatus: ProjectStoreLoadResult['status']; readonly hydrated: boolean }`
*   `ProjectAction`（主なペイロード契約）:
    *   `HYDRATE_PROJECTS` (`{ projects, loadStatus }`)
    *   `UPSERT_PROJECT` (`{ project }` — 新規作成・Fork 複製を統一)
    *   `RESET_SEED_DEMOS` (`{ seedProjects }` — 初期デモ ID のみ上書き復元し `isSeedDemo === false` は保持)
    *   `ADD_TRACK` (`{ projectId, track, now }`)
    *   `TOGGLE_MUTE` / `TOGGLE_SOLO` / `TOGGLE_ARM` (`{ projectId, trackId, now }`)
    *   `SET_TRACK_VOLUME` (`{ projectId, trackId, volume, now }`) / `SET_TRACK_PAN` (`{ projectId, trackId, pan, now }`)
    *   `TOGGLE_TRACK_FX` (`{ projectId, trackId, key: 'fxEnabled' | 'autoPitchEnabled', now }`)
    *   `SET_BPM` (`{ projectId, bpm, now }` — `40..240` クランプ) / `SET_LOOP` (`{ projectId, loop, now }`)
    *   `ADD_CLIP` (`{ projectId, trackId, clip, newTrackIfMissing?: Track, now }`)
    *   `CREATE_PATTERN_CLIP` (`{ projectId, trackId, clip, now }`)
    *   `TOGGLE_STEP` (`{ projectId, trackId, clipId, rowId, stepIndex, now }` — インライン `pattern` のみ更新し `assetId: null` を維持)
    *   `COMMIT_RECORDING` (`{ projectId, entries: readonly { trackId: string; clip: Clip }[], now }`)

---

### 6. 永続化・UUID・PWA 基盤・型設定

*   **永続化（`src/storage/projectStore.ts`）**:
    *   `createLocalProjectStore(storage?: StorageLike)` として `Storage` を DI 可能にし、省略時は `globalThis.localStorage` を参照する（Node `node --test` 環境ではインメモリモックを注入）。
    *   キーは `studiofork:v1:store`、破損退避キーは `studiofork:v1:corrupt_backup` とする。
    *   起動時 `load()` は JSON パースとフィールド検証（`schemaVersion`、`projects` レコード、`tracks` 配列、`bpm` の有限値確認と `40..240` クランプ）を行い、破損時は独立 `try/catch` で保護した退避キー書込＋`console.warn('[storage]', { code: 'corrupt', ... })` 出力のうえ初期デモを投入する。
    *   `schemaVersion > 1` を検知した場合はアダプタ内部に読み取り専用ラッチを立て、`save()` を即 `{ ok: false, errorCode: 'readonly' }` で拒否し、`ProjectsProvider` も 300ms デバウンス保存・`visibilitychange`/`pagehide` フラッシュ・Demo Reset をすべてスキップする（警告バナーには読み取り専用状態と再読込導線のみ表示）。
    *   `save()` は `await` 前に同期的に `storage.setItem(...)` を実行してから `Promise.resolve(...)` を返すことで、最新状態の `ref` 参照と組み合わせて `pagehide` 時の同期フラッシュを保証する。`QuotaExceededError` / `SecurityError` は `try/catch` で捕捉し UI バナー通知する。
*   **UUID 生成（`src/domain/uuid.ts`）**:
    *   `crypto.randomUUID?.()` を優先し、LAN 経由の非 HTTPS モバイル実機検証等で未定義の場合は `crypto.getRandomValues` による UUIDv4 フォールバックを返す。
*   **TypeScript 設定整合（`tsconfig.app.json` / `tsconfig.test.json` / `tsconfig.json`）**:
    *   `tsconfig.app.json` の `lib` に `"DOM.Iterable"`、`types` に `"vite-plugin-pwa/client"` を追加する。
    *   `tests/domain.test.ts` を `npx tsc -b` の検証対象へ含めるため、`tsconfig.test.json`（`include: ["tests", "src/domain", "src/storage", "src/types"]`, `types: ["node"]`）を追加し `tsconfig.json` の `references` へ登録する。Node 24 の ESM ネイティブ TS 実行（`type stripping`）のため、テストおよびテスト対象の `src/domain/*`・`src/storage/*` 内の相対 import は `.ts` 拡張子を明示する。
*   **PWA 基盤（`vite.config.ts` / `index.html` / `public/`）**:
    *   **Phase A 最優先検証ゲート**: UI 実装の前に `vite@8.4` + `vite-plugin-pwa@2.0` を `strategies: 'generateSW'`, `registerType: 'prompt'`（作業中スタジオの強制リロード防止）, `includeAssets: ['favicon.svg', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png', 'apple-touch-icon.png']`, `manifest`（`theme_color: '#111318'`, `background_color: '#111318'`, `icons`: 192/512 は `purpose: 'any'`・maskable 512 は `purpose: 'maskable'`）, `workbox: { navigateFallback: '/index.html', navigateFallbackDenylist: [/^\/api\//], cleanupOutdatedCaches: true, globPatterns: ['**/*.{js,css,html}'] }`（`includeAssets`/`manifest` とのプリキャッシュ重複を防ぐため `png,svg,webmanifest` は含めない）で構成し、`npm run build` → `vite preview` 上で 1 回リロード後の `navigator.serviceWorker.controller !== null` を確認してから `/`・`/projects`・`/studio/:projectId` のオフライン再読込を検証する。
    *   **非互換時のフォールバック条件**: `vite build` 失敗、Service Worker 未生成、またはオフライン深層リンク再読込が失敗し設定調整で解消しない場合は `VitePWA` を外し、静的 `public/manifest.webmanifest` と最小カスタム `public/sw.js`（キャッシュ名 `studiofork-shell-v1`、`install` 時に `/index.html` を fetch・解析して `<script>`/`<link>` の `/assets/*` URL とアイコンをプリキャッシュ、`activate` 時に旧キャッシュ削除、`fetch` でナビゲーションの `/index.html` フォールバックおよび同一オリジン `/assets/*` キャッシュ）へ切り替える（併せて `tsconfig.app.json` から `vite-plugin-pwa/client` を外し、`public/sw.js` が `oxlint --deny-warnings` を通ることを確認する）。
    *   **可観測性（`src/pwa/registerPwa.ts`）**: 外部ストア I/F（`initPwa()`, `getPwaSnapshot()`, `subscribePwa()`, `applyPwaUpdate()`）を公開し、`main.tsx` 先行初期化時のイベント（`onOfflineReady` / `onNeedRefresh` / `onRegisterError`）を保持して `AppShell` へ取りこぼしなく伝える。

## Alternatives Considered

### Alternative A: `/explore/loops` を M0 の 4 ルート目として独立画面化する

*   **Pros**: Studio に入る前にループ素材を独立ページで一覧閲覧・ブックマークできる。
*   **Cons**: Studio 右ドロワーの `Loops` タブと UI・データ導線が重複する。さらに Studio 外でループを選んだ際の「どのプロジェクト・どのトラックへ挿入するか」という追加フローが必要になる。
*   **Reason for Rejection**: M0 は 3 ルート（`/`・`/projects`・`/studio/:projectId`）に限定し、ループ素材は Studio 右ドロワー内（Tier 1）へ集約して二重実装と追加遷移フローを避ける。

### Alternative B: M0 を Studio 単一画面＋1〜2 パネルへ極小化する

*   **Pros**: 初期実装量を最小化でき、実音声・AI・クラウド未接続段階での UI 変更リスクを最も低く抑えられる。
*   **Cons**: 3 ルート間の画面遷移（Home Fork → Studio、Projects 一覧）や、5 ゾーン・下部ドック 5 タブ・右ドロワー 2 タブ・モーダル 2 種の骨格およびモバイル（390×844）の排他シート構造を M0 で検証できない。
*   **Reason for Rejection**: 3 ルートと Studio 5 ゾーン骨格をベース画面として先に通す価値を優先し、捨てコードリスクは Tier 1（ドメイン状態連動）と Tier 2（共通フレーム＋最小視覚フィードバック）の厳格分離で抑える。

### Alternative C: 再生ヘッド `currentTick` をメイン `useReducer` + Context に格納する

*   **Pros**: React の単一状態ツリーで全 UI を宣言的に記述でき、外部ストアや DOM `ref` 更新の配線が不要になる。
*   **Cons**: 再生中に毎フレーム Studio 全体（トラックヘッダ・全クリップ・ドック・ミキサー）が再レンダリングされ、さらに `useEffect` 永続化と連動すると毎フレームの同期 `JSON.stringify` でモバイル（390×844）のフレームドロップと入力遅延が発生する。
*   **Reason for Rejection**: 再生中の描画応答と入力応答を維持できないため却下。高頻度クロックを Context 外の外部ストアへ分離し、再生ヘッドおよびタイムコード表示のみ DOM `ref` で直接更新する。

### Alternative D: Tailwind CSS・Zustand・Vitest 等の外部ライブラリを M0 から導入する

*   **Pros**: ユーティリティ CSS やストア購読、ユニットテスト環境を即座に揃えられる。
*   **Cons**: 現行構成（Vite 8 / TypeScript 7）に対して依存パッケージと設定ファイルが増え、M0 の最小構成方針に反する。
*   **Reason for Rejection**: M0 は既存パッケージ（React 19・React Router 7・`lucide-react`・`vite-plugin-pwa`）と CSS 変数＋CSS Modules・Node 標準 `node --test` のみで構成し、Vitest 導入は M1 へ送る。

### Alternative E: M0 から IndexedDB / OPFS や独立 `AssetStore` 管理層を構築する

*   **Pros**: 将来の大容量音声バイナリ格納・マルチタブ同時編集時の上書き防止を先取りできる。
*   **Cons**: 音声バイナリが存在しない M0 では過剰実装になり、非同期モックとスキーマ検証の実装・保守負担が増える。
*   **Reason for Rejection**: 非同期 `ProjectStorePort` 境界と `Clip.assetId` 参照キーのみを型契約として固定し、M0 の実体は `localStorage`（薄い 1 ファイル実装）に留める。

### Alternative F: `vite-plugin-pwa` の `injectManifest` 戦略または `devOptions.enabled: true` を使う

*   **Pros**: カスタム Service Worker の自由度が高く、開発サーバ上でも SW を常時動かせる。
*   **Cons**: `injectManifest` は Vite 8（Rolldown）環境下で二次ビルド設定が競合するリスクが高く、`devOptions.enabled: true` は既定の `navigateFallbackAllowlist: [/^\/$/]` により `/projects` と `/studio/:projectId` のリロードが失敗する。
*   **Reason for Rejection**: `strategies: 'generateSW'` は `workbox-build` を独立実行する構造のため二次ビルド競合リスクが低いと見込まれ、本番相当の `vite preview` で検証する構成を採用する（実動作は Phase A ゲートで確認し、失敗時はフォールバックへ切り替える）。

### Alternative G: M0 で純粋ロジックの自動検証を置かない（E2E・目視のみ）

*   **Pros**: テストコード作成と実行コマンド整備の手間を省ける。
*   **Cons**: 480 PPQ の BPM 変更時再基準化・ループ剰余折り返し・Fork の非破壊複製・破損 JSON 退避復旧・Solo 優先可聴判定の境界バグは目視検証で漏れやすく、M1 の Web Audio 統合時にデータ不整合として顕在化する。
*   **Reason for Rejection**: テストフレームワークは導入せず、追加依存ゼロの Node 標準 `node --test`（1 ファイル）で上記 4 モジュールを自動検証する。

--------------------------------------------------------------------------------

## Risks & Limits

| Risk / Limit | Impact | M0 Mitigation / Boundary |
| :--- | :--- | :--- |
| **`localStorage` 容量上限（約 5MB）および単一タブ制約** | プロジェクト・クリップ蓄積時の `QuotaExceededError`、または複数タブ同時編集時の後勝ち上書きによる変更消失 | すべての書込を `try/catch` で保護し容量超過時は UI 通知。M0 は **単一タブ編集前提** とし、クロスダブ調停や分割キー管理は導入せず M3（IndexedDB / D1 同期）で解消する。 |
| **DOM ベースタイムラインのスケーリング上限** | 最大ズーム（`pxPerBeat: 240`）で長時間曲を描画すると幅が 10 万 px を超え、モバイルブラウザの描画レイヤ上限に達する | M0 のプロジェクト最大長を **128 小節（`128 * 1920 ticks`）** にクランプし、録音・再生が上限へ達した時点で自動停止する。 |
| **CSS Modules クラス名 typo の非型検知** | `vite/client` の `*.module.css` 型は任意の文字列キーを許すため、クラス名誤記が `tsc -b` をすり抜ける | 命名規約の統一に加え、`vite preview` 上の Playwright 検証で 1440×900 / 390×844 のレイアウト・横溢れを自動確認する。 |
| **無音 M0 による故障・クラウド保存済み誤認** | 音声出力がない状態で再生・試聴カードを見せたり、`Synced` と表示するとユーザーが誤認する | トランスポートバーへ「無音プレビュー（M0 / 音声エンジン未接続）」を常設表示し、保存表記は「ローカル保存」に統一する。 |
| **`vite@8.4` + `vite-plugin-pwa@2.0` 互換性未実測** | Phase A 実装時にビルド失敗やオフライン深層リンク 404 が発生する可能性 | Phase A 冒頭の最優先ゲートで実測し、解消しない場合は静的 `manifest.webmanifest` + `/index.html` 解析プリキャッシュ付き最小 `public/sw.js` へ切り替える。 |

--------------------------------------------------------------------------------

## Non-Functional Requirements

*   **Performance & Rendering**:
    *   再生中の再生ヘッド移動は `requestAnimationFrame` 周期で DOM `ref`（`transform: translate3d(...)`）のみを更新し、タイムコード表示も DOM `ref`（文字列変化時のみ `textContent` 更新）とすることで、再生ヘッド移動に伴う Studio Context 購読コンポーネントの再レンダリングを 0 回とする。
    *   `localStorage` への書き込みはドキュメント状態変更時のみ 300ms デバウンス（および `visibilitychange` / `pagehide` 時の同期フラッシュ）で行い、`currentTick`・`isPlaying`・UI 開閉状態は永続化対象から除外する。
*   **Data Integrity & Security / Privacy**:
    *   M0 はローカル完結であり、外部サーバ通信・認証トークン・マイク権限（`getUserMedia`）を要求しない。
    *   `localStorage` の破損復旧・未来スキーマ保護・クォータ捕捉の具体仕様は Technical Plan 第 6 節に従う。
*   **Rollout, Compatibility & Rollback**:
    *   Phase A 冒頭の PWA 検証ゲートとフォールバック切替条件は Technical Plan 第 6 節に従う。SW 更新は `registerType: 'prompt'` とし、編集中 Studio の強制リロードを防ぐ。
*   **Responsive Layout & Accessibility**:
    *   PC（1440×900）およびモバイル（390×844）の全 3 ルートで本体横溢れゼロ（`document.documentElement.scrollWidth <= window.innerWidth`）を保証し、ルート高さ基準は `100dvh` + `env(safe-area-inset-bottom)` とする。
    *   モバイル操作要素（トランスポート操作、モバイル下部アクションバー、トラックヘッダ M/S、タブ切替・閉じボタン）は最小 44×44px タップ領域とする。ドック/ドロワーの `tablist`/`tabpanel`、トグルの `aria-pressed`、全アイコンボタンの `aria-label`、モーダル用の標準 `<dialog>` + `showModal()`（`Escape`・背景 `inert`）、非モーダルシートの `Escape` 閉じ、`Space` ショートカットの入力要素・モーダル抑止を満たす。

--------------------------------------------------------------------------------

## Future Improvements

*   **M1（Web Audio エンジン統合）**: `TransportPort` を `AudioContext.currentTime` + lookahead スケジューラ実装へ差し替え、Vitest 導入・実マイク録音・ソフト音源・Sequencer 実発音を接続する。
*   **M2（FX / AutoPitch / オートメーション）**: Tier 2 の `TrackFxSummary` をトラック FX チェーン配列へ拡張し、AudioWorklet DSP とオートメーションレーンを追加する。
*   **M3（クラウド同期・IndexedDB/OPFS・実書き出し）**: `ProjectStorePort` を IndexedDB / OPFS + Cloudflare Workers / D1 / R2 アダプタへ差し替え、`syncStatus` の実状態遷移と WAV / MP3 / MIDI 実エンコードを実装する。
*   **M4（AI 支援制作）**: Tier 2 の AI Tools / Songstarter / AI マスタリング UI に非同期ジョブ状態（`queued | running | failed | completed`）と実 AI API を接続する。
*   **M5（オンライン共同制作・ソーシャル公開）**: `Collab・Fork` ドロワーと `/` フィードに WebSocket / 差分同期および実公開フィードを接続する。

--------------------------------------------------------------------------------

## Detailed Implementation Plan

実装は **Phase A（PWA 基盤・ドメイン・AppShell・Studio メインタイムライン）** と **Phase B（下部ドック・右ドロワー・モーダル 2 種・補助 2 画面）** の 2 段階で進める。Phase A の冒頭で PWA 互換性と `node --test` 実行方式を実測検証し、Phase A 完了時点で Studio メイン画面と純粋ロジック検証をグリーンにしてから Phase B へ進む。

### Target Files to Create / Modify / Delete

#### Phase A: PWA 基盤・設定整理・ドメイン基盤・AppShell・Studio メインタイムライン（Zone 1–3）

##### A-1. ビルド・PWA・型設定・テンプレート残骸削除（最優先検証ゲート）

1.  **`tsconfig.app.json`** (Modify)、**`tsconfig.test.json`** (Create)、**`tsconfig.json`** (Modify)
    *   **Type / Scope**: TypeScript Compiler Config
    *   **Proposed Changes**: `tsconfig.app.json` の `compilerOptions.lib` に `"DOM.Iterable"`、`compilerOptions.types` に `"vite-plugin-pwa/client"` を追加する（`erasableSyntaxOnly: true` と `verbatimModuleSyntax: true` は維持）。さらに `tests/domain.test.ts` を `npx tsc -b` の対象に含めるため `tsconfig.test.json`（`include: ["tests", "src/domain", "src/storage", "src/types"]`, `lib: ["ES2023", "DOM"]`, `types: ["node"]`, `noEmit: true`, `allowImportingTsExtensions: true`, `verbatimModuleSyntax: true`, `erasableSyntaxOnly: true`）を作成し、`tsconfig.json` の `references` へ追加する。
    *   **Rationale**: `NodeList` / `URLSearchParams` 等の反復処理、`virtual:pwa-register` の型解決、および `tests/domain.test.ts` の `npx tsc -b` 型検査を通すため。

2.  **`vite.config.ts`** (Modify)
    *   **Type / Scope**: Vite / PWA Build Configuration
    *   **Proposed Changes**: `vite-plugin-pwa` の `VitePWA` プラグインを `strategies: 'generateSW'`, `registerType: 'prompt'`, `includeAssets: ['favicon.svg', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png', 'apple-touch-icon.png']`, `manifest`（`name: 'StudioFork'`, `short_name: 'StudioFork'`, `display: 'standalone'`, `start_url: '/'`, `theme_color: '#111318'`, `background_color: '#111318'`, `icons`: 192/512 は `purpose: 'any'`・maskable 512 は `purpose: 'maskable'`）, `workbox`（`navigateFallback: '/index.html'`, `navigateFallbackDenylist: [/^\/api\//]`, `cleanupOutdatedCaches: true`, `globPatterns: ['**/*.{js,css,html}']`）で設定する（`includeAssets` / `manifest` とのプリキャッシュ重複を防ぐため `globPatterns` に画像・マニフェストを含めない）。
    *   **Fallback Condition**: `vite@8.4` + `vite-plugin-pwa@2.0` の `npm run build` 失敗・SW 未生成・`vite preview` オフライン深層リンク再読込失敗が設定調整で解消しない場合、`VitePWA` を外し `public/manifest.webmanifest`（Create）と最小カスタム `public/sw.js`（Create: キャッシュ名 `studiofork-shell-v1`、`install` 時に `/index.html` を fetch・解析して `<script>`/`<link>` の `/assets/*` URL とアイコンをプリキャッシュ、`activate` 時旧キャッシュ削除、`fetch` でナビゲーション時の `/index.html` フォールバックと同一オリジン `/assets/*` キャッシュ）へ切り替える。フォールバック採用時は `tsconfig.app.json` から `"vite-plugin-pwa/client"` を外し、`public/sw.js` が `oxlint --deny-warnings` を通ることを確認する。
    *   **Rationale**: App Shell のオフライン起動と `/projects`・`/studio/:projectId` 深層リンク再読込を Phase A 冒頭で検証し成立させるため。

3.  **`index.html`** (Modify)
    *   **Type / Scope**: HTML Entry Point
    *   **Proposed Changes**: `lang="ja"`, `<title>StudioFork</title>`, `viewport` への `viewport-fit=cover` 追加、`<meta name="theme-color" content="#111318">`, `<meta name="description">`, `<link rel="apple-touch-icon" href="/apple-touch-icon.png">` を設定する。フォールバック SW 採用時のみ `<link rel="manifest" href="/manifest.webmanifest">` を明示追加する。
    *   **Rationale**: Chromium / iOS の PWA インストール要件とモバイル safe-area 表示を満たすため。

4.  **`public/favicon.svg`** (Modify) および **`public/pwa-192x192.png`**, **`public/pwa-512x512.png`**, **`public/pwa-maskable-512x512.png`**, **`public/apple-touch-icon.png`** (Create)
    *   **Type / Scope**: Static PWA Icons
    *   **Proposed Changes**: 背景 `#111318`・アクセントカラーの最小ブランドモチーフ SVG と、192×192 / 512×512 / maskable 512×512（中央 80% セーフゾーン準拠） / 180×180 の PNG アイコン 4 種を、外部パッケージを追加せず Node 標準 `zlib` による PNG 生成等で決定論的に生成して配置する。
    *   **Rationale**: 現行 `public/` に PNG アイコンが存在せず PWA インストール判定を満たせないため。

5.  **`public/icons.svg`**, **`src/App.css`**, **`src/assets/hero.png`**, **`src/assets/react.svg`**, **`src/assets/vite.svg`** (Delete)
    *   **Type / Scope**: Scaffold Cleanup
    *   **Proposed Changes**: Vite 初期テンプレートの未使用アセット・スタイルを削除する。
    *   **Rationale**: Workbox precache への不要ファイル混入と既存スタイル干渉を防ぐため。

6.  **`package.json`** (Modify)
    *   **Type / Scope**: NPM Scripts
    *   **Proposed Changes**: `"typecheck": "tsc -b"`、`"lint": "oxlint --deny-warnings"`、および `"test:domain": "node --test tests/domain.test.ts"`（Node 24 のネイティブ TypeScript 実行を第一案とし、非対応環境時のみ `tsc` で一時ディレクトリへ JS 出力して `node --test` を実行する最小コマンドへ調整）を追加する。新規パッケージは追加しない。
    *   **Rationale**: `tsc --noEmit` の 0 ファイル素通りと `oxlint` 警告見落としを防ぎ、検証ゲートを単一コマンドで再現可能にするため。

##### A-2. スタイル基盤・型定義・ドメイン純粋ロジック・永続化・モッククロック

7.  **`src/styles/tokens.css`** (Create)
    *   **Type / Scope**: Global Design Tokens
    *   **Proposed Changes**: ダーク DAW カラーパレット（背景 `#111318` 基調）、トラック色トークン、タイポグラフィ、スペーシング、ブレークポイント基準（`768px`）、トラック行高（56px）、トラックヘッダ幅（Desktop 220px / Mobile 88px）、固定 `z-index` 層（`--z-clip: 1`, `--z-playhead: 10`, `--z-sticky-header: 20`, `--z-sticky-ruler: 30`, `--z-sticky-corner: 35`, `--z-sheet: 40`, `--z-toast: 60`）を定義する（モーダルは標準 `<dialog>` Top Layer を使うため `--z-modal` は設けない）。
    *   **Rationale**: 全 CSS Modules で色・寸法・重なり順を統一し、z-index 競合とマジックナンバーを排除するため。

8.  **`src/index.css`** (Modify)
    *   **Type / Scope**: Base Stylesheet
    *   **Proposed Changes**: 既存の `#root { width: 1126px }` 等のテンプレート規則を削除し、`./styles/tokens.css` をインポートして `html, body, #root` の `height: 100dvh`, `margin: 0`, `overflow-x: hidden`, `box-sizing: border-box`, フォーカスリング規則を定義する。
    *   **Rationale**: 1440×900 / 390×844 両ビューポートで本体横溢れゼロのフルビューポート DAW 基盤を作るため。

9.  **`src/types/studio.ts`** (Create)
    *   **Type / Scope**: Core TypeScript Schema
    *   **Proposed Changes**: Technical Plan 第 5 節で定義した定数・型・ポートインターフェース（`PPQ`, `MIN_CLIP_TICKS`, `DEFAULT_SNAP_TICKS`, `MAX_PROJECT_BARS`, `MAX_PROJECT_TICKS`, `STORAGE_SCHEMA_VERSION`, `Tick`, `TrackKind`, `ClipKind`, `TimeSignature`, `LoopRange`, `StepRow`, `StepPattern`, `Clip`, `TrackFxSummary`, `Track`, `Project`, `StorageEnvelopeV1`, `TransportSnapshot`, `TransportPort`, `StorageLike`, `ProjectStoreLoadResult`, `ProjectStorePort`, `DockTab`, `DrawerTab`, `MobileOverlay`, `ActiveModal`, `StudioUiState`）を `enum` を使わず `as const` ユニオンで定義する。
    *   **Rationale**: M0 で定義するコアデータ構造と差し替えポート契約を 1 ファイルへ集約するため。

10. **`src/domain/uuid.ts`** (Create)
    *   **Type / Scope**: Pure Utility
    *   **Proposed Changes**: `createId(): string` を公開。`crypto.randomUUID?.()` を優先し、非 HTTPS 環境（LAN モバイル実機検証等）では `crypto.getRandomValues` による UUIDv4 生成へフォールバックする。
    *   **Rationale**: Secure Context 外での実行時例外を防ぐため。

11. **`src/domain/timebase.ts`** (Create)
    *   **Type / Scope**: Pure Domain Logic
    *   **Proposed Changes**: 相対 import に `.ts` 拡張子を明示したうえで、`ticksToSeconds(ticks, bpm)`, `secondsToTicks(seconds, bpm)`, `ticksToBarBeatTick(ticks): string`（`4/4` 固定・`1.1.1` 始まり・第 3 数値は 16 分音符 `1..4`）, `formatTimecode(ticks, bpm): string`（`mm:ss`）, `ticksToPx(ticks, pxPerBeat)`, `pxToTicks(px, pxPerBeat)`, `snapTicks(ticks, gridTicks)`, `wrapLoopTick(tick, loop)`（`!loop.enabled || loop.endTick <= loop.startTick || tick < loop.endTick` は無変換）, `rebaseAnchor(anchorTick, anchorPerfMs, nowMs, currentBpm): { anchorTick: Tick; anchorPerfMs: number }`, `assertValidTick(tick)`（`import.meta.env` 非依存のランタイム非依存ガード）を純粋関数で実装する。
    *   **Rationale**: 480 PPQ 変換・BPM 変更再基準化・ループ剰余折り返しを 1 箇所へ隔離し、将来のテンポマップ導入時の変更範囲を局所化しつつ `node --test` 互換を保つため。

12. **`src/domain/audible.ts`** (Create)
    *   **Type / Scope**: Pure Domain Logic
    *   **Proposed Changes**: 相対 `.ts` 拡張子 import で `isTrackAudible(track, tracks): boolean`（加算式 Solo 優先）を実装する。
    *   **Rationale**: Track Header・Timeline クリップ表示・Mixer の可聴判定を単一ロジックに統一するため。

13. **`src/domain/fork.ts`** (Create)
    *   **Type / Scope**: Pure Domain Logic
    *   **Proposed Changes**: 相対 `.ts` 拡張子 import で `forkProject(source, now): Project` を実装。`Project` / `Track` / `Clip` の ID を新規採番し、`clip.assetId` は共有維持、`title` は `<元タイトル> (Fork)`、`isSeedDemo: false`、`forkedFromId` / `forkedFromTitle` / `forkedAt` を設定し、元オブジェクトを変更しない。
    *   **Rationale**: 元プロジェクトを破壊しない複製、`assetId` 共有維持、および親削除に耐える系譜メタデータ付与を純粋関数として保証するため。

14. **`src/domain/seedProjects.ts`** (Create)
    *   **Type / Scope**: Seed Data & Loop Catalog
    *   **Proposed Changes**: 相対 `.ts` 拡張子 import で、固定 ID を持つ初期デモプロジェクト 2〜3 件（`audio` / `midi` / `drum` トラックおよび 16 ステップ `pattern` クリップを含む）を生成する `createSeedProjects(now)` と、`Loops` ドロワー用の不変 `assetId` 付きモックループカタログ `MOCK_LOOPS` を定義する。
    *   **Rationale**: 初回起動・ホームのデモカード・Demo Reset・ループ挿入の共通データ源を提供するため。

15. **`src/domain/projectReducer.ts`** (Create)
    *   **Type / Scope**: Pure Domain Reducer
    *   **Proposed Changes**: 相対 `.ts` 拡張子 import で Technical Plan 第 5 節の `ProjectsState` / `ProjectAction` 契約（呼び出し側で UUID・時刻・生成済みエンティティをペイロードで渡す）を受け取り不変更新する純粋 reducer を実装する。`TOGGLE_STEP` は対象パターンクリップのインライン `pattern` のみを更新し `assetId: null` を維持する。`RESET_SEED_DEMOS` は初期デモ ID のみ上書き復元し `isSeedDemo === false` を保持する。
    *   **Rationale**: ドメイン状態遷移を React から分離して決定的にテスト可能にし、将来の Undo/Redo 等への基盤を整えるため。

16. **`src/storage/projectStore.ts`** (Create)
    *   **Type / Scope**: Persistence Adapter (`ProjectStorePort`)
    *   **Proposed Changes**: 相対 `.ts` 拡張子 import で `createLocalProjectStore(storage?: StorageLike): ProjectStorePort`（`load()` / `save()` の 2 メソッドのみ）を実装する。キーは `studiofork:v1:store`、破損退避キーは `studiofork:v1:corrupt_backup`。`load()` は JSON パース・フィールド検証（`tracks` 配列型、`bpm` 有限値確認と `40..240` クランプ）・破損時の独立 `try/catch` 退避＋`console.warn`・`schemaVersion > 1` 時の読み取り専用ラッチ設定を行う。`save()` は読み取り専用ラッチ時は `{ ok: false, errorCode: 'readonly' }` で即拒否し、通常時は `await` 前に同期的に `storage.setItem` を実行してから `Promise.resolve` を返す（`QuotaExceededError` → `'quota'`、`SecurityError` → `'security'`）。
    *   **Rationale**: 破損・容量超過・未来バージョンによる起動不能とテスト不能を防ぎ、永続化 I/O を 1 ファイルへ隔離して将来の移行変更を局所化するため。

17. **`src/transport/mockTransportClock.ts`** (Create)
    *   **Type / Scope**: External Transport Store (`TransportPort`)
    *   **Proposed Changes**: `requestAnimationFrame` ベースの `createMockTransportClock(initialBpm, initialLoop)` を実装する。`(anchorPerfMs, anchorTick)` 計算、`rawDt > 100ms` 時の `anchorPerfMs += rawDt - 100` シフト、録音中はループ折り返し抑止、`MAX_PROJECT_TICKS` 到達時自動停止、`getSnapshot()`（キャッシュ済み離散スナップショット、非 `currentTick`）、`getCurrentTick()`（ライブ高精度取得）、`subscribeFrame`（DOM `ref` 直接更新用）、`subscribe`（離散状態変化時のみ通知）を提供する。
    *   **Rationale**: Context 経由の再レンダリングを 0 回に抑えつつ、M1 の Web Audio エンジンへ差し替え可能にするため。

##### A-3. 状態配線・PWA 登録・AppShell・Studio メイン画面（Zone 1–3）・自動検証

18. **`src/state/projectsContext.ts`**, **`src/state/ProjectsProvider.tsx`**, **`src/state/studioSessionContext.ts`**, **`src/state/StudioSessionProvider.tsx`** (Create)
    *   **Type / Scope**: Two-Layer State Context / Providers (Split for `oxlint`)
    *   **Proposed Changes**:
        *   `projectsContext.ts` / `ProjectsProvider.tsx`（ルート配置）: `ProjectStorePort` ハイドレーション、`useProjects()` アクションヘルパ（UUID・時刻生成＋dispatch）、300ms デバウンス＋`visibilitychange`/`pagehide` 同期フラッシュ（最新 state `ref` 参照）、および `loadStatus === 'future-schema-readonly'` 時の全保存・Demo Reset スキップを実装する。
        *   `studioSessionContext.ts` / `StudioSessionProvider.tsx`（`/studio/:projectId` 内に `key={projectId}` でマウント）: そのプロジェクト専用の `TransportPort`、`StudioUiState`、BPM/Loop 同期、および単一トランスポート／Arm+Rec コマンド群（`togglePlay`, `stop`, `rewind`, `toggleRecord`, `seek` — `recordStartTick` 保持と停止時コミット順統一、アンマウント時 `dispose()`）を実装する。
    *   **Rationale**: `.oxlintrc.json` の `react/only-export-components` 警告を回避し、ルート離脱・`:projectId` 切替時のクロック/UI 漏洩と録音停止経路の分裂を構造的に防ぐため。

19. **`src/pwa/registerPwa.ts`** (Create)
    *   **Type / Scope**: PWA Registration Store
    *   **Proposed Changes**: `initPwa()`, `getPwaSnapshot()`, `subscribePwa(listener)`, `applyPwaUpdate()` の外部ストア I/F を公開し、`virtual:pwa-register`（フォールバック時は `navigator.serviceWorker.register('/sw.js')`）の `onOfflineReady` / `onNeedRefresh` / `onRegisterError` を構造化ログ出力しつつ状態保持する。
    *   **Rationale**: `main.tsx` 先行初期化時のイベント取りこぼしを防ぎ、自動リロードを行わない更新通知バナーを `AppShell` で安全に制御するため。

20. **`src/components/ErrorBoundary.tsx`** (Create)
    *   **Type / Scope**: Fault Isolation Component
    *   **Proposed Changes**: 予期せぬ描画例外を捕捉し、エラー概要・`/projects` 復帰ボタン・リロード導線を表示する最小の React Error Boundary を実装する。
    *   **Rationale**: レンダリング例外による無言の白画面を防ぐため。

21. **`src/components/AppShell.tsx`** & **`src/components/AppShell.module.css`** (Create)
    *   **Type / Scope**: All-Route Common Layout Shell
    *   **Proposed Changes**: 全 3 ルートを包む `<Outlet />` 共通レイアウトとし、PWA 更新トーストおよびストレージ警告バナー（`future-schema-readonly` / `quota`）を全画面で表示する。`/`・`/projects` 時のみ PC トップバー（高さ 48px）とモバイル下部固定ナビバー（44px+、`safe-area-inset-bottom`）を表示し、`/studio/*` ではグローバルナビを非表示にする。
    *   **Rationale**: 通常画面のナビゲーションと全画面共通の運用通知を 1 箇所に集約するため。

22. **`src/pages/StudioPage.tsx`** & **`src/pages/StudioPage.module.css`** (Create — Phase A)
    *   **Type / Scope**: Studio Route & Responsive Orchestrator
    *   **Proposed Changes**: URL `:projectId` の存在検証（不一致時は専用 Not Found UI）、`key={projectId}` 付き `StudioSessionProvider` のマウント、単一 CSS Grid シェル、グローバルキーボードハンドラ（入力要素・`<dialog>` モーダル表示中を抑止し、セッションコマンド経由で `Space` 再生/一時停止トグル、`Escape` 非モーダルシート閉じ）、モバイル排他状態機械（`mobileOverlay`）とリサイズ時の単一縮退処理（Desktop でドック・ドロワー同時展開中から `<768px` へ縮小した場合は `dock` のみ残す）、モバイル下部アクションバーを実装する。Phase A 時点では Zone 1–3 を接続する。
    *   **Rationale**: DAW 作業画面の中核レイアウト・キーボード制御・セッション隔離・不正 URL 防御を先に確立するため。

23. **`src/components/studio/TransportBar.tsx`** & **`src/components/studio/TransportBar.module.css`** (Create)
    *   **Type / Scope**: Studio Zone 1 (Tier 1)
    *   **Proposed Changes**: `/projects` 戻りリンク、プロジェクト名、「無音プレビュー（M0 / 音声エンジン未接続）」常設バッジ、Play/Stop/Rewind/Rec（セッションコマンド呼び出し）、Loop トグル、Metronome（UI ローカル状態トグル）、BPM 入力（`40..240` クランプ）、`4/4` 固定表示、`subscribeFrame` 経由で前回文字列変化時のみ DOM `ref` の `textContent` を更新する `1.1.1` / `mm:ss` タイムコード、ズーム（`pxPerBeat` `24..240`）操作、書き出しモーダル起動ボタンを実装する。
    *   **Rationale**: DAW 操作の中心となるトランスポート制御を Context 再レンダリングなしで提供し、誤認防止 UI を常設するため。

24. **`src/components/studio/TimelineGrid.tsx`** & **`src/components/studio/TimelineGrid.module.css`** (Create)
    *   **Type / Scope**: Studio Zone 2 & Zone 3 (Tier 1)
    *   **Proposed Changes**: 単一スクロールコンテナの CSS Grid 内に `sticky top: 0` ルーラー（クリックシーク対応・録音中抑止）、`sticky left: 0` トラックヘッダ（PC 220px: 色バー・種別アイコン・トラック名・M/S/R・簡易ボリューム・`+ トラック` / Mobile 88px: 色バー・アイコン・M/S・タップで詳細シート）、左上固定コーナー（`--z-sticky-corner`）、総長 `Math.min(MAX_PROJECT_TICKS, Math.max(16 * 1920, maxClipEndTick + 4 * 1920))` のクリップレーン（`isTrackAudible` 連動表示、`ticksToPx` 配置）、およびタイムラインコンテンツ領域内 `x = 0` を原点に `subscribeFrame` と停止中 `seek`/`stop`/`pxPerBeat` 変更から DOM `ref` の `transform: translate3d(x, 0, 0)` を直接更新する再生ヘッドを実装する。
    *   **Rationale**: JS スクロール同期を排除してトラック行ズレと本体横溢れを構造的に防ぎ、React 再レンダリングを介さず `requestAnimationFrame` 周期で再生ヘッド位置を更新するため。

25. **`src/App.tsx`** & **`src/main.tsx`** (Modify — Phase A)
    *   **Type / Scope**: Application Root & Routing
    *   **Proposed Changes**: `main.tsx` で `initPwa()` を呼び出し、`App.tsx` に `ErrorBoundary`・`BrowserRouter`・`ProjectsProvider` と `AppShell` 配下の 3 ルート（`/`・`/projects`・`/studio/:projectId`）＋ `*`（`NotFoundPage`）を配線する（Phase A 時点の `/`・`/projects` は Studio 遷移可能な最小仮ページとし、Phase B で本実装へ置換）。
    *   **Rationale**: ルーティング骨格・永続化 Provider・PWA 登録を Phase A で疎通させるため。

26. **`tests/domain.test.ts`** (Create)
    *   **Type / Scope**: Zero-Dependency Domain Verification (`node --test`)
    *   **Proposed Changes**: 相対 `.ts` 拡張子 import と `node:test`・`node:assert/strict` を用い、インメモリ `StorageLike` モックを含めて以下 4 モジュールの境界テストを 1 ファイルに実装する。
        1. `timebase`: `ticksToBarBeatTick`（`0 -> "1.1.1"`, `120 -> "1.1.2"`, `360 -> "1.1.4"`, `480 -> "1.2.1"`, `1920 -> "2.1.1"`）、BPM 変更時 `rebaseAnchor`（ワープなし）、`wrapLoopTick`（`enabled: false`・`endTick <= startTick`・`tick < startTick`・`tick >= endTick` 剰余折り返し）。
        2. `fork`: `forkProject` の ID 全再採番、`assetId` 共有維持、`forkedFrom*` 設定、元プロジェクト非破壊。
        3. `storage`: インメモリ `StorageLike` 注入による破損 JSON 退避・初期デモ復旧、`schemaVersion > 1` 読み取り専用ラッチ（`save` が `'readonly'` で拒否）、`save()` の `QuotaExceededError` → `'quota'`・`SecurityError` → `'security'` 返却、`RESET_SEED_DEMOS` でユーザー作成/Fork プロジェクトが保持されること。
        4. `audible`: `isTrackAudible` の全組み合わせ（Solo 0 個の Mute/非 Mute、複数 Solo の加算式優先、同一トラック Solo+Mute 同時 ON で Solo 優先）。
    *   **Rationale**: Vitest 未導入の M0 でも、M1 以降へ引き継ぐ不変条件の退行を自動検知するため。

---

#### Phase B: 下部ドック（Zone 4）・右ドロワー（Zone 5）・共通モーダル 2 種・補助 2 画面（`/`・`/projects`）

27. **`src/components/studio/BottomDock.tsx`** & **`src/components/studio/BottomDock.module.css`** (Create)
    *   **Type / Scope**: Studio Zone 4 Host & Mobile Track Detail Sheet
    *   **Proposed Changes**: 内部の静的 5 タブ定義配列（`instrument` / `sequencer` / `fx` / `ai` / `mixer`）を用い、Desktop では高さ `260px` の下部開閉ドック、Mobile では排他スライドシート（高さ最大 `58dvh`、44×44px タップ領域、`role="tablist"`/`tabpanel`、非モーダルのためフォーカストラップなし・`Escape` 閉じ・開時初期フォーカス・閉時復帰）として表示する。あわせてモバイルでトラックヘッダタップ時に開く `TrackDetailSheet`（選択トラックの Volume・Pan・Arm・M/S）を提供する。
    *   **Rationale**: 不要なレジストリ抽象層を持たず単一コンポーネントで Desktop/Mobile 両方を担い、モバイルのコンパクトヘッダで省略した詳細操作を提供するため。

28. **`src/components/studio/dock/SequencerPanel.tsx`** & **`src/components/studio/dock/SequencerPanel.module.css`** (Create)
    *   **Type / Scope**: Dock Tab — Tier 1
    *   **Proposed Changes**: 選択中トラック先頭のパターンクリップ（`kind === 'pattern'`）に紐づく 16 ステップ×4 行グリッドを表示し、クリック/タップで `TOGGLE_STEP`（`assetId: null` 維持）を発行する。対象パターンクリップがない場合は初期 4 行（`Kick`/`Snare`/`Hi-Hat`/`Clap`）・`1920 ticks` の新規パターンクリップ作成 CTA（`CREATE_PATTERN_CLIP`）を表示する。
    *   **Rationale**: Sequencer 編集を `Clip` データモデルへ一貫して永続化するため。

29. **`src/components/studio/dock/MixerPanel.tsx`** & **`src/components/studio/dock/MixerPanel.module.css`** (Create)
    *   **Type / Scope**: Dock Tab — Tier 1
    *   **Proposed Changes**: 全トラックのチャンネルストリップ（Volume フェーダー・Pan スライダー・M/S/R ボタン・`isTrackAudible` 可聴インジケータ）を表示し、トラックヘッダと同一のドメイン状態へ双方向連動させる。
    *   **Rationale**: DAW の複数トラックバランス操作をトラックヘッダと不整合なく提供するため。

30. **`src/components/studio/dock/InstrumentPanel.tsx`** & **`src/components/studio/dock/InstrumentPanel.module.css`** (Create)
    *   **Type / Scope**: Dock Tab — Tier 2
    *   **Proposed Changes**: 鍵盤（1 オクターブ白鍵/黒鍵）と 16 ドラムパッドの切替 UI を実装する。ポインタ/キーボード押下時の視覚ハイライトのみ（`touch-action: manipulation`）とし、発音・MIDI 録音データ生成は行わない。
    *   **Rationale**: M0 でモバイル・PC 双方の入力面レイアウトを検証しつつ、無音段階での仮シンセ実装を避けるため。

31. **`src/components/studio/dock/Tier2PreviewPanel.tsx`** & **`src/components/studio/dock/Tier2PreviewPanel.module.css`** (Create)
    *   **Type / Scope**: Shared Tier 2 Frame (`FX・AutoPitch` & `AI Tools`)
    *   **Proposed Changes**: 共通プレビューフレーム上で、(a) `FX・AutoPitch`（音程補正）モードでは選択トラックの `fxEnabled` / `autoPitchEnabled` の簡易トグル（`TOGGLE_TRACK_FX`）のみを提供し、(b) `AI Tools` モードでは Songstarter / Splitter（ステム分離）/ Mastering（最終音圧調整）の最小入力 UI と「M4 で推論連携予定」プレビュー表示を提供する。
    *   **Rationale**: 実処理のない詳細 DSP パラメータや仮 AI ロジックの捨てコード化を防ぐため。

32. **`src/components/studio/RightDrawer.tsx`** & **`src/components/studio/RightDrawer.module.css`** (Create)
    *   **Type / Scope**: Studio Zone 5 Host
    *   **Proposed Changes**: 内部の静的 2 タブ定義配列（`loops` / `collab`）を用い、Desktop ではタイムライン右側の開閉ドロワー（幅 300px）、Mobile では `dock` / `trackDetail` と排他表示される非モーダルスライドシート（フォーカストラップなし・`Escape` 閉じ）として表示する。
    *   **Rationale**: 独立ルートを増やさずにループ素材と Fork 導線を Studio 内へ収めるため。

33. **`src/components/studio/drawer/LoopsTab.tsx`** & **`src/components/studio/drawer/LoopsTab.module.css`** (Create)
    *   **Type / Scope**: Drawer Tab — Tier 1
    *   **Proposed Changes**: `MOCK_LOOPS` のカテゴリ絞り込み一覧を表示し、「追加」ボタンで選択中の `audio` トラック（未選択または非 `audio` トラック選択時は新規 `audio` トラック作成）の `transport.getCurrentTick()` を `480 ticks` へスナップした位置へ不変 `assetId` 付き `audio` クリップを `ADD_CLIP` で挿入する。
    *   **Rationale**: ループ素材からタイムラインへのデータ連動と `assetId` 参照モデルを検証するため。

34. **`src/components/studio/drawer/CollabForkTab.tsx`** & **`src/components/studio/drawer/CollabForkTab.module.css`** (Create)
    *   **Type / Scope**: Drawer Tab — Tier 1 + Static Notice
    *   **Proposed Changes**: 現在プロジェクトの `forkedFromTitle` / `forkedAt` 系譜表示、現在プロジェクトを複製して `/studio/:newId` へ遷移する「このプロジェクトを Fork」ボタン、および M5 リアルタイム共同編集予定の静的案内を表示する。
    *   **Rationale**: Fork 系譜の可視化と Studio 内からのリミックス導線を提供するため。

35. **`src/components/modals/ModalFrame.tsx`** & **`src/components/modals/ModalFrame.module.css`** (Create)
    *   **Type / Scope**: Shared `<dialog>` Modal Primitive
    *   **Proposed Changes**: 標準 HTML `<dialog>` + `showModal()` / `close()`（Top Layer・`Escape` 閉じ・背景 `inert`・`::backdrop` クリック閉じ）を用いた薄い共通ラッパーを実装する（自前フォーカストラップと `--z-modal` は作らない）。
    *   **Rationale**: プラットフォーム標準機能でモーダル 2 種および Demo Reset 確認ダイアログのアクセシビリティと重なり順を最小コードで統一するため。

36. **`src/components/modals/NewTrackModal.tsx`** & **`src/components/modals/NewTrackModal.module.css`** (Create)
    *   **Type / Scope**: Shared Modal 1 (Tier 1 + Tier 2, Props-driven)
    *   **Proposed Changes**: `ModalFrame` 内に「トラック追加（Tier 1: `audio`/`midi`/`drum` 選択→`onCreateTrack`）」と「AI Songstarter（Tier 2: ジャンル/ムード/テンポ入力→M4 連携予定プレビュー）」の 2 タブを Props 駆動（`open`, `initialTab`, `onClose`, `onCreateTrack`）で提供する。`HomePage` と `StudioPage` の双方から独立して開ける。
    *   **Rationale**: ホームの AI クイック起動と Studio の新規トラック追加を Studio セッションへ結合させずに単一モーダルで共有するため。

37. **`src/components/modals/ExportShareModal.tsx`** & **`src/components/modals/ExportShareModal.module.css`** (Create)
    *   **Type / Scope**: Shared Modal 2 (Tier 2)
    *   **Proposed Changes**: `ModalFrame` 内にフォーマット選択（`WAV` / `MP3` / `MIDI`）、AI マスタリング ON/OFF トグル、公開および Fork 許可トグルを配置し、実行時は設定要約と「M3 で実エンコード・共有連携予定」プレビューフィードバックを表示する。
    *   **Rationale**: 書き出し・共有 UI の枠のみを配置し、実エンコード未実装の誤認を防ぐため。

38. **`src/pages/StudioPage.tsx`** & **`src/pages/StudioPage.module.css`** (Modify — Phase B)
    *   **Type / Scope**: Studio Zone 4–5 & Modal Integration
    *   **Proposed Changes**: Phase A で作成した `StudioPage` へ `BottomDock`（および `TrackDetailSheet`）・`RightDrawer`・`NewTrackModal`・`ExportShareModal` を接続し、レイアウトスタイルを統合する。
    *   **Rationale**: Phase B の Studio 全 5 ゾーンおよびモーダル 2 種を `StudioPage` 側へ明示的に接続するため。

39. **`src/pages/HomePage.tsx`** & **`src/pages/HomePage.module.css`** (Create)
    *   **Type / Scope**: Route `/` (Tier 1)
    *   **Proposed Changes**: `useProjects()` から `isSeedDemo === true` のデモ楽曲カード一覧（無音プレビュー注記・トラック数・BPM 表示）を表示し、押下時に `forkProject` で複製し `/studio/:newId` へ遷移する **Fork** ボタン、およびローカル開閉状態で Props 駆動の `NewTrackModal`（`initialTab="ai"`）を開く AI Songstarter クイック起動導線を実装する。
    *   **Rationale**: ソーシャル発見から Fork して Studio 編集へ入る中核導線（CUJ 1）を、ルート側へ Studio セッションを持ち上げずに成立させるため。

40. **`src/pages/ProjectsPage.tsx`** & **`src/pages/ProjectsPage.module.css`** (Create)
    *   **Type / Scope**: Route `/projects` (Tier 1)
    *   **Proposed Changes**: ローカルプロジェクト一覧（タイトル・BPM・更新日時・Fork 元表示・**「ローカル保存」**バッジ）、新規作成ボタン（既定値: `無題プロジェクト`・BPM `120`・空の `audio` トラック 1 本・ループ `0..7680` を作成して `/studio/:newId` へ即遷移）、Studio 遷移リンク、および `ModalFrame`（`<dialog>`）による影響範囲明示の確認ダイアログ付き「Demo Reset」（初期デモ ID のみ復元しユーザー作成・Fork 済みプロジェクトを保持）を実装する。
    *   **Rationale**: ローカルプロジェクト管理・ローカル保存状態の明示・ユーザー作成および Fork 済みプロジェクトを保持した初期デモ復元（CUJ 4）を成立させるため。

41. **`src/App.tsx`** (Modify — Phase B)
    *   **Type / Scope**: Route Integration
    *   **Proposed Changes**: Phase A の仮ページを本実装の `HomePage` / `ProjectsPage` へ差し替える。
    *   **Rationale**: M0 の全 3 ルートを統合完了するため。

---

### Verification Plan

*   **Phase A 最優先検証ゲート（PWA 互換性 & `node --test` スパイク）**:
    1. `npm run build`（`tsc -b && vite build`）で `vite@8.4` + `vite-plugin-pwa@2.0` による `dist/sw.js` および `dist/manifest.webmanifest` の正常生成（アイコン重複プリキャッシュなし）を確認する。
    2. `npm run preview` 上で初回ロード後に Service Worker 登録完了を確認し、**1 回オンラインリロードして `navigator.serviceWorker.controller !== null` を確認したうえで**オフラインへ切り替え、`/`・`/projects`・`/studio/:projectId` の直接再読込が 404 にならず起動することを確認する（失敗時は #2 のフォールバック条件に従い切り替え）。
    3. 実行環境の Node で `npm run test:domain`（`node --test tests/domain.test.ts`）が通ることを確認する。
*   **Compilation & Build**:
    *   `npm run typecheck`（`tsc -b`、終了コード 0、型エラー 0 件、`tests/domain.test.ts` 含む）
    *   `npm run build`（終了コード 0）
*   **Static Analysis & Linting**:
    *   `npm run lint`（`oxlint --deny-warnings`、エラー・警告 0 件）
*   **Domain Logic Tests（Zero External Test Runner）**:
    *   `npm run test:domain`（`node --test` による `timebase` / `fork` / `storage` / `isTrackAudible` 全ケース通過）
*   **Browser / Playwright Verification（`npm run preview` 本番ビルド対象）**:
    *   実行形態: `package.json` へ Playwright を追加せず、ブラウザ自動操作ツールまたは外部 `npx playwright` 経由で `vite preview` 配信 URL に対して検証する。
    *   対象ビューポート: Desktop `1440×900` および Mobile `390×844`。
    *   検証項目:
        1. 全 3 ルート遷移で `console.error` / `pageerror` ゼロ、本体横溢れゼロ（`document.documentElement.scrollWidth <= window.innerWidth`）。
        2. Studio の再生 / 停止（ボタンおよび `Space` キー）・先頭戻し・BPM 変更で再生ヘッドの `transform` と `1.1.1` 表示が進行し、再生中 1 秒間の `TimelineGrid` 再レンダリング回数が 0 回（dev 時レンダー回数確認または DOM 変異検証）であること、かつテキスト入力欄および `<dialog>` モーダル表示中の `Space` が再生を誤発火しないこと。
        3. トラック追加、Mute / Solo（加算式 Solo 優先）の Header・Mixer 連動、Arm 0 個時 Rec 案内、Arm あり Rec → 停止（ボタンおよび `Space` 停止）でのモックオーディオクリップ追加、Loops からのクリップ挿入、Sequencer ステップ ON/OFF、下部ドック 5 タブ・右ドロワー 2 タブ・モーダル 2 種開閉で DOM と状態が更新されること。
        4. モバイル `390×844` でドック・ドロワー・トラック詳細シートが排他表示され、対象操作ボタン（トランスポート操作、モバイル下部アクションバー、トラックヘッダ M/S、タブ切替・閉じボタン）が 44×44px 以上であること。
        5. `/` の Fork から複製プロジェクトとして Studio が開き（`/studio/A` → `/studio/B` 切替でセッション残留なし）、リロード後も全編集内容が復元されること。
        6. `/projects` の Demo Reset（`<dialog>` 確認モーダル経由）で初期デモ ID のみ復元され、ユーザー作成・Fork 済みプロジェクトが保持されること。
        7. 不正 `:projectId` で Not Found 画面が表示されること、およびオフライン状態で `/studio/:projectId` 直接再読込が成功すること。

--------------------------------------------------------------------------------

*Drafted with EGM*
