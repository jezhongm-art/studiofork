# Graph Report - studiofork-pwa  (2027-01-01)

## Corpus Check
- 234 files · ~294,105 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 4, .plist 2, .ico 1)

## Summary
- 3181 nodes · 8769 edges · 143 communities (119 shown, 24 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 290 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b2b94d20`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- createAssetStore
- aiMixDoctorCore.ts
- fx.ts
- Package Dependencies & Scripts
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
- webAudioEngine.ts
- audio_input_channels.test.ts
- aiSongstarterCore.ts
- cloudClient.ts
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
- domain/collab.ts
- studio.ts
- audio_engine.rs
- AiToolsPanel.tsx
- runSchedulerTick
- Tick
- audio_input_channels.test.ts
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- projectArchiveIO.ts
- compilerOptions
- BottomDock
- CapacitorView
- webAudioEngine.ts
- webAudioEngine.ts
- bands.ts
- automation.ts
- jsonResponse
- TimelineGrid
- ProjectsPage.tsx
- sanitizeTrackFxSummary
- stemSplitterWorker.ts
- reset-user-password.mjs
- TransportPort
- m2.test.ts
- m7_home_folders.test.ts
- StorageManagerModal.tsx
- Alternatives Considered
- useAuthSync
- RightDrawer
- FxAutoPitchSection.tsx
- App.tsx
- createMemoryStorage
- NewTrackModalContent
- routes/auth.ts
- HomePage.tsx
- AuthSyncProvider.tsx
- ExportShareModal.tsx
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
- studioLayoutStore.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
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
- AutoPitchTrackStatus
- splitWindowSegments
- micRecorder.ts
- useAuthSync
- TransportBar
- projectReducer.ts
- git.ts
- WaveformCanvas.tsx
- vite
- createStemSplitterClient
- @capacitor/cli
- RealtimeSharedState
- createBuiltinSynthCache
- aiMastering.ts
- scripts
- createMemoryStorage
- react-router-dom
- MonoRingBuffer
- ChannelMode
- createPolyVoicePool
- tauri.conf.json
- ai_songstarter.test.ts
- Package.swift
- README.md
- createAutoPitchQueueController
- SpscRingBuffer
- TimelineGrid.tsx
- autoPitchWorker.ts
- createAutoPitchLruCache
- AutoPitchQueueController
- Technical Plan (Architecture)
- BandReposSection.tsx
- ExternalAssetStoragePort
- AutoPitchWorkerPort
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
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts
- `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）` --references--> `StudioSessionProvider()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/state/StudioSessionProvider.tsx

## Import Cycles
- 2-file cycle: `desktop/src-tauri/src/audio_engine.rs -> desktop/src-tauri/src/lib.rs -> desktop/src-tauri/src/audio_engine.rs`

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (143 total, 24 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.11
Nodes (58): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer() (+50 more)

### Community 1 - "createAssetStore"
Cohesion: 0.09
Nodes (27): DEFAULT_GC_GRACE_MS, REC_ASSET_PREFIX, selectOrphanRecAssets(), ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreError, AssetStoreErrorCode, CachedRecBufferEntry (+19 more)

### Community 2 - "aiMixDoctorCore.ts"
Cohesion: 0.11
Nodes (26): analyzeMixLocally(), buildMixDoctorRequest(), clamp(), clampString(), finiteOrUndefined(), isLowEndTrack(), MIX_DOCTOR_MAX_FINDINGS, MIX_DOCTOR_MAX_STRENGTHS (+18 more)

### Community 3 - "fx.ts"
Cohesion: 0.05
Nodes (55): Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, FxAutoPitchSectionProps, FxDynamicsEqSectionProps, FxModulationSectionProps, FxSpaceSectionProps, FxPreset, AMP_CAB_Q, AMP_CURVE_SAMPLES (+47 more)

### Community 4 - "Package Dependencies & Scripts"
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
Nodes (35): formatNamStatus(), handleIrFileChange(), handleNamFileChange(), FxAmpCabSectionProps, PendingFxAssetDelete, handleConfirmAssetDelete(), updateFxWithResume(), AMP_MODE_OPTIONS (+27 more)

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
Cohesion: 0.07
Nodes (33): callNative(), CapacitorGlobalLike, clampUnit(), decodeBase64ToBytes(), getCapacitorGlobal(), getNativeAudioBackend(), getNativeAudioInputPlugin(), getNativeInputLevels() (+25 more)

### Community 21 - "audio.test.ts"
Cohesion: 0.13
Nodes (15): createConfiguredAnalyser(), createStereoMeterTap(), disconnectMeterTap(), METER_CLIP_THRESHOLD, MeterAnalyserLike, MeterAudioContextLike, MeterNodeLike, readAnalyserPeak() (+7 more)

### Community 22 - "songGit.ts"
Cohesion: 0.05
Nodes (52): closeSongPr(), createSongBranch(), createSongCommit(), createSongPrReview(), deleteSongBranch(), fetchRepoOverview(), CHANGE_TAG_LABEL, formatShortTime() (+44 more)

### Community 23 - "webAudioEngine.ts"
Cohesion: 0.16
Nodes (19): applyAutomationOps(), applyTrackBusParams(), createFxBranch(), createMeterAnalyser(), disconnectMonitorNode(), disconnectNodes(), disposeTrackBus(), emitNamStatuses() (+11 more)

### Community 24 - "audio_input_channels.test.ts"
Cohesion: 0.07
Nodes (20): DEFAULT_INPUT_GAIN_DB, MAX_INPUT_GAIN_DB, MIN_INPUT_GAIN_DB, createChannelSplitter(), createGain(), createMemoryStorage(), createMinimalProject(), createMockFxParam() (+12 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.08
Nodes (48): BASS_STYLES, buildBassNotesFromStyle(), buildDrumGridForGenre(), buildDrumGridFromStyle(), buildLeadNotesFromStyle(), buildScalePool(), CHORD_QUALITY_INTERVALS, ChordDegree (+40 more)

### Community 26 - "cloudClient.ts"
Cohesion: 0.09
Nodes (38): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage (+30 more)

### Community 27 - "lib.rs"
Cohesion: 0.13
Nodes (26): AbortRecordingResponse, AudioEngineHandle, EngineCommand, AbortRecording, ListInputs, StartMonitor, StartRecording, StopMonitor (+18 more)

### Community 28 - ".application"
Cohesion: 0.11
Nodes (3): AppDelegate, SceneDelegate, UIKit

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.05
Nodes (68): CloudStorageShardUsage, ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState (+60 more)

### Community 30 - "audioFileImport.ts"
Cohesion: 0.09
Nodes (28): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, BuildImportedAudioClipParams, decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob(), isPcm16RiffWaveBytes() (+20 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.15
Nodes (17): CLIP_FADE_PRESET_SECS, ExportShareModal, isEditableElement(), LatencyCalibrationModal, StudioPage(), StudioWorkspace(), handleSaveAudioTimingAsDeviceCalibration(), clampDockHeightPx() (+9 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.24
Nodes (7): createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "LatencyCalibrationModal.tsx"
Cohesion: 0.06
Nodes (63): AudioInputProcessingFlags, isNativeAudioAvailable(), NativeDriverType, clampManualLatencyOffsetMs(), AudioDeviceOption, CalibrationTestMode, estimateNativeRawMixedPeak(), extractProcessingFlagsFromSettings() (+55 more)

### Community 35 - "NativeAudioInputPlugin"
Cohesion: 0.13
Nodes (3): NativeAudioInputPlugin, .isAnyMonitorActiveLocked, .shouldOutputMonitorLocked

### Community 36 - "createAutoPitchClient"
Cohesion: 0.21
Nodes (7): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), buildAutoPitchCacheKey()

### Community 37 - "createMidiRecordingSession"
Cohesion: 0.13
Nodes (15): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+7 more)

### Community 38 - "domain/collab.ts"
Cohesion: 0.09
Nodes (31): createProjectComment(), createProjectInvite(), deleteProjectComment(), fetchProjectCollab(), removeProjectCollaborator(), CollabForkTab(), handleCreateInvite(), handleDeleteComment() (+23 more)

### Community 39 - "studio.ts"
Cohesion: 0.10
Nodes (48): buildImportedAudioClipMeta(), formatMicErrorNotice(), MicRecorderError, RenderProjectMixdownOptions, AutomationOverlayProps, ClipTrimEdge, ProjectsState, formatFlushErrorNotice() (+40 more)

### Community 40 - "audio_engine.rs"
Cohesion: 0.07
Nodes (18): apply_input_gain_and_soft_clip(), atomic_max_unit_f32(), DEFAULT_PREFERRED_BUFFER_SIZE, enumerate_all_inputs(), f32_to_pcm_i16(), looks_like_usb_interface(), make_wav_header(), MAX_METER_CHANNELS (+10 more)

### Community 41 - "AiToolsPanel.tsx"
Cohesion: 0.08
Nodes (33): AUDIO_FILE_INPUT_ACCEPT, requestAiMixDoctor(), requestSongstarter(), SongstarterResult, SongstarterSource, NewTrackModalProps, NewTrackModalTab, SongstarterApplyMode (+25 more)

### Community 42 - "runSchedulerTick"
Cohesion: 0.21
Nodes (26): applyClipFadeEnvelope(), scheduleMetronomeClick(), createWebAudioEngine(), cancelActiveSources(), clearStallProbe(), computeAudioLiveTick(), emitFrame(), emitSnapshot() (+18 more)

### Community 43 - "Tick"
Cohesion: 0.06
Nodes (27): AudioScheduledEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment, DragState (+19 more)

### Community 44 - "audio_input_channels.test.ts"
Cohesion: 0.14
Nodes (18): acquireAudioInputStream(), acquireDefault(), AcquiredAudioInputStream, applyZeroLatencySoftClip(), ChannelModeGains, clampMixerChannels(), computeMonoMixedPeak(), configureIosAudioSession() (+10 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.14
Nodes (14): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Goals (+6 more)

### Community 47 - "projectArchiveIO.ts"
Cohesion: 0.13
Nodes (23): ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive(), ProjectArchiveManifest (+15 more)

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
Cohesion: 0.09
Nodes (23): BuildTrackFxChainOptions, FxChainHandle, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, NamNodeHandle (+15 more)

### Community 52 - "webAudioEngine.ts"
Cohesion: 0.16
Nodes (19): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, AudioContextWithSinkId, CreateWebAudioEngineOptions, getAudioContextConstructor(), isAudioContextSetSinkIdSupported(), MasterChainNodes, clampTick() (+11 more)

### Community 54 - "bands.ts"
Cohesion: 0.14
Nodes (24): BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInvitePreview, BandMember, BandRole, BandValidationResult, isValidBandInviteToken(), validateBandDescription() (+16 more)

### Community 55 - "automation.ts"
Cohesion: 0.15
Nodes (24): AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), valueToY(), formatValue(), handleAddAtPlayhead() (+16 more)

### Community 56 - "jsonResponse"
Cohesion: 0.18
Nodes (27): isValidInviteToken(), extractReferencedRecAssetIdsFromPayloadJson(), verifyCsrf(), CollabAuthedUser, getProjectAccess(), handleAcceptInvite(), handleCloudForkPublicProject(), handleCreateComment() (+19 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.15
Nodes (30): TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), cleanupClipTrimSession(), clearSnapFeedback(), finishClipDrag(), finishClipTrim() (+22 more)

### Community 58 - "ProjectsPage.tsx"
Cohesion: 0.10
Nodes (14): ModalFrame(), ModalFrameProps, NewTrackModal(), formatUpdatedAt(), ProjectsPage(), closeOpenChoiceModal(), handleChoiceExportArchive(), handleForkAndOpen() (+6 more)

### Community 59 - "sanitizeTrackFxSummary"
Cohesion: 0.28
Nodes (23): clampOrDefault(), finiteOrDefault(), isRecord(), mergeTrackFxPatch(), round1(), sanitizeTrackAmpParams(), sanitizeTrackAutoPitchParams(), sanitizeTrackCompressorParams() (+15 more)

### Community 60 - "stemSplitterWorker.ts"
Cohesion: 0.08
Nodes (31): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress (+23 more)

### Community 61 - "reset-user-password.mjs"
Cohesion: 0.33
Nodes (5): args, bytesToHex(), hashPassword(), textEncoder, username

### Community 63 - "m2.test.ts"
Cohesion: 0.07
Nodes (35): Detailed Implementation Plan, Target Files to Create/Modify, Verification Plan, getOrComputeAutoPitchBuffer(), AUTOMATION_LOOP_RAMP_SEC, analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD (+27 more)

### Community 64 - "m7_home_folders.test.ts"
Cohesion: 0.23
Nodes (15): BandFolderGroup, collectBandFolders(), getCanonicalSeedFingerprints(), GroupedBandProjects, groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH, MAX_PROJECT_TITLE_LENGTH (+7 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.09
Nodes (30): CloudStorageUsage, fetchCloudStorageUsage(), runCloudStorageGc(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), formatUpdatedAt() (+22 more)

### Community 66 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 67 - "useAuthSync"
Cohesion: 0.14
Nodes (19): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), applyPwaUpdate(), BeforeInstallPromptEvent, createInitialSnapshot(), detectIosSafari() (+11 more)

### Community 69 - "FxAutoPitchSection.tsx"
Cohesion: 0.17
Nodes (16): formatAutoPitchStatus(), FxAutoPitchSection(), ACCENT_CLASS, FxCardAccent, FxModuleCard(), FxModuleCardProps, ParamControl(), ParamControlProps (+8 more)

### Community 70 - "App.tsx"
Cohesion: 0.15
Nodes (11): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+3 more)

### Community 72 - "NewTrackModalContent"
Cohesion: 0.50
Nodes (3): NewTrackModalContent(), handleAiSubmit(), runSongstarter()

### Community 73 - "routes/auth.ts"
Cohesion: 0.13
Nodes (40): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+32 more)

### Community 74 - "HomePage.tsx"
Cohesion: 0.12
Nodes (20): createBand(), createBandInvite(), deleteBand(), removeBandMember(), updateBand(), buildBandInviteUrl(), MAX_BAND_DESCRIPTION_LENGTH, MAX_BAND_NAME_LENGTH (+12 more)

### Community 75 - "AuthSyncProvider.tsx"
Cohesion: 0.14
Nodes (30): CloudUser, deleteCloudProject(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount(), putCloudProject() (+22 more)

### Community 76 - "ExportShareModal.tsx"
Cohesion: 0.05
Nodes (57): @breezystack/lamejs@^1.2.7, @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav() (+49 more)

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
Cohesion: 0.17
Nodes (15): renderRecipe(), ActiveVoiceEntry, ClipFadeEnvelopeOptions, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleDrumRow(), scheduleHatCymbal() (+7 more)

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
Nodes (63): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, Non-Functional Requirements, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, handleCreatePattern(), handleAddLoop(), sanitizeBandId(), cloneAutomation() (+55 more)

### Community 88 - "fxExtended.ts"
Cohesion: 0.08
Nodes (48): ALL_OFF_PATCH, FX_PRESETS, PHASER_STAGE_OPTIONS, REVERB_MODE_OPTIONS, SYNC_DIVISION_OPTIONS, TREMOLO_WAVEFORM_OPTIONS, ResolvedTrackAmpParams, AMP_MODEL_PROFILES (+40 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "studioLayoutStore.ts"
Cohesion: 0.12
Nodes (18): DRAWER_TABS, DrawerTabDefinition, RightDrawerProps, DEFAULT_MOBILE_SHEET_HEIGHT_DVH, DEFAULT_STUDIO_LAYOUT, DOCK_HEIGHT_MAX, DOCK_HEIGHT_MIN, DOCK_HEIGHT_VIEWPORT_RATIO (+10 more)

### Community 91 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.09
Nodes (20): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+12 more)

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
Cohesion: 0.20
Nodes (18): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, PrAbPreviewController (+10 more)

### Community 101 - "EngineWorker"
Cohesion: 0.29
Nodes (3): EngineWorker, input_gain_db_to_linear(), run()

### Community 102 - "bandFolderStore.ts"
Cohesion: 0.28
Nodes (14): MAX_PX_PER_BEAT, MIN_PX_PER_BEAT, useBandFolders(), addBandFolder(), emitChange(), getBandFoldersSnapshot(), listeners, loadBandFolders() (+6 more)

### Community 103 - "Analysis"
Cohesion: 0.15
Nodes (11): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Ideal Final Result (IFR), Key Decisions & Staging for Next Steps (+3 more)

### Community 104 - "MicRecorderPort"
Cohesion: 0.20
Nodes (3): The Problem, MicRecorderInstance, MicRecorderPort

### Community 105 - "AutoPitchTrackStatus"
Cohesion: 0.16
Nodes (7): AutoPitchClient, AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchWorkerResponse, AutoPitchTrackStatus, TrackAutoPitchParams

### Community 106 - "splitWindowSegments"
Cohesion: 0.12
Nodes (21): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+13 more)

### Community 107 - "micRecorder.ts"
Cohesion: 0.07
Nodes (42): Verification Plan, classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), finalizeRecordedPcm(), handleWorkletMessage(), releaseHardwareSync() (+34 more)

### Community 108 - "useAuthSync"
Cohesion: 0.20
Nodes (12): AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES (+4 more)

### Community 109 - "TransportBar"
Cohesion: 0.15
Nodes (3): TransportBar(), commitBpm(), transportSyncLabel()

### Community 110 - "projectReducer.ts"
Cohesion: 0.10
Nodes (53): collectScheduledEvents(), deleteAutomationPointInLane(), clampClipFadeSec(), cloneClipForPaste(), cloneStepPattern(), computeAudioClipTimingDeltaMs(), computeClipTrimBounds(), computeMagneticTrimTick() (+45 more)

### Community 111 - "git.ts"
Cohesion: 0.14
Nodes (37): computeSongDiff(), isValidPrVerdict(), mergeSongProjects(), parseSongProjectSnapshot(), toDiffTrackEntry(), validateBranchName(), validateCommitMessage(), makeProject() (+29 more)

### Community 112 - "WaveformCanvas.tsx"
Cohesion: 0.27
Nodes (11): clamp01(), computeChannelPeak(), computePcmColumnMetrics(), computeVisibleWaveformSlice(), PcmColumnMetrics, VisibleWaveformSlice, VisibleWaveformSliceParams, audioBufferPeakCache (+3 more)

### Community 113 - "vite"
Cohesion: 0.29
Nodes (6): vite@^8.4.3, vite-plugin-pwa@^2.0.0, @vitejs/plugin-react@^6.3.1, vite, vite-plugin-pwa, @vitejs/plugin-react

### Community 114 - "createStemSplitterClient"
Cohesion: 0.27
Nodes (7): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), StemSplitCancelledError, handleRunSplitter(), stripFileExtension()

### Community 115 - "@capacitor/cli"
Cohesion: 0.50
Nodes (3): config, @capacitor/cli@^9.2.1, @capacitor/cli

### Community 116 - "RealtimeSharedState"
Cohesion: 0.30
Nodes (6): build_input_stream_with_fallback(), build_output_stream_with_fallback(), build_typed_input_stream(), build_typed_output_stream(), RealtimeSharedState, select_buffer_size()

### Community 117 - "createBuiltinSynthCache"
Cohesion: 0.20
Nodes (12): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), computePeaksFromSamples() (+4 more)

### Community 118 - "aiMastering.ts"
Cohesion: 0.22
Nodes (16): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), createSoftTapeSaturationCurve(), finiteOr(), isMasteringPreset(), isRecord() (+8 more)

### Community 119 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, db:migrate:local, db:migrate:remote, deploy, dev, dev:worker, ios:sync (+5 more)

### Community 121 - "react-router-dom"
Cohesion: 0.18
Nodes (11): dependencies, @capacitor/core@^9.2.1, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, @capacitor/core (+3 more)

### Community 122 - "MonoRingBuffer"
Cohesion: 0.18
Nodes (8): MonoRingBuffer, NativeChannelMode, autoMono, ch1, ch2, ch3, ch34, ch4

### Community 123 - "ChannelMode"
Cohesion: 0.15
Nodes (9): ChannelMode, AutoMono, Ch1, Ch2, Ch3, Ch34, Ch4, compute_estimated_round_trip_ms() (+1 more)

### Community 125 - "tauri.conf.json"
Cohesion: 0.14
Nodes (13): app, windows, withGlobalTauri, build, frontendDist, bundle, active, icon (+5 more)

### Community 126 - "ai_songstarter.test.ts"
Cohesion: 0.14
Nodes (11): SONGSTARTER_FOUR_BARS_TICKS, SongstarterBassStyle, SongstarterDensity, SongstarterDrumStyle, SongstarterLeadStyle, SongstarterNoteSpec, AiRouteModule, ALL_BASS_STYLES (+3 more)

### Community 130 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 131 - "SpscRingBuffer"
Cohesion: 0.20
Nodes (4): ActiveStreamMeta, spsc_ring_buffer_pull_interleaved_centers_mono_and_zero_pads(), spsc_ring_buffer_push_pop_and_max_lag_drop(), SpscRingBuffer

### Community 132 - "TimelineGrid.tsx"
Cohesion: 0.05
Nodes (58): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, Goals vs. Non-Goals, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, lucide-react, react, BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS (+50 more)

### Community 133 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 136 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 137 - "BandReposSection.tsx"
Cohesion: 0.40
Nodes (4): listBandRepos(), BandReposSection(), BandReposSectionProps, BandRepoSummary

## Knowledge Gaps
- **33 isolated node(s):** `studiofork-desktop`, `AutoMono`, `Ch1`, `Ch2`, `Ch3` (+28 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 976 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **24 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `TransportPort` connect `TransportPort` to `fx.ts`, `studio.ts`, `webAudioEngine.ts`, `Analysis`, `MicRecorderPort`, `splitWindowSegments`, `Technical Plan (Architecture)`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `studiofork-desktop`, `AutoMono`, `Ch1` to the rest of the system?**
  _33 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1110523532522475 - nodes in this community are weakly interconnected._
- **Why does `react` connect `TimelineGrid.tsx` to `fxGraphBuilder.ts`, `Package Dependencies & Scripts`, `FxAmpCabSection.tsx`, `songGit.ts`, `cloudClient.ts`, `StudioPage.tsx`, `LatencyCalibrationModal.tsx`, `domain/collab.ts`, `studio.ts`, `AiToolsPanel.tsx`, `automation.ts`, `ProjectsPage.tsx`, `StorageManagerModal.tsx`, `useAuthSync`, `FxAutoPitchSection.tsx`, `App.tsx`, `HomePage.tsx`, `AuthSyncProvider.tsx`, `ExportShareModal.tsx`, `projectStore.ts`, `studioLayoutStore.ts`, `useHomePreviewPlayer.ts`, `bandFolderStore.ts`, `useAuthSync`, `WaveformCanvas.tsx`, `react-router-dom`, `BandReposSection.tsx`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `sanitizeProject()` (e.g. with `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）` and `Verification Plan`) actually correct?**
  _`sanitizeProject()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `createAssetStore` be split into smaller, more focused modules?**
  _Cohesion score 0.08826945412311266 - nodes in this community are weakly interconnected._