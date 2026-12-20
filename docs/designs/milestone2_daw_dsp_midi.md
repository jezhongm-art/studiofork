# StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音

*   **Author:** Pq
*   **Status:** Proposed
*   **Date:** 2026-12-20
*   **Predecessor:** [milestone1_audio_engine.md](./milestone1_audio_engine.md) / [milestone2_concepts_brief.md](./milestone2_concepts_brief.md)

--------------------------------------------------------------------------------

## Overview

StudioFork Milestone 2（M2）は、Milestone 1（M1）で完成した Web Audio マルチトラック再生・マイク WAV 多重録音・IndexedDB ローカルアセットストアの上に、**トラック別 FX チェーン（3 バンド EQ・コンプレッサー・ギターアンプ）・オフライン事前レンダリング方式の AutoPitch・480 PPQ 時間軸オートメーション（Volume / Pan）・外部 Web MIDI 入力・簡易ピアノロール・非破壊 MIDI 録音** を追加し、プロダクト要件 1 のブラウザ DAW コア機能を完結させる設計である。

M0/M1 で確立した 4 つの不変条件（480 PPQ 整数 `ticks` 時間基準、`STORAGE_SCHEMA_VERSION = 1` 後方互換、60fps 再生ヘッドの React 再レンダリング 0 回、単一ブレークポイント `<768px` のオフライン PWA・モバイル 88px トラックヘッダ・`58dvh` 排他シート・横溢れ 0）および React 19 `<StrictMode>` 耐性を崩さず、**Gate 0 スパイク → Phase 1（DSP・音作りコア）→ Phase 2（時間制御・MIDI 制作）** の 2 フェーズで段階実装する。性能目標は **iOS Safari / モバイル（390×844）で最大 8 トラック（複数トラック FX ON＋キャッシュ済み AutoPitch 再生）のドロップアウトなし再生** とする。

## The Problem

M1 時点の Studio は実音再生とマイク多重録音を備えるが、音作り・表現制御・MIDI 制作の面で以下の構造的制約が残っている。

1.  **FX / AutoPitch UI の未結線と常設 DSP 負荷の危険**: 現行 [Tier2PreviewPanel.tsx](../../src/components/studio/dock/Tier2PreviewPanel.tsx) は `fxEnabled` / `autoPitchEnabled` のトグルのみで DSP が接続されておらず、既存 [seedProjects.ts](../../src/domain/seedProjects.ts) には既に `fxEnabled: true` が 4 トラック、`autoPitchEnabled: true` が 1 トラック存在する。全トラックへ常時 EQ・Comp・WaveShaper やリアルタイム `AudioWorklet` ピッチ補正を挿すと、iOS Safari の 2.67ms レンダリング量子とメモリ上限（既存 64 MB + 64 MB = 128 MB キャッシュ）を超過し、Comp 固有の約 6ms ルックアヘッド遅延や AutoPitch の解析窓遅延によるトラック間ズレ・音切れを起こす。
2.  **`AudioParam` 競合と二重 Panner 無音化リスク**: 現行 [webAudioEngine.ts](../../src/audio/webAudioEngine.ts) は `syncProject()` ごとに全トラックの `gain.setTargetAtTime` と `panner.setTargetAtTime` を直接発行している。同一ノードへ時間軸オートメーションを積むと Mute / Solo / Seek / `setLoop` / タブ復帰で予約ランプが破壊され、Pan を 2 段直列 `StereoPannerNode` にすると逆方向極振りで完全無音になる。
3.  **録音パイプライン・ボイスプール・入力導線の Audio 固定化**: 現行の Arm 判定（`track.kind === 'audio'`）は 6 ファイルへ分散しており、`StudioSessionProvider.tsx` の録音フローはマイク権限取得＋IndexedDB WAV 確定に直結している。また再生用とライブ鍵盤が単一 `polyPool` を共有しているため Seek やループ折り返しで押下中の鍵盤音が途切れ、`AudioEnginePort` に選択／Arm トラックへの FX ルーティング契約もない。
4.  **モバイル（390×844）の物理制約と操作衝突**: モバイルのトラックヘッダ幅は 88px（`M`/`S` の 44px×2）、タイムラインは `touch-action: pan-x pan-y`、`BottomDock` は既に 5 タブかつ `58dvh` 排他シートである。バッジやタブを増設したりタイムライン上で直接ポイントドラッグさせると、横溢れ・タッチ競合・`Delete` キー誤爆が起きる。

これらを解決するため、ピンポン型シャドウ枝 FX チェーン、90 秒上限＋48 MB 保護付き LRU＋F0/TD-PSOLA 分離の単一直列 Worker AutoPitch、Volume 2 段乗算／Pan 1 段所有権分離＋差分同期オートメーション、および 5 タブ維持・`audio | midi` 排他 Arm・`liveVoicePool` 分離の MIDI 制作基盤を導入する。

## Goals

*   **Gate 0 検証通過**: Vite 8（`worker.format` 明示）+ `vite-plugin-pwa@2.0` ビルドでモジュール Worker が `dist/sw.js` プリキャッシュマニフェストに含まれ `blob:` URL なしでオフライン実行できること、および純 JS YIN/MPM＋TD-PSOLA プロトタイプの 90 秒以内処理時間・メモリ・音質を実装着手前に実測確定する。
*   **無クリック・低負荷のトラック FX チェーン（Phase 1）**: 3 バンド固定周波数 EQ（`Low`/`Mid`/`High`）、2 ノブ Comp（`Threshold`/`Ratio`）、2 ノブギターアンプ（`Drive`/`Tone`、`WaveShaperNode` `oversample='2x'`＋固定キャビネットフィルタ＋音量補償）をピンポン型シャドウ枝切替で実装し、実効ニュートラル時（既存シード 4 トラック含む）は DSP ノード 0・遅延 0ms を維持、Comp 切替時のみ 10ms 時間分離遷移で位相干渉とクリック音を防ぐ。
*   **音切れ・PDC 不要のオフライン AutoPitch（Phase 1）**: 対象尺上限 90 秒・48 MB アクティブ保護 LRU・単一永続直列 Worker・可変約 12kHz ダウンサンプル F0 分離キャッシュ・clarity ゲート付きモノラル TD-PSOLA・`sourceBuffer.sampleRate` 一致・再生中 12ms ホットスワップにより、既定 `Chromatic` と 4 スケール（`Chromatic` / `Major` / `Minor` / `Minor Pentatonic`、12 ルート音）でナチュラル〜Hard Tune を適用する。
*   **競合ゼロの 480 PPQ Volume / Pan オートメーション（Phase 2）**: Volume 2 段 Gain 乗算と Pan 1 段 `StereoPannerNode` 所有権切替（`Auto` 表示＋解除導線）、`splitWindowSegments` 再利用、全境界 Safari 互換再アンカー、差分同期、最大 128 点/レーンを実装し、PC は 60fps 再描画ゼロ直接ドラッグ編集、モバイルはタイムライン閲覧のみ＋下部ドック内 1 箇所集約の最小ポイント編集とする。
*   **Web MIDI・最小ピアノロール・非破壊 MIDI 録音（Phase 2）**: 明示ボタン起動の Web MIDI（`sysex: false`、全入力自動購読、非対応ブラウザ静穏表示）、5 タブ維持のコンテキスト適応型最小ピアノロール（単一ノート CRUD、`ui.selectedClipId` 優先、モバイル 44px+ アクションバー）、`audio | midi` 単一排他 Arm によるマイク権限不要リニア MIDI 録音（`commitRecordingAndFlush` 再利用・ノート数上限・スタックノート自動クローズ）、`liveVoicePool` 分離と試聴優先ライブ FX ルーティング（Mute 時 Audition フォールバック＋1 行ヒント表示）、優先 `Delete` ガードを実現する。
*   **後方互換と検証ゲート**: `STORAGE_SCHEMA_VERSION = 1` 維持、`sanitizeProject()` 強化、`fork.ts` 完全複製、既存テスト移行＋新規 `node --test` 純粋検証、`[autopitch]` / `[midi]` 構造化ログ、`npm run typecheck` / `lint` / `test:domain` / `build` および PC（1440×900）・モバイル（390×844）検証を通過する。

## Non-Goals

*   `AudioWorklet` によるリアルタイム AutoPitch、90 秒超オーディオクリップへの AutoPitch 適用、チャンク分割 AutoPitch、フォルマントシフト、手動ピッチカーブ編集（Melodyne 型）。
*   `ConvolverNode` リバーブ／IR キャビネット、マルチアンプモデル、フルパラメトリック EQ、サイドチェイン・Attack/Release/Knee 任意設定コンプレッサー。
*   ベジェ曲線オートメーション、フリーハンドペン描画、FX パラメータのオートメーション、`TrackDetailSheet` 側への重複オートメーション編集 UI。
*   ピアノロールのベロシティ編集・矩形複数選択・コピー＆ペースト・リアルタイムループ内オーバーダブ録音・SMF（`.mid`）入出力、Drum トラックのリアルタイム録音。
*   Cloudflare D1/R2 クラウド同期・WAV/MP3/MIDI 書き出し（→ Milestone 3）、AI Songstarter/Splitter/Mastering（→ Milestone 4）、リアルタイム共同編集・ソーシャル（→ Milestone 5）。

## Open Questions

*   **Question 1（Gate 0 スパイク: Vite 8 + `vite-plugin-pwa@2.0` のモジュール Worker オフラインプリキャッシュ）**: `vite.config.ts` へ `worker: { format: 'es' }` を明示した場合に `new Worker(new URL('./autoPitchWorker.ts', import.meta.url), { type: 'module' })` の出力チャンクが `dist/sw.js` のプリキャッシュマニフェストへ確実に含まれ、オフライン再読込かつ `blob:` 禁止 CSP 下で起動成功するかを Phase 1 冒頭で実測確定する。万一 Workbox が Worker サブビルドを取りこぼす場合は `workbox.globPatterns` または静的 Worker 出力設定で補完する。
*   **Question 2（Gate 0 スパイク: 純 JS YIN/MPM＋TD-PSOLA の 90 秒処理時間と品質閾値）**: 可変ダウンサンプル YIN/MPM（目標 12kHz）＋clarity ゲート（初期値 `0.75`）＋TD-PSOLA が、90 秒モノラル素材（48kHz）と `Midnight Groove` の `mg-vocal-02` / `mg-pad-01` に対して実用的な処理時間（10 秒素材で数百 ms 級、90 秒素材で数秒以内）とメモリ使用量で動作するかを実測し、clarity 閾値・窓長を最終調整する。

## Critical User Journeys (CUJs)

### CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む

*   **Given**: ユーザーが PC（1440×900）またはモバイル（390×844）でプロジェクト（既存 M1 保存データや `Midnight Groove` を含む）を再生している。
*   **When**: 下部ドックの `FX・AutoPitch` タブを開き、選択トラックの FX マスターおよび 3 バンド EQ・コンプレッサー（Threshold / Ratio）・ギターアンプ（Drive / Tone）を個別に ON/OFF・調整し、リロードおよび Fork を行う。
*   **Then**: 既存 `fxEnabled: true` の未設定シードトラックは初期ロード時に音色変化せず（ニュートラル時ノード 0）、EQ/Comp/Amp の切替時にクリック音や 6ms 位相干渉が起きない。ギターアンプの歪み増大時も補償ゲインによりマスターリミッターが破綻せず、PC は 220px ヘッダに `[FX]` アクティブ表示、モバイルは 88px ヘッダを崩さず `TrackDetailSheet` から状態確認・1 タップ遷移でき、設定はリロードと Fork 後も完全に復元される。

### CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する

*   **Given**: ユーザーが Audio トラックに 90 秒以内のボーカル録音（または `Midnight Groove` の `Vocal Chop`）を持ち、再生中または停止中である。
*   **When**: `FX・AutoPitch` タブで AutoPitch を ON にし、ルート音（C〜B）、スケール（`Chromatic` / `Major` / `Minor` / `Minor Pentatonic`）、補正強度（`amount` 0〜100%）を調整する。また 90 秒を超えるオーディオクリップや非 `audio` トラックを選択して挙動を確認する。
*   **Then**: 初回のみ可変ダウンサンプル F0 解析が単一直列 Worker で実行され、以降のパラメータ変更は F0 再解析なしで高速に TD-PSOLA 再合成される。処理中はドライ原音で途切れず再生され控えめな「補正中」表示が出て、完了と同時に再生中のクリップが 12ms クロスフェードで補正済みバッファへ切り替わる。和音・子音区間は clarity ゲートでドライ通過し、90 秒超過クリップはドライフォールバック＋「90 秒以内のオーディオクリップに対応」表示、非 `audio` トラックは「Audio トラック専用」説明付き無効化となる。

### CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる

*   **Given**: ユーザーがマルチトラック楽曲を開いており、Volume と Pan に時間変化を付けたい。
*   **When**: PC ではトラックヘッダの `[Au]` を ON にしてタイムライン上で Volume / Pan レーンを切り替え、クリックで点を追加・ドラッグ移動・削除する。モバイル（390×844）ではタイムライン上でカーブを確認しつつ、下部ドック内のオートメーション編集セクションから現在再生ヘッド位置へ点を追加・値調整・削除する。再生中に Mute / Solo / Seek / Loop 折り返し / BPM 変更を行う。
*   **Then**: PC ドラッグ中および再生中の React 再レンダリングは 0 回を維持し、Volume はミキサーフェーダーと独立に乗算追従、Pan は 1 段 `StereoPannerNode` を単独所有してミキサーへ `Auto` 表示（解除導線付き）となる。Seek・Loop 折り返し・停止後も予約ランプの残留やライブ演奏無音化が起きず、モバイルで `TrackDetailSheet` との二重編集 UI や横溢れは発生しない。

### CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる

*   **Given**: ユーザーが `midi` トラックの `R（Arm）` を ON にしている（他トラックの Arm は自動解除）。Chrome/Edge では外部 MIDI キーボード接続ボタンを押し、Safari では画面鍵盤を使う。
*   **When**: 選択／Arm 中の `midi` トラックで試奏（Mute 時含む）したのち `Rec` を押してカウントイン付きで MIDI 録音し、停止後に下部ドックの `Editor` タブ（旧 `Sequencer`）でピアノロールを開いて単一ノートの追加・音程/長さ変更・`Delete` 削除を行う。
*   **Then**: MIDI Arm 時はマイク権限プロンプトが一切出ず、`recStrip` も MIDI モード表示となる。可聴時は選択／Arm `midi` トラックの FX 経由、Mute 時は Audition バスへフォールバック発音し「ミュート中のため試聴出力で発音中」を表示する。停止時に新規 MIDI クリップが非破壊追記され（0 ノート時は通知のみ）、スタックノートは自動クローズされる。ピアノロールでノートを選択して `Delete` を押すとクリップ削除モーダルではなく該当ノートのみ削除され、モバイル（`58dvh`）でも 44px+ アクションバーで横溢れなく編集できる。

## Technical Plan (Architecture)

### 1. 全体アーキテクチャと M1 からの拡張境界

M1 の 4 ポート分離（`TransportPort` / `AudioEnginePort` / `MicRecorderPort` / `AssetStorePort`）を維持し、M2 では **AutoPitch Worker クライアント** と **Web MIDI アダプタ** を直交モジュールとして追加する。すべての純粋計算ロジック（FX 定数・AutoPitch DSP・オートメーションランプ計画・MIDI 録音 FSM）は `src/domain/` へ集約し、既存の `tsconfig.test.json`（`"include": ["tests", "src/domain", ...]`）と `node --test` でそのまま検証可能にする。

```mermaid
flowchart LR
  subgraph UI["Studio UI (0 Rerender 60fps Path)"]
    TB["TransportBar\n(Audio/MIDI recStrip)"]
    TG["TimelineGrid\n(PC Badges + AutomationOverlay Ref)"]
    DK["BottomDock (5 Tabs Fixed)\n(Instrument / Editor / FX-AutoPitch / AI / Mixer+Auto)"]
    TS["TrackDetailSheet (Mobile)\n(Status + 1-Tap Jump Only)"]
  end

  subgraph State["Two-Layer React State"]
    PP["ProjectsProvider\n(projectReducer / commitRecordingAndFlush)"]
    SP["StudioSessionProvider\n(recordKindRef audio|midi / UI Selection)"]
  end

  subgraph Audio["Audio & External I/O Layer"]
    AE["webAudioEngine.ts\n(Ping-Pong FX / AutoGain+Panner / HotSwap\nplaybackVoicePool 14 + liveVoicePool 6)"]
    AP["autoPitchClient.ts\n(Serial Queue / 48MB Protected LRU)"]
    WK["autoPitchWorker.ts\n(F0 Cache + TD-PSOLA)"]
    WM["webMidiAdapter.ts\n(Explicit Connect / sysex:false)"]
  end

  subgraph Domain["Pure Domain Logic (node --test)"]
    DFX["domain/fx.ts"]
    DAP["domain/autoPitchDsp.ts"]
    DAU["domain/automation.ts"]
    DMI["domain/midi.ts"]
  end

  SP -- "syncProject (diff by ref)" --> AE
  SP -- "midi note capture" --> DMI
  WM -- "noteOn / noteOff" --> SP
  DK -- "triggerKeyNoteOn(targetTrackId)" --> AE
  AE -- "requestCorrectedBuffer" --> AP
  AP <--> WK
  WK --> DAP
  AE --> DFX
  AE --> DAU
  SP -- "commitRecordingAndFlush" --> PP
```

### 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン

各トラックの `TrackBus` 構成を以下へ拡張する。

```text
Track Sources (Audio / Synth / Drum / Live MIDI)
  -> bus.fxInput (GainNode, gain=1)
       +-> [Active FX Branch: branchGain -> (optional EQ3 -> Comp -> Amp)] -> bus.fxOutput
       +-> [Shadow FX Branch during 10-15ms switch only]                   -> bus.fxOutput
  -> bus.autoGain (GainNode, 0..1 Volume Automation Multiplier)
  -> bus.userGain (GainNode, track.volume * audible)
  -> bus.panner (StereoPannerNode, single owner: Pan Automation OR track.pan)
  -> masterGain -> limiter (-1dB) -> destination
```

*   **実効ニュートラル判定（`isTrackFxNeutral(fx)` in `src/domain/fx.ts`）**: `!fx.fxEnabled`、または「EQ OFF（あるいは `lowDb === 0 && midDb === 0 && highDb === 0`）かつ `!comp.enabled` かつ `!amp.enabled`」のとき `true`。ニュートラル時の枝は `fxInput -> branchGain(1.0) -> fxOutput` の直結ワイヤのみとし、**DSP ノード 0・CPU 0%・遅延 0ms** を保証する（既存シード 4 トラックの `fxEnabled: true`・詳細未設定もニュートラル扱い）。
*   **トポロジキーとピンポン切替**: 枝の構成を表すトポロジキー `topologyKey = "${eqActive ? 1 : 0}:${compActive ? 1 : 0}:${ampActive ? 1 : 0}"` を保持する。
    *   **パラメータのみ変更（トポロジ不変）**: 稼働中の現行枝ノードの `AudioParam` へ `setTargetAtTime(..., now, 0.015)`（ギターアンプ `drive` 変更時はキャッシュ済み `Float32Array(2048)` 歪みカーブ差し替え＋`makeupGain.setTargetAtTime`）のみを実行し、再配線は一切行わない。
    *   **モジュール ON/OFF（トポロジ変化）**: 新しい `topologyKey` 用のシャドウ枝を並列生成して `fxInput` と `fxOutput` へ接続する。
        *   **Comp の有無が変わる遷移（約 6ms 遅延差）**: 並列重畳によるコムフィルタ位相干渉を防ぐため、旧枝を `now` から `5ms` で `0` へランプ → `now + 0.005` から `5ms` で新枝を `1` へランプ（10ms 時間分離マイクロディップ）。
        *   **Comp の有無が変わらない遷移**: `now` から `15ms` の並列クロスフェード（旧枝 `1→0`、新枝 `0→1`）。
    *   **安全な旧枝破棄（`drainingBranches`）**: 旧枝は `TrackBus.drainingBranches: Set<{ nodes, timerId }>` へ登録し、30ms 後に `disconnect()` して除去する。連打時は直前の draining 枝もそのまま安全に満了させ、トラック削除・`audioEngine.dispose()` 時は全タイマーを `clearTimeout` して全枝の全ノードを同期 `disconnect()` する。
*   **各モジュールの固定 DSP 定数（`src/domain/fx.ts`）**:
    *   **3 バンド EQ**: `BiquadFilterNode` × 3（`lowshelf` 120Hz、`peaking` 1000Hz `Q=1.0`、`highshelf` 6000Hz、各 `-12..+12 dB`）。
    *   **コンプレッサー**: `DynamicsCompressorNode`（`threshold`: `-48..0 dB`、`ratio`: `1..12`、固定 `knee = 6`・`attack = 0.01`・`release = 0.15`）＋後段メイクアップ `GainNode`（`makeupDb = Math.min(12, Math.max(0, (-thresholdDb) * (1 - 1 / ratio) * 0.25))`）。
    *   **ギターアンプ**: `HPF`（`highpass` 80Hz `Q=0.707`）→ `WaveShaperNode`（`oversample = '2x'`、2048 サンプル `tanh(k * x) / tanh(k)` 曲線、`k = 1 + (drive / 100) * 24`、`drive` 整数 0..100 でモジュールキャッシュ）→ キャビネット `LPF`（`lowpass` `2200 + (tone / 100) * 3300` Hz `Q=0.707`）→ メイクアップ減衰 `GainNode`（`1 / (1 + (drive / 100) * 1.6)`）。

### 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ）

*   **対象尺上限とメモリ安全境界**:
    *   `MAX_AUTOPITCH_DURATION_SEC = 90`（`sourceBuffer.duration > 90` のクリップは Worker へ送らずドライ原音再生、ステータス `'unsupported-length'` を UI へ通知）。
    *   キャッシュ上限は **`48 MB`（`48 * 1024 * 1024` バイト）LRU**。90 秒・48kHz モノラル `AudioBuffer` は約 `17.28 MB` のため最大 2 本＋短尺複数を自己退去なしで収容できる。さらに LRU 退去ループは **再生中アクティブキー（`activeAudioSources` 参照中）および最新挿入 1 件を保護** し、プロジェクト切替・`audioEngine.dispose()` 時にキャッシュ全量と F0 解析キャッシュを明示解放する。
*   **単一永続 Worker と F0/PSOLA 2 段階分離**:
    *   `autoPitchClient.ts` は単一の `Worker` インスタンスを保持し、ジョブを **直列・最新優先キュー** で実行する（StrictMode の `dispose()` で `worker.terminate()` し、次回要求時に遅延再生成）。
    *   パラメータ変更は **250ms デバウンス** し、`(trackId, assetId)` 単位の単調増加 `jobGen` で古い完了レスポンスを破棄する。
    *   **Stage A（F0 解析・`assetId` 単位キャッシュ）**: `decimFactor = Math.max(1, Math.round(sampleRate / 12000))`（48kHz → 4x、44.1kHz → 4x、iOS Bluetooth HFP 16kHz → 1x）でダウンサンプルした信号に対し、10ms ホップで YIN/MPM による `(f0Hz, clarity)` 列と時間領域ピッチマーク列を算出し、`assetId` 単位で Worker 内に軽量キャッシュする（90 秒で約 72 KB、LRU 上限 16 アセット）。
    *   **Stage B（TD-PSOLA 合成・パラメータ変更時のみ実行）**: ターゲットスケール（`Chromatic` / `Major` / `Minor` / `Minor Pentatonic` ＋ `key: 0..11`）への最近傍半音スナップを算出（シフト幅 ±6 半音クランプ、`amount` 0..100% で EMA スムージング自然補正〜`amount >= 90` の即時階段スナップ Hard Tune）。`clarity < 0.75` の無声子音・ノイズ・和音区間は 5ms クロスフェードでドライ波形を通過させる。
    *   **バッファ転送とサンプルレート一致**: 共有ドライ `AudioBuffer` の detach 破壊を防ぐため、初回解析時のみ `sourceBuffer.getChannelData(0).slice()`（1 回コピー）を Transferable 転送し、出力 `AudioBuffer` は必ず `ctx.createBuffer(1, outSamples.length, sourceBuffer.sampleRate)`（`ctx.sampleRate` ではなく **`sourceBuffer.sampleRate`**）で生成する。キャッシュキーは `${assetId}|${key}|${scale}|${amount}|${sourceBuffer.sampleRate}` とする。
    *   **`sourceBpm` クリップ方針**: `sourceBpm` を持つデモ／ループクリップも原バッファ基準で AutoPitch し、BPM 変更時に再合成しない（再生時 `playbackRate = currentBpm / sourceBpm` は M1 踏襲）。
*   **再生中 12ms ホットスワップ**:
    *   `ActiveAudioSource` へ `{ source, gain, trackId, clipId, assetId, clipStartAudioSec, baseOffsetSec, playbackRate, endAudioSec, appliedCacheKey }` を保持する。
    *   再生中に Worker が完了してキャッシュが埋まった際、同一 `(trackId, assetId)` の稼働中 `ActiveAudioSource` を検出し、残り尺が `> 0.03s` なら現在オフセット `curOffset = baseOffsetSec + (now - clipStartAudioSec) * playbackRate` から新 `AudioBufferSourceNode` を `now + 0.005` で起動し、12ms クロスフェードで旧ソースと差し替える（AutoPitch OFF 戻しも同様にドライへホットスワップ）。
    *   UI 状態購読用に `AudioEnginePort.subscribeAutoPitchStatus(listener)` を追加し、`Map<trackId, 'idle' | 'processing' | 'ready' | 'unsupported-length' | 'error'>` を低頻度通知する（60fps 再生ヘッド再描画ゼロを維持）。

### 4. 480 PPQ Volume / Pan オートメーション設計

*   **データ構造と容量制限**: `Track.automation?: TrackAutomation` に `volume?: AutomationLane` と `pan?: AutomationLane` を持つ。各レーンは `{ enabled: boolean, points: readonly AutomationPoint[] }`（`id`, 整数 `tick` 0..`MAX_PROJECT_TICKS`, 小数第 2 位丸め `value`、最大 **`128` 点/レーン**、同一 `tick` は後勝ち上書きで単調昇順維持）。
*   **ノード所有権分離**:
    *   **Volume**: `bus.autoGain`（0..1）がオートメーション、`bus.userGain` が `track.volume * audible`。レーン OFF または 0 点時は `autoGain = 1.0`。
    *   **Pan**: `bus.panner` は 1 段のみ。`isPanAutomationActive(track)`（`pan?.enabled && pan.points.length > 0`）が `true` の間はオートメーションが `bus.panner.pan`（`-1..+1`）を単独所有し、`applyTrackBusParams()` は `bus.panner.pan.setTargetAtTime(track.pan, ...)` をスキップする。UI（`MixerPanel` / `TrackDetailSheet`）は Pan スライダーを `disabled`＋`Auto` バッジ表示とし、横に 1 タップ「Auto 解除（Pan オートメーション OFF）」ボタンを置く。
*   **純粋ランプ計画と Safari 互換全境界再アンカー（`src/domain/automation.ts`）**:
    *   `src/audio/scheduler.ts` の `splitWindowSegments()` を export して再利用する。
    *   `planAutomationRamps(lane, segments, bpm, windowStartAudioSec)` は各セグメント `[segStart, segEnd)` に対し、(1) 開始点アンカー `setValueAtTime(evaluateAutomation(points, segStart), segStartAudioSec)`、(2) セグメント内ポイントへの `linearRampToValueAtTime`、(3) 終端 `segEnd` での補間クランプ `linearRampToValueAtTime(evaluateAutomation(points, segEnd), segEndAudioSec)` を生成する。
    *   ループ折り返し境界（`tWrap`）では `4ms` マイクロランプ（`tWrap + 0.004`）を挿入し、折り返し先頭から `4ms` 未満に入るポイントは時刻逆転を防ぐため `tWrap + 0.004` 以降へスキップ／クランプする。
    *   `cancelAndHoldAtTime()` は Safari 互換のため一切使用せず、`reanchorTrackAutomation(track, liveOrAnchorTick, now)`（`cancelScheduledValues(now)` → `setValueAtTime(evalValue, now)`）を以下の全境界で必ず呼ぶ：`play()` / `pause()` / `stop()` / `seek()` / `setBpm()` / `setLoop()` / `onAnimationFrame` の `MAX_PROJECT_TICKS` 停止 / `tab-resync` / `syncProject()` での対象レーン変更時。これによりトラック末尾 0.0 停止後のライブ演奏無音化も防止する。
*   **参照差分同期（`TrackBus` キャッシュキー）**: `TrackBus` に `lastMixKey` / `lastFxRef` / `lastAutomationRef` を保持し、`syncProject()` 時は参照が変わったトラックの該当サブシステムだけを更新する（無関係なトラックの 120ms 先読みランプを破壊しない）。
*   **PC / モバイル UI 分担**:
    *   **PC（`>=768px`）**: 220px トラックヘッダの `[Au]` ボタンは `StudioUiState.automationTrackId`（表示オーバーレイ状態）をトグルする。オーバーレイ表示中は対象レーンのクリップ操作を抑止し、Volume / Pan 切替バー・クリック追加・DOM/SVG/Canvas `ref` 直接ドラッグ（60fps 再描画 0、`pointerup` 確定時のみ reducer 更新）・選択点削除を提供する。
    *   **モバイル（`<768px`・390×844）**: 88px ヘッダへ一切追加せず、タイムライン上は `pointer-events: none` の読み取り専用カーブ描画のみ（`touch-action: pan-x pan-y` と衝突ゼロ）。**`TrackDetailSheet` には重複編集 UI を置かず**（ON/OFF 状態確認＋下部ドックへの 1 タップ遷移ボタンのみ）、**下部ドック内 `Mixer` タブの選択トラック用オートメーション編集セクション（1 箇所のみ）** に現在再生ヘッド位置へ追加（小節:拍表示）・ポイント選択・44px ステッパー/スライダー値調整・削除を集約する。

### 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング

*   **単一排他 Arm 拡張（`audio | midi`）**:
    *   `projectReducer.ts` (`TOGGLE_ARM`)・`projectStore.ts` (`sanitizeProject`)・`TimelineGrid.tsx`・`MixerPanel.tsx`・`BottomDock.tsx` (`TrackDetailSheet`)・`StudioSessionProvider.tsx` (`toggleRecord`) の 6 箇所を `track.kind === 'audio' || track.kind === 'midi'` へ統一する。`drum` トラックは Arm 無効のまま、既存 disabled 文言を「Drum 録音は非対応（シーケンサーで編集）」へ更新する。
*   **MIDI リニア録音パイプライン（`StudioSessionProvider.tsx` + `src/domain/midi.ts`）**:
    *   `recordKindRef: 'audio' | 'midi' | null` を保持し、`midi` Arm 時は `toggleRecord` で `micRecorder.prepare()` を呼ばず即座に `countIn`（ON 時）または `recording` へ遷移する（マイク権限プロンプト 0 回）。
    *   `TransportBar.tsx` の `recStrip` は `armedTrack.kind === 'midi'` 時にマイクレベルバーとヘッドホン案内を隠し、MIDI 録音状態＋外部 MIDI 接続状態を表示する。
    *   純粋録音 FSM（`createMidiRecordingSession` in `src/domain/midi.ts`）が押下中ノートを入力ソース別キー（`midi:${inputId}:${ch}:${pitch}` / `ui:${noteId}`）で追跡し、同音再トリガー時の先行ノートクローズ、カウントイン最終拍（開始前 120ms 以内）に押下され録音開始後に離されたノートの `tick = 0` 吸着、1 クリップ上限 **1,024 ノート**（1 プロジェクト上限 **4,096 ノート**）キャップ、および `Stop` / `Space` / `MAX_PROJECT_TICKS` / `visibilitychange(hidden)` / USB 切断時の未終了ノート自動クローズ（最小長 `60 ticks`）を行う。
    *   `finalizeRecording` の `midi` 分岐では IndexedDB 書込をスキップし、0 ノートならクリップ未作成＋通知、1 ノート以上なら録音開始〜停止区間（最小 `MIN_CLIP_TICKS`）の新規 `kind: 'midi'` クリップ 1 本を既存 `commitRecordingAndFlush()` で同期保存する。録音中（`isInputLocked`）でも `Instrument` 鍵盤と外部 MIDI 入力はロック対象外とする。
*   **ボイスプール分離と試聴優先ライブ FX ルーティング**:
    *   `createPolyVoicePool`（`src/audio/synthPrimitives.ts`）を 2 つ生成し、`playbackVoicePool`（上限 14）と `liveVoicePool`（上限 6）へ分離（合計 20 ボイス維持）。Seek・ループ折り返しの `cancelActiveSources()` は `playbackVoicePool` のみ停止し、`dispose()` / `interrupted` / `visibilitychange(hidden)` / ルーティング先トラック削除時に必ず `liveVoicePool.stopAll()` を呼ぶ。
    *   `AudioEnginePort.triggerKeyNoteOn(noteId, pitch, velocity, targetTrackId?)` へ `targetTrackId` を追加する。ルーティング先は「Armed `midi` トラックがあれば優先、なければ選択中 `midi` トラック」とし、該当トラックが可聴（`isTrackAudible === true`）なら `bus.fxInput` へ接続、**非 `midi` または Mute（非可聴）時は試聴優先で `auditionGain` へフォールバックし、`InstrumentPanel` のヒント欄に「ミュート中のため試聴出力で発音中」を 1 行表示する**（`triggerPad` は `auditionGain` 維持）。
*   **Web MIDI アダプタ（`src/audio/webMidiAdapter.ts`）**:
    *   マウント時の自動権限要求を行わず、`InstrumentPanel` 内の明示的な「MIDI 接続」ボタン押下で `navigator.requestMIDIAccess({ sysex: false })` を呼ぶ。世代トークンで unmount 後の解決を破棄し、unmount 時に全 `MIDIInput.onmidimessage` と `MIDIAccess.onstatechange` を必ず解除する（StrictMode 耐性）。
    *   接続後は全 `MIDIInput` を自動購読（デバイス選択ドロップダウンは持たない）し、接続台数・デバイス名を 1 行表示する。`navigator.requestMIDIAccess` 非対応ブラウザ（Safari 等）ではエラーを出さず静かに非対応案内を表示する。`0x9n` かつ `velocity === 0` は Note-Off として処理し、CC/PitchBend 等は M2 スコープ外として安全に無視する。
*   **5 タブ維持のコンテキスト適応型最小ピアノロール（`PianoRollPanel.tsx`）**:
    *   `BottomDock` の 5 タブ（`Instrument` / `Editor`［旧 `Sequencer`、id は互換のため `'sequencer'` 維持］/ `FX・AutoPitch` / `AI Tools` / `Mixer`）を維持する。
    *   `Editor` タブは選択トラック種別に 1 対 1 適応する：`drum` → `SequencerPanel`、`midi` → `PianoRollPanel`、`audio` → 「Audio トラックはタイムライン上で編集します（MIDI / Drum トラックを選択してエディタを開く）」案内＋切替導線。
    *   `PianoRollPanel` は `ui.selectedClipId` が対象トラックの `midi` クリップならそれを優先編集（なければ先頭 `midi` クリップ、0 件なら 1 タップ「新規 MIDI クリップを作成（2 小節）」CTA）。機能は単一ノートの追加・選択・音程/長さ変更・削除のみ（1/16 スナップ、固定ベロシティ `0.8`、オクターブ切替付き 2 オクターブ表示）。モバイル（`58dvh`）ではグリッドタップで追加/選択し、下部 44px+ アクションバー（`−1半音` / `+1半音` / 長さプリセット `1/16・1/8・1/4・1/2` / `削除` / `Oct −/+`）で操作する。
*   **グローバル `Delete` / `Backspace` 優先制御**:
    *   `StudioUiState` へ `selectedNoteId: string | null` と `selectedAutomationPointId: string | null` を追加（トラック／クリップ切替時に自動クリア）。`StudioPage.tsx` の `keydown` では `selectedNoteId` → `selectedAutomationPointId` → `selectedClipId`（クリップ削除モーダル）の優先順で削除を実行する。

### 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）

`src/types/studio.ts`（`erasableSyntaxOnly: true` / `verbatimModuleSyntax: true`、`enum` 禁止）へ以下をすべて **optional** 追加する。

```ts
export type AutoPitchScale = 'chromatic' | 'major' | 'minor' | 'minor_pentatonic'

export interface TrackEqParams {
  readonly enabled: boolean
  readonly lowDb: number // -12 .. +12 (120Hz Low Shelf)
  readonly midDb: number // -12 .. +12 (1kHz Peaking, Q=1.0)
  readonly highDb: number // -12 .. +12 (6kHz High Shelf)
}

export interface TrackCompressorParams {
  readonly enabled: boolean
  readonly thresholdDb: number // -48 .. 0
  readonly ratio: number // 1 .. 12
}

export interface TrackAmpParams {
  readonly enabled: boolean
  readonly drive: number // 0 .. 100
  readonly tone: number // 0 .. 100
}

export interface TrackAutoPitchParams {
  readonly key: number // 0..11 (C..B, default 0)
  readonly scale: AutoPitchScale // default 'chromatic'
  readonly amount: number // 0..100 (default 50)
}

export interface TrackFxSummary {
  readonly fxEnabled: boolean
  readonly autoPitchEnabled: boolean
  readonly eq?: TrackEqParams
  readonly compressor?: TrackCompressorParams
  readonly amp?: TrackAmpParams
  readonly autoPitch?: TrackAutoPitchParams
}

export interface AutomationPoint {
  readonly id: string
  readonly tick: Tick // 0 .. MAX_PROJECT_TICKS (integer)
  readonly value: number // volume: 0..1, pan: -1..1 (2 decimal places)
}

export interface AutomationLane {
  readonly enabled: boolean
  readonly points: readonly AutomationPoint[] // max 128
}

export interface TrackAutomation {
  readonly volume?: AutomationLane
  readonly pan?: AutomationLane
}

export interface MidiNote {
  readonly id?: string // M2: optional for M1 compat, backfilled once in sanitizeProject()
  readonly startTick: Tick
  readonly durationTicks: Tick
  readonly pitch: number // 0..127
  readonly velocity?: number // 0..1 (default 0.8)
}

export type AutoPitchTrackStatus =
  | 'idle'
  | 'processing'
  | 'ready'
  | 'unsupported-length'
  | 'error'
```

## Alternatives Considered

### Alternative A: `AudioWorklet` によるリアルタイム AutoPitch

*   **Pros**: パラメータ変更が再生音へ即座に反映され、事前レンダリング待ちや追加のメモリキャッシュが不要。
*   **Cons**: iOS Safari の 128 サンプル（2.67ms）量子で YIN/MPM とピッチシフトを回すと音切れリスクが高く、20〜45ms の解析遅延に対するトラック間遅延補償（PDC）が別途必要になる。
*   **Reason for Rejection**: Rejected by author: 再生時 CPU 負荷ゼロと PDC 不要を優先し、Web Worker オフライン事前レンダリング＋LRU キャッシュ方式を採用した。

### Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch

*   **Pros**: 時間・周波数領域で任意のピッチシフト比を扱える。
*   **Cons**: ボーカル素材で位相ぼやけが出やすく、FFT/IFFT の計算負荷も高い。
*   **Reason for Rejection**: Rejected (Goldfish review): フォルマント保持と軽量性から可変ダウンサンプル YIN/MPM＋clarity ゲート付き時間領域 TD-PSOLA を採用した。

### Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理

*   **Pros**: 最大 180 秒の録音クリップにも AutoPitch を適用でき、再生位置周辺から先行適用できる。
*   **Cons**: チャンク境界のオーバーラップクロスフェード合成・スケジューラのチャンク解決・キャッシュ断片化管理で実装とテスト面積が大きく膨らむ。
*   **Reason for Rejection**: Rejected by author: 対象尺上限 90 秒＋48 MB アクティブ保護 LRU＋明示注記の方が構造が単純でバグ面積が小さいため却下した。

### Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成

*   **Pros**: 初期デモの既存 `autoPitchEnabled: true` を C Minor へ厳密一致させ、`sourceBpm` クリップも BPM 変更時にキー維持できる。
*   **Cons**: シード ID 依存の移行特例が増え、BPM スライダー操作のたびに Worker 再合成とキャッシュ肥大が発生する。
*   **Reason for Rejection**: Rejected by author: 全トラック共通の既定スケール `Chromatic` 統一と、`sourceBpm` 原バッファ基準維持（再合成なし）を採用した。

### Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション

*   **Pros**: Volume と同じくオートメーション値と手動 Pan スライダーを独立ノードで分離できる。
*   **Cons**: 前段 L100（`-1.0`）と後段 R100（`+1.0`）が重なると両チャンネルが減衰して完全無音になる。
*   **Reason for Rejection**: Rejected (Goldfish review): 1 段 `StereoPannerNode` の所有権切替方式（`Auto` 表示＋解除導線）を採用した。

### Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄

*   **Pros**: グラフ構造が固定で初回構築が単純。
*   **Cons**: Comp OFF 時にも約 6ms の遅延と CPU 負荷が常時乗り、Amp 単独の非同期破棄タイマーが連打・トラック削除・StrictMode `dispose()` と競合する。
*   **Reason for Rejection**: Rejected (Goldfish review): ニュートラル時ノード 0・ピンポン型シャドウ枝切替・キャンセル可能 `drainingBranches` 管理を採用した。

### Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離

*   **Pros**: M2 本体の変更ファイル数と DSP テスト面積を半分近くへ圧縮できる。
*   **Cons**: プロダクト要件 1 の主要機能（EQ / Comp / ギターアンプ / AutoPitch / Vol・Pan オートメーション / MIDI・ピアノロール）が中途半端に分断される。
*   **Reason for Rejection**: Rejected by author: 4 機能すべてを M2 の 2 フェーズへ残す代わりに、各 FX パラメータ・ピアノロール機能・モバイル編集導線を最小化して検証面積を制御する。

### Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置

*   **Pros**: 各機能に独立したタブと入口を設けられる。
*   **Cons**: モバイル 390px 幅でタブ横スクロールが過密化し、`TrackDetailSheet` と下部ドックでオートメーション編集 UI が二重保守となる。
*   **Reason for Rejection**: Rejected by author: 既存 5 タブを維持し、`TrackDetailSheet` には重複編集 UI を置かず下部ドック内 1 箇所へ集約する。

### Alternative I: MIDI 録音時のループ内オーバーダブ・Web MIDI マウント時自動接続・Mute 中の鍵盤無音化

*   **Pros**: ループ反復でフレーズを重ね録りでき、Web MIDI も開いた瞬間に接続される。
*   **Cons**: ループ境界跨ぎのノート分割統合が複雑化し、操作前の権限ダイアログ発火や StrictMode 二重購読、さらに Mute 中トラック選択時の無音誤認を招く。
*   **Reason for Rejection**: Rejected by author / Goldfish review: リニア非破壊 MIDI 録音・明示ボタン接続（全入力自動購読）・試聴優先 Audition フォールバック（1 行ヒント表示付き）を採用した。

--------------------------------------------------------------------------------

## Non-Functional Requirements

*   **Performance & Memory**:
    *   ベンチマーク目標: iOS Safari / モバイル（390×844）で **最大 8 トラック同時再生**（複数トラック FX ON＋キャッシュ済み AutoPitch 再生）にドロップアウトがないこと。
    *   60fps 再レンダリング 0 回維持: 再生ヘッド・タイムコード・シーケンサーステップ・PC オートメーションドラッグ描画はすべて DOM / SVG / Canvas `ref` 直接更新とし、確定時（`pointerup`）のみ reducer を更新する。
    *   メモリ統制: AutoPitch 専用キャッシュ上限 **48 MB LRU**（アクティブ再生中バッファ＋最新 1 件保護）、対象尺上限 **90 秒**（48kHz モノラル ≈ 17.28 MB）、プロジェクト切替・`dispose()` で明示解放。総同時発音ボイス数は `playback 14 + live 6 = 計 20` に維持する。
    *   `localStorage` 5 MB 保護: オートメーション最大 **128 点/レーン**（整数 tick・小数第 2 位）、MIDI ノート最大 **1,024 ノート/クリップ・4,096 ノート/プロジェクト**。
*   **Security, Privacy & Offline PWA**:
    *   `navigator.requestMIDIAccess({ sysex: false })` は明示ボタン押下時のみ呼び出し、MIDI 録音時はマイク権限を一切要求しない。
    *   モジュール Worker（`autoPitchWorker.ts`）は `vite.config.ts` の設定と Gate 0 検証により `dist/sw.js` へプリキャッシュし、`blob:` URL 非依存・厳格 CSP 互換を維持する。
*   **Rollout, Rollback & Observability**:
    *   `STORAGE_SCHEMA_VERSION = 1` を維持し、新規フィールドはすべて optional 拡張＋`sanitizeProject()` の項目単位フォールバック（`recoverCorrupt` へ落とさない）とする。
    *   既存 `[audio]` / `[recorder]` / `[storage]` に揃え、`[autopitch]` / `[midi]` 構造化ログを出力し、全非同期境界を `try/catch` で保護する。

--------------------------------------------------------------------------------

## Detailed Implementation Plan

ファイル総数: **41 ファイル**（新規作成 **16** / 既存変更 **25**）。内訳は **Gate 0 + Phase 1: 21 ファイル（新規 7 / 変更 14）**、**Phase 2 新規対象: 20 ファイル（新規 9 / 変更 11）＋ Phase 1 からの継続拡張 13 ファイル（10 項目）**。

### Target Files to Create/Modify

#### Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）

1.  **`vite.config.ts`** (Modify — Gate 0)
    *   **Type / Scope**: Vite 8 / `vite-plugin-pwa@2.0` Build & Worker Precache Config
    *   **Proposed Changes**: `worker: { format: 'es' }` を明示設定し、Gate 0 で `npm run build` 後の `dist/sw.js` プリキャッシュマニフェストへ `autoPitchWorker` 出力チャンクが含まれることと、オフライン `vite preview` で `blob:` URL なし実行できることを確認する（必要なら `workbox.globPatterns` 調整）。
    *   **Rationale**: モジュール Worker のオフライン PWA 配信と将来の厳格 CSP 互換を着工前に確定するため。

2.  **`src/types/studio.ts`** (Modify — Phase 1 / Phase 2 で拡張)
    *   **Type / Scope**: Core Schema & Port Interfaces (`STORAGE_SCHEMA_VERSION = 1`)
    *   **Proposed Changes**: Phase 1 で `AutoPitchScale` / `TrackEqParams` / `TrackCompressorParams` / `TrackAmpParams` / `TrackAutoPitchParams` / `AutoPitchTrackStatus`、`TrackFxSummary` の optional 拡張、`AudioEnginePort.subscribeAutoPitchStatus` を追加する。Phase 2 で `AutomationPoint` / `AutomationLane` / `TrackAutomation`、`Track.automation?`、`MidiNote.id?`、`AudioEnginePort.triggerKeyNoteOn` の `targetTrackId?`、`StudioUiState` の `automationTrackId` / `activeAutomationLane` / `selectedNoteId` / `selectedAutomationPointId` を追加する。
    *   **Rationale**: M1 後方互換を保ちつつ DSP・AutoPitch・オートメーション・MIDI の型契約を一元定義するため。

3.  **`src/domain/fx.ts`** (Create — Phase 1)
    *   **Type / Scope**: Pure FX DSP Math, Defaults & Sanitizer (`node --test`)
    *   **Proposed Changes**: 既定値生成（`DEFAULT_EQ_PARAMS`, `DEFAULT_COMP_PARAMS`, `DEFAULT_AMP_PARAMS`, `DEFAULT_AUTOPITCH_PARAMS`）、範囲クランプ付きサニタイザ、`isTrackFxNeutral(fx)`、`computeFxTopologyKey(fx)`、`computeCompressorMakeupGain(thresholdDb, ratio)`、`createGuitarAmpCurve(drive)`（2048 点 tanh ソフトクリップ曲線・0..100 キャッシュ）、`computeAmpCabinetCutoffHz(tone)`、`computeAmpMakeupGain(drive)` を純粋 TS で実装する。
    *   **Rationale**: DSP 計算式・ニュートラル判定・サニタイズを Web Audio 非依存の `node --test` で決定論的に検証するため。

4.  **`src/domain/autoPitchDsp.ts`** (Create — Phase 1)
    *   **Type / Scope**: Pure AutoPitch DSP Core & Testable LRU Queue Controller (`node --test`)
    *   **Proposed Changes**: `MAX_AUTOPITCH_DURATION_SEC = 90`、`AUTOPITCH_CACHE_MAX_BYTES = 48 * 1024 * 1024`、4 スケール（`chromatic` / `major` / `minor` / `minor_pentatonic`）の半音テーブルと `snapMidiPitchToScale(midiFloat, key, scale)`、可変ダウンサンプル係数 `computeAnalysisDecimation(sampleRate)`（目標 12kHz）、YIN/MPM F0・clarity・ピッチマーク抽出 `analyzeMonophonicPitch(samples, sampleRate)`、clarity ゲート（`0.75`）＋5ms 有声/無声クロスフェード付き TD-PSOLA 合成 `synthesizeAutoPitch(samples, analysis, params)`、および注入可能 WorkerPort を受ける純粋直列キュー＋48 MB アクティブ保護 LRU コントローラを実装する。
    *   **Rationale**: 最も不具合が出やすい F0 検出・スケールスナップ・PSOLA 合成・LRU 退去保護をブラウザなしで完全単体検証するため。

5.  **`src/audio/autoPitchWorker.ts`** (Create — Gate 0 / Phase 1)
    *   **Type / Scope**: Dedicated Module Web Worker
    *   **Proposed Changes**: `src/domain/autoPitchDsp.ts` を呼び出す軽量 Worker。`assetId` 単位で直近 16 アセットの F0 解析結果（`PitchAnalysis`）と元モノラル `Float32Array` 参照を保持し、初回のみ `analyzeMonophonicPitch` を実行、パラメータ変更時はキャッシュ済み解析結果から `synthesizeAutoPitch` のみ実行して出力 `Float32Array` を Transferable 返却する。`clear` メッセージでメモリを即時解放する。
    *   **Rationale**: メインスレッドをブロックせず、パラメータ調整時の F0 再計算をゼロにするため。

6.  **`src/audio/autoPitchClient.ts`** (Create — Phase 1)
    *   **Type / Scope**: Worker Lifecycle, 250ms Debounce, 48 MB Protected LRU & `[autopitch]` Logger
    *   **Proposed Changes**: 単一永続 Worker の遅延生成・StrictMode `dispose()` 時の `terminate()` と再マウント時再生成、250ms デバウンス＋`(trackId, assetId)` 世代キャンセル、90 秒超過クリップの即時 `'unsupported-length'` 返却、`sourceBuffer.sampleRate` 一致 `AudioBuffer` 生成、48 MB アクティブ保護 LRU、プロジェクト切替時 `releaseAll()`、および `[autopitch]` 構造化ログを実装する。
    *   **Rationale**: Worker の並列 OOM・StrictMode ゾンビ化・サンプルレート不整合・共有ドライバッファ detach 事故を一箇所で遮断するため。

7.  **`src/audio/webAudioEngine.ts`** (Modify — Phase 1 / Phase 2 で拡張)
    *   **Type / Scope**: Web Audio Multitrack Engine (`TransportPort` + `AudioEnginePort`)
    *   **Proposed Changes**:
        *   Phase 1: `TrackBus` へ `fxInput` / `fxOutput`・ピンポン型シャドウ枝切替（ニュートラル時ノード 0・Comp 遷移 10ms 時間分離・それ以外 15ms クロスフェード・キャンセル可能 `drainingBranches`）と参照差分同期（`lastFxRef`）を導入。`autoPitchClient` を統合し、`ActiveAudioSource` へオフセットメタデータを保持して完了時 12ms ホットスワップと `subscribeAutoPitchStatus` を実装、`dispose()` で `autoPitchClient.dispose()` を呼ぶ。
        *   Phase 2: `bus.autoGain` 追加と `bus.panner` 所有権分離、`splitWindowSegments` 再利用＋`planAutomationRamps` によるルックアヘッド実行、全境界（`play`/`pause`/`stop`/`seek`/`setBpm`/`setLoop`/`MAX_PROJECT_TICKS`/`tab-resync`/編集時 `syncProject`）での Safari 互換再アンカー、`playbackVoicePool(14)` + `liveVoicePool(6)` 分離（`dispose`/`interrupted`/`visibilitychange(hidden)`/トラック削除時 `liveVoicePool.stopAll()`）、および `triggerKeyNoteOn` の `targetTrackId` 経由 FX ルーティング＋Audition フォールバックを追加する。
    *   **Rationale**: M1 の 60fps ゼロ再描画とドロップアウト耐性を維持したまま、FX・AutoPitch・オートメーション・ライブ MIDI ルーティングを安全に統合するため。

8.  **`src/domain/fork.ts`** (Modify — Phase 1 / Phase 2 で拡張)
    *   **Type / Scope**: Pure Domain Fork Logic (`node --test`)
    *   **Proposed Changes**: Phase 1 で `cloneTrack()` に `fx.eq` / `fx.compressor` / `fx.amp` / `fx.autoPitch` のディープコピーを追加する。Phase 2 で `cloneTrack()` に `automation`（`volume` / `pan` 各ポイント ID 再採番含む）を、`cloneNotes()` に `note.id` 新規発行を追加する。
    *   **Rationale**: Fork 時に FX・AutoPitch・オートメーション・MIDI ノート ID が欠落または共有破壊されるバグを防ぐため。

9.  **`src/domain/projectReducer.ts`** (Modify — Phase 1 / Phase 2 で拡張)
    *   **Type / Scope**: Pure Domain Reducer (`node --test`)
    *   **Proposed Changes**: Phase 1 で `UPDATE_TRACK_FX` アクション（EQ / Comp / Amp / AutoPitch の部分更新＋クランプ）を追加する。Phase 2 で `TOGGLE_ARM` を `audio | midi` 単一排他へ拡張し、`SET_AUTOMATION_ENABLED` / `UPSERT_AUTOMATION_POINT` / `DELETE_AUTOMATION_POINT` / `CLEAR_AUTOMATION_LANE` / `CREATE_MIDI_CLIP` / `UPSERT_MIDI_NOTE` / `DELETE_MIDI_NOTE` アクション（ノート上限・128 点上限ガード付き）を追加する。
    *   **Rationale**: すべての永続状態遷移を不変・純粋関数として保証し `TrackBus` 参照差分同期を成立させるため。

10. **`src/storage/projectStore.ts`** (Modify — Phase 1 / Phase 2 で拡張)
    *   **Type / Scope**: Persistence Adapter & M1 Backward Compatibility (`node --test`)
    *   **Proposed Changes**: Phase 1 で `sanitizeProject()` に `rawTrack.fx` の項目単位サニタイズ（不正値のみ既定フォールバック、`recoverCorrupt` へ落とさない）を追加する。Phase 2 で `armed` 正規化を `audio | midi` 単一排他へ拡張し、`rawTrack.automation` の項目単位サニタイズ（128 点上限・昇順・重複 tick 解消）および `MidiNote.id` の初回不変補完を追加する。
    *   **Rationale**: `STORAGE_SCHEMA_VERSION = 1` 後方互換と破損データ耐性を保つため。

11. **`src/state/projectsContext.ts`** & **`src/state/ProjectsProvider.tsx`** (Modify — Phase 1 / Phase 2 で拡張) [2 files]
    *   **Type / Scope**: Root Persistence Context & Action Dispatchers
    *   **Proposed Changes**: Phase 1 で `updateTrackFx` を公開する。Phase 2 でオートメーション CRUD（`setAutomationEnabled`, `upsertAutomationPoint`, `deleteAutomationPoint`, `clearAutomationLane`）と MIDI クリップ／ノート CRUD（`createMidiClip`, `upsertMidiNote`, `deleteMidiNote`）を `isReadOnly` ガード付きで公開する。
    *   **Rationale**: UI コンポーネントから reducer アクションへ一貫した安全境界でアクセスするため。

12. **`src/state/studioSessionContext.ts`** & **`src/state/StudioSessionProvider.tsx`** (Modify — Phase 1 / Phase 2 で拡張) [2 files]
    *   **Type / Scope**: Studio Session Orchestrator
    *   **Proposed Changes**:
        *   Phase 1: `autoPitchStatusByTrack` 購読と `openTrackFx(trackId)` ヘルパ（モバイル `TrackDetailSheet` から `BottomDock > fx` への 1 タップ遷移）を追加する。
        *   Phase 2: `recordKindRef` による `audio | midi` 録音パイプライン分岐（`toggleRecord` / `beginRecording` / `cancelCountIn` / `finalizeRecording` / `MAX_PROJECT_TICKS` 自動確定で MIDI 時はマイク権限・IDB 書込スキップ＋`commitRecordingAndFlush` 利用）、`webMidiAdapter` 接続管理と `midiStatus` 状態、ライブ鍵盤／MIDI のルーティング先計算（Armed `midi` 優先→選択 `midi`、Mute 時 Audition フォールバック判定）、および `StudioUiState` の `automationTrackId` / `activeAutomationLane` / `selectedNoteId` / `selectedAutomationPointId` 操作を追加する。
    *   **Rationale**: 録音 FSM・Web MIDI ライフサイクル・選択優先度を一元調停し StrictMode と非同期競合を防ぐため。

13. **`src/components/studio/dock/FxAutoPitchPanel.tsx`** & **`src/components/studio/dock/FxAutoPitchPanel.module.css`** (Create — Phase 1) [2 files]
    *   **Type / Scope**: Studio Zone 4 — FX & AutoPitch Full Implementation Panel
    *   **Proposed Changes**: 選択トラックの FX マスター＋3 バンド EQ（Low/Mid/High）・Comp（Threshold/Ratio）・ギターアンプ（Drive/Tone）の ON/OFF とスライダー、および AutoPitch（ON/OFF・Key 12 音・Scale 4 種・Amount 0..100%、「補正中」／エラー表示、「ボーカル・単音楽器向け」「90 秒以内のオーディオクリップに対応」注記、非 `audio` トラック時は「Audio トラック専用」説明付き無効化）を実装し、`58dvh` 内スクロールかつ横溢れ 0 で収める。
    *   **Rationale**: M0/M1 のプレビュー枠を実 DSP・AutoPitch 制御 UI へ置き換えるため。

14. **`src/components/studio/dock/Tier2PreviewPanel.tsx`** (Modify — Phase 1)
    *   **Type / Scope**: Studio Zone 4 — AI Tools Preview Panel
    *   **Proposed Changes**: `mode === 'fx'` 分岐を削除し、`AI Tools`（M4 予定プレビュー）専用コンポーネントへ整理する。
    *   **Rationale**: 本実装化した FX・AutoPitch と未実装 M4 プレビューの責務を分離するため。

15. **`src/components/studio/BottomDock.tsx`** (Modify — Phase 1 / Phase 2 で拡張)
    *   **Type / Scope**: Studio Zone 4 & Mobile `TrackDetailSheet`
    *   **Proposed Changes**:
        *   Phase 1: `fx` タブを `FxAutoPitchPanel` へ差し替え、`TrackDetailSheet` へ FX / AutoPitch の現在状態表示＋`BottomDock > FX・AutoPitch` への 1 タップ遷移ボタンを追加する。
        *   Phase 2: 5 タブ維持のまま `sequencer` タブのラベルを `Editor` とし選択トラック種別で `SequencerPanel` / `PianoRollPanel` / Audio 案内へ 1 対 1 適応させる。`TrackDetailSheet` の Arm ボタンを `audio | midi` 対応へ更新し、`formatPan` を共通関数へ置換、Pan `Auto` 状態表示＋解除ボタン＋オートメーション編集用 `BottomDock > Mixer` 1 タップ遷移を追加する（重複編集 UI は置かない）。
    *   **Rationale**: 5 タブ制約とモバイル 88px / `58dvh` レイアウトを壊さずに新機能の導線を統合するため。

16. **`src/components/studio/TimelineGrid.tsx`** & **`src/components/studio/TimelineGrid.module.css`** (Modify — Phase 1 / Phase 2 で拡張) [2 files]
    *   **Type / Scope**: Studio Zone 2 & 3 — Track Header Indicators & Automation Overlay Host
    *   **Proposed Changes**:
        *   Phase 1: PC（`>=768px`）の 220px ヘッダのみへコンパクトな `[FX]` / `[AP]` アクティブ表示を追加する（モバイル 88px ヘッダは CSS で非表示・変更ゼロ）。
        *   Phase 2: PC ヘッダへ `[Au]` オーバーレイ切替ボタンを追加、Arm ボタンを `audio | midi` 対応＆`drum` 文言更新し、各 `trackLane` 内に `AutomationOverlay` をマウントする（PC で `[Au]` ON 時はクリップ操作を抑止、モバイルは読み取り専用カーブ描画のみ）。
    *   **Rationale**: モバイル 88px ヘッダとタッチスクロールを保護しつつ PC タイムライン上での視認性と直接編集を提供するため。

17. **`tests/m2.test.ts`** (Create — Phase 1 / Phase 2 で拡張)
    *   **Type / Scope**: Zero-Dependency Unit Test Suite (`node --test`)
    *   **Proposed Changes**: Phase 1 で `src/domain/fx.ts`・`src/domain/autoPitchDsp.ts` の全単体テストを実装し、Phase 2 で `src/domain/automation.ts`・`src/domain/midi.ts` の全単体テストを追加する。
    *   **Rationale**: M2 の DSP・AutoPitch・オートメーション・MIDI 純粋ロジックをブラウザ非依存で回帰検証するため。

---

#### Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）

18. **`src/domain/automation.ts`** (Create — Phase 2)
    *   **Type / Scope**: Pure Automation Evaluation, Ramp Planner & Shared `formatPan` (`node --test`)
    *   **Proposed Changes**: `MAX_AUTOMATION_POINTS = 128`、`sanitizeAutomationLane`、`evaluateAutomation(points, tick)`、`isPanAutomationActive(track)`、`planAutomationRamps(lane, segments, bpm, windowStartAudioSec)`（`windowEnd` クランプ・ループ境界 4ms マイクロランプと時刻逆転防止）、および `formatPan(pan)` 共通関数を実装する。
    *   **Rationale**: Safari 互換のランプ計画・境界条件・Pan 所有権判定を純粋テストで保証し、`formatPan` 重複を解消するため。

19. **`src/domain/midi.ts`** (Create — Phase 2)
    *   **Type / Scope**: Pure MIDI Math, Parser, Note CRUD & Recording FSM (`node --test`)
    *   **Proposed Changes**: `MAX_MIDI_NOTES_PER_CLIP = 1024`、`MAX_MIDI_NOTES_PER_PROJECT = 4096`、`midiPitchToHz(pitch)`、`parseMidiMessage(data)`（`0x9n` vel 0 Note-Off 処理）、ノート追加・更新・削除ヘルパ、および `createMidiRecordingSession()`（ソース別キー分離・同音再トリガー・カウントイン 120ms プリロール吸着・スタックノート自動クローズ・0 ノート判定・上限キャップ）を実装する。
    *   **Rationale**: Web MIDI パースと録音状態機械の境界バグを純粋テストで潰し、`midiPitchToHz` の層依存を整理するため。

20. **`src/audio/scheduler.ts`** & **`src/audio/synthPrimitives.ts`** (Modify — Phase 2) [2 files]
    *   **Type / Scope**: Pure Scheduler Helper Export & Pitch Helper Reuse
    *   **Proposed Changes**: `scheduler.ts` の `splitWindowSegments` と `WindowSegment` 型を export してオートメーションスケジューラと共用する。`synthPrimitives.ts` のローカル `midiPitchToHz` を `src/domain/midi.ts` からの import へ置き換える。
    *   **Rationale**: ループ窓分割とピッチ換算の二重実装を防ぐため。

21. **`src/audio/webMidiAdapter.ts`** (Create — Phase 2)
    *   **Type / Scope**: Explicit-Connect Web MIDI API Adapter
    *   **Proposed Changes**: `isWebMidiSupported()`、`connect()`（`navigator.requestMIDIAccess({ sysex: false })`・世代トークンガード・全 `MIDIInput` 自動購読・`onstatechange` ホットプラグ追従・デバイス切断時コールバック）、`disconnect()`（全リスナー解除）、および `[midi]` 構造化ログを実装する。
    *   **Rationale**: 権限プロンプト暴発・StrictMode 二重発音・USB 切断時スタックノートを UI 層から隔離するため。

22. **`src/domain/seedProjects.ts`** (Modify — Phase 2)
    *   **Type / Scope**: Seed MIDI Note IDs & Default MIDI Clip Factory
    *   **Proposed Changes**: `DEFAULT_SEED_MIDI_NOTES` の各ノートへ安定した不変 `id` を付与し、ピアノロールの空状態 CTA 用 `createDefaultMidiClip(name, startTick)`（2 小節空クリップ）を追加する。
    *   **Rationale**: 初期シード曲のノート選択・削除と既存 `sanitizeMidiNotes` テスト整合を両立させるため。

23. **`src/components/studio/AutomationOverlay.tsx`** & **`src/components/studio/AutomationOverlay.module.css`** (Create — Phase 2) [2 files]
    *   **Type / Scope**: Timeline Automation Curve Renderer & PC 60fps Direct-Drag Editor
    *   **Proposed Changes**: タイムラインレーン上へ Volume / Pan オートメーション折れ線を `<svg>` で描画する。モバイル（`<768px`）または非編集時は `pointer-events: none` の閲覧表示のみ。PC で `[Au]` ON 時はクリック追加・ポインタードラッグ中の DOM `ref` 直接更新（React 再レンダリング 0、`pointerup` で reducer 確定）・選択ハイライト・削除ボタンを提供する。
    *   **Rationale**: PC での直接操作と 60fps ゼロ再描画・モバイル `pan-x pan-y` 非干渉を両立するため。

24. **`src/components/studio/dock/PianoRollPanel.tsx`** & **`src/components/studio/dock/PianoRollPanel.module.css`** (Create — Phase 2) [2 files]
    *   **Type / Scope**: Studio Zone 4 — Minimal Piano Roll Editor (`Editor` Tab for `midi`)
    *   **Proposed Changes**: `ui.selectedClipId` 優先で選択トラックの MIDI クリップを表示（0 件時は 1 タップ「新規 MIDI クリップを作成（2 小節）」CTA）。2 オクターブ表示＋オクターブ切替、1/16 スナップ、単一ノートの追加・選択・音程変更・長さ変更・削除を実装する。モバイル（`58dvh`）はグリッドタップ＋下部 44px+ アクションバー（`±1半音` / 長さプリセット / `削除` / `Oct ±`）で横溢れゼロに収める。
    *   **Rationale**: PC とモバイル 390×844 の双方で破綻しない最小ピアノロール編集を提供するため。

25. **`src/components/studio/dock/AutomationMobileEditor.tsx`** & **`src/components/studio/dock/AutomationMobileEditor.module.css`** (Create — Phase 2) [2 files]
    *   **Type / Scope**: Studio Zone 4 — Single-Location Mobile Automation Point Editor (Hosted in `Mixer` Tab)
    *   **Proposed Changes**: 選択トラックの Volume / Pan レーン切替・ON/OFF・現在再生ヘッド位置（小節:拍表示）へのポイント追加・ポイント選択・44px+ ステッパー/スライダー値調整・選択点削除・全クリアを 1 箇所へ集約する。
    *   **Rationale**: `TrackDetailSheet` への重複配置と 7 タブ化を避け、下部ドック内 1 箇所でモバイル編集を完結させるため。

26. **`src/components/studio/dock/MixerPanel.tsx`** & **`src/components/studio/dock/MixerPanel.module.css`** (Modify — Phase 2) [2 files]
    *   **Type / Scope**: Studio Zone 4 — Mixer Strips, Pan `Auto` Lock & Mobile Automation Host
    *   **Proposed Changes**: Arm ボタンを `audio | midi` 対応＆`drum` 文言更新、`formatPan` 共通関数利用、Pan オートメーション有効時は Pan スライダーを `disabled`＋`Auto` 表示＋1 タップ解除ボタン表示とし、選択トラック向けに `AutomationMobileEditor` セクションを配置する。
    *   **Rationale**: Pan 所有権分離の UI 整合と下部ドック内単一集約のオートメーション編集を実現するため。

27. **`src/components/studio/dock/InstrumentPanel.tsx`** & **`src/components/studio/dock/SequencerPanel.tsx`** (Modify — Phase 2) [2 files]
    *   **Type / Scope**: Studio Zone 4 — Live MIDI Input & Step Sequencer Selection Sync
    *   **Proposed Changes**: `InstrumentPanel` へオクターブ切替、明示的「MIDI 接続」ボタン＋接続状態 1 行表示（非対応ブラウザ静穏案内）、Mute 中の「ミュート中のため試聴出力で発音中」1 行ヒント、および MIDI 録音中の演奏許可を追加する。`SequencerPanel` は `ui.selectedClipId` の `pattern` クリップを優先選択するよう改善する。
    *   **Rationale**: ライブ試奏・Web MIDI 接続・録音中演奏・複数クリップ編集の体験を統一するため。

28. **`src/components/studio/TransportBar.tsx`** & **`src/pages/StudioPage.tsx`** (Modify — Phase 2) [2 files]
    *   **Type / Scope**: Transport `recStrip` MIDI Branching & Global `Delete` Priority Guard
    *   **Proposed Changes**: `TransportBar.tsx` で `hasArmedRecordableTrack` を `audio | midi` へ拡張し、MIDI Arm 時は `recStrip` のマイクレベルバー・ヘッドホン案内を隠して MIDI 録音状態を表示する。`StudioPage.tsx` の `Delete` / `Backspace` ハンドラで `selectedNoteId` → `selectedAutomationPointId` → `selectedClipId`（削除確認モーダル）の優先順削除を実装する。
    *   **Rationale**: MIDI 録音時の誤解を招くマイク表示と、ノート／点削除時のクリップ削除モーダル誤爆を防ぐため。

29. **`package.json`** & **`tests/domain.test.ts`** (Modify — Phase 1 / Phase 2) [2 files]
    *   **Type / Scope**: Test Runner Script & Existing Unit Test Migration
    *   **Proposed Changes**: `package.json` の `test:domain` を `node --test tests/domain.test.ts tests/audio.test.ts tests/m2.test.ts` へ更新する。`tests/domain.test.ts` の既存 `DEFAULT_SEED_MIDI_NOTES` 一致テスト（`id` 付き期待値）と `midi` トラック Arm 拒否／正規化テスト（`audio | midi` 排他・`drum` 拒否へ移行）を更新し、FX・オートメーションの `forkProject` / `sanitizeProject` ケースを追加する。
    *   **Rationale**: 追加依存ゼロの `node --test` 検証ゲートへ M2 全純粋ロジックを組み込み、意図した仕様拡張と回帰を明確に区別するため。

*(注: 上記番号 1〜29 の実ファイル総数＝**41 ファイル**［新規 16 / 変更 25］。`tsconfig.test.json` は `src/domain` と `tests` を既に含むため変更不要。)*

---

### Verification Plan

*   **Gate 0（Phase 1 実装着手前スパイク — 必須）**:
    1. `npm run build` 後、生成された `dist/sw.js` のプリキャッシュマニフェストに `autoPitchWorker` バンドルチャンクが含まれ、`npm run preview` のオフライン起動下かつ `blob:` URL なしで Worker の生成・往復メッセージが成功すること。
    2. `node --test tests/m2.test.ts` およびブラウザ実環境で、`analyzeMonophonicPitch` + `synthesizeAutoPitch` の 10 秒 / 90 秒モノラル素材（`Midnight Groove` の `mg-vocal-02` / `mg-pad-01` 相当波形を含む）の処理時間・メモリ・clarity ゲート通過を確認すること。
*   **Compilation, Build & Static Analysis**:
    *   `npm run typecheck`（`tsc -b`、終了コード 0、型エラー 0 件）
    *   `npm run lint`（`oxlint --deny-warnings`、警告・エラー 0 件）
    *   `npm run build`（終了コード 0）
*   **`node --test` 自動テスト項目（`npm run test:domain` — 追加依存ゼロ）**:
    1. **`tests/m2.test.ts` — Phase 1（FX・AutoPitch）**:
       *   `fx`: `isTrackFxNeutral`（`fxEnabled: false`、全 OFF、EQ 0dB フラット時の `true` 判定と任意モジュール有効時の `false` 判定）、`computeFxTopologyKey`、`createGuitarAmpCurve`（2048 点対称・有限・キャッシュ一致）、`computeCompressorMakeupGain` / `computeAmpMakeupGain` の単調性とクランプ、不正値サニタイズ。
       *   `autoPitchDsp`: 4 スケール（`Chromatic` / `Major` / `Minor` / `Minor Pentatonic`）× 12 ルート音の最近傍スナップ、`computeAnalysisDecimation`（48kHz→4, 44.1kHz→4, 16kHz→1）、純音サイン波での F0 推定精度、ノイズ／多音和音での低 clarity 判定とドライ通過、±6 半音シフトクランプ、90 秒超過スキップ、直列キューの世代キャンセルおよび 48 MB LRU のアクティブ保護・自己退去なし検証。
    2. **`tests/m2.test.ts` — Phase 2（オートメーション・MIDI）**:
       *   `automation`: `evaluateAutomation`（0 点既定値・1 点定数・範囲外クランプ・線形補間）、`planAutomationRamps`（`windowEnd` 補間クランプ・`splitWindowSegments` 連携のループ折り返し 4ms マイクロランプ・180 BPM 直後ポイントの時刻逆転防止）、`isPanAutomationActive`、`sanitizeAutomationLane`（128 点上限・重複 tick 上書き・昇順整列）、`formatPan`。
       *   `midi`: `midiPitchToHz`（A4=69→440Hz）、`parseMidiMessage`（Note-On / Note-Off / `0x9n` vel 0 Note-Off / CC 無視）、`createMidiRecordingSession`（ソース別キー分離・同音再トリガー自動クローズ・カウントイン 120ms プリロール吸着・停止/切断時スタックノート自動クローズ・0 ノート空返却・1,024/4,096 ノート上限キャップ）。
    3. **`tests/domain.test.ts`（既存維持＋M2 移行・拡張）**:
       *   `TOGGLE_ARM` の `audio | midi` 単一排他と `drum` 拒否、`sanitizeProject` による M1 既存データの非破壊読込・不正 FX/Automation 項目単位フォールバック・`MidiNote.id` 初回不変補完、`forkProject` による `fx` / `automation` / `note.id` 再採番ディープコピー。
*   **`playwright-cli` ブラウザ E2E 検証（`npm run preview`、Desktop `1440×900` & Mobile `390×844`）**:
    1. **Phase 1**: 再生中に EQ・Comp・ギターアンプを連続 ON/OFF・調整し `console.error` / `pageerror` 0 件、リロードおよび Fork 後に設定保持、AutoPitch ON 時の「補正中」→完了表示・90 秒上限／単音注記・非 `audio` トラック無効化、PC 220px ヘッダの `[FX]`/`[AP]` 表示とモバイル 88px ヘッダ非圧迫・横溢れ 0（`scrollWidth <= innerWidth`）。
    2. **Phase 2**: PC で `[Au]` ON→クリック追加・ドラッグ移動（再生中 React 再レンダリング 0 回）・削除、Pan オートメーション有効時のミキサー `Auto` ロックと 1 タップ解除、モバイル `TrackDetailSheet` の重複編集 UI なし＋下部ドック内単一集約ポイント編集の 44px+ タップ操作と横溢れ 0。
    3. **Phase 2 MIDI**: `midi` トラック Arm 時の `recStrip` 分岐とマイク権限未要求リニア MIDI 録音→新規クリップ追記→`Editor` タブ最小ピアノロールでの単一ノート CRUD、`Delete` キー優先削除（ノート選択時はクリップ削除モーダル非表示）、Mute 中鍵盤押下時の「ミュート中のため試聴出力で発音中」表示、Web MIDI 非対応環境での静穏表示、および 8 トラック＋複数 FX ON 構成での安定再生確認。

--------------------------------------------------------------------------------

*Drafted with EGM*
