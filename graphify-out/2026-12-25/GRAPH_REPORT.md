# Graph Report - studiofork-pwa  (2026-12-25)

## Corpus Check
- 143 files · ~161,149 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 1868 nodes · 5011 edges · 99 communities (90 shown, 9 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 263 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `643e3e01`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- seedProjects.ts
- PianoRollPanel.tsx
- fx.ts
- Package Dependencies & Scripts
- worklet.js
- builtinSynthCache.ts
- Milestone 0 Base UI & PWA Design Spec
- TypeScript App Configuration
- TypeScript Test Configuration
- StudioPage.tsx
- TypeScript Node Configuration
- Oxlint Linter Configuration
- SVG Favicon Brand Icon
- Apple Touch PWA Icon
- PWA 192px App Icon
- PWA 512px App Icon
- PWA Maskable 512px Icon
- Root TypeScript Project References
- Graphify Agent Instructions
- createWebAudioEngine
- FxAutoPitchPanel.tsx
- Alternatives Considered
- audio.test.ts
- index.ts
- aiSongstarterCore.ts
- fxAssetStore.ts
- assetStore.ts
- autoPitchDsp.ts
- AutoPitchTrackStatus
- HomePage.tsx
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- createMockTransportClock
- react
- StudioForkRecorderProcessor
- studio.ts
- createAutoPitchQueueController
- webMidiAdapter.ts
- AppShell.tsx
- stemSplitterDsp.ts
- Tick
- synthPrimitives.ts
- AuthSyncProvider.tsx
- midiExport.ts
- fxExtended.ts
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- AudioEnginePort
- AutoPitchLruCache
- compilerOptions
- react
- offlineMixdown.ts
- m3_export.test.ts
- timebase.ts
- autoPitchWorker.ts
- MicRecorderPort
- AiToolsPanel.tsx
- aiMastering.ts
- createMicRecorder
- ProjectsProvider.tsx
- createId
- createAutoPitchClient
- projectStore.ts
- TransportPort
- AutoPitchWorkerPort
- Analysis
- createPolyVoicePool
- createMidiRecordingSession
- Alternatives Considered
- CollabForkTab.tsx
- ExportShareModal.tsx
- studio.ts
- 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング
- StudioPage.tsx
- createAutoPitchLruCache
- exportCodec.ts
- webAudioEngine.ts
- cloudClient.ts
- sanitizeTrackFxSummary
- _strftime
- asyncLoad
- ExceptionInfo
- ExportShareModal.tsx
- applyTrackBusParams
- projectReducer.ts
- abort
- midi.ts
- fx-dynamics-processor.js
- Project
- Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）
- intArrayFromString
- isPanAutomationActive
- automation.ts
- callRuntimeCallbacks
- Technical Plan (Architecture)
- assertAlive
- getEnvStrings
- copy-nam-assets.mjs
- constructor
- dbToLinear

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 77 edges
2. `buildTrackFxChain()` - 41 edges
3. `getWasmTableEntry()` - 38 edges
4. `useProjects()` - 38 edges
5. `Project` - 38 edges
6. `FxAutoPitchPanel()` - 37 edges
7. `react` - 35 edges
8. `createId()` - 34 edges
9. `Tick` - 33 edges
10. `clampBpm()` - 32 edges

## Surprising Connections (you probably didn't know these)
- `1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/audio/webAudioEngine.ts
- `2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_daw_dsp_midi.md → src/audio/webAudioEngine.ts
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (99 total, 9 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.15
Nodes (42): Verification Plan, AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer() (+34 more)

### Community 1 - "seedProjects.ts"
Cohesion: 0.11
Nodes (15): handleCreatePattern(), BuiltinDrumHit, cloneMidiNotes(), createDefaultStepPattern(), createSeedProjects(), DEFAULT_SEED_MIDI_NOTES, makeSteps(), SEED_DEMO_IDS (+7 more)

### Community 2 - "PianoRollPanel.tsx"
Cohesion: 0.19
Nodes (9): BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick(), handleShiftPitch(), clampMidiPitch() (+1 more)

### Community 3 - "fx.ts"
Cohesion: 0.05
Nodes (43): AMP_CAB_Q, AMP_CURVE_SAMPLES, AMP_DC_BLOCK_HZ, AMP_HPF_HZ, AMP_HPF_Q, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES (+35 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.05
Nodes (47): dependencies, @breezystack/lamejs@^1.2.7, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, devDependencies (+39 more)

### Community 5 - "worklet.js"
Cohesion: 0.04
Nodes (50): convertI32PairToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _fd_read(), _fd_seek(), _fd_write() (+42 more)

### Community 6 - "builtinSynthCache.ts"
Cohesion: 0.17
Nodes (14): Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Target Files to Create/Modify, Verification Plan, CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial() (+6 more)

### Community 7 - "Milestone 0 Base UI & PWA Design Spec"
Cohesion: 0.13
Nodes (16): Additive Solo-Priority Audibility (isTrackAudible), 5-Zone DAW Studio Layout & Mobile Projection, M1-M5 Incremental Roadmap, ProjectStorePort & Safe Local Persistence, PWA Offline Shell & Verification Gate, Native Dialog Shared Modals (NewTrack & ExportShare), Milestone 0 Base UI & PWA Design Spec, 3-Route AppShell & Responsive Navigation (+8 more)

### Community 8 - "TypeScript App Configuration"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 9 - "TypeScript Test Configuration"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 10 - "StudioPage.tsx"
Cohesion: 0.14
Nodes (22): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, AiToolsPanel, BottomDock(), ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback() (+14 more)

### Community 11 - "TypeScript Node Configuration"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 12 - "Oxlint Linter Configuration"
Cohesion: 0.29
Nodes (6): ignorePatterns, plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 13 - "SVG Favicon Brand Icon"
Cohesion: 0.50
Nodes (5): Four-Bar Audio Meter Motif, StudioFork Dark Brand Palette, Dark Rounded Tile Frame, Curved Fork / Slur Arc, favicon.svg (StudioFork App Icon)

### Community 14 - "Apple Touch PWA Icon"
Cohesion: 0.67
Nodes (3): Dark Studio Icon Palette, Audio Equalizer Bars Motif, iOS Home Screen PWA Icon

### Community 15 - "PWA 192px App Icon"
Cohesion: 0.67
Nodes (4): StudioFork Icon Color Palette, Dark Rounded Square Icon Container, Four-Bar Audio Equalizer Motif, PWA 192x192 App Icon (pwa-192x192.png)

### Community 16 - "PWA 512px App Icon"
Cohesion: 0.67
Nodes (4): StudioFork Dark DAW Accent Palette, Dark Rounded-Square Badge Container, Four-Bar Audio Equalizer Motif, PWA 512x512 App Icon (pwa-512x512.png)

### Community 17 - "PWA Maskable 512px Icon"
Cohesion: 0.50
Nodes (4): Dark Studio Color Palette, Four-Bar Equalizer Motif, PWA Maskable App Icon (512x512), Maskable Safe-Zone Framing

### Community 20 - "createWebAudioEngine"
Cohesion: 0.23
Nodes (28): scheduleMetronomeClick(), createWebAudioEngine(), cancelActiveSources(), clearStallProbe(), computeAudioLiveTick(), disconnectNodes(), emitFrame(), emitSnapshot() (+20 more)

### Community 21 - "FxAutoPitchPanel.tsx"
Cohesion: 0.10
Nodes (35): formatAutoPitchStatus(), formatNamStatus(), FxCategory, ParamControl(), ParamControlProps, ALL_OFF_PATCH, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS (+27 more)

### Community 22 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 23 - "audio.test.ts"
Cohesion: 0.16
Nodes (15): computePeaksFromInt16Chunks(), LatencyCompensationResult, MAX_LATENCY_COMPENSATION_SEC, MAX_RECORDING_BYTES, MAX_RECORDING_DURATION_SEC, trimInt16Chunks(), TrimmedInt16Chunks, WAV_HEADER_BYTES (+7 more)

### Community 24 - "index.ts"
Cohesion: 0.05
Nodes (92): clampBpmValue(), clampTickValue(), CommentValidationResult, detectVersionConflict(), INVITE_TTL_MS, isValidInviteToken(), MAX_COMMENT_BODY_CHARS, ProjectCollaborator (+84 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.07
Nodes (48): requestSongstarter(), SongstarterResult, NewTrackModalContent(), handleAiSubmit(), runSongstarter(), NewTrackModalProps, NewTrackModalTab, SongstarterApplyMode (+40 more)

### Community 26 - "fxAssetStore.ts"
Cohesion: 0.10
Nodes (28): handleDeleteSelectedIr(), handleDeleteSelectedNam(), handleIrFileChange(), handleNamFileChange(), updateFxWithResume(), formatMiB(), MAX_CUSTOM_ASSET_NAME_LENGTH, MAX_IR_DURATION_SEC (+20 more)

### Community 27 - "assetStore.ts"
Cohesion: 0.06
Nodes (26): RenderProjectMixdownOptions, CreateWebAudioEngineOptions, REC_ASSET_PREFIX, ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreError, AssetStoreErrorCode, CachedRecBufferEntry (+18 more)

### Community 28 - "autoPitchDsp.ts"
Cohesion: 0.10
Nodes (21): analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ, AUTOPITCH_HOP_SEC, AUTOPITCH_MAX_SHIFT_SEMITONES (+13 more)

### Community 29 - "AutoPitchTrackStatus"
Cohesion: 0.12
Nodes (6): AutoPitchClient, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchQueueController, AutoPitchTrackStatus, TrackAutoPitchParams

### Community 30 - "HomePage.tsx"
Cohesion: 0.23
Nodes (9): togglePublicProjectLike(), NewTrackModal(), PublicFeedTrackSummary, DemoCover(), FeedTrackPreviewBars(), formatSyncBadgeLabel(), HomePage(), handleToggleFeedLike() (+1 more)

### Community 31 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.17
Nodes (12): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる, Detailed Implementation Plan, Goals, Non-Goals (+4 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.24
Nodes (7): createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "react"
Cohesion: 0.09
Nodes (16): lucide-react, react, buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS, CATEGORIES (+8 more)

### Community 35 - "studio.ts"
Cohesion: 0.19
Nodes (14): DockTabDefinition, LiveMidiTarget, StudioSessionContext, StudioSessionContextValue, DEFAULT_PX_PER_BEAT, ActiveModal, AssetPeaksResult, AudioTransportPort (+6 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.13
Nodes (15): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+7 more)

### Community 38 - "AppShell.tsx"
Cohesion: 0.16
Nodes (9): AppShell(), syncStatusLabel(), applyPwaUpdate(), getPwaSnapshot(), initPwa(), listeners, PwaSnapshot, snapshot (+1 more)

### Community 39 - "stemSplitterDsp.ts"
Cohesion: 0.06
Nodes (38): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), PendingJob, SplitAudioResult, SplitStemOutput, StemSplitCancelledError (+30 more)

### Community 40 - "Tick"
Cohesion: 0.15
Nodes (11): RawMidiEvent, AudioScheduledEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment (+3 more)

### Community 41 - "synthPrimitives.ts"
Cohesion: 0.18
Nodes (14): renderRecipe(), ActiveVoiceEntry, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleDrumRow(), scheduleHatCymbal(), scheduleKick() (+6 more)

### Community 42 - "AuthSyncProvider.tsx"
Cohesion: 0.19
Nodes (21): deleteCloudProject(), downloadRecordingAsset(), fetchMe(), listCloudProjects(), loginAccount(), logoutAccount(), PutProjectResponse, registerAccount() (+13 more)

### Community 43 - "midiExport.ts"
Cohesion: 0.30
Nodes (14): buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), encodeEventsToTrackData(), encoder, encodeVlq(), exportProjectToMidi(), nextMelodicChannel() (+6 more)

### Community 44 - "fxExtended.ts"
Cohesion: 0.10
Nodes (27): AMP_MODEL_PROFILES, applyBiquadInPlace(), BiquadCoeffs, CABINET_SPECS, CabinetSpec, computeHighpassCoeffs(), computeLowpassCoeffs(), computePeakingCoeffs() (+19 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.17
Nodes (12): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Goals, Non-Functional Requirements, Non-Goals (+4 more)

### Community 46 - "AudioEnginePort"
Cohesion: 0.15
Nodes (6): 4. Web MIDI・ピアノロール・MIDI 録音とライブ FX ルーティング, Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, The Problem, WebAudioEngineInstance, AudioEnginePort, AutomationLane

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "react"
Cohesion: 0.19
Nodes (8): App(), InvitePage, NotFoundPage(), RouteLoadingFallback(), StudioPage, ErrorBoundary, ErrorBoundaryProps, ErrorBoundaryState

### Community 50 - "offlineMixdown.ts"
Cohesion: 0.16
Nodes (22): computeProjectEndTick(), createAbortError(), MIXDOWN_RELEASE_TAIL_SEC, MIXDOWN_SAMPLE_RATE, MixdownResult, renderProjectMixdown(), throwIfAborted(), collectScheduledEvents() (+14 more)

### Community 51 - "m3_export.test.ts"
Cohesion: 0.32
Nodes (5): parseChannelEvents(), ParsedTrackEvent, parseMtrkChunks(), readAscii(), readVlq()

### Community 52 - "timebase.ts"
Cohesion: 0.13
Nodes (27): computeLatencyCompensation(), AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), valueToY(), TimelineGrid() (+19 more)

### Community 53 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 54 - "MicRecorderPort"
Cohesion: 0.12
Nodes (13): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Alternatives Weighed, Analysis, Goals vs. Non-Goals (+5 more)

### Community 55 - "AiToolsPanel.tsx"
Cohesion: 0.13
Nodes (11): SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), formatSignedDb(), ProjectAudioClipOption, SplitterSourceMode, SplitterStage (+3 more)

### Community 56 - "aiMastering.ts"
Cohesion: 0.24
Nodes (14): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MasteringPresetProfile (+6 more)

### Community 57 - "createMicRecorder"
Cohesion: 0.13
Nodes (17): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), CreateMicRecorderOptions (+9 more)

### Community 58 - "ProjectsProvider.tsx"
Cohesion: 0.24
Nodes (13): AutomationOverlayProps, ProjectsContext, ProjectsContextValue, StorageNotice, ProjectsProviderProps, AutomationLaneKind, AutomationPoint, LoopRange (+5 more)

### Community 59 - "createId"
Cohesion: 0.29
Nodes (13): handleCreateClip(), handleAddLoop(), cloneAutomation(), cloneAutomationLane(), cloneClip(), cloneNotes(), clonePattern(), cloneTrack() (+5 more)

### Community 60 - "createAutoPitchClient"
Cohesion: 0.16
Nodes (11): AutoPitchClientOptions, createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), getOrComputeAutoPitchBuffer() (+3 more)

### Community 61 - "projectStore.ts"
Cohesion: 0.22
Nodes (16): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, Non-Functional Requirements, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, midiPitchToHz(), backupCorruptRaw(), classifyStorageError(), createLocalProjectStore(), getStorage() (+8 more)

### Community 64 - "Analysis"
Cohesion: 0.29
Nodes (5): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音

### Community 66 - "createMidiRecordingSession"
Cohesion: 0.29
Nodes (4): compareMidiNotes(), createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote()

### Community 67 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 68 - "CollabForkTab.tsx"
Cohesion: 0.17
Nodes (10): createProjectComment(), deleteProjectComment(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator(), handleSubmitComment(), formatShortTime() (+2 more)

### Community 69 - "ExportShareModal.tsx"
Cohesion: 0.12
Nodes (16): AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, ModalFrame(), ModalFrameProps, AuthValidationResult, ChunkByteRange (+8 more)

### Community 70 - "studio.ts"
Cohesion: 0.16
Nodes (18): FxPreset, TrackFxPatch, ClipKind, MAX_PROJECT_BARS, StepRow, TimeSignature, TrackAmpParams, TrackAutoWahParams (+10 more)

### Community 71 - "5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング"
Cohesion: 0.20
Nodes (10): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, Analysis, Ideal Final Result (IFR), 1. 全体アーキテクチャと M1 からの拡張境界, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ）, 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持） (+2 more)

### Community 72 - "StudioPage.tsx"
Cohesion: 0.11
Nodes (18): LoopsTab(), RightDrawer(), TransportBar(), commitBpm(), transportSyncLabel(), COLLAB_POLL_INTERVAL_MS, shouldPollCollabProject(), MAX_BPM (+10 more)

### Community 74 - "exportCodec.ts"
Cohesion: 0.33
Nodes (9): copyToOwnedUint8Array(), createAbortError(), encodeStereoMp3(), encodeStereoWav16(), padInt16ToLength(), throwIfAborted(), encodeStemToWav(), createWavHeader() (+1 more)

### Community 75 - "webAudioEngine.ts"
Cohesion: 0.12
Nodes (17): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. 480 PPQ Volume / Pan オートメーション設計, BuildTrackFxChainOptions, FxChainHandle, createNamAudioNode(), ensureNamWorkletRegistered(), NAM_WASM_URL, NAM_WORKLET_URL (+9 more)

### Community 76 - "cloudClient.ts"
Cohesion: 0.18
Nodes (20): acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, cloudForkPublicProject(), createProjectInvite(), fetchAssetMeta(), fetchInvitePreview() (+12 more)

### Community 77 - "sanitizeTrackFxSummary"
Cohesion: 0.28
Nodes (23): clampOrDefault(), finiteOrDefault(), isRecord(), mergeTrackFxPatch(), round1(), sanitizeTrackAmpParams(), sanitizeTrackAutoPitchParams(), sanitizeTrackCompressorParams() (+15 more)

### Community 78 - "_strftime"
Cohesion: 0.14
Nodes (19): addDays(), arraySum(), ___assert_fail(), ccall(), convertReturnValue(), onDone(), cwrap(), getCFunc() (+11 more)

### Community 79 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), assert(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), emscripten_realloc_buffer() (+9 more)

### Community 80 - "ExceptionInfo"
Cohesion: 0.17
Nodes (4): ___cxa_begin_catch(), ___cxa_find_matching_catch(), ___cxa_throw(), ExceptionInfo()

### Community 81 - "ExportShareModal.tsx"
Cohesion: 0.17
Nodes (12): buildExportFilename(), MixdownPhase, ExportFormat, ExportShareModal(), ExportShareModalContent(), handleSubmit(), ExportShareModalProps, FORMAT_OPTIONS (+4 more)

### Community 82 - "applyTrackBusParams"
Cohesion: 0.26
Nodes (16): decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), applyTrackBusParams(), createFxBranch(), disposeTrackBus() (+8 more)

### Community 83 - "projectReducer.ts"
Cohesion: 0.22
Nodes (13): deleteAutomationPointInLane(), countProjectMidiNotes(), deleteMidiNoteInClip(), upsertMidiNoteInClip(), initialProjectsState, ProjectAction, projectReducer(), ProjectsState (+5 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "midi.ts"
Cohesion: 0.17
Nodes (11): ActiveRecordedNote, COUNT_IN_PREROLL_MS, DEFAULT_MIDI_NOTE_VELOCITY, MAX_MIDI_NOTES_PER_CLIP, MAX_MIDI_NOTES_PER_PROJECT, MidiRecordingFinalResult, MidiRecordingSessionOptions, MIN_MIDI_NOTE_TICKS (+3 more)

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "Project"
Cohesion: 0.29
Nodes (9): CloudUser, MergeCloudProjectsResult, ProjectConflictState, ProjectRole, AuthSyncContext, AuthSyncContextValue, ProjectSharingState, StudioSessionProviderProps (+1 more)

### Community 88 - "Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）"
Cohesion: 0.31
Nodes (9): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, ClipVisual(), WaveformCanvas(), AudioEngineStatus, RecordingAssetRecord, StudioTransportSnapshot, TransportPhase (+1 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "isPanAutomationActive"
Cohesion: 0.36
Nodes (9): applyAutomationOps(), buildTrackChain(), applyAutomationOps(), reanchorTrackAutomation(), scheduleTrackAutomationForWindow(), evaluateAutomation(), isPanAutomationActive(), isVolumeAutomationActive() (+1 more)

### Community 91 - "automation.ts"
Cohesion: 0.42
Nodes (8): AUTOMATION_LOOP_RAMP_SEC, AutomationWindowSegment, clampAutomationTick(), isRecord(), sanitizeAutomationLane(), sanitizeAutomationPoints(), sanitizeTrackAutomation(), upsertAutomationPointInLane()

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 93 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 94 - "assertAlive"
Cohesion: 0.33
Nodes (6): assertAlive(), dispose(), expectedSampleRate(), freeScratch(), prewarm(), reset()

### Community 95 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 567 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `TransportPort` connect `TransportPort` to `studio.ts`, `StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画`, `AudioEnginePort`, `timebase.ts`, `MicRecorderPort`, `studio.ts`, `5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング`, `webAudioEngine.ts`, `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）`, `Technical Plan (Architecture)`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14950166112956811 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `PianoRollPanel.tsx`, `Package Dependencies & Scripts`, `StudioPage.tsx`, `FxAutoPitchPanel.tsx`, `aiSongstarterCore.ts`, `HomePage.tsx`, `studio.ts`, `AppShell.tsx`, `AuthSyncProvider.tsx`, `react`, `timebase.ts`, `AiToolsPanel.tsx`, `ProjectsProvider.tsx`, `CollabForkTab.tsx`, `ExportShareModal.tsx`, `StudioPage.tsx`, `cloudClient.ts`, `ExportShareModal.tsx`, `Project`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Should `seedProjects.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11462450592885376 - nodes in this community are weakly interconnected._
- **Why does `createWebAudioEngine()` connect `createWebAudioEngine` to `fxGraphBuilder.ts`, `createMockTransportClock`, `studio.ts`, `synthPrimitives.ts`, `offlineMixdown.ts`, `timebase.ts`, `createAutoPitchClient`, `createPolyVoicePool`, `StudioPage.tsx`, `webAudioEngine.ts`, `applyTrackBusParams`, `isPanAutomationActive`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._