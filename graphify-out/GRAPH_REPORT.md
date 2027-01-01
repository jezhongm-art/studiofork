# Graph Report - studiofork-pwa  (2027-01-01)

## Corpus Check
- 235 files · ~307,318 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 22 file(s) not represented in the graph (top: .toml 11, (none) 4, .plist 2)

## Summary
- 3336 nodes · 9209 edges · 142 communities (119 shown, 23 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 306 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7d2ce442`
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
- cloudClient.ts
- lib.rs
- .application
- audioObjectStorage.ts
- m8_monitor_import.test.ts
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
- webAudioEngine.ts
- midi.ts
- audio_input_channels.test.ts
- m7_editing_export.test.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- audioCalibrationStore.ts
- compilerOptions
- BottomDock
- CapacitorView
- autoPitchClient.ts
- AutoPitchTrackStatus
- bands.ts
- AiToolsPanel.tsx
- jsonResponse
- TimelineGrid
- ProjectsPage.tsx
- nativeOutputBridge.ts
- stemSplitterWorker.ts
- reset-user-password.mjs
- TransportPort
- autoPitchDsp.ts
- domain/collab.ts
- StorageManagerModal.tsx
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- useAuthSync
- studioLayoutStore.ts
- fxExtended.ts
- aiMastering.ts
- createMemoryStorage
- enumerate_all_inputs_internal
- routes/auth.ts
- HomePage.tsx
- AuthSyncProvider.tsx
- midiExport.ts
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
- 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング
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
- createStemSplitterClient
- Analysis
- MicRecorderPort
- Tick
- autoPitchWorker.ts
- micRecorder.ts
- useAuthSync
- scripts
- timebase.ts
- git.ts
- WaveformCanvas.tsx
- automation.ts
- react-router-dom
- RightDrawer
- RealtimeSharedState
- RealtimeSharedState
- InputChannelMode
- lucide-react
- createMemoryStorage
- projects.ts
- MonoRingBuffer
- ChannelMode
- vite
- tauri.conf.json
- Analysis
- Package.swift
- README.md
- makeMemoryStorage
- SpscRingBuffer
- createAutoPitchLruCache
- @capacitor/cli
- createAutoPitchQueueController
- ListOutputsResponse
- Technical Plan (Architecture)
- BandReposSection.tsx
- ExternalAssetStoragePort
- studiofork-desktop

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 100 edges
2. `Project` - 64 edges
3. `jsonResponse()` - 61 edges
4. `handleApiRequest()` - 54 edges
5. `sanitizeProject()` - 49 edges
6. `react` - 49 edges
7. `Tick` - 46 edges
8. `projectReducer()` - 45 edges
9. `TimelineGrid()` - 44 edges
10. `buildTrackFxChain()` - 42 edges

## Surprising Connections (you probably didn't know these)
- `1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/audio/webAudioEngine.ts
- `2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_daw_dsp_midi.md → src/audio/webAudioEngine.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts

## Import Cycles
- 2-file cycle: `desktop/src-tauri/src/audio_engine.rs -> desktop/src-tauri/src/lib.rs -> desktop/src-tauri/src/audio_engine.rs`

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (142 total, 23 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.12
Nodes (50): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+42 more)

### Community 1 - "createAssetStore"
Cohesion: 0.05
Nodes (49): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive() (+41 more)

### Community 2 - "aiMixDoctorCore.ts"
Cohesion: 0.13
Nodes (24): analyzeMixLocally(), buildMixDoctorRequest(), clamp(), clampString(), finiteOrUndefined(), isLowEndTrack(), MIX_DOCTOR_MAX_FINDINGS, MIX_DOCTOR_MAX_STRENGTHS (+16 more)

### Community 3 - "fx.ts"
Cohesion: 0.07
Nodes (63): AMP_CAB_Q, AMP_CURVE_SAMPLES, AMP_DC_BLOCK_HZ, AMP_HPF_HZ, AMP_HPF_Q, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES (+55 more)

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
Cohesion: 0.09
Nodes (34): formatNamStatus(), FxAmpCabSection(), handleIrFileChange(), handleNamFileChange(), FxAmpCabSectionProps, PendingFxAssetDelete, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS (+26 more)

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
Nodes (39): MicRecorderError, callNative(), CapacitorGlobalLike, clampUnit(), ConfigureNativePlaybackOutputOptions, decodeBase64ToBytes(), diagnoseNativeAudio(), getCapacitorGlobal() (+31 more)

### Community 21 - "audio.test.ts"
Cohesion: 0.15
Nodes (11): createConfiguredAnalyser(), createStereoMeterTap(), METER_CLIP_THRESHOLD, MeterAnalyserLike, MeterAudioContextLike, MeterNodeLike, readAnalyserPeak(), readMonoMeterLevel() (+3 more)

### Community 22 - "songGit.ts"
Cohesion: 0.05
Nodes (53): closeSongPr(), createSongBranch(), createSongCommit(), createSongPrReview(), deleteSongBranch(), fetchRepoOverview(), fetchSongPrDetail(), mergeSongPr() (+45 more)

### Community 24 - "audio_input_channels.test.ts"
Cohesion: 0.07
Nodes (22): computeRecommendedInputGainDb(), DEFAULT_INPUT_GAIN_DB, DEFAULT_PREFERRED_BUFFER_SIZE, MAX_INPUT_GAIN_DB, MIN_INPUT_GAIN_DB, createChannelSplitter(), createGain(), createMemoryStorage() (+14 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.05
Nodes (62): BASS_STYLES, buildBassNotesFromStyle(), buildDrumGridForGenre(), buildDrumGridFromStyle(), buildLeadNotesFromStyle(), buildScalePool(), CHORD_QUALITY_INTERVALS, ChordDegree (+54 more)

### Community 26 - "cloudClient.ts"
Cohesion: 0.10
Nodes (37): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage (+29 more)

### Community 27 - "lib.rs"
Cohesion: 0.09
Nodes (37): AbortRecordingResponse, ActiveStreamDiagnostics, AudioDiagnosticsResponse, AudioEngineHandle, ConfigurePlaybackOutputParams, ConfigurePlaybackOutputResponse, EngineCommand, AbortRecording (+29 more)

### Community 28 - ".application"
Cohesion: 0.11
Nodes (3): AppDelegate, SceneDelegate, UIKit

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.05
Nodes (63): CloudStorageShardUsage, ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState (+55 more)

### Community 30 - "m8_monitor_import.test.ts"
Cohesion: 0.09
Nodes (23): 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, AudioFileImportError, decodeAudioFileForImport(), encodeMonoFloat32ToWavBlob(), isPcm16RiffWaveBytes(), isRiffWaveBytes(), isSupportedAudioFileMeta(), mixChannelsToMonoFloat32() (+15 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.15
Nodes (17): shouldPollCollabProject(), CLIP_FADE_PRESET_SECS, ExportShareModal, isEditableElement(), LatencyCalibrationModal, StudioWorkspace(), handleSaveAudioTimingAsDeviceCalibration(), clampDockHeightPx() (+9 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "LatencyCalibrationModal.tsx"
Cohesion: 0.10
Nodes (30): applyZeroLatencySoftClip(), AudioInputProcessingFlags, NativeDriverType, clampManualLatencyOffsetMs(), AudioDeviceOption, CalibrationTestMode, estimateNativeRawMixedPeak(), formatMeasuredDb() (+22 more)

### Community 35 - "NativeAudioInputPlugin"
Cohesion: 0.13
Nodes (3): NativeAudioInputPlugin, .isAnyMonitorActiveLocked, .shouldOutputMonitorLocked

### Community 36 - "createAutoPitchClient"
Cohesion: 0.23
Nodes (6): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer()

### Community 37 - "createMidiRecordingSession"
Cohesion: 0.13
Nodes (15): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+7 more)

### Community 38 - "CollabForkTab.tsx"
Cohesion: 0.17
Nodes (10): createProjectComment(), deleteProjectComment(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator(), handleSubmitComment(), formatShortTime() (+2 more)

### Community 39 - "studio.ts"
Cohesion: 0.10
Nodes (51): react, RenderProjectMixdownOptions, AutomationOverlayProps, TrackHeaderRow, TrackHeaderRowProps, TrackKindIcon(), TrackInaudibleReason, ClipTrimEdge (+43 more)

### Community 40 - "audio_engine.rs"
Cohesion: 0.05
Nodes (41): all_cpal_sample_format_conversions_roundtrip_and_handle_extremes(), apply_input_gain_and_soft_clip(), compute_estimated_round_trip_ms(), DEFAULT_PLAYBACK_SAMPLE_RATE, DEFAULT_PREFERRED_BUFFER_SIZE, estimated_round_trip_ms_calculation(), f32_to_pcm_f64(), f32_to_pcm_i16() (+33 more)

### Community 41 - "AiToolsPanel.tsx"
Cohesion: 0.10
Nodes (27): BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip(), handleShiftPitch() (+19 more)

### Community 42 - "webAudioEngine.ts"
Cohesion: 0.06
Nodes (91): BuildTrackFxChainOptions, decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), FxChainHandle, getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), disconnectMeterTap() (+83 more)

### Community 43 - "midi.ts"
Cohesion: 0.29
Nodes (3): createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote()

### Community 44 - "audio_input_channels.test.ts"
Cohesion: 0.19
Nodes (16): acquireAudioInputStream(), acquireDefault(), AcquiredAudioInputStream, ChannelModeGains, clampMixerChannels(), computeMonoMixedPeak(), configureIosAudioSession(), createMonoInputMixer() (+8 more)

### Community 45 - "m7_editing_export.test.ts"
Cohesion: 0.07
Nodes (49): AudioImportErrorCode, AudioImportValidationResult, buildImportedAudioClipMeta(), BuildImportedAudioClipParams, DecodedAudioImportResult, stripAudioFileExtension(), SUPPORTED_AUDIO_IMPORT_EXTENSIONS, CachedBufferEntry (+41 more)

### Community 46 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.17
Nodes (12): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる, Goals, Non-Functional Requirements, Non-Goals (+4 more)

### Community 47 - "audioCalibrationStore.ts"
Cohesion: 0.12
Nodes (29): AudioCalibrationPatch, AUTO_GAIN_TARGET_DBFS, createDefaultCalibration(), DEFAULT_METRONOME_VOLUME, DEFAULT_OUTPUT_DEVICE_ID, loadAudioCalibration(), loadManualLatencyOffsetMs(), ONSET_CALIBRATION_BEATS (+21 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "BottomDock"
Cohesion: 0.11
Nodes (11): AiToolsPanel, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback(), DockTabDefinition, FxAutoPitchPanel (+3 more)

### Community 50 - "CapacitorView"
Cohesion: 0.17
Nodes (6): Capacitor, CapacitorApp, .body, CapacitorView, StudioForkBridgeViewController, SwiftUI

### Community 51 - "autoPitchClient.ts"
Cohesion: 0.14
Nodes (7): AutoPitchClient, AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchWorkerPort, AutoPitchWorkerResponse, TrackAutoPitchParams

### Community 54 - "bands.ts"
Cohesion: 0.15
Nodes (23): BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated, BandMember, BandRole, BandValidationResult, isValidBandInviteToken(), MAX_BAND_DESCRIPTION_LENGTH (+15 more)

### Community 55 - "AiToolsPanel.tsx"
Cohesion: 0.11
Nodes (20): requestAiMixDoctor(), SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleRunMixDoctor(), handleRunSongstarter(), CATEGORY_LABELS (+12 more)

### Community 56 - "jsonResponse"
Cohesion: 0.20
Nodes (30): isValidInviteToken(), verifyCsrf(), handleCreateBandInvite(), handleDeleteBand(), handleRemoveBandMember(), CollabAuthedUser, getProjectAccess(), handleAcceptInvite() (+22 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.15
Nodes (30): TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), cleanupClipTrimSession(), clearSnapFeedback(), finishClipDrag(), finishClipTrim() (+22 more)

### Community 58 - "ProjectsPage.tsx"
Cohesion: 0.07
Nodes (27): AUDIO_FILE_INPUT_ACCEPT, preloadPreviewEngine(), useHomePreviewPlayer(), requestSongstarter(), SongstarterResult, ModalFrame(), ModalFrameProps, NewTrackModal() (+19 more)

### Community 59 - "nativeOutputBridge.ts"
Cohesion: 0.13
Nodes (14): configureNativePlaybackOutput(), NativePlaybackOutputInfo, buildNativeOutputBridgeWorkletSource(), createNativeOutputBridge(), handlePageUnload(), ensureWorkletLoaded(), isPcmChunkAudible(), loadedBridgeContexts (+6 more)

### Community 60 - "stemSplitterWorker.ts"
Cohesion: 0.08
Nodes (31): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress (+23 more)

### Community 61 - "reset-user-password.mjs"
Cohesion: 0.33
Nodes (5): args, bytesToHex(), hashPassword(), textEncoder, username

### Community 63 - "autoPitchDsp.ts"
Cohesion: 0.06
Nodes (44): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. 480 PPQ Volume / Pan オートメーション設計, Detailed Implementation Plan, Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, Target Files to Create/Modify, Verification Plan, getOrComputeAutoPitchBuffer(), splitWindowSegments() (+36 more)

### Community 64 - "domain/collab.ts"
Cohesion: 0.16
Nodes (17): clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, detectVersionConflict(), INVITE_TTL_MS, MAX_COMMENT_BODY_CHARS, ProjectCollaborator (+9 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.11
Nodes (27): CloudStorageUsage, fetchCloudStorageUsage(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), formatUpdatedAt(), ProjectRowEntry (+19 more)

### Community 66 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.10
Nodes (20): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+12 more)

### Community 67 - "useAuthSync"
Cohesion: 0.08
Nodes (30): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+22 more)

### Community 68 - "studioLayoutStore.ts"
Cohesion: 0.13
Nodes (16): DRAWER_TABS, DrawerTabDefinition, RightDrawerProps, DEFAULT_MOBILE_SHEET_HEIGHT_DVH, DEFAULT_STUDIO_LAYOUT, DOCK_HEIGHT_VIEWPORT_RATIO, DRAWER_WIDTH_MAX, DRAWER_WIDTH_MIN (+8 more)

### Community 69 - "fxExtended.ts"
Cohesion: 0.06
Nodes (75): lucide-react, formatAutoPitchStatus(), FxAutoPitchSection(), FxAutoPitchSectionProps, ACCENT_CLASS, FxCardAccent, FxModuleCard(), FxModuleCardProps (+67 more)

### Community 70 - "aiMastering.ts"
Cohesion: 0.26
Nodes (14): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MasteringPresetProfile (+6 more)

### Community 72 - "enumerate_all_inputs_internal"
Cohesion: 0.24
Nodes (10): enumerate_all_inputs(), enumerate_all_inputs_internal(), InputProbeResult, ListInputsResponse, looks_like_usb_interface(), NativeAudioInputDevice, probe_input_device_availability(), resolve_input_device() (+2 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.13
Nodes (38): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+30 more)

### Community 74 - "HomePage.tsx"
Cohesion: 0.12
Nodes (31): createBand(), deleteBand(), removeBandMember(), updateBand(), buildBandInviteUrl(), sanitizeFolderName(), BandListItem, BandReposSection (+23 more)

### Community 75 - "AuthSyncProvider.tsx"
Cohesion: 0.13
Nodes (32): CloudUser, deleteCloudProject(), downloadRecordingAsset(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount() (+24 more)

### Community 76 - "midiExport.ts"
Cohesion: 0.14
Nodes (22): Goals vs. Non-Goals, appendEncodedEvents(), buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), collectTargetTrackEvents(), encoder, encodeVlq() (+14 more)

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
Cohesion: 0.13
Nodes (19): createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), renderRecipe(), ActiveVoiceEntry (+11 more)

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
Cohesion: 0.07
Nodes (60): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Key Decisions & Staging for Next Steps, 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, Key Decisions & Staging for Next Steps, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, sanitizeBandId(), BandFolderGroup, collectBandFolders() (+52 more)

### Community 88 - "5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング"
Cohesion: 0.16
Nodes (10): 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 1. 全体アーキテクチャと M1 からの拡張境界, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ）, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, Technical Plan (Architecture), createPolyVoicePool() (+2 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "ExportShareModal.tsx"
Cohesion: 0.08
Nodes (34): @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav(), encodeStereoWav16() (+26 more)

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
Cohesion: 0.13
Nodes (16): computePreviewTotalTicks(), HomePreviewPlayer, PreviewSeekTarget, resolvePreviewLoop(), WebAudioEngineModule, PrAbPreviewController, PrAbSide, usePrAbPreview() (+8 more)

### Community 101 - "EngineWorker"
Cohesion: 0.22
Nodes (3): EngineWorker, input_gain_db_to_linear(), now_unix_ms()

### Community 102 - "createStemSplitterClient"
Cohesion: 0.27
Nodes (7): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), StemSplitCancelledError, handleRunSplitter(), stripFileExtension()

### Community 103 - "Analysis"
Cohesion: 0.20
Nodes (8): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, Alternatives Weighed, Analysis, Ideal Final Result (IFR), Overview, StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画

### Community 104 - "MicRecorderPort"
Cohesion: 0.14
Nodes (7): Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, Target Files to Create/Modify, The Problem, MicRecorderInstance, MicRecorderPort

### Community 105 - "Tick"
Cohesion: 0.12
Nodes (14): RawMidiEvent, AudioScheduledEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment (+6 more)

### Community 106 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 107 - "micRecorder.ts"
Cohesion: 0.07
Nodes (43): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), finalizeRecordedPcm(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers() (+35 more)

### Community 108 - "useAuthSync"
Cohesion: 0.18
Nodes (13): AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES (+5 more)

### Community 109 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, db:migrate:local, db:migrate:remote, deploy, dev, dev:worker, ios:sync (+5 more)

### Community 110 - "timebase.ts"
Cohesion: 0.12
Nodes (49): Verification Plan, collectScheduledEvents(), computeLatencyCompensation(), clampClipFadeSec(), cloneClipForPaste(), cloneStepPattern(), computeAudioClipTimingDeltaMs(), computeClipTrimBounds() (+41 more)

### Community 111 - "git.ts"
Cohesion: 0.13
Nodes (40): handleCreatePr(), computeSongDiff(), isValidPrVerdict(), mergeSongProjects(), parseSongProjectSnapshot(), toDiffTrackEntry(), validateBranchName(), validateCommitMessage() (+32 more)

### Community 112 - "WaveformCanvas.tsx"
Cohesion: 0.27
Nodes (11): clamp01(), computeChannelPeak(), computePcmColumnMetrics(), computeVisibleWaveformSlice(), PcmColumnMetrics, VisibleWaveformSlice, VisibleWaveformSliceParams, audioBufferPeakCache (+3 more)

### Community 113 - "automation.ts"
Cohesion: 0.05
Nodes (53): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), DragState (+45 more)

### Community 114 - "react-router-dom"
Cohesion: 0.17
Nodes (12): dependencies, @breezystack/lamejs@^1.2.7, @capacitor/core@^9.2.1, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8 (+4 more)

### Community 116 - "RealtimeSharedState"
Cohesion: 0.16
Nodes (14): build_input_stream_staged(), build_output_stream_staged(), build_typed_input_stream(), build_typed_output_stream(), BuiltInputStream, BuiltOutputStream, collect_safe_fallback_configs(), pick_preferred_rate_in_range() (+6 more)

### Community 117 - "RealtimeSharedState"
Cohesion: 0.14
Nodes (10): ActiveStreamMeta, AudioErrorEntry, buffer_bounds(), collect_diagnostics_devices(), diagnose_single_device(), DiagnosedAudioDevice, DiagnosedStreamConfig, error_history_caps_at_max_entries() (+2 more)

### Community 118 - "InputChannelMode"
Cohesion: 0.12
Nodes (6): MonoInputMixerHandle, NativeAudioInputPluginBridge, StartNativeMonitorOptions, StartNativeRecordingOptions, AudioCalibrationData, InputChannelMode

### Community 119 - "lucide-react"
Cohesion: 0.20
Nodes (5): buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS

### Community 121 - "projects.ts"
Cohesion: 0.33
Nodes (8): extractReferencedRecAssetIdsFromPayloadJson(), PROJECT_ID_PATTERN, handleDeleteProject(), handlePutProject(), parseProjectPayload(), ProjectRow, deleteProjectAudioAssets(), syncProjectAudioAssets()

### Community 122 - "MonoRingBuffer"
Cohesion: 0.18
Nodes (8): MonoRingBuffer, NativeChannelMode, autoMono, ch1, ch2, ch3, ch34, ch4

### Community 123 - "ChannelMode"
Cohesion: 0.18
Nodes (8): atomic_max_unit_f32(), ChannelMode, AutoMono, Ch1, Ch2, Ch3, Ch34, Ch4

### Community 124 - "vite"
Cohesion: 0.29
Nodes (6): vite@^8.4.3, vite-plugin-pwa@^2.0.0, @vitejs/plugin-react@^6.3.1, vite, vite-plugin-pwa, @vitejs/plugin-react

### Community 125 - "tauri.conf.json"
Cohesion: 0.14
Nodes (13): app, windows, withGlobalTauri, build, frontendDist, bundle, active, icon (+5 more)

### Community 126 - "Analysis"
Cohesion: 0.20
Nodes (8): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR), Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音

### Community 131 - "SpscRingBuffer"
Cohesion: 0.11
Nodes (11): mix_output_interleaved(), monitor_resampler_interpolates_44100_to_48000_and_48000_to_44100(), MonitorResampler, playback_ring_max_lag_trim_and_capacity_overrun(), playback_ring_push_le_bytes_sanitizes_nan_inf_and_ignores_trailing_bytes(), spsc_ring_buffer_pull_interleaved_centers_mono_and_zero_pads(), spsc_ring_buffer_push_pop_and_max_lag_drop(), SpscRingBuffer (+3 more)

### Community 133 - "@capacitor/cli"
Cohesion: 0.50
Nodes (3): config, @capacitor/cli@^9.2.1, @capacitor/cli

### Community 134 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 135 - "ListOutputsResponse"
Cohesion: 0.29
Nodes (7): ListOutputs, enumerate_all_outputs(), enumerate_all_outputs_internal(), ListOutputsResponse, NativeAudioOutputDevice, OutputProbeResult, probe_output_device_availability()

### Community 136 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 137 - "BandReposSection.tsx"
Cohesion: 0.40
Nodes (4): listBandRepos(), BandReposSection(), BandReposSectionProps, BandRepoSummary

## Knowledge Gaps
- **33 isolated node(s):** `AutoMono`, `Ch1`, `Ch2`, `Ch3`, `Ch4` (+28 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1007 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **23 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createWebAudioEngine()` connect `webAudioEngine.ts` to `fxGraphBuilder.ts`, `fx.ts`, `FxAmpCabSection.tsx`, `nativeAudioInput.ts`, `audio.test.ts`, `audio_input_channels.test.ts`, `createMockTransportClock`, `createAutoPitchClient`, `studio.ts`, `audio_input_channels.test.ts`, `nativeOutputBridge.ts`, `autoPitchDsp.ts`, `midiExport.ts`, `synthPrimitives.ts`, `5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング`, `timebase.ts`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `AutoMono`, `Ch1`, `Ch2` to the rest of the system?**
  _33 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12019566736547868 - nodes in this community are weakly interconnected._
- **Why does `react` connect `studio.ts` to `fxGraphBuilder.ts`, `package.json`, `FxAmpCabSection.tsx`, `nativeAudioInput.ts`, `songGit.ts`, `cloudClient.ts`, `StudioPage.tsx`, `LatencyCalibrationModal.tsx`, `CollabForkTab.tsx`, `AiToolsPanel.tsx`, `m7_editing_export.test.ts`, `BottomDock`, `AiToolsPanel.tsx`, `ProjectsPage.tsx`, `StorageManagerModal.tsx`, `useAuthSync`, `studioLayoutStore.ts`, `fxExtended.ts`, `HomePage.tsx`, `AuthSyncProvider.tsx`, `ExportShareModal.tsx`, `useHomePreviewPlayer.ts`, `useAuthSync`, `WaveformCanvas.tsx`, `automation.ts`, `react-router-dom`, `lucide-react`, `BandReposSection.tsx`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `sanitizeProject()` (e.g. with `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）` and `Verification Plan`) actually correct?**
  _`sanitizeProject()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `createAssetStore` be split into smaller, more focused modules?**
  _Cohesion score 0.05384615384615385 - nodes in this community are weakly interconnected._