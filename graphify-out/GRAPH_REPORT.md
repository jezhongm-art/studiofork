# Graph Report - studiofork-pwa  (2026-12-27)

## Corpus Check
- 194 files · ~232,475 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2461 nodes · 7015 edges · 124 communities (108 shown, 16 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 266 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `472a6296`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- createAssetStore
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
- fxExtended.ts
- clipEdit.ts
- projects.ts
- CollabForkTab.tsx
- aiSongstarterCore.ts
- timebase.ts
- projectReducer
- m2.test.ts
- audioObjectStorage.ts
- builtinSynthCache.ts
- StudioPage.tsx
- createMockTransportClock
- midi.ts
- StudioForkRecorderProcessor
- cloudClient.ts
- createAutoPitchQueueController
- webMidiAdapter.ts
- micRecorder.ts
- projectReducer.ts
- audioCalibrationStore.ts
- createAutoPitchClient
- cloudClient.ts
- Tick
- ProjectsPage
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- AutoPitchLruCache
- compilerOptions
- audioFileImport.ts
- FxAutoPitchSection.tsx
- projectStore.ts
- AutomationOverlay.tsx
- createWebAudioEngine
- seedProjects.ts
- LatencyCalibrationModal.tsx
- FxAutoPitchPanel.tsx
- TimelineGrid
- audio.test.ts
- TimelineGrid.tsx
- stemSplitterDsp.ts
- aiSongstarter.ts
- TransportPort
- autoPitchWorker.ts
- StudioSessionProvider.tsx
- StorageManagerModal.tsx
- exportCodec.ts
- Technical Plan (Architecture)
- domain/collab.ts
- cloudSync.ts
- Key Decisions & Staging for Next Steps
- midiExport.ts
- App.tsx
- routes/auth.ts
- HomePage.tsx
- aiMastering.ts
- ExportShareModal.tsx
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- Alternatives Considered
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- monoInputMixer.ts
- abort
- studioLayoutStore.ts
- fx-dynamics-processor.js
- BottomDock.tsx
- synthPrimitives.ts
- intArrayFromString
- fxExtended.ts
- useProjects
- callRuntimeCallbacks
- createMemoryStorage
- assertAlive
- getEnvStrings
- useProjects
- constructor
- dbToLinear
- createMemoryStorage
- TransportBar
- ExternalAssetStoragePort
- sanitizeFolderName
- assets.ts
- projectArchive.ts
- MicRecorderPort
- namRuntime.ts
- Alternatives Considered
- projectArchiveIO.ts
- createStemSplitterClient
- assetStore.ts
- ai.ts
- InstrumentPanel.tsx
- makeMemoryStorage
- createMemoryStorage
- m7_home_folders.test.ts
- createMemoryStorage
- createMidiRecordingSession
- RightDrawer
- useHomePreviewPlayer.ts
- Key Decisions & Staging for Next Steps
- createPolyVoicePool
- NewTrackModalContent
- StemSplitterClient

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 93 edges
2. `Project` - 60 edges
3. `react` - 46 edges
4. `jsonResponse()` - 46 edges
5. `Tick` - 44 edges
6. `sanitizeProject()` - 43 edges
7. `projectReducer()` - 42 edges
8. `buildTrackFxChain()` - 41 edges
9. `handleApiRequest()` - 41 edges
10. `useProjects()` - 40 edges

## Surprising Connections (you probably didn't know these)
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Verification Plan` --references--> `computePeaksFromSamples()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/audio/peaks.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (124 total, 16 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.12
Nodes (37): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+29 more)

### Community 1 - "createAssetStore"
Cohesion: 0.12
Nodes (18): selectOrphanRecAssets(), AssetStoreError, classifyIdbError(), createAssetStore(), buildProtectedSet(), deleteRecordingInternal(), evictIfOverBudget(), getDatabase() (+10 more)

### Community 2 - "webAudioEngine.ts"
Cohesion: 0.11
Nodes (40): Verification Plan, disposeFxChain(), FxChainHandle, disconnectMeterTap(), applyAutomationOps(), buildTrackChain(), createAbortError(), MIXDOWN_RELEASE_TAIL_SEC (+32 more)

### Community 3 - "fx.ts"
Cohesion: 0.06
Nodes (45): FxPreset, AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, clamp(), COMP_ATTACK_MS, COMP_ATTACK_SEC (+37 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.05
Nodes (46): dependencies, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, devDependencies, @cloudflare/workers-types@^5.20261217.1 (+38 more)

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
Cohesion: 0.10
Nodes (30): formatNamStatus(), handleIrFileChange(), handleNamFileChange(), PendingFxAssetDelete, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS, CABINET_MODEL_OPTIONS, DEFAULT_AMP_PARAMS (+22 more)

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
Cohesion: 0.13
Nodes (42): isValidBandInviteToken(), isValidInviteToken(), sanitizeCommentTick(), validateCommentBody(), verifyCsrf(), BandAuthedUser, BandMemberRow, BandRow (+34 more)

### Community 21 - "fxExtended.ts"
Cohesion: 0.28
Nodes (23): clampOrDefault(), finiteOrDefault(), isRecord(), mergeTrackFxPatch(), round1(), sanitizeTrackAmpParams(), sanitizeTrackAutoPitchParams(), sanitizeTrackCompressorParams() (+15 more)

### Community 22 - "clipEdit.ts"
Cohesion: 0.12
Nodes (28): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, computeProjectEndTick(), CATEGORIES, CategoryFilter, LoopsTab(), handleAddLoop(), formatDragBarBeat() (+20 more)

### Community 23 - "projects.ts"
Cohesion: 0.29
Nodes (11): detectVersionConflict(), extractReferencedRecAssetIdsFromPayloadJson(), AuthedUser, handleDeleteProject(), handleGetPublicProject(), handlePutProject(), parseProjectPayload(), ProjectRow (+3 more)

### Community 24 - "CollabForkTab.tsx"
Cohesion: 0.14
Nodes (14): createProjectComment(), createProjectInvite(), deleteProjectComment(), fetchProjectCollab(), removeProjectCollaborator(), CollabForkTab(), handleCreateInvite(), handleDeleteComment() (+6 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.12
Nodes (27): buildDrumGridForGenre(), ChordDegree, chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), extractBpmFromPrompt(), formatChordName() (+19 more)

### Community 26 - "timebase.ts"
Cohesion: 0.23
Nodes (12): buildImportedAudioClipMeta(), clampTick(), DEFAULT_TIME_SIGNATURE, isSupportedTimeSignature(), MAX_BPM, MIN_BPM, rebaseAnchor(), secondsToTicks() (+4 more)

### Community 27 - "projectReducer"
Cohesion: 0.11
Nodes (26): Verification Plan, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, computeLatencyCompensation(), cloneAutomation(), cloneAutomationLane(), cloneClip(), cloneNotes() (+18 more)

### Community 28 - "m2.test.ts"
Cohesion: 0.06
Nodes (38): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, getOrComputeAutoPitchBuffer() (+30 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.07
Nodes (48): CloudStorageShardUsage, CLOUD_GC_GRACE_MS, computeUserStorageLimitBytes(), D1_SHARD_BACKENDS, D1_SHARD_SET, D1ShardBackend, isD1ShardBackend(), MAX_SINGLE_DB_BYTES (+40 more)

### Community 30 - "builtinSynthCache.ts"
Cohesion: 0.23
Nodes (11): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), renderRecipe() (+3 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.17
Nodes (16): shouldPollCollabProject(), CLIP_FADE_PRESET_SECS, ExportShareModal, isEditableElement(), StudioPage(), StudioWorkspace(), clampDockHeightPx(), clampDrawerWidthPx() (+8 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.24
Nodes (7): createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "midi.ts"
Cohesion: 0.10
Nodes (25): BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip(), handleShiftPitch() (+17 more)

### Community 35 - "cloudClient.ts"
Cohesion: 0.14
Nodes (24): acceptBandInvite(), apiJson(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage, CloudStorageGcResult (+16 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.12
Nodes (6): createAutoPitchLruCache(), evict(), createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.13
Nodes (15): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+7 more)

### Community 38 - "micRecorder.ts"
Cohesion: 0.11
Nodes (23): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), CreateMicRecorderOptions (+15 more)

### Community 39 - "projectReducer.ts"
Cohesion: 0.10
Nodes (38): RenderProjectMixdownOptions, countProjectMidiNotes(), deleteMidiNoteInClip(), ProjectAction, ProjectsState, updateProject(), updateTrack(), createEmptyTrack() (+30 more)

### Community 40 - "audioCalibrationStore.ts"
Cohesion: 0.24
Nodes (17): clampManualLatencyOffsetMs(), AudioCalibrationData, AudioCalibrationPatch, computeTapCalibrationOffsetMs(), createDefaultCalibration(), DEFAULT_METRONOME_VOLUME, DEFAULT_OUTPUT_DEVICE_ID, loadAudioCalibration() (+9 more)

### Community 41 - "createAutoPitchClient"
Cohesion: 0.21
Nodes (7): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), buildAutoPitchCacheKey()

### Community 42 - "cloudClient.ts"
Cohesion: 0.15
Nodes (27): CloudUser, deleteCloudProject(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount(), putCloudProject() (+19 more)

### Community 43 - "Tick"
Cohesion: 0.14
Nodes (12): AudioScheduledEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment, MagneticDragOptions (+4 more)

### Community 44 - "ProjectsPage"
Cohesion: 0.11
Nodes (13): ModalFrame(), ModalFrameProps, NewTrackModal(), SongstarterApplyMode, formatUpdatedAt(), ProjectsPage(), closeOpenChoiceModal(), handleForkAndOpen() (+5 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.13
Nodes (15): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Goals (+7 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "audioFileImport.ts"
Cohesion: 0.11
Nodes (27): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, BuildImportedAudioClipParams, decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob(), isRiffWaveBytes() (+19 more)

### Community 50 - "FxAutoPitchSection.tsx"
Cohesion: 0.12
Nodes (17): FxAmpCabSectionProps, formatAutoPitchStatus(), FxAutoPitchSectionProps, ACCENT_CLASS, FxCardAccent, FxModuleCardProps, ParamControlProps, FxDynamicsEqSectionProps (+9 more)

### Community 51 - "projectStore.ts"
Cohesion: 0.23
Nodes (16): Non-Functional Requirements, sanitizeBandId(), createSeedProjects(), ProjectsProvider(), backupCorruptRaw(), classifyStorageError(), createLocalProjectStore(), getStorage() (+8 more)

### Community 52 - "AutomationOverlay.tsx"
Cohesion: 0.16
Nodes (21): AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), DragState, valueToY(), handleAddAtPlayhead() (+13 more)

### Community 53 - "createWebAudioEngine"
Cohesion: 0.13
Nodes (47): decodeAndCacheCustomIr(), ensureFxDynamicsWorklet(), getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), createStereoMeterTap(), createZeroLatencySoftClipCurve(), scheduleMetronomeClick(), createWebAudioEngine() (+39 more)

### Community 54 - "seedProjects.ts"
Cohesion: 0.18
Nodes (10): BUILTIN_AUDIO_RECIPES, BuiltinDrumHit, cloneMidiNotes(), createDefaultStepPattern(), makeSteps(), MOCK_LOOPS, MockLoopItem, TRACK_COLOR_VALUE_SET (+2 more)

### Community 55 - "LatencyCalibrationModal.tsx"
Cohesion: 0.11
Nodes (18): DEFAULT_SILENCE_MIN_KEEP_SEC, DEFAULT_SILENCE_PAD_SEC, DEFAULT_SILENCE_THRESHOLD_DB, LatencyCompensationResult, MAX_LATENCY_COMPENSATION_SEC, MAX_MANUAL_LATENCY_OFFSET_MS, MAX_TOTAL_LATENCY_COMPENSATION_SEC, MIN_MANUAL_LATENCY_OFFSET_MS (+10 more)

### Community 56 - "FxAutoPitchPanel.tsx"
Cohesion: 0.22
Nodes (23): FxAmpCabSection(), FxAutoPitchSection(), FxModuleCard(), ParamControl(), FxDynamicsEqSection(), FxSpaceSection(), FxAutoPitchPanel(), handleConfirmAssetDelete() (+15 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.16
Nodes (24): TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback(), finishClipDrag(), finishRulerScrub(), getTickFromClientX() (+16 more)

### Community 58 - "audio.test.ts"
Cohesion: 0.12
Nodes (14): createConfiguredAnalyser(), METER_CLIP_THRESHOLD, MeterAnalyserLike, MeterAudioContextLike, MeterNodeLike, readAnalyserPeak(), readMonoMeterLevel(), readStereoMeterLevel() (+6 more)

### Community 59 - "TimelineGrid.tsx"
Cohesion: 0.17
Nodes (13): AutomationOverlayProps, ClipDragSession, ClipVisual, TimelineGridProps, TrackHeaderRow, TrackHeaderRowProps, TrackKindIcon(), WaveformCanvas (+5 more)

### Community 60 - "stemSplitterDsp.ts"
Cohesion: 0.10
Nodes (30): PendingJob, SplitAudioResult, SplitStemOutput, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress, StemSplitterWorkerRequest (+22 more)

### Community 61 - "aiSongstarter.ts"
Cohesion: 0.16
Nodes (16): AUDIO_FILE_INPUT_ACCEPT, requestSongstarter(), SongstarterResult, NewTrackModalProps, NewTrackModalTab, TRACK_KIND_OPTIONS, handleRunSongstarter(), buildTracksFromBlueprint() (+8 more)

### Community 63 - "autoPitchWorker.ts"
Cohesion: 0.09
Nodes (9): AutoPitchClient, AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchQueueController, AutoPitchWorkerPort, AutoPitchWorkerResponse, AutoPitchTrackStatus (+1 more)

### Community 64 - "StudioSessionProvider.tsx"
Cohesion: 0.11
Nodes (31): lucide-react, react, formatMicErrorNotice(), WebAudioEngineInstance, ticksToBarBeatTick(), LiveMidiTarget, StudioSessionContext, StudioSessionContextValue (+23 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.11
Nodes (28): CloudStorageUsage, fetchCloudStorageUsage(), runCloudStorageGc(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), formatUpdatedAt() (+20 more)

### Community 66 - "exportCodec.ts"
Cohesion: 0.14
Nodes (20): @breezystack/lamejs@^1.2.7, @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav() (+12 more)

### Community 67 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 68 - "domain/collab.ts"
Cohesion: 0.14
Nodes (18): acceptProjectInvite(), clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, INVITE_TTL_MS, MAX_COMMENT_BODY_CHARS, ProjectCollaborator (+10 more)

### Community 69 - "cloudSync.ts"
Cohesion: 0.21
Nodes (12): handleSubmit(), AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES, mergeCloudProjects(), MergeCloudProjectsResult, shouldSkipAutoPushForUser() (+4 more)

### Community 70 - "Key Decisions & Staging for Next Steps"
Cohesion: 0.29
Nodes (7): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Analysis, Ideal Final Result (IFR), decodeAudioData()

### Community 71 - "midiExport.ts"
Cohesion: 0.20
Nodes (18): appendEncodedEvents(), buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), collectTargetTrackEvents(), encoder, encodeVlq(), exportProjectToMidi() (+10 more)

### Community 72 - "App.tsx"
Cohesion: 0.15
Nodes (11): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+3 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.17
Nodes (27): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+19 more)

### Community 74 - "HomePage.tsx"
Cohesion: 0.11
Nodes (27): createBand(), deleteBand(), removeBandMember(), updateBand(), BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated, BandMember (+19 more)

### Community 75 - "aiMastering.ts"
Cohesion: 0.12
Nodes (24): SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleAnalyzeMastering(), formatSignedDb(), ProjectAudioClipOption, SplitterSourceMode (+16 more)

### Community 76 - "ExportShareModal.tsx"
Cohesion: 0.12
Nodes (17): Mp3BitrateKbps, WavBitDepth, MixdownPhase, ExportFormat, ExportScope, ExportShareModal(), ExportShareModalContent(), handleSubmit() (+9 more)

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
Cohesion: 0.12
Nodes (15): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+7 more)

### Community 82 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.09
Nodes (31): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+23 more)

### Community 83 - "monoInputMixer.ts"
Cohesion: 0.24
Nodes (5): ChannelModeGains, createMonoInputMixer(), getChannelModeGains(), LowLatencyAudioTrackConstraints, MonoInputMixerHandle

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "studioLayoutStore.ts"
Cohesion: 0.13
Nodes (16): DRAWER_TABS, DrawerTabDefinition, RightDrawerProps, DEFAULT_MOBILE_SHEET_HEIGHT_DVH, DEFAULT_STUDIO_LAYOUT, DOCK_HEIGHT_VIEWPORT_RATIO, DRAWER_WIDTH_MAX, DRAWER_WIDTH_MIN (+8 more)

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "BottomDock.tsx"
Cohesion: 0.11
Nodes (14): AiToolsPanel, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback(), DockTabDefinition, FxAutoPitchPanel (+6 more)

### Community 88 - "synthPrimitives.ts"
Cohesion: 0.15
Nodes (16): ActiveVoiceEntry, ClipFadeEnvelopeOptions, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleHatCymbal(), scheduleKick(), schedulePerc() (+8 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "fxExtended.ts"
Cohesion: 0.08
Nodes (48): ALL_OFF_PATCH, FX_PRESETS, PHASER_STAGE_OPTIONS, REVERB_MODE_OPTIONS, SYNC_DIVISION_OPTIONS, TREMOLO_WAVEFORM_OPTIONS, ResolvedTrackAmpParams, AMP_MODEL_PROFILES (+40 more)

### Community 91 - "useProjects"
Cohesion: 0.23
Nodes (11): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, TrackDetailSheet(), AutomationMobileEditor(), formatValue(), handleAdjustValue(), MixerPanel(), formatPan() (+3 more)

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
Cohesion: 0.12
Nodes (23): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), AuthModal(), AuthModalContent(), AuthMode, applyPwaUpdate() (+15 more)

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 100 - "TransportBar"
Cohesion: 0.15
Nodes (3): TransportBar(), commitBpm(), transportSyncLabel()

### Community 102 - "sanitizeFolderName"
Cohesion: 0.41
Nodes (13): sanitizeFolderName(), useBandFolders(), addBandFolder(), emitChange(), getBandFoldersSnapshot(), listeners, loadBandFolders(), normalizeFolderList() (+5 more)

### Community 103 - "assets.ts"
Cohesion: 0.21
Nodes (14): ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState, canAccessAsset() (+6 more)

### Community 104 - "projectArchive.ts"
Cohesion: 0.16
Nodes (14): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, ProjectArchiveManifest (+6 more)

### Community 105 - "MicRecorderPort"
Cohesion: 0.22
Nodes (3): 1. 全体アーキテクチャと M1 からの拡張境界, MicRecorderInstance, MicRecorderPort

### Community 106 - "namRuntime.ts"
Cohesion: 0.16
Nodes (9): BuildTrackFxChainOptions, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, NamNodeHandle, namWorkletContexts (+1 more)

### Community 107 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 108 - "projectArchiveIO.ts"
Cohesion: 0.24
Nodes (12): packProjectArchive(), handleChoiceExportArchive(), handleImportArchiveFile(), collectReferencedAssetIds(), getAssetStore(), ExportArchiveResult, exportProjectArchiveFile(), ImportArchiveCallbacks (+4 more)

### Community 109 - "createStemSplitterClient"
Cohesion: 0.27
Nodes (7): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), StemSplitCancelledError, handleRunSplitter(), stripFileExtension()

### Community 110 - "assetStore.ts"
Cohesion: 0.21
Nodes (9): DEFAULT_GC_GRACE_MS, REC_ASSET_PREFIX, ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreErrorCode, CachedRecBufferEntry, RECORDINGS_STORE_NAME, RecordingAssetMeta (+1 more)

### Community 111 - "ai.ts"
Cohesion: 0.30
Nodes (8): Env, PROJECT_ID_PATTERN, readJsonBody(), RATE_LIMIT_POLICIES, RateLimitResult, extractJsonFromAiOutput(), handleAiSongstarter(), runWithTimeout()

### Community 112 - "InstrumentPanel.tsx"
Cohesion: 0.20
Nodes (5): buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS

### Community 115 - "m7_home_folders.test.ts"
Cohesion: 0.15
Nodes (16): BandFolderGroup, collectBandFolders(), getCanonicalSeedFingerprints(), GroupedBandProjects, groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH, MAX_PROJECT_TITLE_LENGTH (+8 more)

### Community 117 - "createMidiRecordingSession"
Cohesion: 0.29
Nodes (3): createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote()

### Community 119 - "useHomePreviewPlayer.ts"
Cohesion: 0.36
Nodes (7): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule

### Community 120 - "Key Decisions & Staging for Next Steps"
Cohesion: 0.29
Nodes (5): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画

### Community 122 - "NewTrackModalContent"
Cohesion: 0.50
Nodes (3): NewTrackModalContent(), handleAiSubmit(), runSongstarter()

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 735 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createWebAudioEngine()` connect `createWebAudioEngine` to `fxGraphBuilder.ts`, `webAudioEngine.ts`, `clipEdit.ts`, `timebase.ts`, `createMockTransportClock`, `projectReducer.ts`, `createAutoPitchClient`, `FxAutoPitchPanel.tsx`, `audio.test.ts`, `StudioSessionProvider.tsx`, `Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）`, `monoInputMixer.ts`, `synthPrimitives.ts`, `namRuntime.ts`, `createPolyVoicePool`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11806543385490754 - nodes in this community are weakly interconnected._
- **Why does `Project` connect `projectReducer.ts` to `webAudioEngine.ts`, `projectReducer`, `StudioPage.tsx`, `midi.ts`, `cloudClient.ts`, `cloudClient.ts`, `Tick`, `ProjectsPage`, `projectStore.ts`, `seedProjects.ts`, `audio.test.ts`, `aiSongstarter.ts`, `StudioSessionProvider.tsx`, `StorageManagerModal.tsx`, `exportCodec.ts`, `cloudSync.ts`, `Key Decisions & Staging for Next Steps`, `midiExport.ts`, `HomePage.tsx`, `ExportShareModal.tsx`, `AssetStorePort`, `Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）`, `projectArchive.ts`, `projectArchiveIO.ts`, `assetStore.ts`, `m7_home_folders.test.ts`, `useHomePreviewPlayer.ts`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `createAssetStore` be split into smaller, more focused modules?**
  _Cohesion score 0.12183908045977011 - nodes in this community are weakly interconnected._
- **Why does `react` connect `StudioSessionProvider.tsx` to `Package Dependencies & Scripts`, `FxAmpCabSection.tsx`, `clipEdit.ts`, `CollabForkTab.tsx`, `StudioPage.tsx`, `midi.ts`, `cloudClient.ts`, `projectReducer.ts`, `cloudClient.ts`, `ProjectsPage`, `FxAutoPitchSection.tsx`, `AutomationOverlay.tsx`, `LatencyCalibrationModal.tsx`, `FxAutoPitchPanel.tsx`, `TimelineGrid.tsx`, `aiSongstarter.ts`, `StorageManagerModal.tsx`, `domain/collab.ts`, `App.tsx`, `HomePage.tsx`, `aiMastering.ts`, `ExportShareModal.tsx`, `studioLayoutStore.ts`, `BottomDock.tsx`, `useProjects`, `useProjects`, `sanitizeFolderName`, `InstrumentPanel.tsx`, `useHomePreviewPlayer.ts`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._