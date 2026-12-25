# Graph Report - studiofork-pwa  (2026-12-25)

## Corpus Check
- 155 files · ~182,598 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2002 nodes · 5548 edges · 107 communities (96 shown, 11 thin omitted)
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
- synthPrimitives.ts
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
- m7_home_folders.test.ts
- FxAutoPitchPanel.tsx
- react
- wavCodec.ts
- index.ts
- aiSongstarterCore.ts
- fxAssetStore.ts
- createAssetStore
- autoPitchDsp.ts
- AutoPitchTrackStatus
- seedProjects.ts
- StudioPage.tsx
- createMockTransportClock
- Tick
- StudioForkRecorderProcessor
- studio.ts
- createAutoPitchQueueController
- webMidiAdapter.ts
- stemSplitterWorker.ts
- projectReducer.ts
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
- projectStore.ts
- TimelineGrid
- projectReducer.ts
- Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）
- createAutoPitchClient
- createSeedProjects
- TransportPort
- AutoPitchTrackStatus
- AudioTransportPort
- sanitizeTrackFxSummary
- createMidiRecordingSession
- studio.ts
- CollabForkTab.tsx
- AppShell.tsx
- cloudClient.ts
- m3_export.test.ts
- App.tsx
- createAutoPitchLruCache
- createMicRecorder
- requestSongstarter
- stemSplitterDsp.ts
- m7_recording_amp.test.ts
- _strftime
- asyncLoad
- ExceptionInfo
- ExportShareModal.tsx
- assetStore.ts
- createMemoryStorage
- abort
- timebase.ts
- fx-dynamics-processor.js
- builtinSynthCache.ts
- splitWindowSegments
- intArrayFromString
- namRuntime.ts
- applyTrackBusParams
- callRuntimeCallbacks
- midi.ts
- assertAlive
- getEnvStrings
- copy-nam-assets.mjs
- constructor
- dbToLinear
- m3_cloud.test.ts
- TransportBar
- react-router-dom
- scripts
- createId
- isPanAutomationActive
- 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング
- Technical Plan (Architecture)

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 79 edges
2. `Project` - 47 edges
3. `buildTrackFxChain()` - 41 edges
4. `sanitizeProject()` - 39 edges
5. `useProjects()` - 38 edges
6. `Tick` - 38 edges
7. `getWasmTableEntry()` - 38 edges
8. `react` - 38 edges
9. `FxAutoPitchPanel()` - 37 edges
10. `clampBpm()` - 37 edges

## Surprising Connections (you probably didn't know these)
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避` --references--> `BottomDock()`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/components/studio/BottomDock.tsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (107 total, 11 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.11
Nodes (48): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+40 more)

### Community 1 - "AssetStorePort"
Cohesion: 0.15
Nodes (3): RenderProjectMixdownOptions, CreateWebAudioEngineOptions, AssetStorePort

### Community 2 - "createWebAudioEngine"
Cohesion: 0.21
Nodes (29): createWebAudioEngine(), cancelActiveSources(), clearStallProbe(), computeAudioLiveTick(), disconnectMonitorNode(), disconnectNodes(), emitFrame(), emitSnapshot() (+21 more)

### Community 3 - "fx.ts"
Cohesion: 0.05
Nodes (47): Verification Plan, AUTOMATION_LOOP_RAMP_SEC, AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, clamp(), COMP_ATTACK_MS (+39 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.11
Nodes (25): devDependencies, @cloudflare/workers-types@^5.20261217.1, oxlint@^1.97.0, @types/node@^26.6.12, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@~7.0.2, vite@^8.4.3 (+17 more)

### Community 5 - "worklet.js"
Cohesion: 0.04
Nodes (50): convertI32PairToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _fd_read(), _fd_seek(), _fd_write() (+42 more)

### Community 6 - "synthPrimitives.ts"
Cohesion: 0.16
Nodes (16): renderRecipe(), ActiveVoiceEntry, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleDrumRow(), scheduleHatCymbal(), scheduleKick() (+8 more)

### Community 7 - "Milestone 0 Base UI & PWA Design Spec"
Cohesion: 0.13
Nodes (16): Additive Solo-Priority Audibility (isTrackAudible), 5-Zone DAW Studio Layout & Mobile Projection, M1-M5 Incremental Roadmap, ProjectStorePort & Safe Local Persistence, PWA Offline Shell & Verification Gate, Native Dialog Shared Modals (NewTrack & ExportShare), Milestone 0 Base UI & PWA Design Spec, 3-Route AppShell & Responsive Navigation (+8 more)

### Community 8 - "TypeScript App Configuration"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 9 - "TypeScript Test Configuration"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 10 - "BottomDock.tsx"
Cohesion: 0.10
Nodes (15): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, AiToolsPanel, BottomDock(), ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback(), DockTabDefinition, FxAutoPitchPanel (+7 more)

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

### Community 20 - "m7_home_folders.test.ts"
Cohesion: 0.18
Nodes (13): BandFolderGroup, collectBandFolders(), getCanonicalSeedFingerprints(), GroupedBandProjects, groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH, MAX_PROJECT_TITLE_LENGTH (+5 more)

### Community 21 - "FxAutoPitchPanel.tsx"
Cohesion: 0.07
Nodes (55): ParamControlProps, ALL_OFF_PATCH, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS, CABINET_MODEL_OPTIONS, FX_PRESETS, PHASER_STAGE_OPTIONS, REVERB_MODE_OPTIONS (+47 more)

### Community 22 - "react"
Cohesion: 0.10
Nodes (19): lucide-react, react, SongstarterResult, AuthModal(), AuthModalContent(), AuthMode, ModalFrameProps, NewTrackModalProps (+11 more)

### Community 23 - "wavCodec.ts"
Cohesion: 0.12
Nodes (25): Verification Plan, copyToOwnedUint8Array(), createAbortError(), encodeStereoMp3(), encodeStereoWav16(), padInt16ToLength(), throwIfAborted(), encodeStemToWav() (+17 more)

### Community 24 - "index.ts"
Cohesion: 0.05
Nodes (95): handleCreateInvite(), buildInviteUrl(), clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, detectVersionConflict(), INVITE_TTL_MS (+87 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.11
Nodes (31): buildDrumGridForGenre(), ChordDegree, chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), extractBpmFromPrompt(), formatChordName() (+23 more)

### Community 26 - "fxAssetStore.ts"
Cohesion: 0.10
Nodes (28): handleDeleteSelectedIr(), handleDeleteSelectedNam(), handleIrFileChange(), handleNamFileChange(), updateFxWithResume(), formatMiB(), MAX_CUSTOM_ASSET_NAME_LENGTH, MAX_IR_DURATION_SEC (+20 more)

### Community 27 - "createAssetStore"
Cohesion: 0.16
Nodes (10): createAssetStore(), buildProtectedSet(), evictIfOverBudget(), listRecordingMetaInternal(), readRecordingRecord(), resolveRecordingRecord(), touchBuffer(), estimateAudioBufferBytes() (+2 more)

### Community 28 - "autoPitchDsp.ts"
Cohesion: 0.12
Nodes (21): analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ, AUTOPITCH_HOP_SEC, AUTOPITCH_MAX_SHIFT_SEMITONES (+13 more)

### Community 29 - "AutoPitchTrackStatus"
Cohesion: 0.12
Nodes (9): AutoPitchClient, AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchWorkerPort, AutoPitchWorkerResponse, isWithinAutoPitchDurationLimit(), AutoPitchTrackStatus (+1 more)

### Community 30 - "seedProjects.ts"
Cohesion: 0.12
Nodes (17): handleCreatePattern(), CATEGORIES, CategoryFilter, BuiltinDrumHit, cloneMidiNotes(), createBlankProject(), createDefaultStepPattern(), createEmptyTrack() (+9 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.15
Nodes (15): MAX_MANUAL_LATENCY_OFFSET_MS, MIN_MANUAL_LATENCY_OFFSET_MS, fetchProjectCollab(), LatencyCalibrationModal(), LatencyCalibrationModalProps, ModalFrame(), NewTrackModal(), TrackDetailSheet() (+7 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "Tick"
Cohesion: 0.14
Nodes (12): RawMidiEvent, AudioScheduledEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment (+4 more)

### Community 35 - "studio.ts"
Cohesion: 0.23
Nodes (16): DRAWER_TABS, DrawerTabDefinition, CopiedClipState, LiveMidiTarget, StudioSessionContext, StudioSessionContextValue, DEFAULT_PX_PER_BEAT, ActiveModal (+8 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.13
Nodes (15): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+7 more)

### Community 38 - "stemSplitterWorker.ts"
Cohesion: 0.13
Nodes (17): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress (+9 more)

### Community 39 - "projectReducer.ts"
Cohesion: 0.15
Nodes (23): HomePreviewPlayer, deleteAutomationPointInLane(), MergeCloudProjectsResult, countProjectMidiNotes(), deleteMidiNoteInClip(), ProjectAction, projectReducer(), ProjectsState (+15 more)

### Community 40 - "Tick"
Cohesion: 0.12
Nodes (22): computeProjectEndTick(), BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip() (+14 more)

### Community 41 - "midiExport.ts"
Cohesion: 0.26
Nodes (15): buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), encodeEventsToTrackData(), encoder, encodeVlq(), exportProjectToMidi(), ExportProjectToMidiOptions (+7 more)

### Community 42 - "cloudClient.ts"
Cohesion: 0.16
Nodes (25): CloudUser, deleteCloudProject(), fetchMe(), listCloudProjects(), loginAccount(), logoutAccount(), putCloudProject(), PutProjectResponse (+17 more)

### Community 43 - "createStemSplitterClient"
Cohesion: 0.27
Nodes (7): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), StemSplitCancelledError, handleRunSplitter(), stripFileExtension()

### Community 44 - "HomePage.tsx"
Cohesion: 0.12
Nodes (23): computePreviewTotalTicks(), preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, downloadRecordingAsset(), DemoCover() (+15 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.10
Nodes (21): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+13 more)

### Community 46 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.14
Nodes (5): 4. Web MIDI・ピアノロール・MIDI 録音とライブ FX ルーティング, Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, The Problem, AudioEnginePort, AutomationLane

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "aiMastering.ts"
Cohesion: 0.19
Nodes (14): analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MASTERING_PRESET_LIST, MasteringPresetProfile (+6 more)

### Community 50 - "webAudioEngine.ts"
Cohesion: 0.16
Nodes (23): FxChainHandle, createAbortError(), getOrComputeAutoPitchBuffer(), MIXDOWN_RELEASE_TAIL_SEC, MIXDOWN_SAMPLE_RATE, MixdownResult, renderProjectMixdown(), throwIfAborted() (+15 more)

### Community 51 - "bandFolderStore.ts"
Cohesion: 0.22
Nodes (16): sanitizeFolderName(), formatUpdatedAt(), ProjectsPage(), syncStatusText(), useBandFolders(), addBandFolder(), emitChange(), getBandFoldersSnapshot() (+8 more)

### Community 52 - "TimelineGrid.tsx"
Cohesion: 0.14
Nodes (25): Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), valueToY(), AutomationMobileEditor() (+17 more)

### Community 53 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 54 - "MicRecorderPort"
Cohesion: 0.10
Nodes (15): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Alternatives Weighed, Analysis, Goals vs. Non-Goals (+7 more)

### Community 55 - "AiToolsPanel.tsx"
Cohesion: 0.13
Nodes (16): requestSongstarter(), SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleAnalyzeMastering(), handleRunSongstarter(), formatSignedDb() (+8 more)

### Community 56 - "projectStore.ts"
Cohesion: 0.15
Nodes (19): Non-Functional Requirements, initialProjectsState, createSeedProjects(), DEFAULT_SEED_MIDI_NOTES, SEED_DEMO_IDS, assertValidTick(), backupCorruptRaw(), classifyStorageError() (+11 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.20
Nodes (9): TimelineGrid(), computeDragTargetTick(), finishRulerScrub(), getTickFromClientX(), handleClipPointerMove(), handleRulerDoubleClick(), handleRulerPointerDown(), handleRulerPointerMove() (+1 more)

### Community 58 - "projectReducer.ts"
Cohesion: 0.22
Nodes (15): AutomationOverlayProps, ProjectsContext, ProjectsContextValue, StorageNotice, ProjectsProviderProps, AutomationLaneKind, AutomationPoint, Clip (+7 more)

### Community 59 - "Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）"
Cohesion: 0.17
Nodes (14): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Target Files to Create/Modify, ClipVisual(), WaveformCanvas(), WaveformCanvasProps (+6 more)

### Community 60 - "createAutoPitchClient"
Cohesion: 0.22
Nodes (6): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer()

### Community 61 - "createSeedProjects"
Cohesion: 0.09
Nodes (22): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+14 more)

### Community 65 - "sanitizeTrackFxSummary"
Cohesion: 0.28
Nodes (23): clampOrDefault(), finiteOrDefault(), isRecord(), mergeTrackFxPatch(), round1(), sanitizeTrackAmpParams(), sanitizeTrackAutoPitchParams(), sanitizeTrackCompressorParams() (+15 more)

### Community 66 - "createMidiRecordingSession"
Cohesion: 0.33
Nodes (3): createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote()

### Community 67 - "studio.ts"
Cohesion: 0.15
Nodes (19): FxPreset, TrackFxPatch, ClipKind, DEFAULT_SNAP_TICKS, MAX_PROJECT_BARS, StepRow, StorageEnvelopeV1, TrackAmpParams (+11 more)

### Community 68 - "CollabForkTab.tsx"
Cohesion: 0.19
Nodes (8): createProjectComment(), deleteProjectComment(), CollabForkTab(), handleDeleteComment(), handleRemoveCollaborator(), handleSubmitComment(), formatShortTime(), formatTimestamp()

### Community 69 - "AppShell.tsx"
Cohesion: 0.20
Nodes (8): AppShell(), syncStatusLabel(), applyPwaUpdate(), getPwaSnapshot(), listeners, PwaSnapshot, snapshot, subscribePwa()

### Community 70 - "cloudClient.ts"
Cohesion: 0.19
Nodes (19): acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, cloudForkPublicProject(), createProjectInvite(), fetchAssetMeta(), fetchInvitePreview() (+11 more)

### Community 71 - "m3_export.test.ts"
Cohesion: 0.28
Nodes (7): buildExportFilename(), sanitizeFilenameSegment(), parseChannelEvents(), ParsedTrackEvent, parseMtrkChunks(), readAscii(), readVlq()

### Community 72 - "App.tsx"
Cohesion: 0.16
Nodes (9): App(), InvitePage, NotFoundPage(), RouteLoadingFallback(), StudioPage, ErrorBoundary, ErrorBoundaryProps, ErrorBoundaryState (+1 more)

### Community 74 - "createMicRecorder"
Cohesion: 0.14
Nodes (16): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), CreateMicRecorderOptions (+8 more)

### Community 75 - "requestSongstarter"
Cohesion: 0.67
Nodes (3): NewTrackModalContent(), handleAiSubmit(), runSongstarter()

### Community 76 - "stemSplitterDsp.ts"
Cohesion: 0.18
Nodes (14): applyMaskAndSynthesize(), buildBandWeights(), ensureFftTables(), fftRadix2(), getHannWindow(), median11(), splitAudioStems(), analyzeFrameIntoSlot() (+6 more)

### Community 77 - "m7_recording_amp.test.ts"
Cohesion: 0.24
Nodes (10): clampManualLatencyOffsetMs(), commitDraft(), AUDIO_CALIBRATION_STORAGE_KEY, AudioCalibrationData, computeTapCalibrationOffsetMs(), loadManualLatencyOffsetMs(), resolveDefaultStorage(), saveManualLatencyOffsetMs() (+2 more)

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

### Community 82 - "assetStore.ts"
Cohesion: 0.14
Nodes (13): REC_ASSET_PREFIX, ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreError, AssetStoreErrorCode, CachedRecBufferEntry, classifyIdbError(), deleteRecordingInternal() (+5 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "timebase.ts"
Cohesion: 0.19
Nodes (23): computeLatencyCompensation(), ClipDragSession, cloneClipForPaste(), cloneStepPattern(), getAudioClipSourceDurationSec(), getAudioClipWaveformRange(), getSafeSourceOffsetSec(), moveClipToTick() (+15 more)

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "builtinSynthCache.ts"
Cohesion: 0.20
Nodes (12): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), computePeaksFromSamples() (+4 more)

### Community 88 - "splitWindowSegments"
Cohesion: 0.11
Nodes (21): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+13 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "namRuntime.ts"
Cohesion: 0.15
Nodes (9): BuildTrackFxChainOptions, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, NamNodeHandle, namWorkletContexts (+1 more)

### Community 91 - "applyTrackBusParams"
Cohesion: 0.31
Nodes (13): decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), applyTrackBusParams(), createFxBranch(), disposeTrackBus() (+5 more)

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 93 - "midi.ts"
Cohesion: 0.18
Nodes (12): ActiveRecordedNote, compareMidiNotes(), COUNT_IN_PREROLL_MS, MAX_MIDI_NOTES_PER_PROJECT, MidiRecordingFinalResult, MidiRecordingSessionOptions, MIN_MIDI_NOTE_TICKS, ParsedMidiMessage (+4 more)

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

### Community 99 - "m3_cloud.test.ts"
Cohesion: 0.27
Nodes (9): handleSubmit(), AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES, mergeCloudProjects(), sliceBlobToChunkRanges(), validatePassword() (+1 more)

### Community 101 - "react-router-dom"
Cohesion: 0.18
Nodes (11): dependencies, @breezystack/lamejs@^1.2.7, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, @breezystack/lamejs (+3 more)

### Community 102 - "scripts"
Cohesion: 0.18
Nodes (11): scripts, build, db:migrate:local, db:migrate:remote, deploy, dev, dev:worker, lint (+3 more)

### Community 103 - "createId"
Cohesion: 0.47
Nodes (9): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, cloneAutomation(), cloneAutomationLane(), cloneClip(), cloneNotes(), clonePattern(), cloneTrack(), forkProject() (+1 more)

### Community 104 - "isPanAutomationActive"
Cohesion: 0.36
Nodes (9): applyAutomationOps(), buildTrackChain(), applyAutomationOps(), reanchorTrackAutomation(), scheduleTrackAutomationForWindow(), evaluateAutomation(), isPanAutomationActive(), isVolumeAutomationActive() (+1 more)

### Community 105 - "5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング"
Cohesion: 0.38
Nodes (3): 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, createPolyVoicePool(), evictOldestIfNeeded()

### Community 106 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 607 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `Package Dependencies & Scripts`, `BottomDock.tsx`, `FxAutoPitchPanel.tsx`, `seedProjects.ts`, `StudioPage.tsx`, `studio.ts`, `Tick`, `cloudClient.ts`, `HomePage.tsx`, `bandFolderStore.ts`, `TimelineGrid.tsx`, `AiToolsPanel.tsx`, `projectReducer.ts`, `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）`, `CollabForkTab.tsx`, `AppShell.tsx`, `cloudClient.ts`, `App.tsx`, `ExportShareModal.tsx`, `timebase.ts`, `react-router-dom`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11479591836734694 - nodes in this community are weakly interconnected._
- **Why does `TransportPort` connect `TransportPort` to `StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画`, `Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）`, `webAudioEngine.ts`, `MicRecorderPort`, `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）`, `AudioTransportPort`, `studio.ts`, `timebase.ts`, `Technical Plan (Architecture)`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `sanitizeProject()` (e.g. with `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）` and `Verification Plan`) actually correct?**
  _`sanitizeProject()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `fx.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05194805194805195 - nodes in this community are weakly interconnected._