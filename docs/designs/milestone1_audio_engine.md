# StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画

*   **Author:** Pq
*   **Status:** Proposed
*   **Date:** 2026-12-20
*   **Predecessor:** [milestone0_base_ui.md](./milestone0_base_ui.md) / [milestone1_concepts_brief.md](./milestone1_concepts_brief.md)

--------------------------------------------------------------------------------

## Overview

StudioFork Milestone 1（M1）は、Milestone 0（M0）で確定した無音 UI 骨格（`mockTransportClock`・ハードコード擬似波形・無音モック録音）を、外部大容量サンプルやクラウドバックエンドに依存せずブラウザ単体で完結する **Web Audio マルチトラック実音エンジン・内蔵音源・マイク多重録音・IndexedDB ローカルアセットストア・実ピーク波形描画** へ置き換える設計である。

現行スタック（React 19・TypeScript 7・Vite 8・`vite-plugin-pwa@2.0`・CSS Modules・`node --test`）に新規大型フレームワークを追加せず、M0 の 4 つの不変条件（60fps 再生ヘッドの React 再レンダリング 0 回、480 PPQ 整数 `ticks` 時間基準、`Project -> Track[] -> Clip[]` と不変 `assetId` 分離、`STORAGE_SCHEMA_VERSION = 1` オフライン PWA 起動）を壊さずに実音化とローカルバイナリ永続化を段階実装する（**Gate 0 スパイク → Phase 1 再生・音源・実波形 → Phase 2 録音・IDB・削除・GC**）。

## The Problem

M0 時点の Studio は UI 状態と永続化境界の骨格として動作するが、実音 DAW として成立させる上で以下の構造的ギャップが存在する。

1. **同期クロック契約と実音声・マイク録音の非同期衝突**: 現行 `TransportPort`（`src/types/studio.ts`）は全 11 メソッドが同期であり、`StudioSessionProvider.tsx` のアンマウント処理も同期コミット前提、`metronomeEnabled` も `TransportBar.tsx` のローカル state に孤立している。さらに `performance.now()` + 100ms クランプ方式では `AudioContext.currentTime` とドリフトし、タブ復帰時に再生ヘッドと実音がズレる。
2. **初期デモ曲・ループ・鍵盤の無音化とデータ欠落**: 初期デモ曲（`seedProjects.ts`）の `kind: 'midi'` クリップにはノート配列がなく、`asset:demo:*`（4 種）と `MOCK_LOOPS`（7 種）には実音声もピークデータもないため、`TimelineGrid.tsx` は固定配列の擬似バーを描画するのみである。
3. **クロスブラウザ録音精度と 2 ストア整合性の危険**: `MediaRecorder` は Chrome（WebM/Opus）と Safari（MP4/AAC）でコンテナと開始遅延が分裂し、将来の R2 共有・Fork で再生不能を招く。また `localStorage`（300ms デバウンス）と非同期 IndexedDB の 2 ストア構成では、録音直後の離脱や `recovered-corrupt` 退避データ参照に対する GC 誤削除リスクが生じる。
4. **モバイル Safari・ヘッドレス環境の境界条件**: iOS Safari のユーザージェスチャー同期 `AudioContext.resume()` 制約、`state === 'interrupted'` 割り込み、録音モニターによるハウリング、さらに Playwright ヘッドレス環境での `AudioContext.currentTime === 0` 停滞を明示的に処理しなければ、実機でも自動テストでも破綻する。

これらを解決するため、音声サブシステムを最小 4 ポート（`TransportPort` / `AudioEnginePort` / `MicRecorderPort` / `AssetStorePort`）と単一 FSM へ整理し、単一内蔵音源・`AudioWorklet` モノラル 16-bit WAV 録音・Write-ahead 即時フラッシュ・厳格ゲート付き Mark-and-Sweep GC を導入する。

## Goals

*   **Web Audio マルチトラック実音再生と 60fps ゼロ再描画の両立**: `AudioContext.currentTime` 単一基準＋Lookahead スケジューラで Play/Pause/Stop/Rewind/Seek/Loop 折り返し/BPM 変更/メトロノームクリック音を再生し、トラック単位の `GainNode` / `StereoPannerNode` / `isTrackAudible`（加算式 Solo 優先）およびマスターリミッターを実音反映しつつ、再生ヘッド・タイムコード・入力レベル表示の React 再レンダリングを 0 回に維持する。
*   **単一内蔵音源による即時発音と実ピーク波形**: 4 基本ドラムプリミティブ＋軽量ポリシンセをリアルタイム発音（16×4 シーケンサー、Audition バス直結の 13 鍵盤＆16 パッド、デモ `midi` クリップ）と `OfflineAudioContext` 直列オンデマンド合成（デモ audio 4 種・`MOCK_LOOPS` 7 種、`playbackRate = currentBpm / sourceBpm`）で共用し、全オーディオクリップを DPR 対応 `<canvas>` で実ピーク波形描画する。
*   **拍ズレを抑えたマイク多重録音と安全な 2 ストア永続化**: `public/worklets/recorder-processor.js`（第 1 優先）によるモノラル 16-bit PCM WAV 収録（`0..250ms` クランプのレイテンシ補正＋曲頭 `startTick === 0` 先頭トリム、上限 `min(180s, 20MB)`、audio 専用単一排他 Arm、モニター OFF 固定＋ヘッドホン推奨 1 行案内＋ゼロ再描画入力レベルバー、1 小節キャンセル可能カウントイン）を実装し、IndexedDB へ WAV `Blob`＋事前計算ピークを先行書込してから `COMMIT_RECORDING`＋`flushNow()` で即時同期フラッシュする。
*   **M0 後方互換・安全な削除／GC・フォールバック耐性**: `STORAGE_SCHEMA_VERSION = 1` を維持し、既存 M0 シード MIDI クリップへの非破壊ノート補完・`fork.ts` の新フィールド複製・レガシー Arm 正規化・`<dialog>` 確認付き選択クリップ削除・起動時単一フェーズの安全条件付き Mark-and-Sweep GC・Safari `'interrupted'` ワンタップ復帰・ヘッドレス用ビジュアルクロック降格・欠損アセット／権限拒否／クォータ超過時の安全継続を実現する。
*   **検証ゲートの通過**: Gate 0（Vite 8 + Workbox `AudioWorklet` オフライン読込・ヘッドレス停滞検知）、`npm run typecheck`・`npm run lint`・`npm run build`、追加依存ゼロの `node --test`（`tests/domain.test.ts` + `tests/audio.test.ts`）、および `playwright-cli` 検証を通過する。

## Non-Goals

*   外部 MIDI キーボード接続、MIDI 録音・ピアノロール編集 UI、鍵盤／16 パッドの選択トラックバス経由ルーティング、本格 EQ / コンプ / ギターアンプ / AutoPitch / オートメーション（→ Milestone 2）。
*   Cloudflare D1 / R2 クラウド同期、WAV / MP3 / MIDI 書き出し・共有リンク発行（→ Milestone 3）。
*   AI Songstarter / Splitter / マスタリング推論（→ Milestone 4）およびリアルタイム共同編集（→ Milestone 5）。
*   オーディオクリップのピッチ保持タイムストレッチ、録音中のライブマイク入力モニタリング（入力スルー）、プロジェクト削除・トラック削除 UI、新規大型フレームワークや外部大容量サンプルの追加。

## Open Questions

*   **Question 1（Gate 0 スパイク: Vite 8 + Workbox での `AudioWorklet` オフライン配信）**: `public/worklets/recorder-processor.js` が `vite@8.4` + `vite-plugin-pwa@2.0` のビルド成果物で Workbox プリキャッシュに含まれ、オフライン再読込後かつ `navigateFallback: '/index.html'` 環境下で `audioContext.audioWorklet.addModule('/worklets/recorder-processor.js')` が成功するかを Gate 0 冒頭で実測確定する。万一 Workbox/ブラウザ制約で失敗する場合のみ `?raw` + `Blob` URL 方式へフォールバックする。
*   **Question 2（Gate 0 スパイク: ヘッドレス Chromium の `AudioContext.currentTime` 停滞時間）**: Playwright ヘッドレス環境で `resume()` 後 `currentTime` が `0` のまま停滞する挙動に対し、500ms プローブ猶予で実機誤降格なし・テスト遅延最小を両立できるかを Gate 0 で実測確定する。

## Critical User Journeys (CUJs)

### CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する

*   **Given**: ユーザーが `/` または `/projects` から初期デモ曲（例: `Midnight Groove`、M0 で既に `localStorage` へ保存済みの環境を含む）を `/studio/:projectId` で開いている。
*   **When**: ユーザーが `Space` キーまたは再生ボタンを押し、再生中にトラックの Mute / Solo（加算式 Solo 優先）・Volume / Pan・Sequencer ステップ・メトロノーム・BPM を変更し、さらに下部ドックの鍵盤・16 パッドを押下する。
*   **Then**: ドラム（複数小節 16 ステップループ）・MIDI（ベース／シンセ）・デモ audio（`OfflineAudioContext` 合成済み）の全体が途切れず発音し、オーディオクリップ上に実ピーク波形が描画される。鍵盤・16 パッドは選択トラックの Mute 状態に関わらず Audition バス経由で即時発音し、BPM 変更でデモ audio／`MOCK_LOOPS` は小節グリッドに追従する。TransportBar バッジは実オーディオ状態を示し、再生中の React 再レンダリング回数は 0 回を維持する。

### CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する

*   **Given**: ユーザーがヘッドホンを接続し、Audio トラック 1 本の `R（Arm）` を ON（他トラックは自動解除、非 `audio` トラックの `R` は無効）にして `Rec` を押す。
*   **When**: ユーザー操作直後に `AudioContext.resume()` → `getUserMedia()` 許可を経て 4 拍カウントイン（再生ヘッド固定・既存トラック無音・`1→2→3→4` 表示）が完了し、既存トラックと同期して録音・入力レベルバーが動作した後、`Stop` または `Space` で停止する。続けてページをリロードし、さらにプロジェクトを Fork する。
*   **Then**: 録音停止時に `0..250ms` クランプのレイテンシ補正（曲頭 `startTick === 0` 時は先頭 PCM トリム含む）済みモノラル 16-bit WAV と事前計算ピーク配列が IndexedDB へ先行書込され、完了直後に `COMMIT_RECORDING`＋`flushNow()` で `localStorage` へ即時保存される。リロード直後もフルデコード無しで実ピーク波形が表示され音声再生でき、Fork 後もバイナリ複製なしで `assetId` を共有再生できる。BPM 変更時は録音クリップのピッチを保ちつつ（`playbackRate = 1.0`）描画幅と再生終端が一致し、元の BPM が控えめに表示される。

### CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う

*   **Given**: ユーザーが録音カウントイン中、またはタイムライン上に録音済み／パターンクリップを持つ状態（PC `1440×900` および Mobile `390×844`）。
*   **When**: (1) カウントイン中に `Stop` / `Rec` / `Space` / `Escape` を押す、(2) タイムライン上のクリップを選択して「削除」ボタン（または `Delete`/`Backspace`）から `<dialog>` 確認で削除する、(3) アプリを再起動する。
*   **Then**: (1) 即座に `idle` へ戻り IDB 書込・クリップ追加は一切発生しない。(2) 対象クリップのみ削除され、`pattern` クリップ削除時は `SequencerPanel` が新規作成 CTA へ戻る。(3) 起動時ハイドレーション完了後、`loadStatus === 'ok' || 'seeded'` かつ 2 分以上の猶予期間を経過し、最新 `localStorage` のどのプロジェクト（Fork 先含む）からも参照されない `asset:rec:*` のみが安全にスイープされる（`future-schema-readonly`・`recovered-corrupt` 時は一切削除されない）。

### CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する

*   **Given**: iOS Safari でバックグラウンド割り込み（`state === 'interrupted'`）が発生した状態、マイク権限が拒否（`NotAllowedError`）またはデバイス未接続（`NotFoundError`）の状態、IndexedDB の音声バイナリが揮発／クォータ超過した状態、または Playwright ヘッドレス環境。
*   **When**: ユーザーが再生・録音・クリップ閲覧を試みる。
*   **Then**: (1) Safari `'interrupted'` 時は安全に `pause()` され、状態バッジのワンタップで `resume()` 復帰できる。(2) マイク権限拒否・デバイス不在・非セキュアコンテキスト時は `idle` へ復帰し `ui.notice` に原因と対処を表示する。(3) 欠損アセットクリップはタイムライン上に警告ラベルを表示して選択削除でき、再生時はクラッシュせずスキップする。(4) ヘッドレス等で `AudioContext.currentTime` が 500ms 進まない場合のみビジュアルクロックへ降格し、状態バッジに「無音フォールバック」を明示したまま再生ヘッドと UI 検証を継続できる。

## Technical Plan (Architecture)

### 1. 4 ポート分離アーキテクチャとデータフロー

`StudioSessionProvider` と `TransportPort` への責務集中を避けるため、M1 の音声・録音・ローカルバイナリ層を以下の 4 ポートへ直交分離する。既存の `createMockTransportClock`（`src/transport/mockTransportClock.ts`）は書き直さず、ヘッドレス降格時のフォールバッククロックとしてそのまま再利用する。

```mermaid
flowchart LR
  subgraph UI["Studio UI (Zero Re-render High-Freq Path)"]
    TB["TransportBar\n(Status Badge / Count-in / Level Ref)"]
    TG["TimelineGrid\n(Playhead Ref / WaveformCanvas / Clip Select)"]
    DK["BottomDock\n(Instrument / Sequencer / Mixer)"]
  end

  subgraph State["Two-Layer React State"]
    PP["ProjectsProvider\n(useReducer / flushNow / Startup GC)"]
    SP["StudioSessionProvider (key=projectId)\n(Recording FSM Orchestrator / selectedClipId)"]
  end

  subgraph Ports["4 Orthogonal Audio/Storage Ports"]
    TP["TransportPort\n(ClockSource: AudioContext.currentTime\n+ Mock Fallback / Single FSM / rAF)"]
    AE["AudioEnginePort\n(Lookahead Scheduler / Track Gain+Pan\nMaster Limiter / Audition Bus)"]
    MR["MicRecorderPort\n(getUserMedia / AudioWorklet 4096ch\nInt16 WAV Blob / Latency Trim)"]
    AS["AssetStorePort\n(IndexedDB recordings + Peaks\n+ OfflineAudioContext Serial Cache)"]
  end

  subgraph Persist["Dual Persistence"]
    LS["localStorage (studiofork:v1:store)\nSync flush on COMMIT_RECORDING"]
    IDB["IndexedDB (studiofork-assets-v1)\nWAV Blob + Peaks + createdAt"]
  end

  SP -- "sync project/bpm/loop" --> AE
  SP -- "play/pause/stop/seek/countIn" --> TP
  SP -- "start/stop/abort mic" --> MR
  DK -- "triggerKey / triggerPad" --> AE
  TP -- "subscribeFrame (0 rerender)" --> TG
  TP -- "subscribeFrame (0 rerender)" --> TB
  MR -- "subscribeLevel (0 rerender)" --> TB
  MR -- "write-ahead WAV+peaks" --> AS
  AE -- "getAudioBuffer (LRU)" --> AS
  TG -- "getPeaks (no decode)" --> AS
  AS <--> IDB
  SP -- "COMMIT_RECORDING + flushNow" --> PP
  PP -- "sync save / startup GC read" --> LS
  PP -- "runStartupGc (ok|seeded only)" --> AS
```

### 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態

boolean フラグ乱立による再入バグを防ぐため、離散状態を単一の `TransportPhase` と `AudioEngineStatus` に集約する（既存コンポーネント互換のため `isPlaying` / `isRecording` は `phase` からの導出値として `TransportSnapshot` に残す）。

*   **`TransportPhase`**: `'idle' | 'preparingMic' | 'countIn' | 'playing' | 'recording' | 'committing'`
    *   `isPlaying = phase === 'playing' || phase === 'recording'`
    *   `isRecording = phase === 'recording'`
    *   `isInputLocked = phase === 'preparingMic' || phase === 'countIn' || phase === 'recording' || phase === 'committing'`（この間は BPM 変更・Loop 変更・Seek・Arm 切替・クリップ削除をロック）
*   **遷移規則（抜粋）**:
    *   `idle` → `play()` → `playing`（ユーザー操作コールスタック内で同期 `audioContext.resume()` を最優先発行）。
    *   `idle | playing` → `toggleRecord()` → Audio Arm 0 個なら遷移せず `ui.notice` 案内；Arm あり＆`!isReadOnly` なら同期 `audioContext.resume()` → `preparingMic`（`getUserMedia`＋Worklet 準備、再生ヘッド停止維持）。
    *   `preparingMic` → 準備成功＆`countInEnabled` → `countIn`（再生ヘッドを録音開始位置に固定、既存トラック無音、4 拍クリック＋`countInBeat: 1..4` 更新）。準備失敗（拒否／デバイス不在／非セキュア／Worklet エラー）またはキャンセル → `idle`＋`ui.notice`。
    *   `countIn` → `Stop` / `Rec` / `Space` / `Escape` / unmount → 即キャンセル（マイク停止・IDB 書込なし・クリップ生成なし）→ `idle`。4 拍完了 → `recording`（既存トラック再生＋Worklet 収録開始、ループ折り返し抑止）。
    *   `recording` → `Stop` / `Pause` / `Rec` / 最大テイク上限（`min(180s, 20MB)`）または `MAX_PROJECT_TICKS` 到達 → `committing`（Worklet 停止・マイク解放 → レイテンシ補正＋WAV/ピーク生成 → IDB write-ahead → `commitRecordingAndFlush` → `idle`）。
    *   `recording | preparingMic | countIn` 中のコンポーネント unmount / ページ強制離脱 → セッション世代トークン無効化により途中データを破棄し、`MediaStreamTrack.stop()` と Worklet 切断のみ同期実行する（壊れクリップを構造上防止）。
*   **`AudioEngineStatus`**: `'idle' | 'running' | 'suspended' | 'interrupted' | 'fallback' | 'error'`
    *   TransportBar のステータスバッジは `suspended` / `interrupted` 時にクリック可能なボタンとなり、ワンタップで `audioContext.resume()` を呼ぶ。
    *   ヘッドレス判定: `AudioContext` コンストラクタ不可、または `play()` 開始から `500ms` 経過しても `audioContext.currentTime` が前進しない場合に `createMockTransportClock` へ降格して `audioStatus = 'fallback'` を表示する（次回ユーザー操作時または `currentTime` 前進検知時に実音声へ復帰可能）。
    *   バックグラウンドタブ対策: `visibilitychange` で非表示からの復帰時に Lookahead 窓が 250ms 超遅延していた場合は過去イベントを一斉発火せず現在 `audioContext.currentTime` へ再同期する。

### 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ

*   **オーディオグラフ**:
    *   各トラック: `TrackSource -> TrackGainNode -> TrackStereoPannerNode -> MasterGainNode -> DynamicsCompressorNode (Limiter: threshold -1dB, ratio 12, attack 0.003, release 0.1) -> destination`。
    *   Track の `volume` / `pan` / `isTrackAudible(track, tracks)` 変化時は `param.setTargetAtTime(target, now, 0.015)` でジッパーノイズを防止する。
    *   ライブ試聴: `InstrumentPanel`（13 鍵盤・16 パッド）は `AuditionGainNode -> MasterGainNode -> Limiter -> destination` へ直結し、選択トラックの Mute 状態に関わらず確実に発音する。
*   **単一内蔵音源（`src/audio/synthPrimitives.ts`）**:
    *   `BaseAudioContext` 抽象を受け取るため、リアルタイム `AudioContext` と `OfflineAudioContext` の双方で同一コードを実行する。
    *   **ドラム 4 基本プリミティブ**: `kick`（サイン波ピッチエンベロープ）、`snareClap`（バンドパスノイズ＋短ボディトーン）、`hatCymbal`（ハイパスノイズ／金属比オシレータ）、`perc`（ピッチ付きトライアングル／サイン）。シーケンサー 4 行（`Kick/Snare/Hi-Hat/Clap`）と 16 パッドすべてをこの 4 プリミティブのピッチ・ディケイ・フィルタ係数差分で賄う。
    *   **ポリシンセ**: オシレータ（`sawtooth` / `triangle` / `sine`）＋ローパスフィルタ＋ADSR エンベロープ。同時発音数は最大 20 ボイス（超過時は最古ボイスを 5ms フェードで奪取）。
*   **`OfflineAudioContext` オンデマンド合成と 2 層キャッシュ（`src/audio/builtinSynthCache.ts`）**:
    *   `asset:demo:*`（4 種）と `asset:loop:*`（7 種）は `seedProjects.ts` 内の短いノート／ステップ定義テーブル（`BUILTIN_AUDIO_RECIPES`）から `synthPrimitives` 経由で `OfflineAudioContext` レンダリングする。
    *   Safari の同時コンテキスト上限を避けるため **同時実行数 1 の直列キュー**＋**`assetId` 単位の single-flight（in-flight Promise 共有）** で実行する。
    *   キャッシュは **軽量ピーク層（`Map<assetId, Float32Array>`、256〜1024 点、常駐）** と **フル `AudioBuffer` 層（LRU 上限 64 MB、プロジェクト切替時に非アクティブプロジェクト分を解放）** に分離する。

### 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一

*   **Worklet とメモリ経済性**:
    *   `public/worklets/recorder-processor.js` は外部 import 一切なしの最小 JS で、入力モノラル ch0 を 4096 サンプル（約 85ms）ごとに集計し、`{ samples: Float32Array, peak: number }`（Transferable）を `port.postMessage` するのみ。
    *   メイン側 `micRecorder.ts` は受信チャンクを即座に `Int16Array` へ量子化保持し、同時に `peak` を `subscribeMicLevel`（DOM `ref` 直接更新）へ流す。録音終了時は `new Blob([wavHeader, ...trimmedInt16Chunks], { type: 'audio/wav' })` で連続結合コピーを避けて IndexedDB へ書き込む。
    *   最大テイク上限は `min(180 秒, 20 MB)` とし、到達時は自動停止・自動コミット＋通知を行う。
*   **レイテンシ補正（`src/audio/wavCodec.ts`）**:
    *   総レイテンシ `rawLatencySec = (ctx.baseLatency ?? 0) + (ctx.outputLatency ?? 0)` を `clampedLatencySec = Math.min(0.25, Math.max(0, rawLatencySec))` でクランプする。
    *   `latencyTicks = secondsToTicks(clampedLatencySec, bpm)` を算出し、録音開始位置 `rawStartTick` から前倒し可能な `shiftTicks = Math.min(rawStartTick, latencyTicks)` を引いて `adjustedStartTick = rawStartTick - shiftTicks` とする。
    *   前倒しできなかった残り遅延 `remainingLatencySec = clampedLatencySec - ticksToSeconds(shiftTicks, bpm)`（特に `rawStartTick === 0` の場合）は、録音 PCM 先頭から `trimSamples = Math.round(remainingLatencySec * sampleRate)` サンプルをトリミングする。トリミング後に残尺が `MIN_CLIP_TICKS` 未満（または 0 サンプル）の場合はクリップを破棄して通知する。
*   **クリップ時間契約の一元化（`src/domain/timebase.ts`）**:
    *   `getEffectiveClipDurationTicks(clip, currentBpm)`: `clip.kind === 'audio' && typeof clip.durationSec === 'number' && clip.sourceBpm === undefined`（＝マイク録音、`playbackRate = 1.0` 固定）のとき `Math.max(MIN_CLIP_TICKS, secondsToTicks(clip.durationSec, currentBpm))` を返し、それ以外（`pattern` / `midi` / `sourceBpm` を持つデモ＆ループ）は `clip.durationTicks` を返す。
    *   `TimelineGrid` のクリップ幅・`totalTicks`・`HomePage` のプレビューバー・Lookahead スケジューラのすべてがこの単一関数を経由する。
    *   デモ audio（`asset:demo:*`）と `MOCK_LOOPS`（`asset:loop:*`）は `playbackRate = currentBpm / clip.sourceBpm` でグリッドに追従し、マイク録音は `playbackRate = 1.0` 固定（`currentBpm !== clip.recordedBpm` 時はクリップ上に元 BPM バッジを表示）とする。

### 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）

`src/types/studio.ts` は `erasableSyntaxOnly: true` / `verbatimModuleSyntax: true` に準拠し `enum` を使わない。

```ts
export interface MidiNote {
  readonly startTick: Tick // クリップ先頭からの相対 tick
  readonly durationTicks: Tick
  readonly pitch: number // MIDI ノート番号 (0..127)
  readonly velocity?: number // 0.0..1.0 (既定 0.8)
}

export interface Clip {
  readonly id: string
  readonly kind: ClipKind
  readonly name: string
  readonly startTick: Tick
  readonly durationTicks: Tick
  readonly assetId: string | null
  readonly pattern?: StepPattern
  readonly notes?: readonly MidiNote[] // kind === 'midi' 用の最小ノート列 (M1)
  readonly durationSec?: number // マイク録音の実秒数 (playbackRate = 1.0 正本)
  readonly recordedBpm?: number // マイク録音時の BPM (乖離表示用)
  readonly sourceBpm?: number // デモ audio / MOCK_LOOPS の原曲 BPM (playbackRate 追従用)
}

export type TransportPhase =
  | 'idle'
  | 'preparingMic'
  | 'countIn'
  | 'playing'
  | 'recording'
  | 'committing'

export type AudioEngineStatus =
  | 'idle'
  | 'running'
  | 'suspended'
  | 'interrupted'
  | 'fallback'
  | 'error'

export interface TransportSnapshot {
  readonly phase: TransportPhase
  readonly audioStatus: AudioEngineStatus
  readonly isPlaying: boolean
  readonly isRecording: boolean
  readonly bpm: number
  readonly loop: LoopRange
  readonly metronomeEnabled: boolean
  readonly countInEnabled: boolean
  readonly countInBeat: number | null // countIn 中のみ 1..4
}

export interface RecordingAssetRecord {
  readonly assetId: string
  readonly wavBlob: Blob
  readonly peaks: readonly number[] // 正規化 0..1 ピーク配列 (既定 512..1024 点)
  readonly durationSec: number
  readonly sampleRate: number
  readonly byteLength: number
  readonly createdAt: number
}
```

### 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ

*   **Write-ahead + 即時同期フラッシュ**:
    1. `assetStore.putRecording(record)` で IndexedDB（DB: `studiofork-assets-v1`, Store: `recordings`）へ先行書込（`pendingAssetIds` に登録）。
    2. 成功後に `ProjectsProvider.commitRecordingAndFlush(projectId, [{ trackId, clip }])` を呼び、`COMMIT_RECORDING` dispatch 直後に 300ms デバウンスをバイパスして `localStorage` へ同期書き込みする。
    3. `localStorage` 書込が `quota` / `readonly` / `security` で失敗した場合は `assetStore.deleteRecording(assetId)` で補償削除し、ユーザーへエラー通知する。
*   **Mark-and-Sweep GC（起動時単一フェーズ）**:
    *   実行条件: `hydrated === true` **かつ** `loadStatus === 'ok' || loadStatus === 'seeded'`（`future-schema-readonly` および `recovered-corrupt` では完全抑止）。
    *   実行手順: 最新 `localStorage`（`studiofork:v1:store`）を再読込して全プロジェクト（Fork 先含む）の `Clip.assetId` 参照集合を作成し、`selectOrphanRecAssets(records, referencedIds, pendingAssetIds, now, 120_000)` で「`asset:rec:*` かつ未参照 かつ `pendingAssetIds` 非該当 かつ作成から 2 分（`120_000ms`）以上経過」のレコードのみ削除する。
*   **選択クリップ削除 UI（PC / Mobile 390×844）**:
    *   `StudioUiState` に `selectedClipId: string | null` を追加（トラック切替・クリップ削除・プロジェクト切替時にクリア）。
    *   クリップ選択中（かつ `!isReadOnly` かつ `!isInputLocked`）のみ表示される最小限の「クリップ削除」ボタンをタイムラインツールバー／ヘッダ近傍に配置（モバイル 44×44px 以上、`58dvh` 排他シート構造を崩さない）。PC では入力欄・`<dialog>`・録音中を除き `Delete`/`Backspace` にも対応。
    *   全クリップ共通で既存 `ModalFrame`（`<dialog>`）による 1 ステップ削除確認を挟む。`pattern` クリップ削除時は既存 `SequencerPanel` の「新規パターンクリップを作成」CTA へ戻る。
*   **構造化ログ（観測性）**:
    *   既存 `[storage]` / `[pwa]` に揃え、`[audio]` / `[recorder]` / `[asset-store]` / `[synth-cache]` でイベント・エラー分類・相関キー `assetId` を出力し、`StudioSessionProvider` の全非同期境界を `try/catch` で包んで `UnhandledPromiseRejection` をゼロにする。

## Alternatives Considered

### Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音

*   **Pros**: 実装が数十行で済み、圧縮により IndexedDB 容量消費が非圧縮 WAV の約 1/10 に抑えられる。
*   **Cons**: Chrome（WebM/Opus）と Safari（MP4/AAC）でコンテナ・コーデックとエンコード開始パディング遅延（数 10〜100ms）が分裂し、M1 の多重録音同期と M3（R2 クラウド共有・Fork）のクロスブラウザ再生互換性を損なう。
*   **Reason for Rejection**: Rejected by author: 拍ズレ防止と将来のクロスブラウザ共有互換性を優先し、`AudioWorklet` モノラル 16-bit PCM WAV 収録を採用した。

### Alternative B: 手動参照カウントによる Fork 共有アセット管理

*   **Pros**: クリップ削除時に全プロジェクト走査せず参照数 0 で即時削除できる。
*   **Cons**: クラッシュ・`future-schema-readonly`・複数タブ更新・`RESET_SEED_DEMOS` 時にカウントがズレやすく、Fork 共有中のアセットを誤削除する事故リスクが高い。
*   **Reason for Rejection**: Rejected by author: 不変 `assetId` と起動時単一フェーズの猶予付き Mark-and-Sweep GC の方が構造的に安全であるため却下した。

### Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）

*   **Pros**: 既存 `mockTransportClock.ts` からの差分が小さい。
*   **Cons**: OS 時計とオーディオハードウェアサンプルクロックのドリフト、およびバックグラウンド復帰時の 100ms クランプにより再生ヘッドと実音が恒久的にズレる。
*   **Reason for Rejection**: Rejected by author: `AudioContext.currentTime` 単一基準（停滞検知時のみ既存 `mockTransportClock` へ降格）を採用した。

### Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）

*   **Pros**: デモ audio やループと同一の伸縮ロジックで扱える。
*   **Cons**: ボーカルや生楽器の録音テイクで BPM 変更時に音程（ピッチ）が変わり実用にならない。
*   **Reason for Rejection**: Rejected by author: 録音クリップは `playbackRate = 1.0` 固定＋`durationSec` 基準描画、ビルトインデモ／ループのみ `currentBpm / sourceBpm` 追従へ分離した。

### Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発

*   **Pros**: パートごとに専用の合成音色を作り込める。
*   **Cons**: M3 で実音源へ置き換わる捨てコードが数百行発生し、開発・保守コストに見合わない。
*   **Reason for Rejection**: Rejected by author (after Goldfish Zoom-Out review): 内蔵シンセ／ドラムプリミティブ＋短いノート／ステップ定義テーブルの単一エンジン流用を採用した。

### Alternative F: 録音カウントイン（1 小節）の M2 先送り

*   **Pros**: `countIn` 状態とキャンセル導線を省き M1 の状態機械を小さくできる。
*   **Cons**: クリックなし・即録音開始では実マイク多重録音の頭合わせが実用にならない。
*   **Reason for Rejection**: Rejected by author (after Goldfish Zoom-Out review): ヘッド固定・4 拍クリック＆表示・即キャンセルの最小仕様で M1 へ含める。

### Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式

*   **Pros**: アプリ JS バンドルへ同梱されるため別ファイルのプリキャッシュ漏れが起きない。
*   **Cons**: 将来 Cloudflare Pages 等の `public/_headers` で厳格な CSP（`blob:` 禁止）を適用した際に Worklet 読込がブロックされる。
*   **Reason for Rejection**: Rejected by author as primary: `public/worklets/recorder-processor.js` 静的 JS＋Workbox プリキャッシュを第 1 優先とし、`?raw` Blob は Gate 0 で制約が発生した場合のみのフォールバックとした。

### Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング

*   **Pros**: 選択トラックの Volume / Pan 設定が試聴音へ即反映される。
*   **Cons**: ミュート中のトラックを選択した状態で鍵盤を押すと無音になり、故障と誤認されやすい。
*   **Reason for Rejection**: Rejected by author for M1: M1 は Audition バス→Master リミッター直結とし、トラックバス経由は M2 の MIDI 録音導入時へ送る。

--------------------------------------------------------------------------------

## Non-Functional Requirements

*   **Performance & Latency**:
    *   再生ヘッド・タイムコード・録音入力レベルバーの 60fps 更新はすべて `subscribeFrame` / `subscribeMicLevel` 経由の DOM `ref` 直接更新とし、再生／録音中の React コンポーネント再レンダリング回数を 0 回に保つ。
    *   Lookahead スケジューラは `25ms` 間隔・`120ms` 先読み窓とし、トラックパラメータ変更は `setTargetAtTime(..., now, 0.015)`、Seek/Stop/BPM 変更時のキャンセルは `5ms` フェードアウトでクリックノイズを防止する。
    *   `AudioBuffer` メモリキャッシュは LRU 上限 `64 MB`（プロジェクト切替時に非アクティブ分を解放）、1 テイク録音上限は `min(180s, 20MB)`（48kHz mono 16-bit で約 5.76 MB/分）に制限し、iOS Safari の Jetsam（OOM 強制終了）を防止する。
*   **Security & Privacy**:
    *   マイク権限（`getUserMedia`）はユーザーが `Rec` を明示押下した時のみ要求し、録音停止・キャンセル・アンマウント時は即座に `MediaStreamTrack.stop()` でハードウェア占有を解放する。
    *   録音音声はすべてブラウザ内 IndexedDB のみに保存し、M1 では外部サーバーへ送信しない。
    *   Worklet は静的 JS（`public/worklets/recorder-processor.js`）を第 1 優先とし、将来の厳格 CSP と両立させる。
*   **Rollout & Rollback Safety**:
    *   `STORAGE_SCHEMA_VERSION = 1` を維持し、新規 `Clip` フィールドはすべて optional 拡張とするため、M0 既存データの移行失敗や M0 へのロールバック時の `future-schema-readonly` 誤発動を起こさない。
    *   既存 M0 `localStorage` に保存済みのデモ MIDI クリップは非破壊でデフォルトノートを補完し、レガシーの複数／非 `audio` Arm はロード時正規化で安全に吸収する。
    *   `future-schema-readonly`・`recovered-corrupt` のいずれの状態でも GC および破壊的書込を完全抑止する。

--------------------------------------------------------------------------------

## Detailed Implementation Plan

ファイル総数: **36 ファイル**（新規作成 **12** / 既存変更 **24**）。内訳は **Gate 0 + Phase 1: 22 ファイル（新規 7 / 変更 15）**、**Phase 2 新規対象: 14 ファイル（新規 5 / 変更 9）＋ Phase 1 からの拡張 6 ファイル**。既存 `src/transport/mockTransportClock.ts` はフォールバッククロックとしてそのまま再利用する（変更不要）。

### Target Files to Create/Modify

#### Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）

1. **`public/worklets/recorder-processor.js`** (Create)
   *   **Type / Scope**: Static AudioWorklet Processor (Zero Dependencies)
   *   **Proposed Changes**: `AudioWorkletProcessor` を継承する最小プロセッサ `studiofork-recorder-processor` を実装。入力 `inputs[0][0]` を 4096 サンプル（約 85ms）のリングバッファへ蓄積し、満杯時または停止メッセージ受信時に `{ type: 'chunk', samples: Float32Array, peak: number }` を Transferable 転送で `port.postMessage` する。
   *   **Rationale**: 将来の厳格 CSP とオフライン PWA 配信に両立し、PCM 量子化・WAV 生成をメイン側の純粋 TS テスト対象へ分離するため。

2. **`vite.config.ts`** (Modify)
   *   **Type / Scope**: Vite 8 / `vite-plugin-pwa@2.0` Build Configuration
   *   **Proposed Changes**: `includeAssets`（または `workbox.globPatterns`）に `worklets/recorder-processor.js` を明示登録し、`workbox.navigateFallbackDenylist` へ `/^\/worklets\//` を追加してオフライン時に `/index.html` へ誤フォールバックしないようにする。
   *   **Rationale**: Gate 0 スパイクでオフライン PWA 再読込後の `audioWorklet.addModule('/worklets/recorder-processor.js')` 成功を保証するため。

---

#### Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）

3. **`src/types/studio.ts`** (Modify)
   *   **Type / Scope**: Core TypeScript Schema & 4-Port Interfaces
   *   **Proposed Changes**: `STORAGE_SCHEMA_VERSION = 1` 維持のまま、`MidiNote`, `Clip` の optional 拡張（`notes?`, `durationSec?`, `recordedBpm?`, `sourceBpm?`）, `TransportPhase`, `AudioEngineStatus`, `TransportSnapshot`（`phase`, `audioStatus`, `metronomeEnabled`, `countInEnabled`, `countInBeat` 追加）, `RecordingAssetRecord`, `TransportPort`（`setMetronomeEnabled`, `setCountInEnabled`, `resumeAudio`, `setPhase` 拡張）, `AudioEnginePort`, `MicRecorderPort`, `AssetStorePort`, `StudioUiState.selectedClipId` を定義する。
   *   **Rationale**: 4 ポート分離・単一 FSM・後方互換データ契約の単一ソースを確定するため。

4. **`src/domain/timebase.ts`** (Modify)
   *   **Type / Scope**: Pure Domain Timebase (`node --test`)
   *   **Proposed Changes**: `getEffectiveClipDurationTicks(clip, currentBpm): Tick`（マイク録音は `secondsToTicks(clip.durationSec, currentBpm)`、その他は `clip.durationTicks`）と、秒基準アンカー再基準化 `rebaseAudioAnchor(anchorTick, anchorAudioSec, nowAudioSec, currentBpm)` を追加する。
   *   **Rationale**: タイムライン幅・総長・スケジューラのクリップ尺計算を 1 関数へ統一し、秒精度クロックでの BPM 変更誤差を防ぐため。

5. **`src/domain/seedProjects.ts`** (Modify)
   *   **Type / Scope**: Seed Data, MIDI Demo Notes & Built-in Synth Recipes
   *   **Proposed Changes**: `seed-mg-clip-midi-1`（Analog Bass）・`seed-ah-clip-midi-1`（Poly Synth）へ `notes: MidiNote[]` を追加し、既存 M0 `localStorage` 向け補完辞書 `DEFAULT_SEED_MIDI_NOTES` を公開する。デモ audio 4 種（`asset:demo:*`）に `sourceBpm`（118 / 126 / 92）を付与し、デモ audio 4 種＋`MOCK_LOOPS` 7 種を内蔵シンセ／ドラムで合成するための短いノート／ステップ定義テーブル `BUILTIN_AUDIO_RECIPES` を定義する。
   *   **Rationale**: 初期デモを開いて Space を押した瞬間に全トラックが鳴る体験と、捨てコードを抑えた単一音源合成を実現するため。

6. **`src/domain/fork.ts`** (Modify)
   *   **Type / Scope**: Pure Domain Fork Logic (`node --test`)
   *   **Proposed Changes**: `cloneClip()` で `notes`（配列と各オブジェクトのディープコピー）、`durationSec`、`recordedBpm`、`sourceBpm` を保持するよう更新する。
   *   **Rationale**: Fork 時に MIDI ノートや録音・ループの BPM メタがサイレント欠落するバグを防ぐため。

7. **`src/storage/projectStore.ts`** (Modify)
   *   **Type / Scope**: Persistence Adapter & M0 Backward Compatibility (`node --test`)
   *   **Proposed Changes**: `sanitizeProject()` で `Clip` の optional フィールド（`notes`, `durationSec`, `recordedBpm`, `sourceBpm`）を有限数・範囲チェックし、`isSeedDemo === true` かつ `notes === undefined` の既知デモ MIDI クリップへ `DEFAULT_SEED_MIDI_NOTES` を非破壊補完する。あわせてレガシーデータの Arm 正規化（非 `audio` は `armed: false`、複数 `audio` は先頭 1 件のみ維持）を行う。
   *   **Rationale**: M0 既存ユーザーの `localStorage` を破壊せずに M1 の新仕様へ安全移行するため。

8. **`src/audio/scheduler.ts`** (Create)
   *   **Type / Scope**: Pure Lookahead Event Extractor (`node --test`)
   *   **Proposed Changes**: ブラウザ API 非依存の純粋関数 `collectScheduledEvents(project, windowStartTick, windowEndTick, options)` を実装。メトロノーム拍イベント、複数小節 `pattern` クリップの 1 小節周期 16 ステップイベント、`midi` ノートイベント、`audio` クリップ開始およびシーク途中開始（`offsetSec`, `remainingDurationSec`, `playbackRate`）をループ折り返し境界跨ぎを含めて抽出する。
   *   **Rationale**: Lookahead スケジューラの境界条件を `node --test` で決定論的に検証可能にするため。

9. **`src/audio/peaks.ts`** (Create)
   *   **Type / Scope**: Pure Waveform Peak Downsampler (`node --test`)
   *   **Proposed Changes**: `computePeaksFromSamples(samples: Float32Array, targetBins?: number): number[]`（既定 512〜1024 ビン、正規化 `0..1`、空・非有限値安全処理）を実装する。
   *   **Rationale**: 合成キャッシュとマイク録音の両方で同一のピーク抽出アルゴリズムを共用・テストするため。

10. **`src/audio/synthPrimitives.ts`** (Create)
    *   **Type / Scope**: Unified Built-in Web Audio Synth & Drum Engine
    *   **Proposed Changes**: `BaseAudioContext` に対し、4 基本ドラムプリミティブ（Kick / Snare-Clap / Hat-Cymbal / Pitched Perc）によるシーケンサー 4 行・16 パッド発音、軽量ポリシンセ（MIDI ノート・13 鍵盤押下／リリース対応、最大 20 ボイス制限・最古ボイス奪取）、およびメトロノーム／カウントインクリック音（1 拍目アクセント）を提供する。
    *   **Rationale**: リアルタイム発音と `OfflineAudioContext` 合成で音源コードを二重化しないため。

11. **`src/audio/builtinSynthCache.ts`** (Create)
    *   **Type / Scope**: On-Demand `OfflineAudioContext` Serial Synthesis & 2-Layer Cache
    *   **Proposed Changes**: `BUILTIN_AUDIO_RECIPES` から `synthPrimitives` 経由で `OfflineAudioContext`（同時実行数 1 の直列キュー＋`assetId` 単位 single-flight Promise 共有）を実行し、軽量ピーク層（常駐）と `AudioBuffer` LRU キャッシュ（上限 64 MB、プロジェクト切替時解放）および `[synth-cache]` 構造化ログを管理する。
    *   **Rationale**: Safari の同時 `OfflineAudioContext` 上限超過と初回再生時のメモリスパイク・重複合成を防ぐため。

12. **`src/audio/webAudioEngine.ts`** (Create)
    *   **Type / Scope**: `TransportPort` + `AudioEnginePort` Implementation
    *   **Proposed Changes**: `AudioContext.currentTime` 単一基準クロック（500ms 停滞検知時のみ既存 `createMockTransportClock` へ降格）、単一 FSM、トラック別 `GainNode` + `StereoPannerNode`（`isTrackAudible` 連動、`setTargetAtTime(..., now, 0.015)`）→ `MasterGain` → `DynamicsCompressorNode`、Audition バス直結（鍵盤／16 パッド）、Lookahead タイマー（25ms 周期・120ms 先読み、タブ復帰 250ms 超遅延時再同期）、Seek/Stop/BPM 変更時 5ms フェードアウトキャンセル、Safari `'interrupted'` 検知時安全 `pause()`、`[audio]` 構造化ログを実装する。
    *   **Rationale**: M0 の 60fps ゼロ再描画契約を維持したまま実音マルチトラック再生へ差し替えるため。

13. **`src/components/studio/WaveformCanvas.tsx`** (Create)
    *   **Type / Scope**: Studio UI Component (DPR Canvas Real Peak Renderer)
    *   **Proposed Changes**: `assetId` / `peaks` / `status`（`'loading' | 'ready' | 'missing'`）を受け取り、DPR 対応 `<canvas>` で対称ピーク波形を描画する。読込中は控えめなプレースホルダ、欠損アセット時は警告アイコン＋「音声データ欠損」ラベルを表示する。
    *   **Rationale**: `TimelineGrid` のハードコード擬似バーを実ピーク波形と欠損可視化へ置き換えるため。

14. **`src/components/studio/TransportBar.tsx`** & **`src/components/studio/TransportBar.module.css`** (Modify — Phase 1 / Phase 2 で拡張)
    *   **Type / Scope**: Studio Zone 1 (Audio Status Badge, Metronome, BPM Lock)
    *   **Proposed Changes**: Phase 1 で「無音プレビュー（M0）」バッジを実オーディオ状態バッジ（`suspended`/`interrupted` 時はワンタップ `resume()` ボタン、`fallback` 時は「無音フォールバック」明示）へ置換し、既存メトロノームボタンを `TransportPort` へ結線、録音・カウントイン中の BPM/Loop 入力をロックする。Phase 2 でカウントイン ON/OFF トグル・`1→2→3→4` 表示・DOM `ref` 入力レベルバー・ヘッドホン推奨 1 行案内を追加する。
    *   **Rationale**: 実音声状態の誠実な可視化、Safari 復帰導線、メトロノーム実音化を提供するため。

15. **`src/components/studio/TimelineGrid.tsx`** & **`src/components/studio/TimelineGrid.module.css`** (Modify — Phase 1 / Phase 2 で拡張)
    *   **Type / Scope**: Studio Zone 2 & 3 (Unified Clip Width, Real Waveform)
    *   **Proposed Changes**: Phase 1 で `totalTicks` とクリップ `widthPx` を `getEffectiveClipDurationTicks(clip, project.bpm)` へ統一、`ClipVisual` のオーディオ擬似バーを `WaveformCanvas` へ置換、`currentBpm !== clip.recordedBpm` 時の元 BPM バッジを追加する。Phase 2 でクリップ選択ハイライト・選択時限定「削除」ボタン＋`ModalFrame` 確認・非 `audio` トラックの `R` 無効化を追加する。
    *   **Rationale**: 実音尺とタイムライン視覚幅の一致・実ピーク波形描画・欠損表示を実現するため。

16. **`src/components/studio/dock/InstrumentPanel.tsx`** (Modify)
    *   **Type / Scope**: Studio Zone 4 — Instrument Tab (Tier 2 → Tier 1 Live Audition)
    *   **Proposed Changes**: 13 鍵盤（`pointerdown` 発音 / `pointerup`・`pointerleave`・`pointercancel` リリース）と 16 ドラムパッドを `StudioSessionProvider` 経由の Audition バス発音へ接続し、「無音プレビュー（M0）」文言を実発音表示へ更新する。
    *   **Rationale**: 鍵盤・16 パッドのリアルタイム発音をミュート状態に左右されず提供するため。

17. **`src/components/studio/drawer/LoopsTab.tsx`** (Modify)
    *   **Type / Scope**: Studio Zone 5 — Loops Tab
    *   **Proposed Changes**: `handleAddLoop` で生成する `Clip` に `sourceBpm: loop.bpm` を付与し、`isReadOnly` または録音ロック中は追加ボタンを無効化する。
    *   **Rationale**: 挿入したループがプロジェクト BPM に正しく追従し、読み取り専用時に破損を防げるようにするため。

18. **`src/pages/HomePage.tsx`** (Modify)
    *   **Type / Scope**: Route `/` Home Feed
    *   **Proposed Changes**: M0 残存の「無音プレビュー（M0 / 音声エンジン未接続）」表記を「Web Audio 実音対応（ローカル保存）」へ更新し、`TrackPreviewBars` のクリップ尺計算を `getEffectiveClipDurationTicks` へ揃える。
    *   **Rationale**: M1 リリース後にホーム画面へ古い無音表記が残る矛盾を防ぐため。

19. **`src/state/studioSessionContext.ts`** & **`src/state/StudioSessionProvider.tsx`** (Modify — Phase 1 / Phase 2 で拡張)
    *   **Type / Scope**: Studio Session Orchestrator
    *   **Proposed Changes**: Phase 1 で `createMockTransportClock` を `webAudioEngine` へ差し替え、`project`（tracks / bpm / loop）宣言的同期、同期ジェスチャー内 `resume()`、メトロノーム切替、Audition 発音ハンドラ、ピーク取得、全非同期境界の `try/catch`＋`ui.notice` 通知を実装する。Phase 2 で `selectedClipId`・カウントイン・録音 FSM 調停・Write-ahead 即時フラッシュ・unmount 安全破棄・`subscribeMicLevel`・`deleteSelectedClip` を追加する。
    *   **Rationale**: React 層と 4 ポート間の境界を一元化し、非同期例外やアンマウント漏洩を防ぐため。

---

#### Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）

20. **`src/audio/wavCodec.ts`** (Create)
    *   **Type / Scope**: Pure PCM / WAV Codec & Latency Compensation (`node --test`)
    *   **Proposed Changes**: `float32ToInt16(samples)`, `createWavHeader(dataByteLength, sampleRate, channels)`, `trimInt16Chunks(chunks, trimSamples)`, `computeLatencyCompensation(rawStartTick, rawLatencySec, bpm, sampleRate)`（`0..250ms` クランプ、`startTick` 前倒し＋残り先頭トリムサンプル数算出）、および WAV ヘッダ検証関数を純粋 TS で実装する。
    *   **Rationale**: 録音精度と標準 WAV バイナリ形式をブラウザ非依存のユニットテストで保証するため。

21. **`src/audio/micRecorder.ts`** (Create)
    *   **Type / Scope**: `MicRecorderPort` Implementation
    *   **Proposed Changes**: `getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })`、`public/worklets/recorder-processor.js` 読込、85ms チャンクの即時 `Int16Array` 変換・レベル通知コールバック（DOM `ref` 用）、`min(180s, 20MB)` 上限監視・自動停止コールバック、セッション世代トークンによる `MediaStreamTrack.stop()` と Worklet 確実切断、`new Blob([wavHeader, ...trimmedInt16Chunks], { type: 'audio/wav' })` 生成、および `[recorder]` 構造化ログ（相関キー `assetId`）を実装する。
    *   **Rationale**: マイク占有漏れ・RAM スパイク・非同期再入競合を React 層から完全に隔離するため。

22. **`src/storage/assetGc.ts`** (Create)
    *   **Type / Scope**: Pure Mark-and-Sweep GC Extractor (`node --test`)
    *   **Proposed Changes**: `collectReferencedAssetIds(projects)` と `selectOrphanRecAssets(records, referencedIds, pendingAssetIds, now, graceMs = 120_000)`（`asset:rec:*` のみ対象、未参照かつ進行中非該当かつ猶予経過済みのみ抽出）を実装する。
    *   **Rationale**: Fork 共有アセット誤削除や write-ahead 直後の誤回収を純粋テストで確実に防ぐため。

23. **`src/storage/assetStore.ts`** (Create)
    *   **Type / Scope**: `AssetStorePort` Implementation (IndexedDB + Built-in Cache Bridge)
    *   **Proposed Changes**: IndexedDB（DB `studiofork-assets-v1` / Store `recordings`）の CRUD（`putRecording`, `deleteRecording`, `listRecordingMeta`, `getPeaks`, `getAudioBuffer`［オンデマンド `decodeAudioData(buf.slice(0))`＋LRU キャッシュ］）と `builtinSynthCache` を統合し、`runStartupGc`（`[asset-store]` 構造化ログ付き）および `QuotaExceededError` / `SecurityError` / 欠損アセット分類を実装する。
    *   **Rationale**: `asset:rec:*` と `asset:demo:*`/`asset:loop:*` を単一 I/F で扱い、リロード時の高速波形描画と M3 クラウド同期差し替え境界を確保するため。

24. **`src/domain/projectReducer.ts`** (Modify)
    *   **Type / Scope**: Pure Domain Reducer (`node --test`)
    *   **Proposed Changes**: `TOGGLE_ARM` を `track.kind === 'audio'` 限定かつ単一排他（対象トラックを ON にする際、他全トラックの `armed` を `false` に設定）へ変更し、`DELETE_CLIP` アクション（`{ projectId, trackId, clipId, now }`）を追加する。
    *   **Rationale**: 実マイク 1 系統の録音前提と最小クリップ削除操作を純粋 reducer で不変保証するため。

25. **`src/state/projectsContext.ts`** & **`src/state/ProjectsProvider.tsx`** (Modify)
    *   **Type / Scope**: Root Persistence Provider & Startup GC Coordinator
    *   **Proposed Changes**: `deleteClip` アクション、`commitRecordingAndFlush`（`COMMIT_RECORDING` 直後に 300ms デバウンスをバイパスして `localStorage` へ同期書込し成否を返却）、`isReadOnly` 時の書き込み系ガード、およびハイドレーション完了直後（`hydrated && (loadStatus === 'ok' || loadStatus === 'seeded')`）の単一フェーズ GC（最新 `localStorage` 再読込経由）を追加する。
    *   **Rationale**: 録音確定時の 300ms デバウンス欠損窓を塞ぎ、`recovered-corrupt` や `future-schema-readonly` での誤削除を構造上防ぐため。

26. **`src/components/studio/dock/MixerPanel.tsx`** & **`src/components/studio/BottomDock.tsx`** (Modify)
    *   **Type / Scope**: Studio Arm Controls Synchronization (`MixerPanel` / `TrackDetailSheet`)
    *   **Proposed Changes**: 非 `audio` トラックの `R`（Arm）ボタンを無効化（`aria-label`/`title` で MIDI 録音 M2 対応予定を明示）し、`isReadOnly` および録音ロック中の操作を抑止して `TimelineGrid` と統一する。
    *   **Rationale**: 3 箇所に分散する Arm UI の仕様不整合を無くすため。

27. **`src/pages/StudioPage.tsx`** (Modify)
    *   **Type / Scope**: Studio Global Keyboard Shortcuts
    *   **Proposed Changes**: グローバル `keydown` ハンドラを拡張し、カウントイン中の `Space` / `Escape` でカウントイン即キャンセル、および入力欄・`<dialog>`・録音ロック中を除き `Delete` / `Backspace` で選択中クリップの削除確認ダイアログを開くようにする。
    *   **Rationale**: カウントイン即キャンセルとデスクトップ削除操作を既存の安全ガード（入力欄／モーダル抑止）内で統一するため。

28. **`tsconfig.test.json`** & **`package.json`** (Modify)
    *   **Type / Scope**: TypeScript Project Reference & Test Runner Config
    *   **Proposed Changes**: `tsconfig.test.json` の `include` を `["tests", "src/domain", "src/storage/projectStore.ts", "src/storage/assetGc.ts", "src/audio/scheduler.ts", "src/audio/peaks.ts", "src/audio/wavCodec.ts", "src/types"]` へ更新し、`package.json` の `test:domain`（または追加スクリプト `test`）で `node --test tests/domain.test.ts tests/audio.test.ts` を実行するよう更新する。
    *   **Rationale**: 新設の純粋オーディオ・WAV・GC モジュールを既存の追加依存ゼロ検証ゲート（`tsc -b` + `node --test`）へ組み込むため。

29. **`tests/domain.test.ts`** (Modify) & **`tests/audio.test.ts`** (Create)
    *   **Type / Scope**: Zero-Dependency Unit Test Suite (`node --test`)
    *   **Proposed Changes**: 下記 Verification Plan の全テスト項目を追加する。
    *   **Rationale**: 音声計算・録音補正・GC・後方互換の不変条件を回帰検証するため。

---

### Verification Plan

*   **Gate 0（実装着手前スパイク — 必須）**:
    1. `npm run build` 後、`dist/worklets/recorder-processor.js` が存在し `dist/sw.js` のプリキャッシュ対象へ含まれること、かつ `npm run preview` のオフライン再読込後に `audioWorklet.addModule('/worklets/recorder-processor.js')` が 200 で読込成功すること（制約発生時のみ `?raw` Blob 方式へ切替）。
    2. Playwright ヘッドレス Chromium 上で `AudioContext.currentTime` 停滞を 500ms 猶予後に検知し、ビジュアルクロック降格＋状態バッジ表示へ遷移すること。
*   **Compilation, Build & Static Analysis**:
    *   `npm run typecheck`（`tsc -b`、終了コード 0、型エラー 0 件）
    *   `npm run lint`（`oxlint --deny-warnings`、警告・エラー 0 件）
    *   `npm run build`（終了コード 0）
*   **`node --test` 自動テスト項目（追加依存ゼロ: `tests/domain.test.ts` & `tests/audio.test.ts`）**:
    1. **`tests/domain.test.ts`（既存維持＋M1 拡張）**:
       *   `timebase`: `getEffectiveClipDurationTicks`（録音クリップの BPM 変更時実秒数換算・`MIN_CLIP_TICKS` 下限・デモ／ループ／パターン不変）、`rebaseAudioAnchor`（秒基準 BPM 変更時ワープなし）。
       *   `fork`: `forkProject` で `notes`（ディープコピー・元非破壊）・`durationSec`・`recordedBpm`・`sourceBpm` が正しく引き継がれ、`assetId` 共有が維持されること。
       *   `storage`: `sanitizeProject` による M0 既存シード MIDI クリップへの非破壊 `notes` 補完、不正 Optional フィールド除外、およびレガシー複数／非 `audio` Arm の正規化。
       *   `projectReducer`: `TOGGLE_ARM` の `audio` トラック限定・単一排他挙動、`DELETE_CLIP` による対象クリップ削除と他クリップ保持。
    2. **`tests/audio.test.ts`（M1 新規）**:
       *   `scheduler`: Lookahead 窓イベント抽出（メトロノーム 4 拍アクセント、複数小節 `pattern` 16 ステップ周期ループ、`midi` 相対ノート時刻、`audio` 途中シーク時の `offsetSec` / `remainingDurationSec` / `playbackRate`、ループ折り返し境界跨ぎ、非可聴トラック除外）。
       *   `wavCodec`: `float32ToInt16` クリッピング境界（`-1.0 / 0 / 1.0 / >1.0`）、44 バイト標準 RIFF/WAV ヘッダ整合（`RIFF` / `WAVE` / `fmt ` / `data`・モノラル 16-bit・バイト長一致）、`trimInt16Chunks` のチャンク跨ぎ先頭トリミング、`computeLatencyCompensation`（`0..250ms` クランプ、`startTick > 0` 前倒し、`startTick === 0` 先頭サンプル数算出、極短録音破棄境界）。
       *   `peaks`: `computePeaksFromSamples` のビン数・正規化 `0..1`・無音／全振れ／空配列境界。
       *   `assetGc`: `selectOrphanRecAssets` の未参照抽出、Fork 共有中 `assetId` の保護、`pendingAssetIds` の保護、2 分未満猶予期間レコードの保護、および `asset:demo:*` / `asset:loop:*` の非対象確認。
*   **`playwright-cli` ブラウザ E2E 検証（`npm run preview`、Desktop `1440×900` & Mobile `390×844`）**:
    1. 初期デモ再生／停止（ボタン・`Space`）・メトロノーム・BPM 変更・M/S/R・Sequencer・鍵盤＆16 パッド押下で `console.error` / `pageerror` ゼロ、再生ヘッド進行、再生中 React 再レンダリング 0 回、横溢れゼロ（`scrollWidth <= innerWidth`）。
    2. Audio 以外のトラックで `R` が無効、Audio トラック間で単一排他 Arm となること。
    3. マイク権限拒否／デバイス不在シミュレーション時にクラッシュせず `idle` 復帰＋エラー通知が表示されること。
    4. カウントイン開始後の `Escape` / `Stop` で即キャンセルされクリップが追加されないこと。
    5. オーディオクリップ上に `<canvas>` 実ピーク波形が描画されること、クリップ選択→`<dialog>` 確認で削除できること（モバイル 44×44px 以上、`pattern` 削除後の Sequencer CTA 復帰）。
    6. IndexedDB 欠損アセット状態で警告ラベル表示＋再生スキップ継続すること、およびモック／テスト経路で録音クリップ永続化→リロード復元→Fork 共有が成立すること。

--------------------------------------------------------------------------------

*Drafted with EGM*
