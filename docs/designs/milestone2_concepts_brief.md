# StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音

* **Author:** Pq
* **Date:** 2026-12-20
* **Predecessor:** `docs/designs/milestone1_audio_engine.md`
* **Status:** Final

## Overview

Milestone 2（M2）は、Milestone 1（M1）で構築した Web Audio マルチトラック再生・マイク WAV 多重録音・IndexedDB アセットストアの上に、トラック別音作り・時間軸オートメーション・MIDI 制作機能を追加するマイルストーンである。

対象ユーザーは PC（1440×900）およびモバイル（390×844、iOS Safari / Android Chrome）上で、最大 8 トラックの楽曲に対しクリック音と不要負荷を抑えてトラック FX とピッチ補正を適用し、Volume / Pan オートメーションと外部 MIDI / 画面鍵盤による MIDI 録音・ピアノロール編集を行う制作者である。M0/M1 の不変条件（480 PPQ 整数 `ticks`、`STORAGE_SCHEMA_VERSION = 1` 後方互換、60fps 再生ヘッドの React 再レンダリング 0 回、単一ブレークポイント `<768px`、モバイル 88px トラックヘッダと `58dvh` 排他シート、オフライン PWA 起動、React StrictMode 耐性）を維持したまま、Gate 0 スパイク＋2 フェーズで実装する。

## Analysis

7 つの独立 Goldfish 視点（Design / Codebase Details / Zoom-Out YAGNI / Comprehension UX / Implementation Readiness / Structural / Inventive Catalyst）による並列監査と反復合意を経て確定した構造的矛盾・解決パターン・副次トレードオフを以下に整理する。

### 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換

* **解決する課題**: 現行 `TrackBus`（`src/audio/webAudioEngine.ts`）は `GainNode` + `StereoPannerNode` の 2 ノード構成で、全音源が `bus.gain` へ直結している。3 バンド EQ・コンプレッサー・ギターアンプを全トラックへ常設すると 8 トラック構成で iOS Safari の CPU 予算を圧迫し、逆に再生中 `disconnect()` / `connect()` で直列グラフを差し替えると 128 サンプル量子境界でクリック音が出る。さらに `DynamicsCompressorNode` は約 6ms の固有ルックアヘッド遅延を持つため Comp OFF 時に直列残置すると無用な遅延とトラック間ズレが生じ、既存 `seedProjects.ts` では既に 4 トラックが `fxEnabled: true` を持つ。また Amp 単独の `setTimeout` 破棄は連打・トラック削除・StrictMode `dispose()` と競合する。
* **確定構成（ピンポン型シャドウ枝切替＋ニュートラル時ノード 0＋最小パラメータ）**:
  * `TrackBus` に軽量な `fxInput` と `fxOutput` を常設し、稼働中の直列枝を直接改変しない。有効モジュール集合が変わる離散トグル時のみ、現在 ON のモジュールだけでシャドウ枝を生成して切り替え、旧枝をキャンセル可能な `drainingBranches` 集合＋世代番号で管理し 30ms 後に切断・破棄する（`dispose()`・トラック削除時は即時全切断）。
  * 全モジュールが実効ニュートラル（EQ 0dB フラットかつ Comp OFF かつ Amp OFF、既存シード `fxEnabled: true` の未設定状態を含む）のときは直結ワイヤのみとし、DSP ノード 0・CPU 0%・遅延 0ms を維持する。
  * Comp の ON/OFF を伴う切替（約 6ms 遅延差）に限り、並列クロスフェードの位相干渉を避けるため 5ms フェードアウト → 切替 → 5ms フェードインの 10ms 時間分離遷移を用い、それ以外は 15ms クロスフェードとする。
  * 操作密度と検証負荷を抑えるため、全モジュールを最小パラメータへ固定する。3 バンド EQ は `Low`（120Hz Shelf）/ `Mid`（1kHz Peaking, Q=1.0）/ `High`（6kHz Shelf）のゲイン 3 値＋ON/OFF、コンプレッサーは `Threshold` / `Ratio` の 2 値＋ON/OFF（Attack / Release / Knee・メイクアップは固定式）、ギターアンプは `Drive` / `Tone` の 2 値＋ON/OFF（`WaveShaperNode` `oversample = '2x'`＋80Hz HPF＋Tone 連動キャビネット LPF＋`drive` 連動メイクアップ減衰）とする。
* **副次トレードオフ**: トポロジ切替時の 15〜30ms 間のみ新旧 2 枝のノードが一時共存する。また EQ 周波数・Comp Attack/Release の細密調整は提供しない。

### 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合

* **解決する課題**: 現行 `assetStore.ts`（64 MB）と `builtinSynthCache.ts`（64 MB）は別々の LRU を持ち合計 128 MB に達し得る。ここに 180 秒・48kHz モノラル録音（34.56 MB Float32）のコピー転送・TD-PSOLA 出力・`createBuffer` を一括実行すると一時 RAM が約 104〜112 MB 跳ね、32 MB LRU 上限では単体自己退去による無限再計算が起きる。加えて `builtinSynthCache.ts` は 44100 Hz 固定のため `ctx.sampleRate`（48000 Hz）で出力生成すると +1.47 半音のピッチ逸脱が起きる。さらに `seedProjects.ts` の `Midnight Groove`（`seed-mg-track-vocal`）は既に `autoPitchEnabled: true` だが曲調が C Minor で 4 和音パッド（`Atmosphere Pad`）が同居しており、再生中に Worker 完了しても現行 `activeAudioSources` は終端までドライ音源を鳴らし続ける。
* **確定構成（対象尺上限 90 秒＋48 MB 保護付き LRU＋F0/PSOLA 分離＋単一直列 Worker＋ホットスワップ）**:
  * **対象尺上限 90 秒と RAM 保護**: 複雑なチャンク境界合成を採らず、AutoPitch の処理対象を **90 秒以内のオーディオクリップ** に限定する（90 秒超過クリップはドライ原音フォールバック＋UI に「90 秒以内のオーディオクリップに対応」と明示）。専用キャッシュは **48 MB LRU 上限**（90 秒 48kHz モノラル 1 本＝約 17.28 MB を余裕で収容）＋**再生中アクティブバッファの退去保護** とし、プロジェクト切替時は `StudioSessionProvider` / `audioEngine.dispose()` から明示解放する。
  * **単一永続 Worker＋F0 解析分離**: Worker は 1 インスタンスの直列最新優先キューに固定し、スライダー操作は 250〜300ms デバウンス＋`(trackId, assetId)` 世代キャンセルで古いジョブを破棄する（StrictMode `dispose()` で `terminate()`、再マウント時は遅延再生成）。YIN/MPM による F0・clarity・ピッチマーク抽出は目標約 12kHz の可変ダウンサンプル係数（`Math.max(1, Math.round(sampleRate / 12000))`、iOS Bluetooth 16kHz 耐性）で初回 1 回のみ解析して軽量メタデータを保持し、パラメータ変更時は O(N) のモノラル TD-PSOLA 合成のみ再実行する。clarity 閾値未満区間（無声子音・ノイズ・和音）はドライ波形をクロスフェード通過させる。
  * **スケール・サンプルレート・`sourceBpm`・ホットスワップ**: スケールは **`Chromatic` / `Major` / `Minor` / `Minor Pentatonic`** の 4 種（＋ルート音 C〜B 12 音）、全トラック共通の既定スケールは **`Chromatic`** に統一する（`Midnight Groove` への個別バックフィルは行わない）。`sourceBpm` 付きクリップの BPM 変更時は **原バッファ基準を維持（AutoPitch 再合成なし）** とする。出力 `AudioBuffer` は必ず入力 `sourceBuffer.sampleRate` で生成し、キャッシュキーは `(assetId, key, scale, amount, sampleRate)` とする。`ActiveAudioSource` に開始アンカーとオフセットを保持し、再生中の Worker 完了時は現在位置から 10〜15ms クロスフェードでホットスワップする（処理中はドライ再生＋控えめな「補正中」表示、失敗時はドライ維持＋通知、UI に「ボーカル・単音楽器向け」注記）。
* **副次トレードオフ**: 90 秒を超える長尺ボーカル録音には AutoPitch を適用できない。また `sourceBpm` 付きデモ／ループの BPM を変更すると従来通りテープ変調で音程が変化する。Vite 8 の `worker.format` と `dist/sw.js` プリキャッシュ実体は Phase 1 冒頭の Gate 0 スパイクで実測検証する。

### 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング

* **解決する課題**: 現行 `applyTrackBusParams()` は `syncProject()` ごとに全トラックの `gain.setTargetAtTime` / `panner.setTargetAtTime` を発行するため、同一ノードへオートメーションのランプを積むと Mute / Solo / 別トラック編集で予約が破壊される。また `StereoPannerNode` を 2 段直列にすると L100 と R100 の合成で完全無音になる。さらに現行 `setLoop()` はスケジューラをリセットせず、180 BPM ではループ折り返しの 4ms マイクロランプが直後ポイントの時刻を追い越す恐れがあり、トラック末尾 0.0 で停止するとライブ演奏が無音化する。
* **確定構成（Volume 2 段乗算・Pan 1 段所有権・差分同期）**:
  * **ノード構成**: Volume は `fxOutput -> autoGain (0..1) -> userGain (track.volume * audible) -> panner -> masterGain` の 2 段乗算で完全分離する。Pan は `StereoPannerNode` 1 段のみとし、Pan オートメーション有効かつ 1 点以上の間はオートメーションが絶対値（`-1..+1`）を単独所有して `applyTrackBusParams` の `panner.pan` 更新を抑止し、ミキサー／詳細シートに `Auto` 状態と解除手順を表示する。
  * **Safari 互換スケジュールと全境界再アンカー**: 既存 `scheduler.ts` の `splitWindowSegments` を export して再利用し、各ランプは必ず `windowEnd` 補間値でクランプする。`cancelAndHoldAtTime()` は使わず、純粋関数 `evaluateAutomation(points, tick)` による `cancelScheduledValues(now) -> setValueAtTime(val, now)` を `play` / `pause` / `stop` / `seek` / `setBpm` / `setLoop` / `MAX_PROJECT_TICKS` 到達 / `tab-resync` / 該当レーン編集時の全経路で実行する（停止・シーク時も `autoGain` を現在位置評価値へ戻しライブ無音を防ぐ）。ループ折り返し直後の 4ms 窓内ポイントはクランプ／スキップして時刻逆転を防ぐ。
  * **差分同期・UI 状態分離・容量制限**: `TrackBus` 単位で `lastFxRef` / `lastAutomationRef` / `lastMixKey` を保持し変更トラックのみ再同期する。タイムライン表示トグル（`StudioUiState`）とレーン有効状態（`Project`）を分離し、1 レーン最大 128 点・整数 `tick`・小数第 2 位丸めで `localStorage` 肥大化を防ぐ。
* **副次トレードオフ**: Pan オートメーション有効中はミキサーの Pan スライダーが単独所有により `Auto` ロック表示となるため、解除導線の明示が必要になる。

### 4. Web MIDI・ピアノロール・MIDI 録音とライブ FX ルーティング

* **解決する課題**: 現行の Arm 制限（`track.kind === 'audio'`）は `projectReducer.ts` / `projectStore.ts` / `TimelineGrid.tsx` / `MixerPanel.tsx` / `BottomDock.tsx` / `StudioSessionProvider.tsx` の 6 箇所に分散しており、`StudioSessionProvider.tsx` の `beginRecording` / `cancelCountIn` / `finalizeRecording` / `MAX_PROJECT_TICKS` 自動確定も `micRecorder` + IndexedDB 固定である。さらに `webAudioEngine.ts` は再生用とライブ鍵盤で単一 `polyPool`（20 ボイス）を共有しているため Seek / ループ折り返しで押下中の鍵盤音が切断され、`AudioEnginePort` に選択トラック ID を渡す契約もない。加えて `requestMIDIAccess()` のマウント時自動起動は権限ダイアログと StrictMode 二重購読による二重発音を招く。
* **確定構成（録音種別分岐・ボイスプール分離・試聴優先フォールバック・明示接続）**:
  * **録音パイプライン分岐**: 単一排他 Arm を `audio | midi` へ拡張し（`drum` は対象外のまま既存 disabled 文言を更新）、`recordKindRef` で `audio` / `midi` を分岐する。`midi` Arm 時は `micRecorder.prepare()`・マイク権限・IndexedDB 書込を完全スキップし、カウントイン対応のリニア録音（ループ折り返し無し）を実行して既存 `commitRecordingAndFlush()` で新規 MIDI クリップを 1 本追記する。`TransportBar` の `recStrip` は MIDI Arm 時にマイクレベルバーとヘッドホン案内を隠す。0 ノート時はクリップを生成せず通知する。
  * **ライブ FX ルーティング（試聴優先）とボイスプール分離**: 既存 `createPolyVoicePool` を再利用して `playbackVoicePool`（14）と `liveVoicePool`（6）へ分離（合計 20 維持）し、`dispose()` / `interrupted` / `visibilitychange(hidden)` / ルーティング先トラック削除時に必ず `liveVoicePool.stopAll()` を呼ぶ。`AudioEnginePort` へルーティング先 `trackId` を渡す契約を追加し、リハーサルと録音開始時の音色変化を防ぐため「Armed `midi` トラックがあれば優先、なければ選択中 `midi` トラック」が可聴ならその `bus.fxInput` へ流す。**非 `midi` トラック選択中または対象トラックが Mute（非可聴）のときは試聴優先で `auditionGain` へフォールバック発音し、鍵盤パネルのヒント欄に「ミュート中のため試聴出力で発音中」と 1 行表示する**（`triggerPad` は `auditionGain` 維持）。
  * **Web MIDI とスタックノート防止**: `navigator.requestMIDIAccess({ sysex: false })` は明示ボタン起動＋世代ガード＋unmount 時リスナー全解除とする。対応ブラウザでは接続中の全入力を自動購読して接続状態 1 行表示（非対応 Safari 等は静穏表示）とし、`0x9n` velocity 0 を Note-Off 処理、入力ソース別キー分離（`midi:` / `ui:`）、Stop / Space / `MAX_PROJECT_TICKS` / 非表示 / 切断時の未終了ノート自動クローズを純粋 FSM（`src/domain/midi.ts`）で保証する。録音中も `Instrument` 鍵盤は `isInputLocked` 対象外として演奏録音可能にする。
* **副次トレードオフ**: リニア録音＋新規クリップ追記は既存クリップと同時間帯に重なり得るため、Piano Roll は常に `ui.selectedClipId` 優先で編集対象を選び、タイムライン上で重複クリップを選択切替できる必要がある。また `localStorage` 5 MB 制限保護のため MIDI ノート数上限（1 クリップ 1,024 ノート / 1 プロジェクト 4,096 ノート）を課す。

### 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避

* **解決する課題**: `BottomDock.tsx` は既に 5 タブ構成で 390px 幅の横スクロール余白が逼迫しており、7 タブ化は操作性を損なう。モバイルのトラックヘッダ幅は 88px（`M`/`S` 44px×2）で埋まっておりバッジ追加不可、`TimelineGrid` は `touch-action: pan-x pan-y` のため直接ドラッグ編集と衝突する。また `TrackDetailSheet` と下部ドックへ編集 UI を二重配置すると保守・学習コストが膨らむ。さらに `StudioPage.tsx` のグローバル `Delete` / `Backspace` リスナーは `ui.selectedClipId` を見てクリップ削除モーダルを開くため、ノート／オートメーション点削除と競合する。
* **確定構成（5 タブ維持・下部ドック単一集約・優先 Delete ガード）**:
  * **`BottomDock` 5 タブ維持**: `Sequencer` タブをコンテキスト適応エディタ枠（`drum` → Step Sequencer、`midi` → Piano Roll（`ui.selectedClipId` 優先、クリップ未作成時は 1 タップ「新規 MIDI クリップ作成」CTA）、`audio` → 対象トラック種別の案内＋切替導線）とする。`FX・AutoPitch` タブ（`Tier2PreviewPanel` 置換）は非 `audio` トラック時の AutoPitch を「Audio トラック専用」説明付き無効化で明示する。
  * **PC / モバイルのオートメーションとヘッダ分担**: PC（`>=768px`）の 220px ヘッダにはコンパクトなアクティブ表示と `[Au]` オーバーレイ切替を置き、`[Au]` ON 時はクリップ操作を抑止して Vol/Pan 排他切替・DOM/Canvas `ref` 直接ドラッグ（60fps 再描画 0・`pointerup` 確定）を行う。モバイル（`<768px`・390×844）の 88px ヘッダには一切追加せずタイムライン上は読み取り専用カーブ表示のみとし、**`TrackDetailSheet` にはオートメーション編集の重複 UI を置かず（状態確認＋下部ドックへの 1 タップ遷移のみ）、下部ドック内の 1 箇所のみに最小ポイント編集（追加・選択・値調整・削除）を集約する**。
  * **最小ピアノロールと `Delete` 優先度**: ピアノロールは単一ノートの追加・選択・音程/長さ変更・削除のみ（1/16 スナップ・固定ベロシティ 0.8・オクターブ切替付き 2 オクターブ表示）に絞り、モバイル `58dvh` シート内はグリッドタップ追加/選択＋下部 44px+ アクションバー（±1 半音、長さプリセット、削除、オクターブ移動）とする。`selectedNoteId` / `selectedAutomationPointId` を `StudioUiState` へ昇格させ、`Delete`/`Backspace` 時はクリップ削除モーダルより優先して選択要素を削除する。
* **副次トレードオフ**: モバイルではタイムラインを閲覧しながら `58dvh` 下部ドック内のポイント編集を行う形となるため、現在再生ヘッド位置への追加や小節:拍ラベル表示で位置関係を補う必要がある。

### 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界

* **解決する課題**: `STORAGE_SCHEMA_VERSION = 1` 維持のまま M1 キャッシュへのロールバック耐性と既存テスト整合を保つ必要がある。現行 `projectStore.ts` は `rawTrack.fx` の細部を検証しておらず、また `tests/domain.test.ts` には「`DEFAULT_SEED_MIDI_NOTES` と `sanitizeMidiNotes` の厳密一致」および「`midi` トラックの `armed` 拒否・`false` 正規化」を検証する既存テストがあるため、同時更新しないと既存テストが落ちる。さらに `tsconfig.test.json` と `package.json` のテスト対象は明示列挙である。
* **確定構成（optional 拡張・項目単位サニタイズ・純粋ドメイン境界・構造化ログ）**:
  * `Track.fx` に optional 詳細設定（`eq?` / `compressor?` / `amp?` / `autoPitch?`）、`Track` に `automation?`、`MidiNote` に `id?: string` を追加する。`sanitizeProject()` で項目単位の有限数・範囲クランプ（不正値のみ既定フォールバックしプロジェクト全体を `recoverCorrupt` へ落とさない）、`audio | midi` 単一排他 Arm 正規化、および初回のみの不変 `MidiNote.id` 補完を行う（`DEFAULT_SEED_MIDI_NOTES` と `tests/domain.test.ts` の該当アサーションも同時更新）。`fork.ts` の `cloneClip` / `cloneTrack` は `note.id` 再採番と `fx` / `automation` の完全ディープコピーを行う。
  * 新規純粋ロジック（`fx.ts` / `autoPitchDsp.ts` / `automation.ts` / `midi.ts` — オートメーションランプ計画・注入可能 WorkerPort 付き AutoPitch LRU キュー・MIDI 録音 FSM を含む）を `src/domain/` 配下（または `tsconfig.test.json` + `package.json` 更新）に配置し、`erasableSyntaxOnly: true` と `.ts` 明示拡張子を守って `node --test` で検証する。`formatPan` の重複（`BottomDock.tsx` / `MixerPanel.tsx`）や `midiPitchToHz` の層依存も整理する。
  * 既存 `[audio]` / `[recorder]` / `[storage]` と統一形式で `[autopitch]`（ジョブ開始・所要 ms・キャンセル・失敗・LRU 退避）と `[midi]`（接続可否・デバイス増減・強制クローズ件数）の構造化ログを出力する。
* **副次トレードオフ**: M1 ロールバック時は旧クライアントが新規 optional フィールドを無視して再保存時に落とす可能性がある（読込破損は起こさない）。

### Ideal Final Result (IFR)

ユーザーは PC（1440×900）およびモバイル（390×844 / iOS Safari）のオフライン PWA 上で、最大 8 トラックの楽曲に対しクリック音と不要負荷を抑えて EQ・コンプレッサー・ギターアンプを切り替え、90 秒以内の録音ボーカルへ音切れなくオフライン AutoPitch（ナチュラル〜Hard Tune）を適用できる。さらに Volume / Pan オートメーション、外部 MIDI または画面鍵盤によるトラック FX 経由（ミュート時は試聴フォールバック＋明示表示）の非破壊 MIDI 録音、および最小ピアノロール編集を、リロード・Fork・M1 既存データ移行を含めて整合性を保ったまま完結できる。

## Goals vs. Non-Goals

* **In-Scope Goals:**
  * **Gate 0 + Phase 1（DSP・音作りコア）**: Vite 8 `worker.format` と `dist/sw.js` プリキャッシュ実体検証＋AutoPitch DSP プロトタイプ実測（Gate 0）、ピンポン型シャドウ枝切替＋ニュートラル時ノード 0 のトラック FX（3 バンド固定周波数 EQ / 2 ノブ Comp / 2 ノブ・`2x` oversample・メイクアップ補正付きギターアンプ）、対象尺上限 90 秒＋48 MB アクティブ保護 LRU＋F0/TD-PSOLA 分離＋単一直列 Worker＋サンプルレート一致＋再生中ホットスワップ対応のオフライン AutoPitch（既定 `Chromatic`、4 スケール、`sourceBpm` 原バッファ基準維持、90 秒上限／単音向け注記）、既存シード互換、`FX・AutoPitch` パネル本実装、PC 220px ヘッダ状態表示とモバイル `TrackDetailSheet` からの状態確認・1 タップ遷移。
  * **Phase 2（時間制御・MIDI 制作）**: 480 PPQ Volume（2 段 Gain 乗算）／Pan（1 段 Panner 所有権分離）オートメーション（最大 128 点/レーン、`splitWindowSegments` 再利用、全境界再アンカー、差分同期、PC 60fps 直接ドラッグ編集、モバイル読み取り専用カーブ＋下部ドック単一集約の最小ポイント編集）、明示起動 Web MIDI（`sysex: false`、全入力自動購読、非対応ブラウザ静穏表示）、5 タブ維持のコンテキスト適応型最小ピアノロール（単一ノート追加・選択・音程/長さ変更・削除、`selectedClipId` 優先、1 タップ新規作成 CTA、モバイル 44px+ アクションバー）、`audio | midi` 単一排他 Arm によるリニア非破壊 MIDI 録音（マイク権限スキップ・`recStrip` 分岐・スタックノート自動クローズ・ノート数上限）、ライブ FX ルーティング（Mute 時 Audition フォールバック＋1 行ヒント表示）＋`liveVoicePool` 分離、優先 `Delete` ガード。
  * **横断品質**: `STORAGE_SCHEMA_VERSION = 1` 維持、`sanitizeProject()` 強化、`fork.ts` 完全複製、既存テスト移行＋新規 `node --test` 純粋検証、`[autopitch]` / `[midi]` 構造化ログ、iOS Safari 8 トラック動作目標。
* **Out-of-Scope Non-Goals:**
  * `ConvolverNode` リバーブ／IR キャビネット、マルチアンプモデル、フルパラメトリック EQ、サイドチェイン・Attack/Release/Knee 任意設定コンプレッサー、90 秒超オーディオへの AutoPitch 適用、フォルマントシフト／手動ピッチ編集（Melodyne 型）。
  * ベジェ曲線オートメーション、フリーハンドペン描画、FX パラメータオートメーション、`TrackDetailSheet` 側への重複オートメーション編集 UI。
  * ピアノロールのベロシティ編集・複数選択・コピー＆ペースト・リアルタイムループ内オーバーダブ録音・MIDI ファイル（SMF）入出力、Drum トラックのリアルタイム録音。
  * Cloudflare D1/R2 クラウド同期・WAV/MP3/MIDI 書き出し（→ Milestone 3）、AI Songstarter/Splitter/Mastering（→ Milestone 4）、リアルタイム共同編集・ソーシャル（→ Milestone 5）。

## Alternatives Weighed

1. **`AudioWorklet` によるリアルタイム AutoPitch**
   * *Rejected by author*: iOS Safari の 128 サンプル（2.67ms）量子で F0 検出とピッチシフトを回すと音切れと PDC（遅延補償）問題が発生するため却下し、Web Worker オフライン事前レンダリング＋キャッシュ再生を採用。
2. **純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch**
   * *Rejected (Goldfish review)*: ボーカル素材で位相ぼやけが出やすく FFT 負荷も高いため却下し、可変ダウンサンプル YIN/MPM＋clarity ゲート付き時間領域 TD-PSOLA を採用。
3. **180 秒録音へのチャンク分割 AutoPitch 処理**
   * *Rejected by author*: 境界クロスフェード合成とチャンク優先スケジューラの複雑さに見合わないため却下し、対象尺上限 90 秒＋48 MB アクティブ保護 LRU＋明示注記を採用。
4. **`Midnight Groove` への個別 `C Minor` バックフィルおよび `sourceBpm` クリップの BPM 変更時 AutoPitch 再合成**
   * *Rejected by author*: シード特例やキャッシュ肥大を避けるため却下し、全トラック共通の既定スケール `Chromatic` 統一と原バッファ基準維持を採用。
5. **`StereoPannerNode` の 2 段直列接続による Pan オートメーション**
   * *Rejected (Goldfish review)*: 逆方向極振り（L100 + R100）で完全無音になるため却下し、1 段 Panner の所有権切替方式を採用。
6. **常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄**
   * *Rejected (Goldfish review)*: Comp OFF 時にも 6ms 遅延と CPU 負荷が残り、単独タイマーが連打・StrictMode `dispose()` と競合するため却下。ピンポン型シャドウ枝切替＋キャンセル可能 `drainingBranches` 管理を採用。
7. **AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離**
   * *Rejected by author*: 要件 1 の完成を優先し 4 機能すべてを M2 の 2 フェーズへ残す代わりに、各 FX パラメータ・ピアノロール機能・モバイル編集導線を最小化して実装・検証面積を制御する。
8. **`BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置**
   * *Rejected by author*: 390px 幅の過密化と編集 UI の二重保守を防ぐため却下。既存 5 タブを維持し、モバイルのオートメーション最小編集は下部ドック内 1 箇所のみへ集約する。
9. **MIDI 録音時のループ内オーバーダブおよび Web MIDI マウント時自動接続**
   * *Rejected (Goldfish review)*: ループ境界ノート分割の複雑化と意図しない権限ダイアログ／StrictMode 二重購読を防ぐため却下し、リニア録音＋明示ボタン接続＋全入力自動購読を採用。
10. **Mute 中 `midi` トラックでのライブ鍵盤無音化**
    * *Rejected by author*: 無音誤認および MIDI 録音中の演奏モニター喪失を防ぐため却下し、試聴優先（Audition バスフォールバック＋1 行ヒント表示）を採用。

## Key Decisions & Staging for Next Steps

* **確定済み横断契約**: `STORAGE_SCHEMA_VERSION = 1` 維持（optional 拡張・項目単位サニタイズ・`MidiNote.id` 初回不変補完・`tests/domain.test.ts` 移行）、`fork.ts` 完全複製、最大 8 トラック（iOS Safari / 390×844 無ドロップアウト目標）、`[autopitch]` / `[midi]` 構造化ログ、`node --test` 純粋ロジック検証。
* **Gate 0（Phase 1 冒頭の技術スパイク）**:
  1. Vite 8（`worker.format` 明示含む）+ `vite-plugin-pwa@2.0` 下でモジュール Worker が `dist/sw.js` プリキャッシュマニフェストに含まれ、`blob:` URL なしでオフライン起動・実行できることを実測検証。
  2. 純 JS の可変ダウンサンプル YIN/MPM＋clarity ゲート付き TD-PSOLA プロトタイプを `node --test` と実環境で計測し、90 秒以内の処理時間・メモリ・品質（`Midnight Groove` の `mg-vocal-02` / `mg-pad-01` 含む）を確認。
* **Phase 1（DSP・音作りコア）**:
  * `src/types/studio.ts` optional 拡張、`sanitizeProject()` 強化、`fork.ts` 複製、`src/domain/fx.ts`・`src/domain/autoPitchDsp.ts`＋`node --test`。
  * `webAudioEngine.ts` のピンポン型シャドウ枝 FX チェーン（ニュートラル時ノード 0・Comp 切替 10ms 時間分離・EQ 3 値 / Comp 2 値 / Amp 2 値）と、対象尺上限 90 秒・48 MB アクティブ保護 LRU・単一直列 Worker・F0 分離キャッシュ・サンプルレート一致・再生中ホットスワップ対応の AutoPitch（既定 `Chromatic`、4 スケール、`sourceBpm` 原バッファ維持）統合、`[autopitch]` ログ。
  * `FX・AutoPitch` パネル本実装（`Tier2PreviewPanel` 分離置換、90 秒上限・単音向け注記含む）、PC 220px ヘッダ状態表示、モバイル `TrackDetailSheet` からの状態確認・1 タップ遷移。
* **Phase 2（時間制御・MIDI 制作）**:
  * `src/domain/automation.ts`・`src/domain/midi.ts`・`projectReducer.ts` 拡張（`audio | midi` 単一排他 Arm、ノート CRUD、オートメーション CRUD）＋既存テスト移行＆新規 `node --test`。
  * `webAudioEngine.ts` の Volume 2 段 Gain / Pan 1 段所有権オートメーション、`splitWindowSegments` 再利用、全境界再アンカー、差分同期、`liveVoicePool` 分離、ライブ FX ルーティング（Mute 時 Audition フォールバック＋ヒント表示）、`[midi]` ログ。
  * 明示起動 Web MIDI アダプタ、MIDI リニア録音（`StudioSessionProvider` 分岐・`recStrip` 分岐・ノート数上限）、5 タブ維持のコンテキスト適応型最小ピアノロール、PC 60fps オートメーションオーバーレイ＆モバイル下部ドック単一集約ポイント編集、`StudioUiState` ベースの優先 `Delete` ガード。
  * 最終検証ゲート: `npm run typecheck` / `npm run lint` / `npm run test:domain` / `npm run build` ＋ PC（1440×900）＆モバイル（390×844）検証（横溢れ 0・8 トラック再生負荷確認）。
