# Graph Report - studiofork-pwa  (2026-12-29)

## Corpus Check
- 225 files · ~273,385 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 4, .plist 2, .pbxproj 1)

## Summary
- 2898 nodes · 8061 edges · 137 communities (116 shown, 21 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 281 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5a1b454f`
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
- fxAssetStore.ts
- TypeScript Node Configuration
- Oxlint Linter Configuration
- SVG Favicon Brand Icon
- Apple Touch PWA Icon
- PWA 192px App Icon
- PWA 512px App Icon
- PWA Maskable 512px Icon
- Root TypeScript Project References
- Graphify Agent Instructions
- LatencyCalibrationModal.tsx
- webAudioEngine.ts
- cloudClient.ts
- webAudioEngine.ts
- cloudClient.ts
- aiSongstarterCore.ts
- automation.ts
- usePrAbPreview.ts
- .application
- audioObjectStorage.ts
- m8_monitor_import.test.ts
- StudioPage.tsx
- createMockTransportClock
- audio.test.ts
- StudioForkRecorderProcessor
- NativeAudioInputPlugin
- createAutoPitchQueueController
- webMidiAdapter.ts
- worker/collab.ts
- studio.ts
- audioCalibrationStore.ts
- aiSongstarter.ts
- cloudClient.ts
- Tick
- audio_input_channels.test.ts
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- projectArchiveIO.ts
- compilerOptions
- BottomDock.tsx
- CapacitorView
- m2.test.ts
- MeterAnalyserLike
- index.ts
- react
- bands.ts
- TimelineGrid
- ProjectsPage
- fxExtended.ts
- stemSplitterWorker.ts
- reset-user-password.mjs
- TransportPort
- AutoPitchTrackStatus
- projectReducer.ts
- StorageManagerModal.tsx
- Alternatives Considered
- react
- useStudioSession
- createMemoryStorage
- registerPwa.ts
- createMemoryStorage
- fxPresets.ts
- routes/auth.ts
- HomePage.tsx
- createAutoPitchClient
- ExportShareModal.tsx
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- projectReducer.ts
- createMemoryStorage
- WaveformCanvas.tsx
- abort
- NativeChannelMode
- fx-dynamics-processor.js
- projectStore.ts
- synthPrimitives.ts
- intArrayFromString
- wavCodec.ts
- createMemoryStorage
- callRuntimeCallbacks
- autoPitchDsp.ts
- assertAlive
- getEnvStrings
- InputChannelMode
- constructor
- dbToLinear
- with
- GitWorkflowTab
- ExternalAssetStoragePort
- bandFolderStore.ts
- createMidiRecordingSession
- MicRecorderPort
- Analysis
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- micRecorder.ts
- m7_editing_export.test.ts
- TransportBar
- midiExport.ts
- git.ts
- fxCustomAsset.ts
- exportCodec.ts
- ai_songstarter.test.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- InstrumentPanel.tsx
- createStemSplitterClient
- AiToolsPanel.tsx
- scripts
- Alternatives Considered
- react-router-dom
- MonoRingBuffer
- createAutoPitchLruCache
- AutoPitchLruCache
- BandReposSection.tsx
- 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング
- Package.swift
- README.md
- createBuiltinSynthCache
- vite
- PianoRollPanel
- m3_export.test.ts
- createPolyVoicePool
- makeMemoryStorage
- WebMidiAdapter

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 95 edges
2. `Project` - 61 edges
3. `jsonResponse()` - 61 edges
4. `handleApiRequest()` - 54 edges
5. `react` - 49 edges
6. `sanitizeProject()` - 48 edges
7. `Tick` - 44 edges
8. `useProjects()` - 42 edges
9. `projectReducer()` - 42 edges
10. `buildTrackFxChain()` - 41 edges

## Surprising Connections (you probably didn't know these)
- `1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/audio/webAudioEngine.ts
- `2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_daw_dsp_midi.md → src/audio/webAudioEngine.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (137 total, 21 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.10
Nodes (56): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), decodeAndCacheCustomIr(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getCachedCustomIrBuffer(), getContextIrCache() (+48 more)

### Community 1 - "createAssetStore"
Cohesion: 0.10
Nodes (24): DEFAULT_GC_GRACE_MS, ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreError, AssetStoreErrorCode, CachedRecBufferEntry, classifyIdbError(), createAssetStore() (+16 more)

### Community 2 - "aiMixDoctorCore.ts"
Cohesion: 0.11
Nodes (26): analyzeMixLocally(), buildMixDoctorRequest(), clamp(), clampString(), finiteOrUndefined(), isLowEndTrack(), MIX_DOCTOR_MAX_FINDINGS, MIX_DOCTOR_MAX_STRENGTHS (+18 more)

### Community 3 - "fx.ts"
Cohesion: 0.05
Nodes (58): Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, FxAmpCabSectionProps, formatAutoPitchStatus(), FxAutoPitchSection(), FxAutoPitchSectionProps, FxDynamicsEqSectionProps, FxModulationSectionProps, FxSpaceSectionProps (+50 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.10
Nodes (24): config, devDependencies, @capacitor/cli@^9.2.1, @capacitor/ios@^9.2.1, @cloudflare/workers-types@^5.20261217.1, oxlint@^1.97.0, @types/node@^26.6.12, @types/react@^19.3.3 (+16 more)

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

### Community 10 - "fxAssetStore.ts"
Cohesion: 0.20
Nodes (15): handleIrFileChange(), handleNamFileChange(), sanitizeCustomAssetName(), createFxAssetId(), deleteFxAsset(), FX_ASSET_DB_NAME, FX_ASSET_DB_VERSION, FX_ASSETS_STORE_NAME (+7 more)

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

### Community 20 - "LatencyCalibrationModal.tsx"
Cohesion: 0.10
Nodes (36): formatMicErrorNotice(), MicRecorderError, configureIosAudioSession(), CapacitorGlobalLike, clampUnit(), decodeBase64ToBytes(), getCapacitorGlobal(), getNativeAudioInputPlugin() (+28 more)

### Community 21 - "webAudioEngine.ts"
Cohesion: 0.05
Nodes (50): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. 480 PPQ Volume / Pan オートメーション設計, BuildTrackFxChainOptions, ensureFxDynamicsWorklet(), FxChainHandle, createConfiguredAnalyser(), createStereoMeterTap(), disconnectMeterTap() (+42 more)

### Community 22 - "cloudClient.ts"
Cohesion: 0.07
Nodes (33): CHANGE_TAG_LABEL, GitSubTab, GitWorkflowTabProps, BandRepoBranchRef, deepCloneJson(), deepEqual(), DEFAULT_BRANCH_NAME, MAX_BRANCH_NAME_LENGTH (+25 more)

### Community 23 - "webAudioEngine.ts"
Cohesion: 0.12
Nodes (50): disposeFxChain(), createZeroLatencySoftClipCurve(), buildTrackChain(), applyClipFadeEnvelope(), createWebAudioEngine(), applyAutomationOps(), applyTrackBusParams(), cancelActiveSources() (+42 more)

### Community 24 - "cloudClient.ts"
Cohesion: 0.08
Nodes (38): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage (+30 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.08
Nodes (48): BASS_STYLES, buildBassNotesFromStyle(), buildDrumGridForGenre(), buildDrumGridFromStyle(), buildLeadNotesFromStyle(), buildScalePool(), CHORD_QUALITY_INTERVALS, ChordDegree (+40 more)

### Community 26 - "automation.ts"
Cohesion: 0.12
Nodes (22): handlePointPointerMove(), handleSvgClick(), clientYToValue(), handleAddAtPlayhead(), BLACK_PITCH_CLASSES, LENGTH_PRESETS, CATEGORIES, CategoryFilter (+14 more)

### Community 27 - "usePrAbPreview.ts"
Cohesion: 0.19
Nodes (20): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, PrAbPreviewController (+12 more)

### Community 28 - ".application"
Cohesion: 0.11
Nodes (3): AppDelegate, SceneDelegate, UIKit

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.05
Nodes (62): CloudStorageShardUsage, ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState (+54 more)

### Community 30 - "m8_monitor_import.test.ts"
Cohesion: 0.12
Nodes (22): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, BuildImportedAudioClipParams, decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob(), isPcm16RiffWaveBytes() (+14 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.13
Nodes (23): shouldPollCollabProject(), CLIP_FADE_PRESET_SECS, isEditableElement(), StudioPage(), StudioWorkspace(), clampDockHeightPx(), clampDrawerWidthPx(), clampMobileSheetHeightDvh() (+15 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "audio.test.ts"
Cohesion: 0.12
Nodes (17): Verification Plan, CachedBufferEntry, renderRecipe(), computePeaksFromSamples(), DEFAULT_PEAK_BINS, MAX_PEAK_BINS, handleCreatePattern(), BUILTIN_AUDIO_RECIPES (+9 more)

### Community 35 - "NativeAudioInputPlugin"
Cohesion: 0.12
Nodes (3): NativeAudioInputPlugin, .isAnyMonitorActiveLocked, .shouldOutputMonitorLocked

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.19
Nodes (13): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+5 more)

### Community 38 - "worker/collab.ts"
Cohesion: 0.13
Nodes (26): clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, detectVersionConflict(), INVITE_TTL_MS, isValidInviteToken(), MAX_COMMENT_BODY_CHARS (+18 more)

### Community 39 - "studio.ts"
Cohesion: 0.08
Nodes (48): WebMidiAdapterCallbacks, AutomationOverlayProps, TrackHeaderRow, TrackHeaderRowProps, TrackKindIcon(), TRACK_COLOR_PALETTE, UseAudioFileImporterParams, UseAudioInputMonitorParams (+40 more)

### Community 40 - "audioCalibrationStore.ts"
Cohesion: 0.20
Nodes (19): clampManualLatencyOffsetMs(), commitDraft(), AudioCalibrationPatch, computeTapCalibrationOffsetMs(), createDefaultCalibration(), DEFAULT_INPUT_CHANNEL_MODE, DEFAULT_LOW_LATENCY_MONITOR_MODE, DEFAULT_METRONOME_VOLUME (+11 more)

### Community 41 - "aiSongstarter.ts"
Cohesion: 0.10
Nodes (24): AUDIO_FILE_INPUT_ACCEPT, requestSongstarter(), SongstarterResult, NewTrackModalContent(), handleAiSubmit(), runSongstarter(), NewTrackModalProps, NewTrackModalTab (+16 more)

### Community 42 - "cloudClient.ts"
Cohesion: 0.14
Nodes (28): CloudUser, deleteCloudProject(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount(), putCloudProject() (+20 more)

### Community 43 - "Tick"
Cohesion: 0.12
Nodes (14): AudioScheduledEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment, DragState (+6 more)

### Community 44 - "audio_input_channels.test.ts"
Cohesion: 0.13
Nodes (20): acquireAudioInputStream(), acquireDefault(), AcquiredAudioInputStream, buildAudioCaptureConstraints(), ChannelModeGains, clampMixerChannels(), computeMonoMixedPeak(), createMonoInputMixer() (+12 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.12
Nodes (17): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する (+9 more)

### Community 47 - "projectArchiveIO.ts"
Cohesion: 0.11
Nodes (29): BandFolderGroup, GroupedBandProjects, ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord() (+21 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "BottomDock.tsx"
Cohesion: 0.08
Nodes (19): AiToolsPanel, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback(), DockTabDefinition, FxAutoPitchPanel (+11 more)

### Community 50 - "CapacitorView"
Cohesion: 0.13
Nodes (9): AVFoundation, Capacitor, Foundation, CapacitorApp, .body, CapacitorView, StudioForkBridgeViewController, os.lock (+1 more)

### Community 51 - "m2.test.ts"
Cohesion: 0.09
Nodes (20): AUTOMATION_LOOP_RAMP_SEC, AUTOPITCH_CLARITY_THRESHOLD, midiToHz(), computeCompressorMakeupDb(), computeCompressorMakeupGain(), ActiveRecordedNote, clampMidiPitch(), compareMidiNotes() (+12 more)

### Community 54 - "index.ts"
Cohesion: 0.17
Nodes (32): verifyCsrf(), handleAcceptBandInvite(), handleCreateBandInvite(), handleDeleteBand(), handleGetBandInvitePreview(), handleListBands(), handleRemoveBandMember(), toBandRole() (+24 more)

### Community 55 - "react"
Cohesion: 0.15
Nodes (11): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+3 more)

### Community 56 - "bands.ts"
Cohesion: 0.18
Nodes (18): BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInvitePreview, BandMember, BandRole, BandSummary, BandValidationResult, isValidBandInviteToken() (+10 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.13
Nodes (28): AutomationOverlay(), buildPolylinePoints(), valueToY(), TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback() (+20 more)

### Community 58 - "ProjectsPage"
Cohesion: 0.11
Nodes (14): ModalFrame(), NewTrackModal(), formatUpdatedAt(), ProjectsPage(), closeOpenChoiceModal(), handleChoiceExportArchive(), handleForkAndOpen(), handleImportArchiveFile() (+6 more)

### Community 59 - "fxExtended.ts"
Cohesion: 0.10
Nodes (52): clampOrDefault(), finiteOrDefault(), isRecord(), mergeTrackFxPatch(), round1(), sanitizeTrackAmpParams(), sanitizeTrackAutoPitchParams(), sanitizeTrackCompressorParams() (+44 more)

### Community 60 - "stemSplitterWorker.ts"
Cohesion: 0.08
Nodes (31): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress (+23 more)

### Community 61 - "reset-user-password.mjs"
Cohesion: 0.33
Nodes (5): args, bytesToHex(), hashPassword(), textEncoder, username

### Community 63 - "AutoPitchTrackStatus"
Cohesion: 0.09
Nodes (9): AutoPitchClient, AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchQueueController, AutoPitchWorkerPort, AutoPitchWorkerResponse, AutoPitchTrackStatus (+1 more)

### Community 64 - "projectReducer.ts"
Cohesion: 0.17
Nodes (16): moveClipToTick(), ProjectAction, ProjectsState, updateProject(), updateTrack(), isSupportedTimeSignature(), canRedoProject(), canUndoProject() (+8 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.11
Nodes (28): CloudStorageUsage, fetchCloudStorageUsage(), runCloudStorageGc(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), formatUpdatedAt() (+20 more)

### Community 66 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 67 - "react"
Cohesion: 0.16
Nodes (17): lucide-react, react, react-router-dom, fetchBandInvitePreview(), fetchInvitePreview(), AuthModal(), AuthModalContent(), handleSubmit() (+9 more)

### Community 68 - "useStudioSession"
Cohesion: 0.07
Nodes (25): createProjectComment(), createProjectInvite(), deleteProjectComment(), fetchProjectCollab(), removeProjectCollaborator(), CollabForkTab(), handleCreateInvite(), handleDeleteComment() (+17 more)

### Community 70 - "registerPwa.ts"
Cohesion: 0.15
Nodes (18): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), applyPwaUpdate(), BeforeInstallPromptEvent, createInitialSnapshot(), detectIosSafari() (+10 more)

### Community 72 - "fxPresets.ts"
Cohesion: 0.08
Nodes (44): formatNamStatus(), PendingFxAssetDelete, ACCENT_CLASS, FxCardAccent, FxModuleCard(), FxModuleCardProps, ParamControl(), ParamControlProps (+36 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.13
Nodes (38): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+30 more)

### Community 74 - "HomePage.tsx"
Cohesion: 0.12
Nodes (20): createBand(), createBandInvite(), deleteBand(), removeBandMember(), updateBand(), buildBandInviteUrl(), MAX_BAND_DESCRIPTION_LENGTH, MAX_BAND_NAME_LENGTH (+12 more)

### Community 75 - "createAutoPitchClient"
Cohesion: 0.23
Nodes (6): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer()

### Community 76 - "ExportShareModal.tsx"
Cohesion: 0.12
Nodes (17): MidiFileFormat, MixdownPhase, ExportFormat, ExportScope, ExportShareModal(), ExportShareModalContent(), handleSubmit(), ExportShareModalProps (+9 more)

### Community 77 - "AssetStorePort"
Cohesion: 0.14
Nodes (3): RenderProjectMixdownOptions, CreateWebAudioEngineOptions, AssetStorePort

### Community 78 - "_strftime"
Cohesion: 0.14
Nodes (19): addDays(), arraySum(), ___assert_fail(), ccall(), convertReturnValue(), onDone(), cwrap(), getCFunc() (+11 more)

### Community 79 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), assert(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), emscripten_realloc_buffer() (+9 more)

### Community 80 - "ExceptionInfo"
Cohesion: 0.17
Nodes (4): ___cxa_begin_catch(), ___cxa_find_matching_catch(), ___cxa_throw(), ExceptionInfo()

### Community 81 - "projectReducer.ts"
Cohesion: 0.09
Nodes (40): sanitizeBandId(), collectBandFolders(), getCanonicalSeedFingerprints(), groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH, MAX_PROJECT_TITLE_LENGTH, projectContentFingerprint() (+32 more)

### Community 83 - "WaveformCanvas.tsx"
Cohesion: 0.27
Nodes (11): clamp01(), computeChannelPeak(), computePcmColumnMetrics(), computeVisibleWaveformSlice(), PcmColumnMetrics, VisibleWaveformSlice, VisibleWaveformSliceParams, audioBufferPeakCache (+3 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "NativeChannelMode"
Cohesion: 0.29
Nodes (7): NativeChannelMode, autoMono, ch1, ch2, ch3, ch34, ch4

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "projectStore.ts"
Cohesion: 0.15
Nodes (23): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Key Decisions & Staging for Next Steps, 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, Non-Functional Requirements, sanitizeTrackAutomation(), cloneClip(), cloneNotes(), clonePattern() (+15 more)

### Community 88 - "synthPrimitives.ts"
Cohesion: 0.22
Nodes (12): ActiveVoiceEntry, ClipFadeEnvelopeOptions, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleHatCymbal(), scheduleKick(), schedulePerc() (+4 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "wavCodec.ts"
Cohesion: 0.09
Nodes (16): createWavHeader(), DEFAULT_SILENCE_MIN_KEEP_SEC, DEFAULT_SILENCE_PAD_SEC, DEFAULT_SILENCE_THRESHOLD_DB, LatencyCompensationResult, MAX_LATENCY_COMPENSATION_SEC, MAX_RECORDING_BYTES, MAX_TOTAL_LATENCY_COMPENSATION_SEC (+8 more)

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 93 - "autoPitchDsp.ts"
Cohesion: 0.09
Nodes (27): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, analyzeMonophonicPitch() (+19 more)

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

### Community 100 - "GitWorkflowTab"
Cohesion: 0.11
Nodes (13): closeSongPr(), createSongCommit(), createSongPrReview(), deleteSongBranch(), fetchRepoOverview(), formatShortTime(), GitWorkflowTab(), handleClosePr() (+5 more)

### Community 102 - "bandFolderStore.ts"
Cohesion: 0.37
Nodes (13): useBandFolders(), addBandFolder(), BAND_FOLDERS_STORE_KEY, emitChange(), getBandFoldersSnapshot(), listeners, loadBandFolders(), normalizeFolderList() (+5 more)

### Community 103 - "createMidiRecordingSession"
Cohesion: 0.20
Nodes (10): Detailed Implementation Plan, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, Target Files to Create/Modify, Verification Plan, formatPan(), sanitizeAutomationLane(), createMidiRecordingSession(), canAcceptMoreNotes() (+2 more)

### Community 104 - "MicRecorderPort"
Cohesion: 0.14
Nodes (7): Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, Target Files to Create/Modify, The Problem, MicRecorderInstance, MicRecorderPort

### Community 105 - "Analysis"
Cohesion: 0.14
Nodes (10): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Ideal Final Result (IFR), Overview (+2 more)

### Community 106 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.18
Nodes (11): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる, Goals, Non-Goals, Open Questions (+3 more)

### Community 107 - "micRecorder.ts"
Cohesion: 0.14
Nodes (23): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), finalizeRecordedPcm(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers() (+15 more)

### Community 108 - "m7_editing_export.test.ts"
Cohesion: 0.11
Nodes (42): buildImportedAudioClipMeta(), collectScheduledEvents(), computeLatencyCompensation(), SequencerPanel(), ClipDragSession, ClipVisual, formatDragBarBeat(), TimelineGridProps (+34 more)

### Community 109 - "TransportBar"
Cohesion: 0.15
Nodes (3): TransportBar(), commitBpm(), transportSyncLabel()

### Community 110 - "midiExport.ts"
Cohesion: 0.11
Nodes (31): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Goals vs. Non-Goals, appendEncodedEvents(), buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), collectTargetTrackEvents() (+23 more)

### Community 111 - "git.ts"
Cohesion: 0.12
Nodes (43): handleCreatePr(), computeSongDiff(), isValidPrVerdict(), mergeSongProjects(), parseSongProjectSnapshot(), toDiffTrackEntry(), validateBranchName(), validateCommitMessage() (+35 more)

### Community 112 - "fxCustomAsset.ts"
Cohesion: 0.24
Nodes (10): formatMiB(), MAX_CUSTOM_ASSET_NAME_LENGTH, MAX_IR_DURATION_SEC, MAX_IR_FILE_BYTES, MAX_NAM_FILE_BYTES, validateCustomIrFile(), ValidateCustomIrResult, validateNamModelJson() (+2 more)

### Community 113 - "exportCodec.ts"
Cohesion: 0.17
Nodes (17): @breezystack/lamejs@^1.2.7, @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav() (+9 more)

### Community 114 - "ai_songstarter.test.ts"
Cohesion: 0.17
Nodes (9): SongstarterBassStyle, SongstarterDensity, SongstarterDrumStyle, SongstarterLeadStyle, AiRouteModule, ALL_BASS_STYLES, ALL_DENSITIES, ALL_DRUM_STYLES (+1 more)

### Community 115 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.22
Nodes (9): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR), Key Decisions & Staging for Next Steps, Overview (+1 more)

### Community 116 - "InstrumentPanel.tsx"
Cohesion: 0.20
Nodes (5): buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS

### Community 117 - "createStemSplitterClient"
Cohesion: 0.27
Nodes (7): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), StemSplitCancelledError, handleRunSplitter(), stripFileExtension()

### Community 118 - "AiToolsPanel.tsx"
Cohesion: 0.10
Nodes (29): requestAiMixDoctor(), SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleAnalyzeMastering(), handleRunMixDoctor(), CATEGORY_LABELS (+21 more)

### Community 119 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, db:migrate:local, db:migrate:remote, deploy, dev, dev:worker, ios:sync (+5 more)

### Community 120 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 121 - "react-router-dom"
Cohesion: 0.20
Nodes (10): dependencies, @capacitor/core@^9.2.1, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, @capacitor/core (+2 more)

### Community 125 - "BandReposSection.tsx"
Cohesion: 0.40
Nodes (4): listBandRepos(), BandReposSection(), BandReposSectionProps, BandRepoSummary

### Community 126 - "5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング"
Cohesion: 0.25
Nodes (8): 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 1. 全体アーキテクチャと M1 からの拡張境界, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ）, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, Technical Plan (Architecture), ActiveAudioSource

### Community 130 - "createBuiltinSynthCache"
Cohesion: 0.36
Nodes (6): createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache()

### Community 131 - "vite"
Cohesion: 0.29
Nodes (6): vite@^8.4.3, vite-plugin-pwa@^2.0.0, @vitejs/plugin-react@^6.3.1, vite, vite-plugin-pwa, @vitejs/plugin-react

### Community 132 - "PianoRollPanel"
Cohesion: 0.28
Nodes (6): inferInitialBaseOctave(), PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip(), handleShiftPitch()

### Community 133 - "m3_export.test.ts"
Cohesion: 0.32
Nodes (5): parseChannelEvents(), ParsedTrackEvent, parseMtrkChunks(), readAscii(), readVlq()

## Knowledge Gaps
- **26 isolated node(s):** `Foundation`, `AVFoundation`, `os.lock`, `autoMono`, `ch1` (+21 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 898 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **21 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `fxGraphBuilder.ts`, `Package Dependencies & Scripts`, `LatencyCalibrationModal.tsx`, `cloudClient.ts`, `automation.ts`, `usePrAbPreview.ts`, `StudioPage.tsx`, `studio.ts`, `aiSongstarter.ts`, `cloudClient.ts`, `BottomDock.tsx`, `react`, `ProjectsPage`, `StorageManagerModal.tsx`, `useStudioSession`, `registerPwa.ts`, `fxPresets.ts`, `HomePage.tsx`, `ExportShareModal.tsx`, `WaveformCanvas.tsx`, `bandFolderStore.ts`, `m7_editing_export.test.ts`, `InstrumentPanel.tsx`, `AiToolsPanel.tsx`, `react-router-dom`, `BandReposSection.tsx`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Foundation`, `AVFoundation`, `os.lock` to the rest of the system?**
  _26 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09887005649717515 - nodes in this community are weakly interconnected._
- **Why does `StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画` connect `StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画` to `Alternatives Considered`, `MicRecorderPort`, `Analysis`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Should `createAssetStore` be split into smaller, more focused modules?**
  _Cohesion score 0.0953058321479374 - nodes in this community are weakly interconnected._
- **Why does `createWebAudioEngine()` connect `webAudioEngine.ts` to `fxGraphBuilder.ts`, `fxAssetStore.ts`, `LatencyCalibrationModal.tsx`, `webAudioEngine.ts`, `createMockTransportClock`, `studio.ts`, `audio_input_channels.test.ts`, `createAutoPitchClient`, `synthPrimitives.ts`, `m7_editing_export.test.ts`, `midiExport.ts`, `AiToolsPanel.tsx`, `createPolyVoicePool`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._