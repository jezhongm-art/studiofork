# Graph Report - studiofork-pwa  (2026-12-26)

## Corpus Check
- 193 files · ~225,880 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2423 nodes · 6907 edges · 109 communities (97 shown, 12 thin omitted)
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
- index.ts
- fxPresets.ts
- HomePage.tsx
- projects.ts
- domain/collab.ts
- aiSongstarterCore.ts
- fxAssetStore.ts
- createId
- m2.test.ts
- audioObjectStorage.ts
- builtinSynthCache.ts
- StudioPage.tsx
- createMockTransportClock
- Tick
- StudioForkRecorderProcessor
- cloudClient.ts
- createAutoPitchQueueController
- webMidiAdapter.ts
- m9_wave2_ux.test.ts
- projectReducer.ts
- clampBpm
- createAutoPitchClient
- cloudClient.ts
- timebase.ts
- ProjectsPage
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- AutoPitchLruCache
- compilerOptions
- audioFileImport.ts
- NewTrackModal.tsx
- projectStore.ts
- AutomationOverlay.tsx
- createWebAudioEngine
- TimelineGrid.tsx
- projectArchiveIO.ts
- seedProjects.ts
- TimelineGrid
- studio.ts
- LatencyCalibrationModal.tsx
- stemSplitterWorker.ts
- AiToolsPanel.tsx
- TransportPort
- autoPitchWorker.ts
- StudioSessionProvider.tsx
- StorageManagerModal.tsx
- exportCodec.ts
- createMidiRecordingSession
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
- Alternatives Considered
- Analysis
- midi.ts
- abort
- splitWindowSegments
- fx-dynamics-processor.js
- BottomDock.tsx
- createPolyVoicePool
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
- security.ts
- createAutoPitchLruCache
- Alternatives Considered
- wavCodec.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- createMemoryStorage

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 88 edges
2. `Project` - 60 edges
3. `jsonResponse()` - 46 edges
4. `react` - 46 edges
5. `Tick` - 44 edges
6. `sanitizeProject()` - 43 edges
7. `buildTrackFxChain()` - 41 edges
8. `handleApiRequest()` - 41 edges
9. `projectReducer()` - 40 edges
10. `useProjects()` - 40 edges

## Surprising Connections (you probably didn't know these)
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/audio/webAudioEngine.ts
- `2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_daw_dsp_midi.md → src/audio/webAudioEngine.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (109 total, 12 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.12
Nodes (47): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), decodeAndCacheCustomIr(), ensureFxDynamicsWorklet(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getCachedCustomIrBuffer() (+39 more)

### Community 1 - "Project"
Cohesion: 0.13
Nodes (17): AssetStoreError, classifyIdbError(), createAssetStore(), buildProtectedSet(), deleteRecordingInternal(), evictIfOverBudget(), getDatabase(), listRecordingMetaInternal() (+9 more)

### Community 2 - "webAudioEngine.ts"
Cohesion: 0.08
Nodes (42): BuildTrackFxChainOptions, disposeFxChain(), FxChainHandle, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL (+34 more)

### Community 3 - "fx.ts"
Cohesion: 0.05
Nodes (57): Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, TrackBus, formatAutoPitchStatus(), FxAutoPitchSection(), FxAutoPitchSectionProps, FxDynamicsEqSectionProps, FxModulationSectionProps, FxSpaceSectionProps (+49 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.05
Nodes (46): dependencies, @breezystack/lamejs@^1.2.7, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, devDependencies (+38 more)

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
Cohesion: 0.11
Nodes (24): formatNamStatus(), FxAmpCabSectionProps, PendingFxAssetDelete, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS, CABINET_MODEL_OPTIONS, DEFAULT_AMP_PARAMS, ResolvedTrackAmpParams (+16 more)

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
Cohesion: 0.16
Nodes (35): isValidBandInviteToken(), verifyCsrf(), BandAuthedUser, BandMemberRow, BandRow, buildBandSummary(), fetchBandSummary(), handleAcceptBandInvite() (+27 more)

### Community 21 - "fxPresets.ts"
Cohesion: 0.08
Nodes (47): updateFxChainParams(), ACCENT_CLASS, FxCardAccent, FxModuleCard(), FxModuleCardProps, ParamControl(), ParamControlProps, FxDynamicsEqSection() (+39 more)

### Community 22 - "HomePage.tsx"
Cohesion: 0.07
Nodes (54): createBand(), createBandInvite(), deleteBand(), removeBandMember(), updateBand(), BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated (+46 more)

### Community 23 - "projects.ts"
Cohesion: 0.26
Nodes (12): detectVersionConflict(), extractReferencedRecAssetIdsFromPayloadJson(), PROJECT_ID_PATTERN, AuthedUser, handleDeleteProject(), handleGetPublicProject(), handleListProjects(), handlePutProject() (+4 more)

### Community 24 - "domain/collab.ts"
Cohesion: 0.16
Nodes (21): handleCreateInvite(), buildInviteUrl(), clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, INVITE_TTL_MS, isValidInviteToken() (+13 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.12
Nodes (29): buildDrumGridForGenre(), ChordDegree, chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), extractBpmFromPrompt(), formatChordName() (+21 more)

### Community 26 - "fxAssetStore.ts"
Cohesion: 0.20
Nodes (14): handleIrFileChange(), handleNamFileChange(), formatMiB(), MAX_CUSTOM_ASSET_NAME_LENGTH, MAX_IR_DURATION_SEC, MAX_IR_FILE_BYTES, MAX_NAM_FILE_BYTES, sanitizeCustomAssetName() (+6 more)

### Community 27 - "createId"
Cohesion: 0.23
Nodes (16): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, handleAddLoop(), cloneAutomation(), cloneAutomationLane(), cloneClip(), cloneNotes(), clonePattern(), cloneTrack() (+8 more)

### Community 28 - "m2.test.ts"
Cohesion: 0.08
Nodes (34): Verification Plan, getOrComputeAutoPitchBuffer(), analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ (+26 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.07
Nodes (53): CloudStorageShardUsage, normalizeAllowedAudioMimeType(), CLOUD_GC_GRACE_MS, computeUserStorageLimitBytes(), D1_SHARD_BACKENDS, D1_SHARD_SET, D1ShardBackend, isD1ShardBackend() (+45 more)

### Community 30 - "builtinSynthCache.ts"
Cohesion: 0.20
Nodes (12): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), computePeaksFromSamples() (+4 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.09
Nodes (31): DRAWER_TABS, DrawerTabDefinition, RightDrawerProps, shouldPollCollabProject(), MAX_UNDO_STEPS, CLIP_FADE_PRESET_SECS, ExportShareModal, isEditableElement() (+23 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.24
Nodes (7): createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "Tick"
Cohesion: 0.08
Nodes (25): BuildImportedAudioClipParams, RawMidiEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment (+17 more)

### Community 35 - "cloudClient.ts"
Cohesion: 0.12
Nodes (28): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage (+20 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.13
Nodes (15): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+7 more)

### Community 38 - "m9_wave2_ux.test.ts"
Cohesion: 0.12
Nodes (25): MicRecorderError, buildAudioCaptureConstraints(), initialProjectsState, stopStreamTracks(), useAudioInputMonitor(), AUDIO_CALIBRATION_STORAGE_KEY, AudioCalibrationData, AudioCalibrationPatch (+17 more)

### Community 39 - "projectReducer.ts"
Cohesion: 0.23
Nodes (16): deleteAutomationPointInLane(), sanitizeProjectTitle(), normalizeClipFades(), countProjectMidiNotes(), deleteMidiNoteInClip(), upsertMidiNoteInClip(), ProjectAction, projectReducer() (+8 more)

### Community 40 - "clampBpm"
Cohesion: 0.38
Nodes (13): collectScheduledEvents(), clampClipFadeSec(), cloneClipForPaste(), cloneStepPattern(), getAudioClipSourceDurationSec(), getAudioClipWaveformRange(), getSafeSourceOffsetSec(), MagneticSnapKind (+5 more)

### Community 41 - "createAutoPitchClient"
Cohesion: 0.23
Nodes (6): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer()

### Community 42 - "cloudClient.ts"
Cohesion: 0.14
Nodes (28): CloudUser, deleteCloudProject(), downloadRecordingAsset(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount() (+20 more)

### Community 43 - "timebase.ts"
Cohesion: 0.21
Nodes (11): assertValidTick(), DEFAULT_TIME_SIGNATURE, MAX_BPM, MIN_BPM, rebaseAnchor(), rebaseAudioAnchor(), SUPPORTED_TIME_SIGNATURES, wrapLoopTick() (+3 more)

### Community 44 - "ProjectsPage"
Cohesion: 0.11
Nodes (15): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, fetchPublicProject() (+7 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.13
Nodes (15): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Goals (+7 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "audioFileImport.ts"
Cohesion: 0.14
Nodes (23): 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob(), isRiffWaveBytes() (+15 more)

### Community 50 - "NewTrackModal.tsx"
Cohesion: 0.14
Nodes (14): AUDIO_FILE_INPUT_ACCEPT, requestSongstarter(), SongstarterResult, NewTrackModal(), NewTrackModalContent(), handleAiSubmit(), runSongstarter(), NewTrackModalProps (+6 more)

### Community 51 - "projectStore.ts"
Cohesion: 0.18
Nodes (17): createSeedProjects(), DEFAULT_SEED_MIDI_NOTES, backupCorruptRaw(), classifyStorageError(), CORRUPT_BACKUP_KEY, createLocalProjectStore(), getStorage(), recoverCorrupt() (+9 more)

### Community 52 - "AutomationOverlay.tsx"
Cohesion: 0.13
Nodes (27): Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), DragState, valueToY() (+19 more)

### Community 53 - "createWebAudioEngine"
Cohesion: 0.07
Nodes (56): renderRecipe(), ChannelModeGains, createMonoInputMixer(), createZeroLatencySoftClipCurve(), getChannelModeGains(), LowLatencyAudioTrackConstraints, MonoInputMixerHandle, ActiveVoiceEntry (+48 more)

### Community 54 - "TimelineGrid.tsx"
Cohesion: 0.11
Nodes (14): lucide-react, react, buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS, ClipVisual (+6 more)

### Community 55 - "projectArchiveIO.ts"
Cohesion: 0.09
Nodes (32): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive() (+24 more)

### Community 56 - "seedProjects.ts"
Cohesion: 0.13
Nodes (15): handleCreatePattern(), TrackHeaderRow, TrackHeaderRowProps, TrackKindIcon(), BuiltinDrumHit, cloneMidiNotes(), createDefaultStepPattern(), makeSteps() (+7 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.15
Nodes (23): TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback(), finishClipDrag(), finishRulerScrub(), getTickFromClientX() (+15 more)

### Community 58 - "studio.ts"
Cohesion: 0.18
Nodes (20): AutomationOverlayProps, ProjectsContext, ProjectsContextValue, StorageNotice, ProjectsProviderProps, AutomationLaneKind, AutomationPoint, ClipKind (+12 more)

### Community 59 - "LatencyCalibrationModal.tsx"
Cohesion: 0.21
Nodes (11): clampManualLatencyOffsetMs(), MAX_MANUAL_LATENCY_OFFSET_MS, MIN_MANUAL_LATENCY_OFFSET_MS, AudioDeviceOption, INPUT_CHANNEL_OPTIONS, LATENCY_PRESETS, LatencyCalibrationModal(), commitDraft() (+3 more)

### Community 60 - "stemSplitterWorker.ts"
Cohesion: 0.06
Nodes (38): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), PendingJob, SplitAudioResult, SplitStemOutput, StemSplitCancelledError (+30 more)

### Community 61 - "AiToolsPanel.tsx"
Cohesion: 0.13
Nodes (15): SongstarterSource, AiToolsPanel, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleRunSongstarter(), formatSignedDb(), ProjectAudioClipOption (+7 more)

### Community 62 - "TransportPort"
Cohesion: 0.08
Nodes (13): 1. 4 ポート分離アーキテクチャとデータフロー, 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Technical Plan (Architecture) (+5 more)

### Community 63 - "autoPitchWorker.ts"
Cohesion: 0.14
Nodes (7): AutoPitchClient, AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchWorkerPort, AutoPitchWorkerResponse, TrackAutoPitchParams

### Community 64 - "StudioSessionProvider.tsx"
Cohesion: 0.13
Nodes (25): WebAudioEngineInstance, formatFlushErrorNotice(), useAudioFileImporter(), UseAudioFileImporterParams, UseAudioInputMonitorParams, CopiedClipState, LiveMidiTarget, StudioSessionContext (+17 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.11
Nodes (26): CloudStorageUsage, runCloudStorageGc(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), ProjectRowEntry, QUALITY_OPTIONS (+18 more)

### Community 66 - "exportCodec.ts"
Cohesion: 0.14
Nodes (20): @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav(), encodeStereoWav16() (+12 more)

### Community 67 - "createMidiRecordingSession"
Cohesion: 0.26
Nodes (4): compareMidiNotes(), createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote()

### Community 68 - "CollabForkTab.tsx"
Cohesion: 0.11
Nodes (9): createProjectComment(), deleteProjectComment(), fetchProjectCollab(), CollabForkTab(), handleDeleteComment(), handleSubmitComment(), formatShortTime(), formatTimestamp() (+1 more)

### Community 69 - "Project"
Cohesion: 0.24
Nodes (10): handleSubmit(), AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES, mergeCloudProjects(), MergeCloudProjectsResult, sliceBlobToChunkRanges() (+2 more)

### Community 71 - "midiExport.ts"
Cohesion: 0.22
Nodes (17): appendEncodedEvents(), buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), collectTargetTrackEvents(), encoder, encodeVlq(), exportProjectToMidi() (+9 more)

### Community 72 - "App.tsx"
Cohesion: 0.15
Nodes (11): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+3 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.14
Nodes (34): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+26 more)

### Community 74 - "assetStore.ts"
Cohesion: 0.21
Nodes (11): collectReferencedAssetIds(), DEFAULT_GC_GRACE_MS, REC_ASSET_PREFIX, selectOrphanRecAssets(), ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreErrorCode, CachedRecBufferEntry (+3 more)

### Community 75 - "aiMastering.ts"
Cohesion: 0.21
Nodes (16): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), createSoftTapeSaturationCurve(), finiteOr(), isMasteringPreset(), isRecord() (+8 more)

### Community 76 - "ExportShareModal.tsx"
Cohesion: 0.11
Nodes (18): Mp3BitrateKbps, WavBitDepth, MixdownPhase, ExportFormat, ExportScope, ExportShareModal(), ExportShareModalContent(), handleSubmit() (+10 more)

### Community 77 - "AssetStorePort"
Cohesion: 0.07
Nodes (15): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+7 more)

### Community 78 - "_strftime"
Cohesion: 0.14
Nodes (19): addDays(), arraySum(), ___assert_fail(), ccall(), convertReturnValue(), onDone(), cwrap(), getCFunc() (+11 more)

### Community 79 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), assert(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), emscripten_realloc_buffer() (+9 more)

### Community 80 - "ExceptionInfo"
Cohesion: 0.17
Nodes (4): ___cxa_begin_catch(), ___cxa_find_matching_catch(), ___cxa_throw(), ExceptionInfo()

### Community 81 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 82 - "Analysis"
Cohesion: 0.13
Nodes (15): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Analysis, Ideal Final Result (IFR), 1. 全体アーキテクチャと M1 からの拡張境界, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン (+7 more)

### Community 83 - "midi.ts"
Cohesion: 0.12
Nodes (22): BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip(), handleShiftPitch() (+14 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "splitWindowSegments"
Cohesion: 0.33
Nodes (7): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音, Goals, splitWindowSegments()

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "BottomDock.tsx"
Cohesion: 0.10
Nodes (17): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback(), DockTabDefinition (+9 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "fxExtended.ts"
Cohesion: 0.11
Nodes (45): clampOrDefault(), finiteOrDefault(), isRecord(), mergeTrackFxPatch(), round1(), sanitizeTrackAmpParams(), sanitizeTrackAutoPitchParams(), sanitizeTrackCompressorParams() (+37 more)

### Community 91 - "createMicRecorder"
Cohesion: 0.14
Nodes (16): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), CreateMicRecorderOptions (+8 more)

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
Cohesion: 0.11
Nodes (24): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), AuthModal(), AuthModalContent(), AuthMode, ModalFrame() (+16 more)

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 100 - "TransportBar.tsx"
Cohesion: 0.13
Nodes (5): react-router-dom, TransportBar(), commitBpm(), transportSyncLabel(), formatTimecode()

### Community 102 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 103 - "security.ts"
Cohesion: 0.32
Nodes (6): ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), RateLimitWindowDecision, RateLimitWindowState

### Community 107 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 110 - "wavCodec.ts"
Cohesion: 0.10
Nodes (28): Verification Plan, buildImportedAudioClipMeta(), encodeStemToWav(), computeLatencyCompensation(), computePeaksFromInt16Chunks(), createWavHeader(), DEFAULT_SILENCE_MIN_KEEP_SEC, DEFAULT_SILENCE_PAD_SEC (+20 more)

### Community 112 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.12
Nodes (12): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる, Detailed Implementation Plan, Non-Functional Requirements, Non-Goals (+4 more)

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 729 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `AudioEnginePort` connect `Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）` to `webAudioEngine.ts`, `fx.ts`, `StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画`, `studio.ts`, `TransportPort`, `StudioSessionProvider.tsx`, `AssetStorePort`, `Analysis`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11686274509803922 - nodes in this community are weakly interconnected._
- **Why does `react` connect `TimelineGrid.tsx` to `fxGraphBuilder.ts`, `Package Dependencies & Scripts`, `FxAmpCabSection.tsx`, `fxPresets.ts`, `HomePage.tsx`, `StudioPage.tsx`, `cloudClient.ts`, `m9_wave2_ux.test.ts`, `cloudClient.ts`, `ProjectsPage`, `NewTrackModal.tsx`, `AutomationOverlay.tsx`, `seedProjects.ts`, `studio.ts`, `LatencyCalibrationModal.tsx`, `AiToolsPanel.tsx`, `StudioSessionProvider.tsx`, `StorageManagerModal.tsx`, `CollabForkTab.tsx`, `App.tsx`, `ExportShareModal.tsx`, `midi.ts`, `BottomDock.tsx`, `useProjects`, `TransportBar.tsx`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Should `Project` be split into smaller, more focused modules?**
  _Cohesion score 0.12807881773399016 - nodes in this community are weakly interconnected._
- **Why does `Tick` connect `Tick` to `webAudioEngine.ts`, `projectReducer.ts`, `clampBpm`, `timebase.ts`, `audioFileImport.ts`, `AutomationOverlay.tsx`, `seedProjects.ts`, `studio.ts`, `StudioSessionProvider.tsx`, `midiExport.ts`, `midi.ts`, `wavCodec.ts`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._