# Graph Report - studiofork-pwa  (2027-01-01)

## Corpus Check
- 234 files · ~299,724 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 19 file(s) not represented in the graph (top: .toml 8, (none) 4, .plist 2)

## Summary
- 3259 nodes · 8981 edges · 140 communities (119 shown, 21 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 304 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6cf3c20a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- createAssetStore
- aiMixDoctorCore.ts
- fx.ts
- package.json
- worklet.js
- smoke.mjs
- Milestone 0 Base UI & PWA Design Spec
- TypeScript App Configuration
- TypeScript Test Configuration
- FxAmpCabSection.tsx
- TypeScript Node Configuration
- Oxlint Linter Configuration
- SVG Favicon Brand Icon
- Apple Touch PWA Icon
- PWA 192px App Icon
- PWA 512px App Icon
- PWA Maskable 512px Icon
- Root TypeScript Project References
- Graphify Agent Instructions
- nativeAudioInput.ts
- audio.test.ts
- songGit.ts
- AudioEnginePort
- audio_input_channels.test.ts
- aiSongstarterCore.ts
- BandInvitePage.tsx
- lib.rs
- .application
- audioObjectStorage.ts
- audioFileImport.ts
- StudioPage.tsx
- createMockTransportClock
- LatencyCalibrationModal.tsx
- StudioForkRecorderProcessor
- NativeAudioInputPlugin
- createAutoPitchClient
- createMidiRecordingSession
- CollabForkTab.tsx
- studio.ts
- audio_engine.rs
- AiToolsPanel.tsx
- createWebAudioEngine
- midi.ts
- audio_input_channels.test.ts
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- splitWindowSegments
- audioCalibrationStore.ts
- compilerOptions
- BottomDock
- CapacitorView
- webAudioEngine.ts
- AutoPitchTrackStatus
- bands.ts
- automation.ts
- jsonResponse
- TimelineGrid
- ProjectsPage.tsx
- applyTrackBusParams
- stemSplitterWorker.ts
- reset-user-password.mjs
- TransportPort
- autoPitchDsp.ts
- domain/collab.ts
- StorageManagerModal.tsx
- Alternatives Considered
- useAuthSync
- studioLayoutStore.ts
- fxPresets.ts
- App.tsx
- createMemoryStorage
- enumerate_all_inputs_internal
- routes/auth.ts
- HomePage.tsx
- AuthSyncProvider.tsx
- m3_export.test.ts
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- createMemoryStorage
- createMemoryStorage
- synthPrimitives.ts
- abort
- NativeAudioInputPlugin.swift
- fx-dynamics-processor.js
- projectStore.ts
- fxExtended.ts
- intArrayFromString
- ExportShareModal.tsx
- Alternatives Considered
- callRuntimeCallbacks
- AutoPitchLruCache
- assertAlive
- getEnvStrings
- steps
- constructor
- dbToLinear
- with
- useHomePreviewPlayer.ts
- EngineWorker
- bandFolderStore.ts
- Analysis
- MicRecorderPort
- Tick
- projectArchive.ts
- micRecorder.ts
- useAuthSync
- scripts
- timebase.ts
- git.ts
- WaveformCanvas.tsx
- timebase.ts
- react-router-dom
- RightDrawer
- RealtimeSharedState
- collect_diagnostics_devices
- InputChannelMode
- lucide-react
- createMemoryStorage
- assets.ts
- MonoRingBuffer
- ChannelMode
- vite
- tauri.conf.json
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Package.swift
- README.md
- makeMemoryStorage
- SpscRingBuffer
- Critical User Journeys (CUJs)
- @capacitor/cli
- createAutoPitchQueueController
- Technical Plan (Architecture)
- ExternalAssetStoragePort
- studiofork-desktop

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 97 edges
2. `Project` - 63 edges
3. `jsonResponse()` - 61 edges
4. `handleApiRequest()` - 54 edges
5. `sanitizeProject()` - 49 edges
6. `react` - 49 edges
7. `Tick` - 46 edges
8. `projectReducer()` - 45 edges
9. `TimelineGrid()` - 44 edges
10. `buildTrackFxChain()` - 42 edges

## Surprising Connections (you probably didn't know these)
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/types/studio.ts

## Import Cycles
- 2-file cycle: `desktop/src-tauri/src/audio_engine.rs -> desktop/src-tauri/src/lib.rs -> desktop/src-tauri/src/audio_engine.rs`

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (140 total, 21 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.10
Nodes (54): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+46 more)

### Community 1 - "createAssetStore"
Cohesion: 0.09
Nodes (27): DEFAULT_GC_GRACE_MS, REC_ASSET_PREFIX, selectOrphanRecAssets(), ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreError, AssetStoreErrorCode, CachedRecBufferEntry (+19 more)

### Community 2 - "aiMixDoctorCore.ts"
Cohesion: 0.10
Nodes (28): requestAiMixDoctor(), handleRunMixDoctor(), analyzeMixLocally(), buildMixDoctorRequest(), clamp(), clampString(), finiteOrUndefined(), isLowEndTrack() (+20 more)

### Community 3 - "fx.ts"
Cohesion: 0.06
Nodes (44): Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, FxPreset, AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, COMP_ATTACK_MS, COMP_ATTACK_SEC (+36 more)

### Community 4 - "package.json"
Cohesion: 0.13
Nodes (21): devDependencies, @capacitor/ios@^9.2.1, @cloudflare/workers-types@^5.20261217.1, oxlint@^1.97.0, @types/node@^26.6.12, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@~7.0.2 (+13 more)

### Community 5 - "worklet.js"
Cohesion: 0.04
Nodes (50): convertI32PairToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _fd_read(), _fd_seek(), _fd_write() (+42 more)

### Community 6 - "smoke.mjs"
Cohesion: 0.12
Nodes (17): destDir, srcDir, assertNoHorizontalOverflow(), __dirname, DIST_INDEX, findCachedChromiumExecutable(), getFreePort(), HEADERS_FILE (+9 more)

### Community 7 - "Milestone 0 Base UI & PWA Design Spec"
Cohesion: 0.15
Nodes (16): Additive Solo-Priority Audibility (isTrackAudible), 5-Zone DAW Studio Layout & Mobile Projection, M1-M5 Incremental Roadmap, ProjectStorePort & Safe Local Persistence, PWA Offline Shell & Verification Gate, Native Dialog Shared Modals (NewTrack & ExportShare), Milestone 0 Base UI & PWA Design Spec, 3-Route AppShell & Responsive Navigation (+8 more)

### Community 8 - "TypeScript App Configuration"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 9 - "TypeScript Test Configuration"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 10 - "FxAmpCabSection.tsx"
Cohesion: 0.08
Nodes (37): formatNamStatus(), handleIrFileChange(), handleNamFileChange(), FxAmpCabSectionProps, PendingFxAssetDelete, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS, CABINET_MODEL_OPTIONS (+29 more)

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

### Community 20 - "nativeAudioInput.ts"
Cohesion: 0.09
Nodes (35): MicRecorderError, configureIosAudioSession(), callNative(), CapacitorGlobalLike, clampUnit(), decodeBase64ToBytes(), diagnoseNativeAudio(), getCapacitorGlobal() (+27 more)

### Community 21 - "audio.test.ts"
Cohesion: 0.13
Nodes (15): createConfiguredAnalyser(), createStereoMeterTap(), disconnectMeterTap(), METER_CLIP_THRESHOLD, MeterAnalyserLike, MeterAudioContextLike, MeterNodeLike, readAnalyserPeak() (+7 more)

### Community 22 - "songGit.ts"
Cohesion: 0.04
Nodes (76): apiJson(), closeSongPr(), CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage, CloudStorageGcResult, createBandInvite() (+68 more)

### Community 24 - "audio_input_channels.test.ts"
Cohesion: 0.07
Nodes (21): DEFAULT_INPUT_GAIN_DB, DEFAULT_PREFERRED_BUFFER_SIZE, MAX_INPUT_GAIN_DB, MIN_INPUT_GAIN_DB, createChannelSplitter(), createGain(), createMemoryStorage(), createMinimalProject() (+13 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.05
Nodes (62): BASS_STYLES, buildBassNotesFromStyle(), buildDrumGridForGenre(), buildDrumGridFromStyle(), buildLeadNotesFromStyle(), buildScalePool(), CHORD_QUALITY_INTERVALS, ChordDegree (+54 more)

### Community 26 - "BandInvitePage.tsx"
Cohesion: 0.16
Nodes (17): acceptBandInvite(), acceptProjectInvite(), CloudApiError, fetchAssetMeta(), fetchBandInvitePreview(), fetchInvitePreview(), fetchPublicFeed(), fetchPublicProject() (+9 more)

### Community 27 - "lib.rs"
Cohesion: 0.11
Nodes (29): AbortRecordingResponse, ActiveStreamDiagnostics, AudioDiagnosticsResponse, AudioEngineHandle, EngineCommand, AbortRecording, Diagnose, Shutdown (+21 more)

### Community 28 - ".application"
Cohesion: 0.11
Nodes (3): AppDelegate, SceneDelegate, UIKit

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.07
Nodes (48): CloudStorageShardUsage, CLOUD_GC_GRACE_MS, computeUserStorageLimitBytes(), D1_SHARD_BACKENDS, D1_SHARD_SET, D1ShardBackend, isD1ShardBackend(), MAX_SINGLE_DB_BYTES (+40 more)

### Community 30 - "audioFileImport.ts"
Cohesion: 0.06
Nodes (41): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, BuildImportedAudioClipParams, decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob(), isPcm16RiffWaveBytes() (+33 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.15
Nodes (17): CLIP_FADE_PRESET_SECS, ExportShareModal, isEditableElement(), LatencyCalibrationModal, StudioPage(), StudioWorkspace(), handleSaveAudioTimingAsDeviceCalibration(), clampDockHeightPx() (+9 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.14
Nodes (16): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, handleAddLoop(), rebaseAnchor(), wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick() (+8 more)

### Community 33 - "LatencyCalibrationModal.tsx"
Cohesion: 0.10
Nodes (30): AudioInputProcessingFlags, NativeDriverType, clampManualLatencyOffsetMs(), AudioDeviceOption, CalibrationTestMode, estimateNativeRawMixedPeak(), formatMeasuredDb(), formatSignedGainDb() (+22 more)

### Community 35 - "NativeAudioInputPlugin"
Cohesion: 0.13
Nodes (3): NativeAudioInputPlugin, .isAnyMonitorActiveLocked, .shouldOutputMonitorLocked

### Community 36 - "createAutoPitchClient"
Cohesion: 0.22
Nodes (6): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer()

### Community 37 - "createMidiRecordingSession"
Cohesion: 0.13
Nodes (14): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+6 more)

### Community 38 - "CollabForkTab.tsx"
Cohesion: 0.16
Nodes (12): createProjectComment(), createProjectInvite(), deleteProjectComment(), fetchProjectCollab(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator() (+4 more)

### Community 39 - "studio.ts"
Cohesion: 0.12
Nodes (46): RenderProjectMixdownOptions, AutomationOverlayProps, BandFolderGroup, GroupedBandProjects, ClipTrimEdge, UnpackProjectArchiveResult, ProjectUndoEntry, formatFlushErrorNotice() (+38 more)

### Community 40 - "audio_engine.rs"
Cohesion: 0.05
Nodes (37): all_cpal_sample_format_conversions_roundtrip_and_handle_extremes(), apply_input_gain_and_soft_clip(), compute_estimated_round_trip_ms(), DEFAULT_PREFERRED_BUFFER_SIZE, estimated_round_trip_ms_calculation(), f32_to_pcm_f64(), f32_to_pcm_i16(), f32_to_pcm_i24() (+29 more)

### Community 41 - "AiToolsPanel.tsx"
Cohesion: 0.06
Nodes (42): 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, requestSongstarter(), SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleRunSongstarter(), CATEGORY_LABELS (+34 more)

### Community 42 - "createWebAudioEngine"
Cohesion: 0.18
Nodes (32): createZeroLatencySoftClipCurve(), scheduleMetronomeClick(), createWebAudioEngine(), cancelActiveSources(), clearStallProbe(), computeAudioLiveTick(), disconnectMonitorNode(), disconnectNodes() (+24 more)

### Community 43 - "midi.ts"
Cohesion: 0.23
Nodes (6): clampMidiPitch(), compareMidiNotes(), createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote(), upsertMidiNoteInClip()

### Community 44 - "audio_input_channels.test.ts"
Cohesion: 0.16
Nodes (18): acquireAudioInputStream(), acquireDefault(), AcquiredAudioInputStream, applyZeroLatencySoftClip(), buildAudioCaptureConstraints(), ChannelModeGains, clampMixerChannels(), computeMonoMixedPeak() (+10 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.20
Nodes (10): Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Goals, Non-Functional Requirements, Non-Goals, Open Questions, Overview, Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル） (+2 more)

### Community 46 - "splitWindowSegments"
Cohesion: 0.06
Nodes (34): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+26 more)

### Community 47 - "audioCalibrationStore.ts"
Cohesion: 0.11
Nodes (32): AudioCalibrationPatch, AUTO_GAIN_TARGET_DBFS, computeRecommendedInputGainDb(), createDefaultCalibration(), DEFAULT_INPUT_CHANNEL_MODE, DEFAULT_LOW_LATENCY_MONITOR_MODE, DEFAULT_METRONOME_VOLUME, DEFAULT_OUTPUT_DEVICE_ID (+24 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "BottomDock"
Cohesion: 0.15
Nodes (4): AiToolsPanel, BottomDock(), DockPanelFallback(), FxAutoPitchPanel

### Community 50 - "CapacitorView"
Cohesion: 0.17
Nodes (6): Capacitor, CapacitorApp, .body, CapacitorView, StudioForkBridgeViewController, SwiftUI

### Community 51 - "webAudioEngine.ts"
Cohesion: 0.10
Nodes (40): AutoPitchClientOptions, disposeFxChain(), ensureFxDynamicsWorklet(), FxChainHandle, applyAutomationOps(), buildTrackChain(), computeProjectEndTick(), createAbortError() (+32 more)

### Community 52 - "AutoPitchTrackStatus"
Cohesion: 0.11
Nodes (7): AutoPitchClient, WorkerProcessMessage, FxAutoPitchSectionProps, AutoPitchJobRequest, AutoPitchQueueController, AutoPitchTrackStatus, TrackAutoPitchParams

### Community 54 - "bands.ts"
Cohesion: 0.18
Nodes (20): BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInvitePreview, BandMember, BandRole, BandValidationResult, isValidBandInviteToken(), validateBandDescription() (+12 more)

### Community 55 - "automation.ts"
Cohesion: 0.15
Nodes (22): AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), valueToY(), handleAddAtPlayhead(), handleAdjustValue() (+14 more)

### Community 56 - "jsonResponse"
Cohesion: 0.17
Nodes (33): isValidInviteToken(), sanitizeCommentTick(), validateCommentBody(), verifyCsrf(), handleCreateBandInvite(), handleDeleteBand(), handleListBands(), handleRemoveBandMember() (+25 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.15
Nodes (30): TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), cleanupClipTrimSession(), clearSnapFeedback(), finishClipDrag(), finishClipTrim() (+22 more)

### Community 58 - "ProjectsPage.tsx"
Cohesion: 0.07
Nodes (24): AUDIO_FILE_INPUT_ACCEPT, SongstarterResult, NewTrackModal(), NewTrackModalContent(), handleAiSubmit(), runSongstarter(), NewTrackModalProps, NewTrackModalTab (+16 more)

### Community 59 - "applyTrackBusParams"
Cohesion: 0.15
Nodes (21): decodeAndCacheCustomIr(), getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL (+13 more)

### Community 60 - "stemSplitterWorker.ts"
Cohesion: 0.06
Nodes (40): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), PendingJob, SplitAudioResult, SplitStemOutput, StemSplitCancelledError (+32 more)

### Community 61 - "reset-user-password.mjs"
Cohesion: 0.33
Nodes (5): args, bytesToHex(), hashPassword(), textEncoder, username

### Community 63 - "autoPitchDsp.ts"
Cohesion: 0.05
Nodes (45): Detailed Implementation Plan, Target Files to Create/Modify, Verification Plan, CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming (+37 more)

### Community 64 - "domain/collab.ts"
Cohesion: 0.18
Nodes (15): clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, INVITE_TTL_MS, MAX_COMMENT_BODY_CHARS, ProjectCollaborator, ProjectCollabSnapshot (+7 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.11
Nodes (26): CloudStorageUsage, clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), formatUpdatedAt(), ProjectRowEntry, QUALITY_OPTIONS (+18 more)

### Community 66 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 67 - "useAuthSync"
Cohesion: 0.12
Nodes (20): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), ModalFrame(), ModalFrameProps, applyPwaUpdate(), BeforeInstallPromptEvent (+12 more)

### Community 68 - "studioLayoutStore.ts"
Cohesion: 0.12
Nodes (18): DRAWER_TABS, DrawerTabDefinition, RightDrawerProps, DEFAULT_MOBILE_SHEET_HEIGHT_DVH, DEFAULT_STUDIO_LAYOUT, DOCK_HEIGHT_MAX, DOCK_HEIGHT_MIN, DOCK_HEIGHT_VIEWPORT_RATIO (+10 more)

### Community 69 - "fxPresets.ts"
Cohesion: 0.11
Nodes (35): lucide-react, formatAutoPitchStatus(), FxAutoPitchSection(), ACCENT_CLASS, FxCardAccent, FxModuleCard(), FxModuleCardProps, ParamControl() (+27 more)

### Community 70 - "App.tsx"
Cohesion: 0.15
Nodes (11): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+3 more)

### Community 72 - "enumerate_all_inputs_internal"
Cohesion: 0.16
Nodes (12): ActiveStreamMeta, ListInputs, enumerate_all_inputs(), enumerate_all_inputs_internal(), InputProbeResult, ListInputsResponse, looks_like_usb_interface(), NativeAudioInputDevice (+4 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.12
Nodes (37): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+29 more)

### Community 74 - "HomePage.tsx"
Cohesion: 0.09
Nodes (23): createBand(), deleteBand(), listBandRepos(), removeBandMember(), updateBand(), BandReposSection(), BandReposSectionProps, buildBandInviteUrl() (+15 more)

### Community 75 - "AuthSyncProvider.tsx"
Cohesion: 0.09
Nodes (42): CloudUser, deleteCloudProject(), downloadRecordingAsset(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount() (+34 more)

### Community 76 - "m3_export.test.ts"
Cohesion: 0.28
Nodes (6): PPQ, parseChannelEvents(), ParsedTrackEvent, parseMtrkChunks(), readAscii(), readVlq()

### Community 78 - "_strftime"
Cohesion: 0.14
Nodes (19): addDays(), arraySum(), ___assert_fail(), ccall(), convertReturnValue(), onDone(), cwrap(), getCFunc() (+11 more)

### Community 79 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), assert(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), emscripten_realloc_buffer() (+9 more)

### Community 80 - "ExceptionInfo"
Cohesion: 0.17
Nodes (4): ___cxa_begin_catch(), ___cxa_find_matching_catch(), ___cxa_throw(), ExceptionInfo()

### Community 83 - "synthPrimitives.ts"
Cohesion: 0.09
Nodes (27): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), renderRecipe() (+19 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "NativeAudioInputPlugin.swift"
Cohesion: 0.22
Nodes (5): AVFoundation, Foundation, applyInputGainAndSoftClip(), inputGainDbToLinear(), os.lock

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "projectStore.ts"
Cohesion: 0.06
Nodes (68): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Key Decisions & Staging for Next Steps, 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, handleCreatePattern(), sanitizeBandId(), collectBandFolders(), getCanonicalSeedFingerprints(), groupProjectsByBandFolder() (+60 more)

### Community 88 - "fxExtended.ts"
Cohesion: 0.10
Nodes (50): clampOrDefault(), finiteOrDefault(), isRecord(), mergeTrackFxPatch(), round1(), sanitizeTrackAmpParams(), sanitizeTrackAutoPitchParams(), sanitizeTrackCompressorParams() (+42 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "ExportShareModal.tsx"
Cohesion: 0.05
Nodes (64): @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav(), encodeStereoWav16() (+56 more)

### Community 91 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 94 - "assertAlive"
Cohesion: 0.33
Nodes (6): assertAlive(), dispose(), expectedSampleRate(), freeScratch(), prewarm(), reset()

### Community 95 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 96 - "steps"
Cohesion: 0.10
Nodes (19): runs-on, steps, timeout-minutes, GITHUB_TOKEN, jobs, build-windows-asio, name, on (+11 more)

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 99 - "with"
Cohesion: 0.07
Nodes (26): runs-on, steps, timeout-minutes, GITHUB_TOKEN, runner, jobs, build-ios, name (+18 more)

### Community 100 - "useHomePreviewPlayer.ts"
Cohesion: 0.11
Nodes (21): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, PrAbPreviewController (+13 more)

### Community 101 - "EngineWorker"
Cohesion: 0.22
Nodes (4): EngineWorker, input_gain_db_to_linear(), now_unix_ms(), run()

### Community 102 - "bandFolderStore.ts"
Cohesion: 0.37
Nodes (13): useBandFolders(), addBandFolder(), BAND_FOLDERS_STORE_KEY, emitChange(), getBandFoldersSnapshot(), listeners, loadBandFolders(), normalizeFolderList() (+5 more)

### Community 103 - "Analysis"
Cohesion: 0.29
Nodes (7): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Analysis, Ideal Final Result (IFR), decodeAudioData()

### Community 104 - "MicRecorderPort"
Cohesion: 0.20
Nodes (3): The Problem, MicRecorderInstance, MicRecorderPort

### Community 105 - "Tick"
Cohesion: 0.13
Nodes (13): DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment, DragState, AutomationWindowSegment (+5 more)

### Community 106 - "projectArchive.ts"
Cohesion: 0.19
Nodes (13): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive(), ProjectArchiveManifest (+5 more)

### Community 107 - "micRecorder.ts"
Cohesion: 0.13
Nodes (23): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), finalizeRecordedPcm(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers() (+15 more)

### Community 108 - "useAuthSync"
Cohesion: 0.16
Nodes (16): AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES (+8 more)

### Community 109 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, db:migrate:local, db:migrate:remote, deploy, dev, dev:worker, ios:sync (+5 more)

### Community 110 - "timebase.ts"
Cohesion: 0.10
Nodes (53): Verification Plan, buildImportedAudioClipMeta(), collectScheduledEvents(), computeLatencyCompensation(), clampClipFadeSec(), cloneClipForPaste(), cloneStepPattern(), computeAudioClipTimingDeltaMs() (+45 more)

### Community 111 - "git.ts"
Cohesion: 0.18
Nodes (32): computeSongDiff(), isValidPrVerdict(), parseSongProjectSnapshot(), toDiffTrackEntry(), validateBranchName(), validateCommitMessage(), readJsonBody(), BranchRow (+24 more)

### Community 112 - "WaveformCanvas.tsx"
Cohesion: 0.27
Nodes (11): clamp01(), computeChannelPeak(), computePcmColumnMetrics(), computeVisibleWaveformSlice(), PcmColumnMetrics, VisibleWaveformSlice, VisibleWaveformSliceParams, audioBufferPeakCache (+3 more)

### Community 113 - "timebase.ts"
Cohesion: 0.06
Nodes (53): Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, react, BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockTabDefinition, PianoRollPanel, TrackDetailSheet() (+45 more)

### Community 114 - "react-router-dom"
Cohesion: 0.17
Nodes (12): dependencies, @breezystack/lamejs@^1.2.7, @capacitor/core@^9.2.1, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8 (+4 more)

### Community 116 - "RealtimeSharedState"
Cohesion: 0.15
Nodes (14): atomic_max_unit_f32(), AudioErrorEntry, build_input_stream_staged(), build_output_stream_staged(), build_typed_input_stream(), build_typed_output_stream(), BuiltInputStream, BuiltOutputStream (+6 more)

### Community 117 - "collect_diagnostics_devices"
Cohesion: 0.29
Nodes (6): buffer_bounds(), collect_diagnostics_devices(), diagnose_single_device(), DiagnosedAudioDevice, DiagnosedStreamConfig, select_buffer_size()

### Community 118 - "InputChannelMode"
Cohesion: 0.12
Nodes (6): MonoInputMixerHandle, NativeAudioInputPluginBridge, StartNativeMonitorOptions, StartNativeRecordingOptions, AudioCalibrationData, InputChannelMode

### Community 119 - "lucide-react"
Cohesion: 0.20
Nodes (5): buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS

### Community 121 - "assets.ts"
Cohesion: 0.12
Nodes (25): detectVersionConflict(), ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState (+17 more)

### Community 122 - "MonoRingBuffer"
Cohesion: 0.18
Nodes (8): MonoRingBuffer, NativeChannelMode, autoMono, ch1, ch2, ch3, ch34, ch4

### Community 123 - "ChannelMode"
Cohesion: 0.22
Nodes (7): ChannelMode, AutoMono, Ch1, Ch2, Ch3, Ch34, Ch4

### Community 124 - "vite"
Cohesion: 0.29
Nodes (6): vite@^8.4.3, vite-plugin-pwa@^2.0.0, @vitejs/plugin-react@^6.3.1, vite, vite-plugin-pwa, @vitejs/plugin-react

### Community 125 - "tauri.conf.json"
Cohesion: 0.14
Nodes (13): app, windows, withGlobalTauri, build, frontendDist, bundle, active, icon (+5 more)

### Community 126 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.33
Nodes (4): Alternatives Weighed, Goals vs. Non-Goals, Overview, StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画

### Community 131 - "SpscRingBuffer"
Cohesion: 0.17
Nodes (5): monitor_resampler_interpolates_44100_to_48000_and_48000_to_44100(), MonitorResampler, spsc_ring_buffer_pull_interleaved_centers_mono_and_zero_pads(), spsc_ring_buffer_push_pop_and_max_lag_drop(), SpscRingBuffer

### Community 132 - "Critical User Journeys (CUJs)"
Cohesion: 0.40
Nodes (5): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する

### Community 133 - "@capacitor/cli"
Cohesion: 0.50
Nodes (3): config, @capacitor/cli@^9.2.1, @capacitor/cli

### Community 134 - "createAutoPitchQueueController"
Cohesion: 0.12
Nodes (6): createAutoPitchLruCache(), evict(), createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 136 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

## Knowledge Gaps
- **33 isolated node(s):** `AutoMono`, `Ch1`, `Ch2`, `Ch3`, `Ch4` (+28 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 989 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **21 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Project` connect `studio.ts` to `createAssetStore`, `nativeAudioInput.ts`, `audio.test.ts`, `songGit.ts`, `audio_input_channels.test.ts`, `StudioPage.tsx`, `AiToolsPanel.tsx`, `splitWindowSegments`, `webAudioEngine.ts`, `ProjectsPage.tsx`, `StorageManagerModal.tsx`, `AuthSyncProvider.tsx`, `m3_export.test.ts`, `AssetStorePort`, `projectStore.ts`, `ExportShareModal.tsx`, `useHomePreviewPlayer.ts`, `Analysis`, `Tick`, `projectArchive.ts`, `useAuthSync`, `timebase.ts`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `AutoMono`, `Ch1`, `Ch2` to the rest of the system?**
  _33 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10344827586206896 - nodes in this community are weakly interconnected._
- **Why does `react` connect `timebase.ts` to `fxGraphBuilder.ts`, `package.json`, `FxAmpCabSection.tsx`, `nativeAudioInput.ts`, `songGit.ts`, `BandInvitePage.tsx`, `StudioPage.tsx`, `LatencyCalibrationModal.tsx`, `CollabForkTab.tsx`, `studio.ts`, `AiToolsPanel.tsx`, `automation.ts`, `ProjectsPage.tsx`, `StorageManagerModal.tsx`, `useAuthSync`, `studioLayoutStore.ts`, `fxPresets.ts`, `App.tsx`, `HomePage.tsx`, `AuthSyncProvider.tsx`, `projectStore.ts`, `ExportShareModal.tsx`, `useHomePreviewPlayer.ts`, `bandFolderStore.ts`, `useAuthSync`, `WaveformCanvas.tsx`, `react-router-dom`, `lucide-react`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `sanitizeProject()` (e.g. with `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）` and `Verification Plan`) actually correct?**
  _`sanitizeProject()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `createAssetStore` be split into smaller, more focused modules?**
  _Cohesion score 0.08826945412311266 - nodes in this community are weakly interconnected._