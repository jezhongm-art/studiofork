# Graph Report - studiofork-pwa  (2026-12-27)

## Corpus Check
- 193 files · ~231,819 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2439 nodes · 6965 edges · 112 communities (96 shown, 16 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 263 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `472a6296`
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
- fxExtended.ts
- clampBpm
- projects.ts
- domain/collab.ts
- aiSongstarterCore.ts
- timebase.ts
- m8_storage_opt.test.ts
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
- micRecorder.ts
- projectReducer.ts
- audioCalibrationStore.ts
- createAutoPitchClient
- cloudClient.ts
- fork.ts
- ProjectsPage
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- AutoPitchLruCache
- compilerOptions
- audioFileImport.ts
- m2.test.ts
- projectStore.ts
- AutomationOverlay.tsx
- createWebAudioEngine
- seedProjects.ts
- LatencyCalibrationModal.tsx
- autoPitchClient.ts
- TimelineGrid
- fxAssetStore.ts
- projectsContext.ts
- stemSplitterDsp.ts
- AiToolsPanel.tsx
- TransportPort
- autoPitchWorker.ts
- StudioSessionProvider.tsx
- StorageManagerModal.tsx
- exportCodec.ts
- Technical Plan (Architecture)
- LoopsTab.tsx
- cloudSync.ts
- Key Decisions & Staging for Next Steps
- midiExport.ts
- App.tsx
- routes/auth.ts
- bands.ts
- aiMastering.ts
- ExportShareModal.tsx
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- Alternatives Considered
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- createMonoInputMixer
- abort
- createAutoPitchLruCache
- fx-dynamics-processor.js
- BottomDock.tsx
- intArrayFromString
- FxSpaceSection.tsx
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
- autoPitchWorker.ts
- assets.ts
- Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）
- MicRecorderPort
- Alternatives Considered
- m3_export.test.ts
- wavCodec.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- makeMemoryStorage
- createMemoryStorage
- createMemoryStorage
- createMemoryStorage

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 90 edges
2. `Project` - 60 edges
3. `jsonResponse()` - 46 edges
4. `react` - 46 edges
5. `Tick` - 44 edges
6. `sanitizeProject()` - 43 edges
7. `projectReducer()` - 42 edges
8. `handleApiRequest()` - 41 edges
9. `buildTrackFxChain()` - 41 edges
10. `useProjects()` - 40 edges

## Surprising Connections (you probably didn't know these)
- `2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_daw_dsp_midi.md → src/audio/webAudioEngine.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts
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

## Communities (112 total, 16 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.10
Nodes (58): Verification Plan, AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), decodeAndCacheCustomIr(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getCachedCustomIrBuffer() (+50 more)

### Community 1 - "Project"
Cohesion: 0.05
Nodes (50): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive() (+42 more)

### Community 2 - "webAudioEngine.ts"
Cohesion: 0.08
Nodes (39): BuildTrackFxChainOptions, disposeFxChain(), ensureFxDynamicsWorklet(), FxChainHandle, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL (+31 more)

### Community 3 - "fx.ts"
Cohesion: 0.05
Nodes (56): FxPreset, WaveformCanvasProps, AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, COMP_ATTACK_MS, COMP_ATTACK_SEC (+48 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.06
Nodes (45): dependencies, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, devDependencies, @cloudflare/workers-types@^5.20261217.1 (+37 more)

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
Cohesion: 0.14
Nodes (23): formatNamStatus(), FxAmpCabSection(), handleIrFileChange(), handleNamFileChange(), FxAmpCabSectionProps, PendingFxAssetDelete, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS (+15 more)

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
Cohesion: 0.20
Nodes (29): isValidInviteToken(), verifyCsrf(), handleCreateBandInvite(), handleDeleteBand(), handleRemoveBandMember(), CollabAuthedUser, getProjectAccess(), handleAcceptInvite() (+21 more)

### Community 21 - "fxExtended.ts"
Cohesion: 0.13
Nodes (40): clampOrDefault(), isRecord(), mergeTrackFxPatch(), round1(), sanitizeTrackAutoPitchParams(), sanitizeTrackCompressorParams(), sanitizeTrackEqParams(), sanitizeTrackFxSummary() (+32 more)

### Community 22 - "clampBpm"
Cohesion: 0.22
Nodes (19): collectScheduledEvents(), MetronomeEvent, ScheduledEvent, ScheduleWindowOptions, clampClipFadeSec(), cloneClipForPaste(), cloneStepPattern(), getAudioClipSourceDurationSec() (+11 more)

### Community 23 - "projects.ts"
Cohesion: 0.27
Nodes (11): extractReferencedRecAssetIdsFromPayloadJson(), PROJECT_ID_PATTERN, AuthedUser, handleDeleteProject(), handleListProjects(), handlePutProject(), parseProjectPayload(), ProjectRow (+3 more)

### Community 24 - "domain/collab.ts"
Cohesion: 0.09
Nodes (28): createProjectComment(), deleteProjectComment(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator(), handleSubmitComment(), formatShortTime() (+20 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.12
Nodes (27): buildDrumGridForGenre(), ChordDegree, chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), extractBpmFromPrompt(), formatChordName() (+19 more)

### Community 26 - "timebase.ts"
Cohesion: 0.09
Nodes (39): Verification Plan, computeProjectEndTick(), computeLatencyCompensation(), computePeaksFromInt16Chunks(), trimInt16Chunks(), SequencerPanel(), ClipDragSession, ClipVisual (+31 more)

### Community 27 - "m8_storage_opt.test.ts"
Cohesion: 0.14
Nodes (20): trimSilenceFromInt16Chunks(), sanitizeBandId(), collectBandFolders(), getCanonicalSeedFingerprints(), groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH, MAX_PROJECT_TITLE_LENGTH (+12 more)

### Community 28 - "m2.test.ts"
Cohesion: 0.12
Nodes (21): analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ, AUTOPITCH_HOP_SEC, AUTOPITCH_MAX_SHIFT_SEMITONES (+13 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.07
Nodes (47): CloudStorageShardUsage, CLOUD_GC_GRACE_MS, computeUserStorageLimitBytes(), D1_SHARD_BACKENDS, D1_SHARD_SET, D1ShardBackend, isD1ShardBackend(), MAX_SINGLE_DB_BYTES (+39 more)

### Community 30 - "builtinSynthCache.ts"
Cohesion: 0.25
Nodes (10): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), renderRecipe() (+2 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.07
Nodes (34): fetchProjectCollab(), DRAWER_TABS, DrawerTabDefinition, RightDrawer(), RightDrawerProps, CLIP_FADE_PRESET_SECS, ExportShareModal, isEditableElement() (+26 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.24
Nodes (7): createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "Tick"
Cohesion: 0.06
Nodes (36): DrumScheduledEvent, MidiScheduledEvent, DragState, BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch() (+28 more)

### Community 35 - "cloudClient.ts"
Cohesion: 0.13
Nodes (28): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage (+20 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.08
Nodes (20): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+12 more)

### Community 38 - "micRecorder.ts"
Cohesion: 0.14
Nodes (17): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), CreateMicRecorderOptions (+9 more)

### Community 39 - "projectReducer.ts"
Cohesion: 0.18
Nodes (19): deleteAutomationPointInLane(), formatDuplicateTrackName(), deleteMidiNoteInClip(), upsertMidiNoteInClip(), ProjectAction, projectReducer(), ProjectsState, updateProject() (+11 more)

### Community 40 - "audioCalibrationStore.ts"
Cohesion: 0.22
Nodes (17): AudioCalibrationData, AudioCalibrationPatch, createDefaultCalibration(), DEFAULT_INPUT_CHANNEL_MODE, DEFAULT_LOW_LATENCY_MONITOR_MODE, DEFAULT_METRONOME_VOLUME, DEFAULT_OUTPUT_DEVICE_ID, loadAudioCalibration() (+9 more)

### Community 41 - "createAutoPitchClient"
Cohesion: 0.21
Nodes (7): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), buildAutoPitchCacheKey()

### Community 42 - "cloudClient.ts"
Cohesion: 0.13
Nodes (31): CloudUser, deleteCloudProject(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount(), putCloudProject() (+23 more)

### Community 43 - "fork.ts"
Cohesion: 0.21
Nodes (14): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Key Decisions & Staging for Next Steps, 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, WindowSegment, cloneAutomation(), cloneAutomationLane(), cloneClip() (+6 more)

### Community 44 - "ProjectsPage"
Cohesion: 0.09
Nodes (22): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, downloadRecordingAsset() (+14 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.17
Nodes (12): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Goals, Non-Functional Requirements, Non-Goals (+4 more)

### Community 46 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.09
Nodes (3): 4. Web MIDI・ピアノロール・MIDI 録音とライブ FX ルーティング, The Problem, AudioEnginePort

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "audioFileImport.ts"
Cohesion: 0.14
Nodes (23): AUDIO_FILE_INPUT_ACCEPT, AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, buildImportedAudioClipMeta(), BuildImportedAudioClipParams, decodeAudioFileForImport(), DecodedAudioImportResult (+15 more)

### Community 50 - "m2.test.ts"
Cohesion: 0.11
Nodes (20): FxDynamicsEqSection(), AUTOMATION_LOOP_RAMP_SEC, clamp(), clampFilterHz(), computeAmpCabinetCutoffHz(), computeAmpPreGain(), computeCompressorMakeupDb(), computeCompressorMakeupGain() (+12 more)

### Community 51 - "projectStore.ts"
Cohesion: 0.13
Nodes (24): createBlankProject(), createEmptyTrack(), createSeedProjects(), MAX_BPM, MIN_BPM, sanitizeTimeSignature(), canRedoProject(), canUndoProject() (+16 more)

### Community 52 - "AutomationOverlay.tsx"
Cohesion: 0.19
Nodes (18): AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), valueToY(), handleAddAtPlayhead(), handleAdjustValue() (+10 more)

### Community 53 - "createWebAudioEngine"
Cohesion: 0.06
Nodes (72): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 4. 480 PPQ Volume / Pan オートメーション設計, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング (+64 more)

### Community 54 - "seedProjects.ts"
Cohesion: 0.16
Nodes (12): handleCreatePattern(), BUILTIN_AUDIO_RECIPES, BuiltinAudioRecipe, BuiltinDrumHit, cloneMidiNotes(), createDefaultStepPattern(), makeSteps(), TRACK_COLOR_VALUE_SET (+4 more)

### Community 55 - "LatencyCalibrationModal.tsx"
Cohesion: 0.21
Nodes (11): clampManualLatencyOffsetMs(), MAX_MANUAL_LATENCY_OFFSET_MS, MIN_MANUAL_LATENCY_OFFSET_MS, AudioDeviceOption, INPUT_CHANNEL_OPTIONS, LATENCY_PRESETS, LatencyCalibrationModal(), commitDraft() (+3 more)

### Community 56 - "autoPitchClient.ts"
Cohesion: 0.20
Nodes (6): AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchWorkerPort, AutoPitchWorkerResponse, TrackAutoPitchParams

### Community 57 - "TimelineGrid"
Cohesion: 0.16
Nodes (24): TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback(), finishClipDrag(), finishRulerScrub(), getTickFromClientX() (+16 more)

### Community 58 - "fxAssetStore.ts"
Cohesion: 0.25
Nodes (9): deleteFxAsset(), FX_ASSET_DB_NAME, FX_ASSET_DB_VERSION, FX_ASSETS_STORE_NAME, FxCustomAssetKind, getDatabase(), isValidFxCustomAssetRecord(), listFxAssets() (+1 more)

### Community 59 - "projectsContext.ts"
Cohesion: 0.20
Nodes (12): AutomationOverlayProps, TrackHeaderRow, TrackHeaderRowProps, TrackKindIcon(), TRACK_COLOR_PALETTE, ProjectsContext, ProjectsContextValue, StorageNotice (+4 more)

### Community 60 - "stemSplitterDsp.ts"
Cohesion: 0.06
Nodes (38): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), PendingJob, SplitAudioResult, SplitStemOutput, StemSplitCancelledError (+30 more)

### Community 61 - "AiToolsPanel.tsx"
Cohesion: 0.08
Nodes (29): react-router-dom, requestSongstarter(), SongstarterResult, SongstarterSource, NewTrackModalContent(), handleAiSubmit(), runSongstarter(), NewTrackModalProps (+21 more)

### Community 63 - "autoPitchWorker.ts"
Cohesion: 0.14
Nodes (3): AutoPitchClient, AutoPitchQueueController, AutoPitchTrackStatus

### Community 64 - "StudioSessionProvider.tsx"
Cohesion: 0.08
Nodes (39): formatMicErrorNotice(), MicRecorderError, buildAudioCaptureConstraints(), ChannelModeGains, LowLatencyAudioTrackConstraints, MonoInputMixerHandle, RenderProjectMixdownOptions, CreateWebAudioEngineOptions (+31 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.05
Nodes (58): CloudStorageUsage, createBand(), createBandInvite(), deleteBand(), fetchCloudStorageUsage(), removeBandMember(), runCloudStorageGc(), updateBand() (+50 more)

### Community 66 - "exportCodec.ts"
Cohesion: 0.24
Nodes (12): @breezystack/lamejs@^1.2.7, @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), isLikelyMp3Bytes() (+4 more)

### Community 67 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 68 - "LoopsTab.tsx"
Cohesion: 0.33
Nodes (4): CATEGORIES, CategoryFilter, MOCK_LOOPS, MockLoopItem

### Community 69 - "cloudSync.ts"
Cohesion: 0.20
Nodes (12): AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES (+4 more)

### Community 70 - "Key Decisions & Staging for Next Steps"
Cohesion: 0.15
Nodes (11): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+3 more)

### Community 71 - "midiExport.ts"
Cohesion: 0.21
Nodes (17): appendEncodedEvents(), buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), collectTargetTrackEvents(), encoder, encodeVlq(), exportProjectToMidi() (+9 more)

### Community 72 - "App.tsx"
Cohesion: 0.17
Nodes (11): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+3 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.14
Nodes (33): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+25 more)

### Community 74 - "bands.ts"
Cohesion: 0.15
Nodes (23): BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated, BandMember, BandRole, BandValidationResult, isValidBandInviteToken(), MAX_BAND_DESCRIPTION_LENGTH (+15 more)

### Community 75 - "aiMastering.ts"
Cohesion: 0.20
Nodes (17): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), createSoftTapeSaturationCurve(), finiteOr(), isMasteringPreset(), isRecord() (+9 more)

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
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 82 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.21
Nodes (12): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Analysis, Ideal Final Result (IFR), 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ）, Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14） (+4 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "BottomDock.tsx"
Cohesion: 0.07
Nodes (27): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, react, AiToolsPanel, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback() (+19 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "FxSpaceSection.tsx"
Cohesion: 0.09
Nodes (38): lucide-react, formatAutoPitchStatus(), FxAutoPitchSection(), FxAutoPitchSectionProps, ACCENT_CLASS, FxCardAccent, FxModuleCard(), FxModuleCardProps (+30 more)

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
Cohesion: 0.14
Nodes (18): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), applyPwaUpdate(), BeforeInstallPromptEvent, createInitialSnapshot(), detectIosSafari() (+10 more)

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 100 - "TransportBar"
Cohesion: 0.15
Nodes (3): TransportBar(), commitBpm(), transportSyncLabel()

### Community 102 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 103 - "assets.ts"
Cohesion: 0.19
Nodes (15): ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState, canAccessAsset() (+7 more)

### Community 104 - "Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）"
Cohesion: 0.28
Nodes (9): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Target Files to Create/Modify, AudioEngineStatus, StudioTransportSnapshot, TransportPhase (+1 more)

### Community 107 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 108 - "m3_export.test.ts"
Cohesion: 0.24
Nodes (8): encodeStereoWav(), encodeStereoWav16(), floatToInt24(), parseChannelEvents(), ParsedTrackEvent, parseMtrkChunks(), readAscii(), readVlq()

### Community 110 - "wavCodec.ts"
Cohesion: 0.15
Nodes (13): createWavHeader(), DEFAULT_SILENCE_MIN_KEEP_SEC, DEFAULT_SILENCE_PAD_SEC, DEFAULT_SILENCE_THRESHOLD_DB, LatencyCompensationResult, MAX_LATENCY_COMPENSATION_SEC, MAX_TOTAL_LATENCY_COMPENSATION_SEC, TrimmedInt16Chunks (+5 more)

### Community 112 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.13
Nodes (13): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる, Detailed Implementation Plan, Goals, Non-Functional Requirements (+5 more)

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 731 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Project` connect `StudioSessionProvider.tsx` to `Project`, `webAudioEngine.ts`, `fx.ts`, `clampBpm`, `timebase.ts`, `m8_storage_opt.test.ts`, `StudioPage.tsx`, `Tick`, `cloudClient.ts`, `projectReducer.ts`, `cloudClient.ts`, `fork.ts`, `ProjectsPage`, `projectStore.ts`, `seedProjects.ts`, `projectsContext.ts`, `AiToolsPanel.tsx`, `StorageManagerModal.tsx`, `cloudSync.ts`, `Key Decisions & Staging for Next Steps`, `midiExport.ts`, `ExportShareModal.tsx`, `Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）`, `m3_export.test.ts`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09783183500793231 - nodes in this community are weakly interconnected._
- **Why does `react` connect `BottomDock.tsx` to `fxGraphBuilder.ts`, `fx.ts`, `Package Dependencies & Scripts`, `FxAmpCabSection.tsx`, `domain/collab.ts`, `timebase.ts`, `StudioPage.tsx`, `Tick`, `cloudClient.ts`, `cloudClient.ts`, `ProjectsPage`, `m2.test.ts`, `projectStore.ts`, `AutomationOverlay.tsx`, `LatencyCalibrationModal.tsx`, `projectsContext.ts`, `AiToolsPanel.tsx`, `StudioSessionProvider.tsx`, `StorageManagerModal.tsx`, `LoopsTab.tsx`, `cloudSync.ts`, `App.tsx`, `ExportShareModal.tsx`, `FxSpaceSection.tsx`, `useProjects`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Should `Project` be split into smaller, more focused modules?**
  _Cohesion score 0.05472636815920398 - nodes in this community are weakly interconnected._
- **Why does `Tick` connect `Tick` to `webAudioEngine.ts`, `fx.ts`, `clampBpm`, `timebase.ts`, `projectReducer.ts`, `fork.ts`, `audioFileImport.ts`, `projectStore.ts`, `AutomationOverlay.tsx`, `seedProjects.ts`, `projectsContext.ts`, `StudioSessionProvider.tsx`, `midiExport.ts`, `wavCodec.ts`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._