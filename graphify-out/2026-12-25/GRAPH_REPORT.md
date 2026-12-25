# Graph Report - studiofork-pwa  (2026-12-25)

## Corpus Check
- 154 files · ~178,841 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 1976 nodes · 5488 edges · 94 communities (79 shown, 15 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 266 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `36e359fd`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- AssetStorePort
- createWebAudioEngine
- fx.ts
- Package Dependencies & Scripts
- worklet.js
- builtinSynthCache.ts
- Milestone 0 Base UI & PWA Design Spec
- TypeScript App Configuration
- TypeScript Test Configuration
- BottomDock.tsx
- TypeScript Node Configuration
- Oxlint Linter Configuration
- SVG Favicon Brand Icon
- Apple Touch PWA Icon
- PWA 192px App Icon
- PWA 512px App Icon
- PWA Maskable 512px Icon
- Root TypeScript Project References
- Graphify Agent Instructions
- createId
- FxAutoPitchPanel.tsx
- Alternatives Considered
- wavCodec.ts
- index.ts
- aiSongstarterCore.ts
- fxAssetStore.ts
- assetStore.ts
- m2.test.ts
- AutoPitchTrackStatus
- projectStore.ts
- StudioPage.tsx
- createMockTransportClock
- Tick
- StudioForkRecorderProcessor
- studio.ts
- createAutoPitchQueueController
- webMidiAdapter.ts
- stemSplitterDsp.ts
- StemSplitterClient
- Tick
- midiExport.ts
- cloudClient.ts
- createStemSplitterClient
- HomePage.tsx
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- AutoPitchLruCache
- compilerOptions
- aiMastering.ts
- webAudioEngine.ts
- bandFolderStore.ts
- TimelineGrid.tsx
- autoPitchWorker.ts
- MicRecorderPort
- AiToolsPanel.tsx
- exportCodec.ts
- TimelineGrid
- projectReducer.ts
- Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）
- createAutoPitchClient
- createSeedProjects
- TransportPort
- AutoPitchTrackStatus
- AudioTransportPort
- MicRecorderPort
- createMidiRecordingSession
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- CollabForkTab.tsx
- ExportShareModal.tsx
- cloudClient.ts
- m3_export.test.ts
- App.tsx
- createAutoPitchLruCache
- createMicRecorder
- requestSongstarter
- createMemoryStorage
- createMemoryStorage
- _strftime
- asyncLoad
- ExceptionInfo
- ExportShareModal.tsx
- createMemoryStorage
- abort
- timebase.ts
- fx-dynamics-processor.js
- 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング
- intArrayFromString
- callRuntimeCallbacks
- assertAlive
- getEnvStrings
- copy-nam-assets.mjs
- constructor
- dbToLinear

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 79 edges
2. `Project` - 45 edges
3. `buildTrackFxChain()` - 41 edges
4. `sanitizeProject()` - 39 edges
5. `react` - 38 edges
6. `getWasmTableEntry()` - 38 edges
7. `useProjects()` - 38 edges
8. `Tick` - 38 edges
9. `FxAutoPitchPanel()` - 37 edges
10. `clampBpm()` - 37 edges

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

## Communities (94 total, 15 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.15
Nodes (42): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+34 more)

### Community 2 - "createWebAudioEngine"
Cohesion: 0.13
Nodes (47): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. 480 PPQ Volume / Pan オートメーション設計, isFxDynamicsWorkletReady(), buildTrackChain(), collectScheduledEvents(), splitWindowSegments(), scheduleMetronomeClick(), createWebAudioEngine() (+39 more)

### Community 3 - "fx.ts"
Cohesion: 0.07
Nodes (63): AMP_CAB_Q, AMP_CURVE_SAMPLES, AMP_DC_BLOCK_HZ, AMP_HPF_HZ, AMP_HPF_Q, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES (+55 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.06
Nodes (40): @breezystack/lamejs@^1.2.7, @happysoftware/nam-web@^0.2.0, devDependencies, @cloudflare/workers-types@^5.20261217.1, oxlint@^1.97.0, @types/node@^26.6.12, @types/react@^19.3.3, @types/react-dom@^19.3.0 (+32 more)

### Community 5 - "worklet.js"
Cohesion: 0.04
Nodes (50): convertI32PairToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _fd_read(), _fd_seek(), _fd_write() (+42 more)

### Community 6 - "builtinSynthCache.ts"
Cohesion: 0.10
Nodes (23): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), renderRecipe() (+15 more)

### Community 7 - "Milestone 0 Base UI & PWA Design Spec"
Cohesion: 0.15
Nodes (16): Additive Solo-Priority Audibility (isTrackAudible), 5-Zone DAW Studio Layout & Mobile Projection, M1-M5 Incremental Roadmap, ProjectStorePort & Safe Local Persistence, PWA Offline Shell & Verification Gate, Native Dialog Shared Modals (NewTrack & ExportShare), Milestone 0 Base UI & PWA Design Spec, 3-Route AppShell & Responsive Navigation (+8 more)

### Community 8 - "TypeScript App Configuration"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 9 - "TypeScript Test Configuration"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 10 - "BottomDock.tsx"
Cohesion: 0.11
Nodes (19): Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, AiToolsPanel, BottomDock(), ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback(), DockTabDefinition, FxAutoPitchPanel (+11 more)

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

### Community 20 - "createId"
Cohesion: 0.13
Nodes (28): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, handleAddLoop(), collectBandFolders(), getCanonicalSeedFingerprints(), groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH (+20 more)

### Community 21 - "FxAutoPitchPanel.tsx"
Cohesion: 0.06
Nodes (67): formatAutoPitchStatus(), formatNamStatus(), ParamControl(), ParamControlProps, ALL_OFF_PATCH, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS, CABINET_MODEL_OPTIONS (+59 more)

### Community 22 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 23 - "wavCodec.ts"
Cohesion: 0.12
Nodes (25): Verification Plan, clampManualLatencyOffsetMs(), computeLatencyCompensation(), LatencyCompensationResult, MAX_LATENCY_COMPENSATION_SEC, MAX_RECORDING_BYTES, MAX_RECORDING_DURATION_SEC, MAX_TOTAL_LATENCY_COMPENSATION_SEC (+17 more)

### Community 24 - "index.ts"
Cohesion: 0.05
Nodes (93): clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, detectVersionConflict(), INVITE_TTL_MS, isValidInviteToken(), MAX_COMMENT_BODY_CHARS (+85 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.15
Nodes (23): buildDrumGridForGenre(), ChordDegree, chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), extractBpmFromPrompt(), formatChordName() (+15 more)

### Community 26 - "fxAssetStore.ts"
Cohesion: 0.10
Nodes (28): handleDeleteSelectedIr(), handleDeleteSelectedNam(), handleIrFileChange(), handleNamFileChange(), updateFxWithResume(), formatMiB(), MAX_CUSTOM_ASSET_NAME_LENGTH, MAX_IR_DURATION_SEC (+20 more)

### Community 27 - "assetStore.ts"
Cohesion: 0.09
Nodes (23): REC_ASSET_PREFIX, ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreError, AssetStoreErrorCode, CachedRecBufferEntry, classifyIdbError(), createAssetStore() (+15 more)

### Community 28 - "m2.test.ts"
Cohesion: 0.07
Nodes (34): Verification Plan, getOrComputeAutoPitchBuffer(), AUTOMATION_LOOP_RAMP_SEC, analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ (+26 more)

### Community 29 - "AutoPitchTrackStatus"
Cohesion: 0.14
Nodes (7): AutoPitchClient, AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchWorkerPort, AutoPitchWorkerResponse, TrackAutoPitchParams

### Community 30 - "projectStore.ts"
Cohesion: 0.10
Nodes (24): handleCreatePattern(), CATEGORIES, CategoryFilter, BUILTIN_AUDIO_RECIPES, BuiltinAudioRecipe, BuiltinDrumHit, cloneMidiNotes(), createDefaultStepPattern() (+16 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.09
Nodes (25): MAX_MANUAL_LATENCY_OFFSET_MS, MIN_MANUAL_LATENCY_OFFSET_MS, SongstarterResult, LatencyCalibrationModal(), LatencyCalibrationModalProps, ModalFrame(), ModalFrameProps, NewTrackModal() (+17 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "Tick"
Cohesion: 0.16
Nodes (10): AudioScheduledEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment, DragState (+2 more)

### Community 35 - "studio.ts"
Cohesion: 0.15
Nodes (25): react, DrawerTabDefinition, WaveformCanvasProps, CopiedClipState, LiveMidiTarget, StudioSessionContext, StudioSessionContextValue, DEFAULT_PX_PER_BEAT (+17 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.13
Nodes (14): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+6 more)

### Community 38 - "stemSplitterDsp.ts"
Cohesion: 0.10
Nodes (30): PendingJob, SplitAudioResult, SplitStemOutput, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress, StemSplitterWorkerRequest (+22 more)

### Community 40 - "Tick"
Cohesion: 0.09
Nodes (24): BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip(), handleShiftPitch() (+16 more)

### Community 41 - "midiExport.ts"
Cohesion: 0.25
Nodes (15): buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), encodeEventsToTrackData(), encoder, encodeVlq(), exportProjectToMidi(), ExportProjectToMidiOptions (+7 more)

### Community 42 - "cloudClient.ts"
Cohesion: 0.16
Nodes (26): CloudUser, deleteCloudProject(), fetchMe(), listCloudProjects(), loginAccount(), logoutAccount(), PutProjectResponse, registerAccount() (+18 more)

### Community 43 - "createStemSplitterClient"
Cohesion: 0.27
Nodes (7): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), StemSplitCancelledError, handleRunSplitter(), stripFileExtension()

### Community 44 - "HomePage.tsx"
Cohesion: 0.13
Nodes (19): computePreviewTotalTicks(), HomePreviewPlayer, PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), downloadRecordingAsset(), DemoCover(), FeedTrackPreview() (+11 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.17
Nodes (12): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Goals, Non-Functional Requirements, Non-Goals (+4 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "aiMastering.ts"
Cohesion: 0.23
Nodes (15): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MASTERING_PRESET_LIST (+7 more)

### Community 50 - "webAudioEngine.ts"
Cohesion: 0.07
Nodes (46): BuildTrackFxChainOptions, decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), FxChainHandle, getCachedCustomIrBuffer(), createNamAudioNode(), ensureNamWorkletRegistered() (+38 more)

### Community 51 - "bandFolderStore.ts"
Cohesion: 0.34
Nodes (13): useBandFolders(), addBandFolder(), BAND_FOLDERS_STORE_KEY, emitChange(), getBandFoldersSnapshot(), listeners, loadBandFolders(), normalizeFolderList() (+5 more)

### Community 52 - "TimelineGrid.tsx"
Cohesion: 0.15
Nodes (22): AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), valueToY(), handleAddAtPlayhead(), AutomationWindowSegment (+14 more)

### Community 53 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 54 - "MicRecorderPort"
Cohesion: 0.15
Nodes (11): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+3 more)

### Community 55 - "AiToolsPanel.tsx"
Cohesion: 0.10
Nodes (22): SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleRunSongstarter(), formatSignedDb(), ProjectAudioClipOption, SplitterSourceMode (+14 more)

### Community 56 - "exportCodec.ts"
Cohesion: 0.24
Nodes (12): buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeStereoMp3(), encodeStereoWav16(), padInt16ToLength(), sanitizeFilenameSegment(), throwIfAborted() (+4 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.20
Nodes (9): TimelineGrid(), computeDragTargetTick(), finishRulerScrub(), getTickFromClientX(), handleClipPointerMove(), handleRulerDoubleClick(), handleRulerPointerDown(), handleRulerPointerMove() (+1 more)

### Community 58 - "projectReducer.ts"
Cohesion: 0.17
Nodes (23): RenderProjectMixdownOptions, AutomationOverlayProps, BandFolderGroup, GroupedBandProjects, initialProjectsState, ProjectAction, ProjectsState, ProjectsContext (+15 more)

### Community 59 - "Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）"
Cohesion: 0.18
Nodes (13): 1. 4 ポート分離アーキテクチャとデータフロー, 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Technical Plan (Architecture) (+5 more)

### Community 60 - "createAutoPitchClient"
Cohesion: 0.23
Nodes (6): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer()

### Community 61 - "createSeedProjects"
Cohesion: 0.06
Nodes (34): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音, Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理 (+26 more)

### Community 65 - "MicRecorderPort"
Cohesion: 0.18
Nodes (6): Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, Target Files to Create/Modify, 1. 全体アーキテクチャと M1 からの拡張境界, MicRecorderPort

### Community 66 - "createMidiRecordingSession"
Cohesion: 0.33
Nodes (3): createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote()

### Community 67 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.28
Nodes (9): Detailed Implementation Plan, Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, Target Files to Create/Modify, TrackBus, TrackAmpParams, TrackAutomation, TrackCompressorParams, TrackEqParams (+1 more)

### Community 68 - "CollabForkTab.tsx"
Cohesion: 0.15
Nodes (11): createProjectComment(), deleteProjectComment(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator(), handleSubmitComment(), formatShortTime() (+3 more)

### Community 69 - "ExportShareModal.tsx"
Cohesion: 0.10
Nodes (21): AppShell(), syncStatusLabel(), AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, AuthValidationResult, ChunkByteRange (+13 more)

### Community 70 - "cloudClient.ts"
Cohesion: 0.16
Nodes (22): acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, cloudForkPublicProject(), createProjectInvite(), fetchAssetMeta(), fetchInvitePreview() (+14 more)

### Community 71 - "m3_export.test.ts"
Cohesion: 0.38
Nodes (5): parseChannelEvents(), ParsedTrackEvent, parseMtrkChunks(), readAscii(), readVlq()

### Community 72 - "App.tsx"
Cohesion: 0.08
Nodes (20): dependencies, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, react-dom, react-router-dom, App() (+12 more)

### Community 74 - "createMicRecorder"
Cohesion: 0.12
Nodes (18): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), CreateMicRecorderOptions (+10 more)

### Community 75 - "requestSongstarter"
Cohesion: 0.50
Nodes (4): requestSongstarter(), NewTrackModalContent(), handleAiSubmit(), runSongstarter()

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
Cohesion: 0.14
Nodes (14): MixdownPhase, ExportFormat, ExportScope, ExportShareModal(), ExportShareModalContent(), handleSubmit(), ExportShareModalProps, FORMAT_OPTIONS (+6 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "timebase.ts"
Cohesion: 0.11
Nodes (38): lucide-react, SequencerPanel(), ClipDragSession, ClipVisual(), WaveformCanvas(), cloneClipForPaste(), cloneStepPattern(), getAudioClipSourceDurationSec() (+30 more)

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 88 - "5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング"
Cohesion: 0.18
Nodes (11): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Analysis, Ideal Final Result (IFR), 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ）, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング (+3 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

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
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 594 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `studio.ts` to `Package Dependencies & Scripts`, `BottomDock.tsx`, `FxAutoPitchPanel.tsx`, `projectStore.ts`, `StudioPage.tsx`, `Tick`, `cloudClient.ts`, `HomePage.tsx`, `bandFolderStore.ts`, `TimelineGrid.tsx`, `AiToolsPanel.tsx`, `projectReducer.ts`, `CollabForkTab.tsx`, `ExportShareModal.tsx`, `cloudClient.ts`, `App.tsx`, `ExportShareModal.tsx`, `timebase.ts`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `createWebAudioEngine` be split into smaller, more focused modules?**
  _Cohesion score 0.12943262411347517 - nodes in this community are weakly interconnected._
- **Why does `createWebAudioEngine()` connect `createWebAudioEngine` to `fxGraphBuilder.ts`, `builtinSynthCache.ts`, `m2.test.ts`, `createMockTransportClock`, `studio.ts`, `webAudioEngine.ts`, `createAutoPitchClient`, `timebase.ts`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `sanitizeProject()` (e.g. with `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）` and `Verification Plan`) actually correct?**
  _`sanitizeProject()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `fx.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06547619047619048 - nodes in this community are weakly interconnected._