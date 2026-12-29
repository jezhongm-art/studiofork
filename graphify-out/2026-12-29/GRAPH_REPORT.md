# Graph Report - studiofork-pwa  (2026-12-29)

## Corpus Check
- 225 files · ~275,748 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 4, .plist 2, .pbxproj 1)

## Summary
- 2922 nodes · 8124 edges · 119 communities (104 shown, 15 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 287 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `02fc513f`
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
- seedProjects.ts
- CollabForkTab.tsx
- .application
- audioObjectStorage.ts
- audioFileImport.ts
- StudioPage.tsx
- createMockTransportClock
- LatencyCalibrationModal.tsx
- StudioForkRecorderProcessor
- NativeAudioInputPlugin
- createAutoPitchQueueController
- createMidiRecordingSession
- worker/collab.ts
- studio.ts
- m8_monitor_import.test.ts
- AiToolsPanel.tsx
- cloudClient.ts
- Tick
- audio_input_channels.test.ts
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- projectArchiveIO.ts
- compilerOptions
- BottomDock.tsx
- CapacitorView
- namRuntime.ts
- fork.ts
- index.ts
- AutomationOverlay
- projects.ts
- TimelineGrid
- ProjectsPage
- fxExtended.ts
- stemSplitterWorker.ts
- reset-user-password.mjs
- TransportPort
- m2.test.ts
- projectReducer.ts
- StorageManagerModal.tsx
- Alternatives Considered
- useAuthSync
- useStudioSession
- Analysis
- registerPwa.ts
- createMemoryStorage
- Technical Plan (Architecture)
- routes/auth.ts
- HomePage.tsx
- @capacitor/cli
- ExportShareModal.tsx
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- m7_home_folders.test.ts
- createMemoryStorage
- synthPrimitives.ts
- abort
- NativeChannelMode
- fx-dynamics-processor.js
- projectStore.ts
- createMemoryStorage
- intArrayFromString
- createMemoryStorage
- callRuntimeCallbacks
- autoPitchWorker.ts
- assertAlive
- getEnvStrings
- InputChannelMode
- constructor
- dbToLinear
- with
- bandFolderStore.ts
- automation.ts
- MicRecorderPort
- Key Decisions & Staging for Next Steps
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- micRecorder.ts
- timebase.ts
- TransportBar
- clampBpm
- git.ts
- aiMastering.ts
- scripts
- react-router-dom
- MonoRingBuffer
- Package.swift
- README.md
- vite
- PianoRollPanel

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 96 edges
2. `Project` - 62 edges
3. `jsonResponse()` - 61 edges
4. `handleApiRequest()` - 54 edges
5. `react` - 49 edges
6. `sanitizeProject()` - 48 edges
7. `Tick` - 44 edges
8. `buildTrackFxChain()` - 42 edges
9. `useProjects()` - 42 edges
10. `projectReducer()` - 42 edges

## Surprising Connections (you probably didn't know these)
- `1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/audio/webAudioEngine.ts
- `2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_daw_dsp_midi.md → src/audio/webAudioEngine.ts
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (119 total, 15 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.08
Nodes (66): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+58 more)

### Community 1 - "createAssetStore"
Cohesion: 0.13
Nodes (17): AssetStoreError, classifyIdbError(), createAssetStore(), buildProtectedSet(), deleteRecordingInternal(), evictIfOverBudget(), getDatabase(), listRecordingMetaInternal() (+9 more)

### Community 2 - "aiMixDoctorCore.ts"
Cohesion: 0.11
Nodes (26): analyzeMixLocally(), buildMixDoctorRequest(), clamp(), clampString(), finiteOrUndefined(), isLowEndTrack(), MIX_DOCTOR_MAX_FINDINGS, MIX_DOCTOR_MAX_STRENGTHS (+18 more)

### Community 3 - "fx.ts"
Cohesion: 0.05
Nodes (75): Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, TrackBus, formatAutoPitchStatus(), FxAutoPitchSection(), FxDynamicsEqSectionProps, FxModulationSectionProps, FxSpaceSectionProps, ALL_OFF_PATCH (+67 more)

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
Nodes (34): formatNamStatus(), handleIrFileChange(), handleNamFileChange(), FxAmpCabSectionProps, PendingFxAssetDelete, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS, CABINET_MODEL_OPTIONS (+26 more)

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
Cohesion: 0.12
Nodes (20): abortNativeRecording(), CapacitorGlobalLike, clampUnit(), decodeBase64ToBytes(), getCapacitorGlobal(), getNativeAudioInputPlugin(), getNativeInputLevels(), listNativeAudioInputs() (+12 more)

### Community 21 - "audio.test.ts"
Cohesion: 0.14
Nodes (14): createConfiguredAnalyser(), createStereoMeterTap(), disconnectMeterTap(), METER_CLIP_THRESHOLD, MeterAnalyserLike, MeterAudioContextLike, MeterNodeLike, readAnalyserPeak() (+6 more)

### Community 22 - "songGit.ts"
Cohesion: 0.04
Nodes (69): PrAbPreviewController, PrAbSide, usePrAbPreview(), UsePrAbPreviewOptions, closeSongPr(), createSongBranch(), createSongCommit(), createSongPrReview() (+61 more)

### Community 23 - "webAudioEngine.ts"
Cohesion: 0.06
Nodes (86): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音, 4. 480 PPQ Volume / Pan オートメーション設計, decodeAndCacheCustomIr(), disposeFxChain() (+78 more)

### Community 24 - "audio_input_channels.test.ts"
Cohesion: 0.09
Nodes (15): CABINET_SPECS, createChannelSplitter(), createGain(), createMinimalProject(), createMockFxParam(), createMockNode(), createNoopAssetStore(), FakeAudioContextInstance (+7 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.06
Nodes (59): BASS_STYLES, buildBassNotesFromStyle(), buildDrumGridForGenre(), buildDrumGridFromStyle(), buildLeadNotesFromStyle(), buildScalePool(), CHORD_QUALITY_INTERVALS, ChordDegree (+51 more)

### Community 26 - "seedProjects.ts"
Cohesion: 0.08
Nodes (40): AutomationOverlayProps, DragState, BLACK_PITCH_CLASSES, LENGTH_PRESETS, CATEGORIES, CategoryFilter, handleAddLoop(), TrackHeaderRowProps (+32 more)

### Community 27 - "CollabForkTab.tsx"
Cohesion: 0.16
Nodes (11): createProjectComment(), createProjectInvite(), deleteProjectComment(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator(), handleSubmitComment() (+3 more)

### Community 28 - ".application"
Cohesion: 0.11
Nodes (3): AppDelegate, SceneDelegate, UIKit

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.04
Nodes (66): DEFAULT_SILENCE_PAD_SEC, CloudStorageShardUsage, ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision (+58 more)

### Community 30 - "audioFileImport.ts"
Cohesion: 0.09
Nodes (30): AUDIO_FILE_INPUT_ACCEPT, AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, BuildImportedAudioClipParams, decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob() (+22 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.11
Nodes (30): fetchProjectCollab(), TrackDetailSheet(), shouldPollCollabProject(), CLIP_FADE_PRESET_SECS, ExportShareModal, isEditableElement(), LatencyCalibrationModal, StudioPage() (+22 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "LatencyCalibrationModal.tsx"
Cohesion: 0.18
Nodes (14): isIosNativeAudioAvailable(), clampManualLatencyOffsetMs(), MAX_MANUAL_LATENCY_OFFSET_MS, MIN_MANUAL_LATENCY_OFFSET_MS, AudioDeviceOption, getRequiredChannelsForMode(), INPUT_CHANNEL_OPTIONS, InputTestInfo (+6 more)

### Community 35 - "NativeAudioInputPlugin"
Cohesion: 0.13
Nodes (3): NativeAudioInputPlugin, .isAnyMonitorActiveLocked, .shouldOutputMonitorLocked

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.08
Nodes (12): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), createAutoPitchLruCache(), evict() (+4 more)

### Community 37 - "createMidiRecordingSession"
Cohesion: 0.08
Nodes (20): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+12 more)

### Community 38 - "worker/collab.ts"
Cohesion: 0.16
Nodes (17): clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, detectVersionConflict(), INVITE_TTL_MS, MAX_COMMENT_BODY_CHARS, ProjectCollaborator (+9 more)

### Community 39 - "studio.ts"
Cohesion: 0.11
Nodes (35): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, WebAudioEngineInstance, formatFlushErrorNotice(), useAudioFileImporter(), UseAudioFileImporterParams, UseAudioInputMonitorParams, LiveMidiTarget (+27 more)

### Community 40 - "m8_monitor_import.test.ts"
Cohesion: 0.11
Nodes (31): formatMicErrorNotice(), MicRecorderError, configureIosAudioSession(), stopNativeMonitor(), initialProjectsState, SEED_DEMO_IDS, stopStreamTracks(), useAudioInputMonitor() (+23 more)

### Community 41 - "AiToolsPanel.tsx"
Cohesion: 0.06
Nodes (41): lucide-react, requestAiMixDoctor(), requestSongstarter(), SongstarterResult, SongstarterSource, ModalFrameProps, NewTrackModal(), NewTrackModalContent() (+33 more)

### Community 42 - "cloudClient.ts"
Cohesion: 0.07
Nodes (63): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage (+55 more)

### Community 43 - "Tick"
Cohesion: 0.08
Nodes (25): RawMidiEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment, AutomationWindowSegment (+17 more)

### Community 44 - "audio_input_channels.test.ts"
Cohesion: 0.20
Nodes (15): acquireAudioInputStream(), acquireDefault(), AcquiredAudioInputStream, buildAudioCaptureConstraints(), ChannelModeGains, clampMixerChannels(), computeMonoMixedPeak(), createMonoInputMixer() (+7 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.13
Nodes (15): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Goals (+7 more)

### Community 46 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.09
Nodes (3): 4. Web MIDI・ピアノロール・MIDI 録音とライブ FX ルーティング, The Problem, AudioEnginePort

### Community 47 - "projectArchiveIO.ts"
Cohesion: 0.08
Nodes (37): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, RenderProjectMixdownOptions, ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord() (+29 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "BottomDock.tsx"
Cohesion: 0.09
Nodes (16): AiToolsPanel, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback(), DockTabDefinition, FxAutoPitchPanel (+8 more)

### Community 50 - "CapacitorView"
Cohesion: 0.17
Nodes (6): Capacitor, CapacitorApp, .body, CapacitorView, StudioForkBridgeViewController, SwiftUI

### Community 51 - "namRuntime.ts"
Cohesion: 0.16
Nodes (9): BuildTrackFxChainOptions, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, NamNodeHandle, namWorkletContexts (+1 more)

### Community 52 - "fork.ts"
Cohesion: 0.27
Nodes (11): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, sanitizeBandId(), cloneAutomation(), cloneAutomationLane(), cloneClip(), cloneNotes(), clonePattern(), cloneTrack() (+3 more)

### Community 54 - "index.ts"
Cohesion: 0.13
Nodes (45): isValidBandInviteToken(), validateBandDescription(), validateBandName(), isValidInviteToken(), handleCreateSubmit(), verifyCsrf(), BandAuthedUser, BandMemberRow (+37 more)

### Community 55 - "AutomationOverlay"
Cohesion: 0.27
Nodes (9): AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), valueToY(), clampAutomationTick(), pxToTicks() (+1 more)

### Community 56 - "projects.ts"
Cohesion: 0.33
Nodes (8): extractReferencedRecAssetIdsFromPayloadJson(), PROJECT_ID_PATTERN, handleDeleteProject(), handlePutProject(), parseProjectPayload(), ProjectRow, deleteProjectAudioAssets(), syncProjectAudioAssets()

### Community 57 - "TimelineGrid"
Cohesion: 0.15
Nodes (27): TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback(), finishClipDrag(), finishRulerScrub(), getPlayheadSnapGrid() (+19 more)

### Community 58 - "ProjectsPage"
Cohesion: 0.08
Nodes (24): react, react-router-dom, computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer() (+16 more)

### Community 59 - "fxExtended.ts"
Cohesion: 0.10
Nodes (51): clampOrDefault(), finiteOrDefault(), isRecord(), mergeTrackFxPatch(), round1(), sanitizeTrackAmpParams(), sanitizeTrackAutoPitchParams(), sanitizeTrackCompressorParams() (+43 more)

### Community 60 - "stemSplitterWorker.ts"
Cohesion: 0.07
Nodes (36): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), PendingJob, SplitAudioResult, SplitStemOutput, StemSplitCancelledError (+28 more)

### Community 61 - "reset-user-password.mjs"
Cohesion: 0.33
Nodes (5): args, bytesToHex(), hashPassword(), textEncoder, username

### Community 63 - "m2.test.ts"
Cohesion: 0.04
Nodes (44): Detailed Implementation Plan, Target Files to Create/Modify, Verification Plan, AutoPitchClient, AutoPitchClientOptions, getOrComputeAutoPitchBuffer(), FxAutoPitchSectionProps, AUTOMATION_LOOP_RAMP_SEC (+36 more)

### Community 64 - "projectReducer.ts"
Cohesion: 0.14
Nodes (25): deleteAutomationPointInLane(), upsertAutomationPointInLane(), sanitizeProjectTitle(), normalizeClipFades(), formatDuplicateTrackName(), countProjectMidiNotes(), deleteMidiNoteInClip(), upsertMidiNoteInClip() (+17 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.11
Nodes (28): CloudStorageUsage, fetchCloudStorageUsage(), runCloudStorageGc(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), formatUpdatedAt() (+20 more)

### Community 66 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 67 - "useAuthSync"
Cohesion: 0.17
Nodes (15): AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES (+7 more)

### Community 68 - "useStudioSession"
Cohesion: 0.10
Nodes (11): LoopsTab(), DRAWER_TABS, DrawerTabDefinition, GitWorkflowTab, RightDrawer(), RightDrawerProps, DEFAULT_MOBILE_SHEET_HEIGHT_DVH, DRAWER_WIDTH_MAX (+3 more)

### Community 69 - "Analysis"
Cohesion: 0.29
Nodes (7): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Analysis, Ideal Final Result (IFR), decodeAudioData()

### Community 70 - "registerPwa.ts"
Cohesion: 0.08
Nodes (30): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+22 more)

### Community 72 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 73 - "routes/auth.ts"
Cohesion: 0.13
Nodes (38): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+30 more)

### Community 74 - "HomePage.tsx"
Cohesion: 0.09
Nodes (28): createBand(), createBandInvite(), deleteBand(), removeBandMember(), updateBand(), ModalFrame(), BAND_ID_PATTERN, BAND_INVITE_TTL_MS (+20 more)

### Community 75 - "@capacitor/cli"
Cohesion: 0.50
Nodes (3): config, @capacitor/cli@^9.2.1, @capacitor/cli

### Community 76 - "ExportShareModal.tsx"
Cohesion: 0.06
Nodes (54): @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav(), encodeStereoWav16() (+46 more)

### Community 78 - "_strftime"
Cohesion: 0.14
Nodes (19): addDays(), arraySum(), ___assert_fail(), ccall(), convertReturnValue(), onDone(), cwrap(), getCFunc() (+11 more)

### Community 79 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), assert(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), emscripten_realloc_buffer() (+9 more)

### Community 80 - "ExceptionInfo"
Cohesion: 0.17
Nodes (4): ___cxa_begin_catch(), ___cxa_find_matching_catch(), ___cxa_throw(), ExceptionInfo()

### Community 81 - "m7_home_folders.test.ts"
Cohesion: 0.18
Nodes (12): BandFolderGroup, collectBandFolders(), getCanonicalSeedFingerprints(), GroupedBandProjects, groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH, projectContentFingerprint() (+4 more)

### Community 83 - "synthPrimitives.ts"
Cohesion: 0.09
Nodes (27): ActiveVoiceEntry, ClipFadeEnvelopeOptions, createPolyVoicePool(), evictOldestIfNeeded(), getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleHatCymbal() (+19 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "NativeChannelMode"
Cohesion: 0.18
Nodes (10): AVFoundation, Foundation, NativeChannelMode, autoMono, ch1, ch2, ch3, ch34 (+2 more)

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "projectStore.ts"
Cohesion: 0.12
Nodes (25): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, handleCreatePattern(), cloneMidiNotes(), createDefaultStepPattern(), createSeedProjects(), DEFAULT_SEED_MIDI_NOTES, makeSteps(), sanitizeGitRepoId() (+17 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 93 - "autoPitchWorker.ts"
Cohesion: 0.10
Nodes (10): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerProcessMessage, WorkerScope (+2 more)

### Community 94 - "assertAlive"
Cohesion: 0.33
Nodes (6): assertAlive(), dispose(), expectedSampleRate(), freeScratch(), prewarm(), reset()

### Community 95 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 96 - "InputChannelMode"
Cohesion: 0.14
Nodes (6): MonoInputMixerHandle, NativeAudioInputPluginBridge, StartNativeMonitorOptions, StartNativeRecordingOptions, AudioCalibrationData, InputChannelMode

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 99 - "with"
Cohesion: 0.07
Nodes (26): runs-on, steps, timeout-minutes, GITHUB_TOKEN, runner, jobs, build-ios, name (+18 more)

### Community 102 - "bandFolderStore.ts"
Cohesion: 0.41
Nodes (13): sanitizeFolderName(), useBandFolders(), addBandFolder(), emitChange(), getBandFoldersSnapshot(), listeners, loadBandFolders(), normalizeFolderList() (+5 more)

### Community 103 - "automation.ts"
Cohesion: 0.17
Nodes (18): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, AutomationMobileEditor(), formatValue(), handleAddAtPlayhead(), handleAdjustValue(), MixerPanel(), getTrackInaudibleReason() (+10 more)

### Community 104 - "MicRecorderPort"
Cohesion: 0.20
Nodes (3): 1. 全体アーキテクチャと M1 からの拡張境界, MicRecorderInstance, MicRecorderPort

### Community 105 - "Key Decisions & Staging for Next Steps"
Cohesion: 0.22
Nodes (5): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画

### Community 106 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.10
Nodes (21): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+13 more)

### Community 107 - "micRecorder.ts"
Cohesion: 0.08
Nodes (42): Verification Plan, buildImportedAudioClipMeta(), classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), finalizeRecordedPcm(), handleWorkletMessage() (+34 more)

### Community 108 - "timebase.ts"
Cohesion: 0.16
Nodes (19): computeProjectEndTick(), ClipDragSession, ClipVisual, formatDragBarBeat(), TimelineGridProps, WaveformCanvas, computeMagneticDragTick(), SiblingClipRange (+11 more)

### Community 109 - "TransportBar"
Cohesion: 0.11
Nodes (8): TransportBar(), commitBpm(), transportSyncLabel(), MASTERING_PRESETS, MAX_PROJECT_TITLE_LENGTH, SUPPORTED_TIME_SIGNATURES, MAX_PX_PER_BEAT, MIN_PX_PER_BEAT

### Community 110 - "clampBpm"
Cohesion: 0.38
Nodes (13): collectScheduledEvents(), clampClipFadeSec(), cloneClipForPaste(), cloneStepPattern(), getAudioClipSourceDurationSec(), getAudioClipWaveformRange(), getSafeSourceOffsetSec(), MagneticSnapKind (+5 more)

### Community 111 - "git.ts"
Cohesion: 0.17
Nodes (34): computeSongDiff(), isValidPrVerdict(), mergeSongProjects(), parseSongProjectSnapshot(), toDiffTrackEntry(), validateBranchName(), validateCommitMessage(), validatePrDescription() (+26 more)

### Community 118 - "aiMastering.ts"
Cohesion: 0.24
Nodes (14): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MasteringPresetProfile (+6 more)

### Community 119 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, db:migrate:local, db:migrate:remote, deploy, dev, dev:worker, ios:sync (+5 more)

### Community 121 - "react-router-dom"
Cohesion: 0.18
Nodes (11): dependencies, @breezystack/lamejs@^1.2.7, @capacitor/core@^9.2.1, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8 (+3 more)

### Community 131 - "vite"
Cohesion: 0.29
Nodes (6): vite@^8.4.3, vite-plugin-pwa@^2.0.0, @vitejs/plugin-react@^6.3.1, vite, vite-plugin-pwa, @vitejs/plugin-react

### Community 132 - "PianoRollPanel"
Cohesion: 0.11
Nodes (17): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Analysis, Ideal Final Result (IFR), 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ）, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング (+9 more)

## Knowledge Gaps
- **26 isolated node(s):** `Foundation`, `AVFoundation`, `os.lock`, `autoMono`, `ch1` (+21 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 905 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createWebAudioEngine()` connect `webAudioEngine.ts` to `fxGraphBuilder.ts`, `fx.ts`, `FxAmpCabSection.tsx`, `audio.test.ts`, `audio_input_channels.test.ts`, `createMockTransportClock`, `createAutoPitchQueueController`, `studio.ts`, `m8_monitor_import.test.ts`, `audio_input_channels.test.ts`, `namRuntime.ts`, `ExportShareModal.tsx`, `synthPrimitives.ts`, `micRecorder.ts`, `clampBpm`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Foundation`, `AVFoundation`, `os.lock` to the rest of the system?**
  _26 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08441318030359127 - nodes in this community are weakly interconnected._
- **Why does `react` connect `ProjectsPage` to `fxGraphBuilder.ts`, `Package Dependencies & Scripts`, `FxAmpCabSection.tsx`, `songGit.ts`, `seedProjects.ts`, `CollabForkTab.tsx`, `StudioPage.tsx`, `LatencyCalibrationModal.tsx`, `studio.ts`, `m8_monitor_import.test.ts`, `AiToolsPanel.tsx`, `cloudClient.ts`, `BottomDock.tsx`, `StorageManagerModal.tsx`, `useAuthSync`, `useStudioSession`, `registerPwa.ts`, `HomePage.tsx`, `ExportShareModal.tsx`, `synthPrimitives.ts`, `bandFolderStore.ts`, `automation.ts`, `timebase.ts`, `TransportBar`, `react-router-dom`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Should `createAssetStore` be split into smaller, more focused modules?**
  _Cohesion score 0.12807881773399016 - nodes in this community are weakly interconnected._
- **Why does `createAssetStore()` connect `createAssetStore` to `studio.ts`, `projectArchiveIO.ts`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._