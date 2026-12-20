# StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画

* **Author:** Pq
* **Date:** 2026-12-20
* **Predecessor:** `docs/designs/milestone0_base_ui.md`
* **Status:** Final

## Overview

Milestone 1（M1）は、Milestone 0（M0）で構築した無音 UI 骨格（`mockTransportClock`・ハードコード擬似波形・モック録音）を、外部大容量サンプルやクラウドバックエンドに依存せずブラウザ単体で動作する実音マルチトラック DAW エンジンへ置き換えるマイルストーンである。

対象ユーザーは PC（1440×900）およびモバイル（390×844、iOS Safari / Android Chrome）上で初期デモ曲の即時再生、ステップシーケンサー／オンスクリーン鍵盤／16 パッドによる発音、既存トラックに同期したマイク多重録音、実ピーク波形の視認とリロード後の録音復元を行う制作者である。M0 で確定した「60fps 再生ヘッドの React 再レンダリング 0 回（`subscribeFrame` 経由の DOM `ref` 直接更新）」「480 PPQ 整数 `ticks` 時間基準」「`Project -> Track[] -> Clip[]` と不変 `assetId` の分離」「オフライン PWA 起動」を維持したまま実音化とローカルバイナリ永続化を導入する。

## Analysis

7 つの独立 Goldfish 視点（Design / Codebase Details / Zoom-Out YAGNI / Comprehension UX / Implementation Readiness / Structural / Inventive Catalyst）による並列監査と反復精査を経て確定した構造的矛盾・解決パターン・副次トレードオフを以下に整理する。

### 1. アーキテクチャ責務分離と単一非同期ステートマシン

* **解決する課題**: 現行 `TransportPort`（`src/types/studio.ts`）は 11 個の同期メソッドで構成され、`StudioSessionProvider.tsx` のアンマウント cleanup（L133-138）も同期 `commitActiveRecording() -> transport.dispose()` 前提であり、`metronomeEnabled` は `TransportBar.tsx` L52 のローカル state に孤立している。非同期の権限待機・カウントイン・録音確定を boolean フラグ群と単一クラスへ押し込むと、再入競合や `MediaStreamTrack` 開放漏れを引き起こす。
* **確定構成（4 ポート分離＋単一 FSM）**:
  * `TransportPort`: `ClockSource` 抽象（`AudioContext.currentTime` 単一基準＋ヘッドレス／デバイス異常による停滞検知時のみ 500ms プローブ猶予後にビジュアルクロック降格）、60fps `subscribeFrame`、単一状態機械（`idle | preparingMic | countIn | playing | recording | committing`）、および診断状態（`audioStatus: 'idle' | 'running' | 'suspended' | 'interrupted' | 'fallback' | 'error'`）を管理する。
  * `AudioEnginePort`: `Project` / `Track[]` からの宣言的ミキサー同期（`Track Gain -> StereoPanner -> Master Gain + DynamicsCompressorNode リミッター -> destination`、パラメータ切替は `setTargetAtTime(..., now, 0.015)` でジッパーノイズ防止、最大同時発音数 16〜24 ボイス）、Lookahead スケジューラ、およびライブ試聴バス（`Audition Bus -> Master リミッター直結`）を担う。
  * `MicRecorderPort`: `getUserMedia` / `AudioWorklet` / レイテンシ補正 / WAV 生成を React 層から隔離し、セッション世代トークンでキャンセル・アンマウント時に必ず `MediaStreamTrack.stop()` と Worklet 切断を保証する。
  * `AssetStorePort`: `asset:demo:*` / `asset:loop:*` のオンデマンド合成キャッシュと `asset:rec:*` の IndexedDB ストアを統一 I/F で隠蔽し、M3（R2 同期）での差し替え境界を維持する。
* **iOS Safari・リアルタイム操作規約**:
  * ユーザー操作イベントの同期コールスタック内で最優先に `AudioContext.resume()` を開始してから `getUserMedia()` 待機へ進む。Safari 固有の `AudioContext.state === 'interrupted'` 検知時は安全に `pause()` し、TransportBar のインタラクティブ状態バッジからワンタップで `resume()` できるようにする。
  * Seek・Stop・Loop 折り返し・BPM 変更時は発音中／予約済み全ボイスを短時間フェードアウト停止（5ms）し、新アンカーからクリップ途中再生（`offsetSec`, `remainingDurationSec`）を含めて再スケジュールする。
  * `preparingMic` / `countIn` / `recording` 中は BPM 変更・Loop 変更・Seek・Arm 切替・クリップ削除をロックする。複数小節の `pattern` クリップ（`stepsPerBar: 16`）はクリップ区間内を 1 小節周期でループ発音する。

### 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性

* **TRIZ 矛盾**: ジッタレス PCM 収集精度（`AudioWorklet`）と将来 CSP 互換性 vs. `vite-plugin-pwa@2.0`（`generateSW` / `registerType: 'prompt'` / `navigateFallback: '/index.html'`）でのオフライン配信・長時間録音時のピーク RAM。
* **確定解決（Extraction + Preliminary Action）**:
  * Worklet は「入力 `Float32Array` を 4096 サンプル（約 85ms）単位で集計し `port.postMessage` するだけ」の極小・無依存 JS とする。将来の Cloudflare `public/_headers` 厳格 CSP（`blob:` 回避）を見据え、**`public/worklets/recorder-processor.js` 静的 JS＋Workbox プリキャッシュ明示検証を第 1 優先**とし、Gate 0 で制約が出た場合のみ `?raw` Blob をフォールバックとする。
  * メインスレッド受信時点で即座に `Int16Array` へ変換保持し、WAV 化は連続 `ArrayBuffer` 結合を避け `new Blob([wavHeader, ...int16Chunks], { type: 'audio/wav' })` で IndexedDB へ格納する（48kHz mono 16-bit で約 5.76 MB/分）。最大テイク上限は「3 分または 20 MB」の小さい方でキャップし、到達時は自動停止・自動コミット＋通知を行う。
  * **レイテンシ補正（曲頭対応含む）**: `baseLatency + outputLatency` を `0..250ms` でクランプし、`startTick > 0` の範囲で開始位置を前倒し、引き切れない分（特に `startTick === 0`）は録音 PCM 先頭サンプルから `Math.round(remainingLatencySec * sampleRate)` サンプルをトリミングする。
  * **1 小節カウントイン（M1 必須・デフォルト ON）**: 既存メトロノーム操作周りにコンパクトな ON/OFF トグルを配置（モバイル 44px・横溢れゼロ）。カウントイン中は再生ヘッドを録音開始位置へ固定し、既存トラックは鳴らさず 4 拍のクリック音と視覚カウント（1→2→3→4）のみを表示する。`Stop` / `Rec` / `Space` / `Escape` のいずれかで即キャンセルして `idle` へ復帰（IDB 書込・クリップ生成なし）、4 拍終了と同時に `recording` へ遷移する。
  * **モニター OFF 時の最小入力レベル表示**: 録音中の入力スルーはハウリング防止のため OFF 固定（`echoCancellation / noiseSuppression / autoGainControl: false`＋ヘッドホン推奨 1 行ガイド）。代わりに Worklet の 85ms チャンクから算出したピーク値を、`playheadTick` と同じく React 再レンダリング 0 回の DOM `ref` 直接更新で録音インジケータ横の小さなレベルバー／ピーク LED へ描画する。
* **副次トレードオフ**: 非圧縮 WAV は圧縮コーデック比で IndexedDB 容量消費が大きい（約 10 倍）ため、最大テイク上限とクォータ超過時の明示エラー処理・選択クリップ削除導線が必須になる。

### 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界

* **TRIZ 矛盾**: 非同期 IndexedDB（WAV `Blob`＋事前計算ピーク配列）と同期 `localStorage`（300ms デバウンス保存の `ProjectsProvider.tsx`）の整合性維持 vs. 同期 `projectReducer` の純粋性と GC 誤削除ゼロ。
* **確定解決（Beforehand Cushioning + Intermediary）**:
  * **Write-ahead＋即時フラッシュ**: 録音確定は単一調停関数に集約し、`IDB write-ahead (createdAt 付き) -> COMMIT_RECORDING -> ProjectsProvider.flushNow()` の即時同期フラッシュを直列実行する。`localStorage` 保存失敗（`quota` / `readonly`）時は IDB 側を補償削除してエラー通知する。録音中／カウントイン中の強制離脱・アンマウント時は途中データをコミットせず安全破棄する。
  * **GC の厳格ゲート**: `hydrated === true` かつ `loadStatus === 'ok' || loadStatus === 'seeded'`（`future-schema-readonly` および `recovered-corrupt` では完全抑止）を絶対条件とし、実行は「アプリ起動・ハイドレーション完了直後（録音開始前）」の単一フェーズに限定する。
  * **GC 対象と猶予保護**: 実行時にメモリではなく最新 `localStorage` を再読込して全プロジェクトの `Clip.assetId` 参照集合を構築し、`asset:rec:*` のうち「未参照 **かつ** `pendingAssetIds` 非該当 **かつ** 作成から 2 分以上の猶予期間経過済み」のレコードのみ削除する。
  * **ReadOnly・欠損耐性**: `isReadOnly === true` 時は録音・クリップ削除・ループ追加を抑止する。IndexedDB 揮発やクォータエラーで音声バイナリが欠損しているクリップは、専用ラベル（警告アイコン＋音声データ欠損）を表示して選択削除可能にし、再生時はアプリを止めず安全スキップする。
* **副次トレードオフ**: 2 分間の猶予期間中は削除済み／失敗時の孤立バイナリが一時的に IndexedDB 容量を占有する。また完全なマルチタブ分散ロックは持たず、最新 `localStorage` 再読込＋猶予期間で実務上の誤削除を防止する。

### 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形

* **TRIZ 矛盾**: デモ 4 種（`asset:demo:*`）＋ `MOCK_LOOPS` 7 種（`asset:loop:*`）を外部大容量ファイル無しで実音再生・実波形描画する体験 vs. 捨てコード肥大化、初回再生ラグ、モバイル Safari の同時 `OfflineAudioContext` 上限および RAM 上限。
* **確定解決（Segmentation + Preliminary Action + YAGNI 単一化）**:
  * **単一音源エンジンの流用**: 11 種それぞれに個別 DSP レシピを書かず、M1 の内蔵 Web Audio シンセ／ドラムプリミティブ（4 基本ドラム＋軽量ポリシンセ）をそのまま `OfflineAudioContext` へ流し、短いノート／ステップ定義テーブルだけでデモ audio とループを生成する。16 パッドも 4 基本プリミティブのピッチ／ディケイ差分で構成する。
  * **直列キュー＋2 層キャッシュ**: `OfflineAudioContext` 生成は同時実行数 1 の直列キュー＋`assetId` 単位の single-flight（in-flight Promise 共有）とする。キャッシュは「軽量ピーク配列（数 KB）」と「フル `AudioBuffer`（LRU 上限 64〜96 MB、プロジェクト切替時に非アクティブ分解放）」へ分離し、`decodeAudioData()` の `ArrayBuffer` detach 事故を回避する。
  * **鍵盤／16 パッドの試聴ルーティング**: M1 はライブ試聴用途のため、選択トラックや Mute 状態に関わらず確実に発音する **Audition バス → Master リミッター直結** に統一する（トラックバス経由は M2 の MIDI 録音導入時に対応）。

### 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性

* **時間計算の一元化（Dynamics）**: マイク録音クリップは永続データに不変の `durationSec` / `recordedBpm` を持ち、BPM 変更時も `durationTicks` を破壊更新しない。タイムライン幅・`totalTicks`・Lookahead スケジューラのすべてを `src/domain/timebase.ts` の単一純粋関数 `getEffectiveClipDurationTicks(clip, currentBpm)` に集約する。デモ audio（`asset:demo:*`）と `MOCK_LOOPS`（`asset:loop:*`）はともに `sourceBpm` ベースの `playbackRate = currentBpm / sourceBpm` 伸縮モードへ統一する。
* **M0 → M1 後方互換**:
  * `STORAGE_SCHEMA_VERSION = 1` を維持し、`Clip` の新規フィールド（`notes?` / `durationSec?` / `recordedBpm?` / `sourceBpm?`）はすべて optional 拡張とする。
  * 既に M0 で `localStorage` に保存済みのデモ MIDI クリップ（`seed-mg-clip-midi-1` / `seed-ah-clip-midi-1`）へ既知シード ID から非破壊で既定ノートを補完する。
  * `src/domain/fork.ts` の `cloneClip()` へ全追加フィールド（`notes` はディープコピー）を反映する。
  * `src/storage/projectStore.ts` の `sanitizeProject()` で新規フィールド検証とレガシー Arm 正規化（非 `audio` トラックの `armed` を `false`、複数 `audio` Arm は先頭 1 件のみ維持）を行い、`TimelineGrid` / `MixerPanel` / `BottomDock` の 3 箇所の Arm ボタン挙動を統一する。
* **選択クリップ削除 UI（PC / モバイル 390×844）**:
  * `StudioUiState.selectedClipId` を追加し、タイムライン上でクリップを選択した状態でのみ表示される最小限の「削除」ボタンを配置する（モバイルは 44×44px 以上・既存の `58dvh` 排他シート構造を崩さない）。
  * 誤削除防止のため全クリップ共通で既存のネイティブ `<dialog>`（`ModalFrame`）による 1 ステップ確認を挟む。`pattern` クリップ削除時は既存 `SequencerPanel` の「新規パターン作成 CTA（`CREATE_PATTERN_CLIP`）」へ戻る。
* **観測性とテスト基盤**:
  * 既存 `[storage]` / `[pwa]` と同形式で `[audio]` / `[recorder]` / `[asset-store]` / `[synth-cache]` に相関キー（`assetId`）付き構造化ログを出力し、非同期境界での未捕捉 Promise 拒否を禁止する。
  * `tsconfig.test.json` の `include` と `package.json` のテストスクリプトを拡張し、新設する純粋計算モジュール群を `node --test`（追加依存ゼロ）で検証する。

### Ideal Final Result (IFR)

ユーザーは初期デモ曲を開いて Space を押すだけでドラム・ベース・シンセ・オーディオの全体演奏と実ピーク波形を得られ、ヘッドホン接続で Audio トラックへワンボタン・1 小節カウントイン付きのモノラル WAV 多重録音・リアルタイム入力レベル視認・リロード復元・Fork 共有・安全なクリップ削除を行える。純粋計算ロジックはすべて `node --test` で検証され、Safari 割り込み・マイク拒否・容量枯渇・データ破損退避・ヘッドレス環境のいずれでもクラッシュやデータ破壊を起こさない。

## Goals vs. Non-Goals

* **In-Scope Goals:**
  * `AudioContext.currentTime` 単一クロック＋Lookahead スケジューラによるマルチトラック実音再生（Play/Pause/Stop/Rewind/Seek/Loop 折り返し/BPM 変更/メトロノームクリック音、停滞検知時のみビジュアルクロック降格）。
  * トラック単位の `GainNode` / `StereoPannerNode` / `isTrackAudible`（加算式 Solo 優先）・マスターリミッター反映と、M0 の 60fps 再生ヘッド再レンダリング 0 回維持。
  * 単一内蔵 Web Audio シンセ／ドラム音源によるステップシーケンサー（16×4）・下部ドック鍵盤＆16 パッドのライブ試聴（Audition バス→Master リミッター直結）・デモ `midi` クリップ（`Clip.notes?`）再生。
  * 内蔵音源流用の `OfflineAudioContext` 直列オンデマンド合成＋2 層キャッシュによるデモ audio（`asset:demo:*`）と `MOCK_LOOPS`（`asset:loop:*`）の実音再生（`playbackRate = currentBpm / sourceBpm`）および実ピーク波形描画。
  * `public/worklets/recorder-processor.js`（第 1 優先）による `AudioWorklet` モノラル 16-bit PCM WAV 多重録音（`0..250ms` クランプのレイテンシ補正＋`startTick === 0` 先頭 PCM トリム、上限 3 分／20 MB、audio 専用単一排他 Arm、モニター OFF 固定、raw マイク制約＋ヘッドホン案内、ゼロ再レンダー入力レベルバー、1 小節キャンセル可能カウントイン）。
  * 録音クリップの `playbackRate = 1.0` 固定＋`getEffectiveClipDurationTicks` による統一幅・総長・再生終端計算と BPM 乖離表示。
  * IndexedDB ローカルアセットストア（WAV `Blob`＋事前計算ピーク配列、Write-ahead → `COMMIT_RECORDING` → `flushNow()` 即時同期フラッシュ、Fork 時 `assetId` 共有）、`<dialog>` 確認付き最小「選択クリップ削除」UI、起動時単一フェーズの安全条件付き Mark-and-Sweep GC、欠損アセット／権限拒否／クォータ超過時の安全フォールバック。
  * TransportBar の実オーディオエンジン状態バッジ（Safari `'interrupted'` ワンタップ復帰含む）、M0 後方互換維持、および `node --test` + `playwright-cli` 検証ゲート。
* **Out-of-Scope Non-Goals:**
  * 外部 MIDI キーボード接続、MIDI 録音・ピアノロール編集 UI、鍵盤／パッドのトラックバス経由ルーティング、本格 EQ / コンプ / ギターアンプ / AutoPitch / オートメーション（→ Milestone 2）。
  * Cloudflare D1 / R2 クラウド同期、WAV / MP3 / MIDI ファイル書き出し・共有リンク発行（→ Milestone 3）。
  * AI Songstarter / Splitter / マスタリング推論（→ Milestone 4）およびリアルタイム共同編集（→ Milestone 5）。
  * オーディオクリップのピッチ保持タイムストレッチ、ライブマイク入力モニタリング（入力スルー）、プロジェクト削除／トラック削除 UI、新規大型フレームワークや外部大容量サンプルの追加。

## Alternatives Weighed

1. **`MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音**
   * *Rejected by author*: Chrome（WebM/Opus）と Safari（MP4/AAC）でコンテナ・コーデックとエンコード頭ズレ遅延が分裂し、M1 の拍同期精度と M3（R2 クラウド共有・Fork）でのクロスブラウザ再生互換性を損なうため却下。
2. **手動参照カウントによる Fork 共有アセット管理**
   * *Rejected by author*: クラッシュ・`future-schema-readonly`・複数タブ更新時にカウント不整合を起こしやすいため却下し、起動時単一フェーズ・猶予期間付きの Mark-and-Sweep GC を採用。
3. **`performance.now()` と `AudioContext.currentTime` のハイブリッド継続（100ms クランプ維持）**
   * *Rejected by author*: ハードウェアサンプルクロックとのドリフトおよびバックグラウンド復帰時の音ズレを構造的に起こすため却下し、`AudioContext.currentTime` 単一基準（停滞検知時のみビジュアルクロック降格）を採用。
4. **録音クリップの BPM 追従（`playbackRate` 変更によるピッチ変化）**
   * *Rejected by author*: ボーカルや生楽器の録音テイクで BPM 変更時にピッチが変わると実用にならないため却下し、録音クリップは `playbackRate = 1.0` 固定、ビルトインデモ／ループのみ `currentBpm / sourceBpm` 追従へ分離。
5. **11 種（デモ 4 種＋ループ 7 種）の個別プロシージャル DSP レシピ開発**
   * *Rejected by author (after Goldfish Zoom-Out review)*: M3 で実音源へ置き換わる捨てコード肥大化を防ぐため却下し、内蔵シンセ／ドラムプリミティブ＋短いノート／ステップ定義テーブルの単一エンジン流用を採用。
6. **録音カウントイン（1 小節）の M2 先送り**
   * *Rejected by author (after Goldfish Zoom-Out review)*: 多重録音の実用性に直結するため却下し、ヘッド固定・クリック＋4 拍表示・即キャンセルの最小仕様で M1 へ含める。
7. **`AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式**
   * *Rejected by author as primary*: 将来の Cloudflare `public/_headers` 厳格 CSP（`blob:` 制限）との衝突を避けるため第 1 優先から外し、`public/worklets/recorder-processor.js` 静的 JS＋Workbox プリキャッシュを第 1 優先（`?raw` Blob は Gate 0 制約発生時のフォールバック）とした。
8. **鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング**
   * *Rejected by author for M1*: ミュート中トラック選択時に試聴音が無音になり故障と誤認されるのを防ぐため M1 では Audition バス→Master リミッター直結とし、トラックバス接続は M2 の MIDI 録音導入時へ送る。

## Key Decisions & Staging for Next Steps

* **データ契約・後方互換**: `STORAGE_SCHEMA_VERSION = 1` 維持、`Clip` への任意フィールド追加（`notes?`, `durationSec?`, `recordedBpm?`, `sourceBpm?`）、`fork.ts` の `cloneClip()` 更新、`sanitizeProject()` のレガシー Arm 正規化、既存 M0 シード MIDI クリップの非破壊ノート補完、`getEffectiveClipDurationTicks(clip, currentBpm)` による時間計算一元化。
* **ポート分離とライフサイクル**: `TransportPort` / `AudioEnginePort` / `MicRecorderPort` / `AssetStorePort` の 4 ポート分離、単一 FSM（`idle | preparingMic | countIn | playing | recording | committing`）、`IDB write-ahead (createdAt) -> COMMIT_RECORDING -> flushNow()` 直列化、起動時単一フェーズ GC（`hydrated && (status === 'ok' || status === 'seeded')`・最新 `localStorage` 再読込・`pendingAssetIds` 保護・2 分猶予）。
* **UX・操作境界**: 1 小節カウントイン（デフォルト ON、既存メトロノーム周りトグル、ヘッド固定、`Stop/Rec/Space/Escape` 即キャンセル）、Worklet 85ms ピークの DOM `ref` 直接更新レベルバー、Audition バス直結の鍵盤／16 パッド試聴、`selectedClipId` + `<dialog>`（`ModalFrame`）確認付き最小クリップ削除（モバイル 44px+、`pattern` 削除時は Sequencer 新規作成 CTA へ復帰）。
* **段階実装と検証ゲート（`/egm-draft` での詳細化対象）**:
  * **Gate 0（スパイク）**: Vite 8 + `vite-plugin-pwa@2.0` 下での `public/worklets/recorder-processor.js` オフライン読込・Workbox プリキャッシュ検証（制約時のみ `?raw` Blob 切替）、およびヘッドレス Chromium の `AudioContext.currentTime` 停滞検知検証。
  * **Phase 1（再生・音源・実波形）**: Web Audio マルチトラック再生・ミキサー・メトロノーム・内蔵シンセ／ドラム・`OfflineAudioContext` 直列合成キャッシュ・実ピーク波形・音声ステータスバッジ・Safari `'interrupted'` 復帰。
  * **Phase 2（録音・IDB・削除・GC）**: `AudioWorklet` WAV 多重録音・カウントイン・レイテンシ補正（先頭トリム含む）・入力レベル表示・IndexedDB ストア・Write-ahead 即時フラッシュ・選択クリップ削除・安全条件付き Mark-and-Sweep GC・欠損／エラー耐性。
