# Graph Report - studiofork-pwa  (2026-12-26)

## Corpus Check
- 193 files · ~225,939 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2424 nodes · 6909 edges · 117 communities (101 shown, 16 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 265 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5509628a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- Project
- webAudioEngine.ts
- studio.ts
- Package Dependencies & Scripts
- worklet.js
- smoke.mjs
- Milestone 0 Base UI & PWA Design Spec
- TypeScript App Configuration
- TypeScript Test Configuration
- Analysis
- TypeScript Node Configuration
- Oxlint Linter Configuration
- SVG Favicon Brand Icon
- Apple Touch PWA Icon
- PWA 192px App Icon
- PWA 512px App Icon
- PWA Maskable 512px Icon
- Root TypeScript Project References
- Graphify Agent Instructions
- index.ts
- FxAutoPitchSection.tsx
- HomePage.tsx
- projects.ts
- domain/collab.ts
- aiSongstarterCore.ts
- fxAssetStore.ts
- automation.ts
- m2.test.ts
- audioObjectStorage.ts
- Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）
- StudioPage.tsx
- createMockTransportClock
- Tick
- StudioForkRecorderProcessor
- BandInvitePage.tsx
- createAutoPitchQueueController
- webMidiAdapter.ts
- audioCalibrationStore.ts
- m7_home_folders.test.ts
- projectReducer.ts
- createAutoPitchClient
- cloudClient.ts
- react-router-dom
- ProjectsPage
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- AutoPitchLruCache
- compilerOptions
- audioFileImport.ts
- NewTrackModal.tsx
- projectStore.ts
- AutomationOverlay.tsx
- synthPrimitives.ts
- TimelineGrid.tsx
- projectArchiveIO.ts
- projectStore.ts
- TimelineGrid
- studio.ts
- createMemoryStorage
- stemSplitterWorker.ts
- AiToolsPanel.tsx
- TransportPort
- autoPitchWorker.ts
- StudioSessionProvider.tsx
- StorageManagerModal.tsx
- exportCodec.ts
- registerPwa.ts
- CollabForkTab.tsx
- Project
- createMemoryStorage
- midiExport.ts
- App.tsx
- routes/auth.ts
- assetStore.ts
- aiMastering.ts
- ExportShareModal.tsx
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- bandFolderStore.ts
- Analysis
- midi.ts
- abort
- cloudStoragePrefsStore.ts
- fx-dynamics-processor.js
- BottomDock.tsx
- scripts
- intArrayFromString
- fxExtended.ts
- createMicRecorder
- callRuntimeCallbacks
- createMemoryStorage
- assertAlive
- getEnvStrings
- useProjects
- constructor
- dbToLinear
- AutoPitchTrackStatus
- TransportBar.tsx
- ExternalAssetStoragePort
- autoPitchWorker.ts
- assets.ts
- aiSongstarter.ts
- MicRecorderPort
- createAutoPitchLruCache
- Alternatives Considered
- monoInputMixer.ts
- InvitePage.tsx
- wavCodec.ts
- m3_export.test.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- createStemSplitterClient
- createMemoryStorage
- createMemoryStorage
- makeMemoryStorage

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 88 edges
2. `Project` - 60 edges
3. `jsonResponse()` - 46 edges
4. `react` - 46 edges
5. `Tick` - 44 edges
6. `sanitizeProject()` - 43 edges
7. `buildTrackFxChain()` - 41 edges
8. `handleApiRequest()` - 41 edges
9. `useProjects()` - 40 edges
10. `projectReducer()` - 40 edges

## Surprising Connections (you probably didn't know these)
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/audio/webAudioEngine.ts
- `2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_daw_dsp_midi.md → src/audio/webAudioEngine.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (117 total, 16 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.11
Nodes (51): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+43 more)

### Community 1 - "Project"
Cohesion: 0.13
Nodes (16): AssetStoreError, classifyIdbError(), createAssetStore(), buildProtectedSet(), deleteRecordingInternal(), evictIfOverBudget(), getDatabase(), listRecordingMetaInternal() (+8 more)

### Community 2 - "webAudioEngine.ts"
Cohesion: 0.06
Nodes (88): BuildTrackFxChainOptions, decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), FxChainHandle, getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), createZeroLatencySoftClipCurve() (+80 more)

### Community 3 - "studio.ts"
Cohesion: 0.08
Nodes (58): AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, clamp(), clampOrDefault(), COMP_ATTACK_MS, COMP_ATTACK_SEC (+50 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.11
Nodes (25): devDependencies, @cloudflare/workers-types@^5.20261217.1, oxlint@^1.97.0, @types/node@^26.6.12, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@~7.0.2, vite@^8.4.3 (+17 more)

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

### Community 10 - "Analysis"
Cohesion: 0.13
Nodes (11): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+3 more)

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

### Community 20 - "index.ts"
Cohesion: 0.14
Nodes (38): isValidBandInviteToken(), validateBandDescription(), validateBandName(), handleCreateSubmit(), verifyCsrf(), BandAuthedUser, BandMemberRow, BandRow (+30 more)

### Community 21 - "FxAutoPitchSection.tsx"
Cohesion: 0.16
Nodes (18): formatAutoPitchStatus(), FxAutoPitchSection(), ACCENT_CLASS, FxCardAccent, FxModuleCard(), FxModuleCardProps, ParamControl(), ParamControlProps (+10 more)

### Community 22 - "HomePage.tsx"
Cohesion: 0.09
Nodes (25): createBand(), createBandInvite(), deleteBand(), removeBandMember(), updateBand(), BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated (+17 more)

### Community 23 - "projects.ts"
Cohesion: 0.29
Nodes (11): detectVersionConflict(), extractReferencedRecAssetIdsFromPayloadJson(), PROJECT_ID_PATTERN, handleDeleteProject(), handleGetPublicProject(), handleListProjects(), handlePutProject(), parseProjectPayload() (+3 more)

### Community 24 - "domain/collab.ts"
Cohesion: 0.16
Nodes (21): handleCreateInvite(), buildInviteUrl(), clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, INVITE_TTL_MS, isValidInviteToken() (+13 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.15
Nodes (23): buildDrumGridForGenre(), ChordDegree, chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), extractBpmFromPrompt(), formatChordName() (+15 more)

### Community 26 - "fxAssetStore.ts"
Cohesion: 0.12
Nodes (24): handleIrFileChange(), handleNamFileChange(), formatMiB(), MAX_CUSTOM_ASSET_NAME_LENGTH, MAX_IR_DURATION_SEC, MAX_IR_FILE_BYTES, MAX_NAM_FILE_BYTES, sanitizeCustomAssetName() (+16 more)

### Community 27 - "automation.ts"
Cohesion: 0.16
Nodes (20): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Key Decisions & Staging for Next Steps, AUTOMATION_LOOP_RAMP_SEC, AutomationWindowSegment, deleteAutomationPointInLane(), isRecord(), sanitizeAutomationLane(), sanitizeAutomationPoints() (+12 more)

### Community 28 - "m2.test.ts"
Cohesion: 0.07
Nodes (39): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. 480 PPQ Volume / Pan オートメーション設計, Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, Verification Plan, getOrComputeAutoPitchBuffer(), splitWindowSegments(), TrackBus, analyzeMonophonicPitch() (+31 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.07
Nodes (48): CloudStorageShardUsage, CLOUD_GC_GRACE_MS, computeUserStorageLimitBytes(), D1_SHARD_BACKENDS, D1_SHARD_SET, D1ShardBackend, isD1ShardBackend(), MAX_SINGLE_DB_BYTES (+40 more)

### Community 30 - "Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）"
Cohesion: 0.28
Nodes (9): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Target Files to Create/Modify, AudioEngineStatus, StudioTransportSnapshot, TransportPhase (+1 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.07
Nodes (35): DRAWER_TABS, DrawerTabDefinition, RightDrawer(), RightDrawerProps, shouldPollCollabProject(), CLIP_FADE_PRESET_SECS, ExportShareModal, isEditableElement() (+27 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "Tick"
Cohesion: 0.08
Nodes (23): BuildImportedAudioClipParams, AudioScheduledEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment (+15 more)

### Community 35 - "BandInvitePage.tsx"
Cohesion: 0.21
Nodes (13): acceptBandInvite(), CloudApiError, fetchAssetMeta(), fetchBandInvitePreview(), fetchPublicFeed(), fetchPublicProject(), parseErrorMessage(), parseErrorResponse() (+5 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.08
Nodes (21): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+13 more)

### Community 38 - "audioCalibrationStore.ts"
Cohesion: 0.12
Nodes (26): clampManualLatencyOffsetMs(), MAX_MANUAL_LATENCY_OFFSET_MS, MIN_MANUAL_LATENCY_OFFSET_MS, AudioDeviceOption, INPUT_CHANNEL_OPTIONS, LATENCY_PRESETS, commitDraft(), LatencyCalibrationModalProps (+18 more)

### Community 39 - "m7_home_folders.test.ts"
Cohesion: 0.23
Nodes (17): sanitizeBandId(), collectBandFolders(), getCanonicalSeedFingerprints(), groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH, MAX_PROJECT_TITLE_LENGTH, projectContentFingerprint() (+9 more)

### Community 40 - "projectReducer.ts"
Cohesion: 0.11
Nodes (35): Verification Plan, collectScheduledEvents(), commitBpm(), clampClipFadeSec(), cloneClipForPaste(), cloneStepPattern(), getAudioClipSourceDurationSec(), getAudioClipWaveformRange() (+27 more)

### Community 41 - "createAutoPitchClient"
Cohesion: 0.23
Nodes (6): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer()

### Community 42 - "cloudClient.ts"
Cohesion: 0.14
Nodes (31): CloudAssetMeta, CloudExternalProviderInfo, CloudProjectStorageUsage, CloudStorageGcResult, CloudUser, deleteCloudProject(), fetchMe(), listBands() (+23 more)

### Community 43 - "react-router-dom"
Cohesion: 0.22
Nodes (9): dependencies, @breezystack/lamejs@^1.2.7, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, @happysoftware/nam-web (+1 more)

### Community 44 - "ProjectsPage"
Cohesion: 0.10
Nodes (16): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, downloadRecordingAsset() (+8 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.12
Nodes (17): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する (+9 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "audioFileImport.ts"
Cohesion: 0.16
Nodes (19): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, decodeAudioFileForImport(), DecodedAudioImportResult, isRiffWaveBytes(), isSupportedAudioFileMeta(), mixChannelsToMonoFloat32() (+11 more)

### Community 50 - "NewTrackModal.tsx"
Cohesion: 0.14
Nodes (14): AUDIO_FILE_INPUT_ACCEPT, requestSongstarter(), SongstarterResult, NewTrackModal(), NewTrackModalContent(), handleAiSubmit(), runSongstarter(), NewTrackModalProps (+6 more)

### Community 51 - "projectStore.ts"
Cohesion: 0.25
Nodes (12): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, backupCorruptRaw(), classifyStorageError(), createLocalProjectStore(), getStorage(), recoverCorrupt(), isRecord(), isValidOptionalBpm() (+4 more)

### Community 52 - "AutomationOverlay.tsx"
Cohesion: 0.15
Nodes (19): AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), DragState, valueToY(), AutomationMobileEditor() (+11 more)

### Community 53 - "synthPrimitives.ts"
Cohesion: 0.09
Nodes (25): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), renderRecipe() (+17 more)

### Community 54 - "TimelineGrid.tsx"
Cohesion: 0.19
Nodes (13): lucide-react, react, ClipDragSession, ClipVisual, TimelineGridProps, TrackHeaderRow, TrackHeaderRowProps, TrackKindIcon() (+5 more)

### Community 55 - "projectArchiveIO.ts"
Cohesion: 0.12
Nodes (24): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive() (+16 more)

### Community 56 - "projectStore.ts"
Cohesion: 0.11
Nodes (27): handleCreatePattern(), forkProject(), AMP_MODEL_PROFILES, VALID_AMP_MODELS, VALID_CABINET_MODELS, VALID_REVERB_MODES, initialProjectsState, BUILTIN_AUDIO_RECIPES (+19 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.15
Nodes (23): TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback(), finishClipDrag(), finishRulerScrub(), getTickFromClientX() (+15 more)

### Community 58 - "studio.ts"
Cohesion: 0.15
Nodes (29): AutomationOverlayProps, ProjectAction, ProjectsState, UndoHistoryMap, UseAudioFileImporterParams, ProjectsContext, ProjectsContextValue, StorageNotice (+21 more)

### Community 60 - "stemSplitterWorker.ts"
Cohesion: 0.08
Nodes (31): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress (+23 more)

### Community 61 - "AiToolsPanel.tsx"
Cohesion: 0.13
Nodes (12): StemSplitCancelledError, SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleRunSplitter(), formatSignedDb(), ProjectAudioClipOption (+4 more)

### Community 63 - "autoPitchWorker.ts"
Cohesion: 0.14
Nodes (7): AutoPitchClient, AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchWorkerPort, AutoPitchWorkerResponse, TrackAutoPitchParams

### Community 64 - "StudioSessionProvider.tsx"
Cohesion: 0.10
Nodes (24): formatMicErrorNotice(), MicRecorderError, buildAudioCaptureConstraints(), WebAudioEngineInstance, countProjectMidiNotes(), formatMidiPitch(), formatFlushErrorNotice(), useAudioFileImporter() (+16 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.13
Nodes (18): apiJson(), cloudForkPublicProject(), CloudStorageUsage, createProjectInvite(), fetchCloudStorageUsage(), runCloudStorageGc(), togglePublicProjectLike(), clampRatioPct() (+10 more)

### Community 66 - "exportCodec.ts"
Cohesion: 0.21
Nodes (15): @breezystack/lamejs, copyToOwnedUint8Array(), createAbortError(), createStereoWavHeader(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav(), encodeStereoWav16() (+7 more)

### Community 67 - "registerPwa.ts"
Cohesion: 0.21
Nodes (12): handleInstallClick(), BeforeInstallPromptEvent, createInitialSnapshot(), detectIosSafari(), detectStandalone(), emit(), initPwa(), listeners (+4 more)

### Community 68 - "CollabForkTab.tsx"
Cohesion: 0.17
Nodes (10): react-router-dom, createProjectComment(), deleteProjectComment(), fetchProjectCollab(), CollabForkTab(), handleDeleteComment(), handleRemoveCollaborator(), handleSubmitComment() (+2 more)

### Community 69 - "Project"
Cohesion: 0.17
Nodes (15): RenderProjectMixdownOptions, handleSubmit(), BandFolderGroup, GroupedBandProjects, AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES (+7 more)

### Community 71 - "midiExport.ts"
Cohesion: 0.24
Nodes (16): buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), encodeEventsToTrackData(), encoder, encodeVlq(), exportProjectToMidi(), ExportProjectToMidiOptions (+8 more)

### Community 72 - "App.tsx"
Cohesion: 0.15
Nodes (11): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+3 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.14
Nodes (35): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+27 more)

### Community 74 - "assetStore.ts"
Cohesion: 0.17
Nodes (13): collectReferencedAssetIds(), DEFAULT_GC_GRACE_MS, selectOrphanRecAssets(), ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreErrorCode, CachedRecBufferEntry, isValidStoredRecord() (+5 more)

### Community 75 - "aiMastering.ts"
Cohesion: 0.23
Nodes (15): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MASTERING_PRESETS (+7 more)

### Community 76 - "ExportShareModal.tsx"
Cohesion: 0.11
Nodes (19): buildExportFilename(), Mp3BitrateKbps, sanitizeFilenameSegment(), WavBitDepth, MixdownPhase, ExportFormat, ExportScope, ExportShareModal() (+11 more)

### Community 78 - "_strftime"
Cohesion: 0.14
Nodes (19): addDays(), arraySum(), ___assert_fail(), ccall(), convertReturnValue(), onDone(), cwrap(), getCFunc() (+11 more)

### Community 79 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), assert(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), emscripten_realloc_buffer() (+9 more)

### Community 80 - "ExceptionInfo"
Cohesion: 0.17
Nodes (4): ___cxa_begin_catch(), ___cxa_find_matching_catch(), ___cxa_throw(), ExceptionInfo()

### Community 81 - "bandFolderStore.ts"
Cohesion: 0.37
Nodes (13): useBandFolders(), addBandFolder(), BAND_FOLDERS_STORE_KEY, emitChange(), getBandFoldersSnapshot(), listeners, loadBandFolders(), normalizeFolderList() (+5 more)

### Community 82 - "Analysis"
Cohesion: 0.12
Nodes (16): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR), Key Decisions & Staging for Next Steps (+8 more)

### Community 83 - "midi.ts"
Cohesion: 0.11
Nodes (24): 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip() (+16 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "cloudStoragePrefsStore.ts"
Cohesion: 0.24
Nodes (13): CLOUD_STORAGE_PREFS_KEY, CloudStoragePrefs, DEFAULT_CLOUD_STORAGE_PREFS, emitChange(), getCloudStoragePrefsSnapshot(), listeners, loadCloudStoragePrefs(), normalizePrefs() (+5 more)

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "BottomDock.tsx"
Cohesion: 0.08
Nodes (22): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, AiToolsPanel, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback() (+14 more)

### Community 88 - "scripts"
Cohesion: 0.17
Nodes (12): scripts, build, db:migrate:local, db:migrate:remote, deploy, dev, dev:worker, lint (+4 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "fxExtended.ts"
Cohesion: 0.06
Nodes (66): formatNamStatus(), FxAmpCabSectionProps, PendingFxAssetDelete, FxAutoPitchSectionProps, FxDynamicsEqSectionProps, FxModulationSectionProps, FxSpaceSectionProps, ALL_OFF_PATCH (+58 more)

### Community 91 - "createMicRecorder"
Cohesion: 0.29
Nodes (8): createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), stopMediaStream(), float32ToInt16()

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 94 - "assertAlive"
Cohesion: 0.33
Nodes (6): assertAlive(), dispose(), expectedSampleRate(), freeScratch(), prewarm(), reset()

### Community 95 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 96 - "useProjects"
Cohesion: 0.16
Nodes (15): AppShell(), AuthModal, syncStatusLabel(), AuthModal(), AuthModalContent(), AuthMode, LatencyCalibrationModal(), ModalFrame() (+7 more)

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 100 - "TransportBar.tsx"
Cohesion: 0.12
Nodes (7): TransportBar(), transportSyncLabel(), formatTimecode(), MAX_BPM, MIN_BPM, SUPPORTED_TIME_SIGNATURES, SyncStatus

### Community 102 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 103 - "assets.ts"
Cohesion: 0.18
Nodes (16): ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState, canAccessAsset() (+8 more)

### Community 104 - "aiSongstarter.ts"
Cohesion: 0.23
Nodes (11): handleRunSongstarter(), buildTracksFromBlueprint(), createProjectFromBlueprint(), toMidiNotes(), SONGSTARTER_FOUR_BARS_TICKS, SongstarterGenre, SongstarterMood, SongstarterNoteSpec (+3 more)

### Community 105 - "MicRecorderPort"
Cohesion: 0.22
Nodes (3): The Problem, MicRecorderInstance, MicRecorderPort

### Community 107 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 108 - "monoInputMixer.ts"
Cohesion: 0.21
Nodes (7): ChannelModeGains, createMonoInputMixer(), getChannelModeGains(), LowLatencyAudioTrackConstraints, MonoInputMixerHandle, AudioCalibrationData, InputChannelMode

### Community 109 - "InvitePage.tsx"
Cohesion: 0.36
Nodes (6): acceptProjectInvite(), fetchInvitePreview(), ProjectInvitePreview, formatExpiry(), InvitePage(), handleAccept()

### Community 110 - "wavCodec.ts"
Cohesion: 0.10
Nodes (29): buildImportedAudioClipMeta(), encodeMonoFloat32ToWavBlob(), classifyMicError(), CreateMicRecorderOptions, MicRecorderErrorCode, DEFAULT_PEAK_BINS, encodeStemToWav(), computeLatencyCompensation() (+21 more)

### Community 111 - "m3_export.test.ts"
Cohesion: 0.32
Nodes (5): parseChannelEvents(), ParsedTrackEvent, parseMtrkChunks(), readAscii(), readVlq()

### Community 112 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.08
Nodes (24): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+16 more)

### Community 113 - "createStemSplitterClient"
Cohesion: 0.57
Nodes (4): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker()

## Knowledge Gaps
- **14 isolated node(s):** `Unified Transport & Silent Arm+Rec Contract`, `3-Route AppShell & Responsive Navigation`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `React + TypeScript + Vite Template` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 729 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `TimelineGrid.tsx` to `fxGraphBuilder.ts`, `Package Dependencies & Scripts`, `FxAutoPitchSection.tsx`, `HomePage.tsx`, `StudioPage.tsx`, `BandInvitePage.tsx`, `audioCalibrationStore.ts`, `cloudClient.ts`, `react-router-dom`, `ProjectsPage`, `NewTrackModal.tsx`, `AutomationOverlay.tsx`, `studio.ts`, `AiToolsPanel.tsx`, `StudioSessionProvider.tsx`, `StorageManagerModal.tsx`, `CollabForkTab.tsx`, `App.tsx`, `ExportShareModal.tsx`, `bandFolderStore.ts`, `midi.ts`, `BottomDock.tsx`, `fxExtended.ts`, `useProjects`, `TransportBar.tsx`, `InvitePage.tsx`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Unified Transport & Silent Arm+Rec Contract`, `3-Route AppShell & Responsive Navigation`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10774410774410774 - nodes in this community are weakly interconnected._
- **Why does `AudioEnginePort` connect `Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）` to `webAudioEngine.ts`, `Analysis`, `automation.ts`, `m2.test.ts`, `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）`, `studio.ts`, `StudioSessionProvider.tsx`, `Analysis`, `MicRecorderPort`, `StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Should `Project` be split into smaller, more focused modules?**
  _Cohesion score 0.1349206349206349 - nodes in this community are weakly interconnected._
- **Why does `Project` connect `Project` to `webAudioEngine.ts`, `Analysis`, `automation.ts`, `m2.test.ts`, `StudioPage.tsx`, `Tick`, `m7_home_folders.test.ts`, `projectReducer.ts`, `cloudClient.ts`, `ProjectsPage`, `projectArchiveIO.ts`, `projectStore.ts`, `studio.ts`, `StudioSessionProvider.tsx`, `StorageManagerModal.tsx`, `midiExport.ts`, `assetStore.ts`, `ExportShareModal.tsx`, `AssetStorePort`, `BottomDock.tsx`, `aiSongstarter.ts`, `m3_export.test.ts`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._