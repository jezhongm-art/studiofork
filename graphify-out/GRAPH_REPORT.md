# Graph Report - studiofork-pwa  (2026-12-27)

## Corpus Check
- 193 files · ~228,265 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2428 nodes · 6932 edges · 117 communities (98 shown, 19 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 265 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `33ad3b84`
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
- HomePage.tsx
- projects.ts
- domain/collab.ts
- aiSongstarterCore.ts
- timebase.ts
- seedProjects.ts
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
- m7_home_folders.test.ts
- createAutoPitchClient
- cloudClient.ts
- applyTrackBusParams
- ProjectsPage
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- AutoPitchLruCache
- compilerOptions
- audioFileImport.ts
- FxAutoPitchPanel.tsx
- projectStore.ts
- AutomationOverlay.tsx
- createWebAudioEngine
- fxPresets.ts
- Project
- synthPrimitives.ts
- TimelineGrid
- ProjectStorePort
- TimelineGrid.tsx
- stemSplitterDsp.ts
- AiToolsPanel.tsx
- TransportPort
- autoPitchWorker.ts
- StudioSessionProvider.tsx
- StorageManagerModal.tsx
- exportCodec.ts
- createMidiRecordingSession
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
- splitWindowSegments
- PianoRollPanel.tsx
- abort
- createAutoPitchLruCache
- fx-dynamics-processor.js
- BottomDock.tsx
- createPolyVoicePool
- intArrayFromString
- FxSpaceSection.tsx
- NewTrackModal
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
- namRuntime.ts
- Alternatives Considered
- m3_export.test.ts
- createStemSplitterClient
- wavCodec.ts
- AudioTransportPort
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- makeMemoryStorage
- createMemoryStorage
- createMemoryStorage
- createMemoryStorage

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 88 edges
2. `Project` - 60 edges
3. `jsonResponse()` - 46 edges
4. `react` - 46 edges
5. `Tick` - 44 edges
6. `sanitizeProject()` - 43 edges
7. `handleApiRequest()` - 41 edges
8. `buildTrackFxChain()` - 41 edges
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
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (117 total, 19 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.09
Nodes (36): AUTOWAH_PROCESSOR_NAME, cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache, NOISE_GATE_PROCESSOR_NAME (+28 more)

### Community 1 - "Project"
Cohesion: 0.05
Nodes (52): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive() (+44 more)

### Community 2 - "webAudioEngine.ts"
Cohesion: 0.12
Nodes (27): disposeFxChain(), FxChainHandle, applyAutomationOps(), buildTrackChain(), createAbortError(), MIXDOWN_RELEASE_TAIL_SEC, MIXDOWN_SAMPLE_RATE, MixdownResult (+19 more)

### Community 3 - "fx.ts"
Cohesion: 0.05
Nodes (55): Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, FxPreset, AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, clamp(), COMP_ATTACK_MS (+47 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.05
Nodes (48): dependencies, @breezystack/lamejs@^1.2.7, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, devDependencies (+40 more)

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
Cohesion: 0.12
Nodes (24): handleIrFileChange(), handleNamFileChange(), formatMiB(), MAX_CUSTOM_ASSET_NAME_LENGTH, MAX_IR_DURATION_SEC, MAX_IR_FILE_BYTES, MAX_NAM_FILE_BYTES, sanitizeCustomAssetName() (+16 more)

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
Cohesion: 0.19
Nodes (30): isValidBandInviteToken(), isValidInviteToken(), verifyCsrf(), handleAcceptBandInvite(), handleCreateBandInvite(), handleDeleteBand(), handleGetBandInvitePreview(), handleRemoveBandMember() (+22 more)

### Community 21 - "fxExtended.ts"
Cohesion: 0.11
Nodes (45): clampOrDefault(), finiteOrDefault(), isRecord(), mergeTrackFxPatch(), round1(), sanitizeTrackAmpParams(), sanitizeTrackAutoPitchParams(), sanitizeTrackCompressorParams() (+37 more)

### Community 22 - "HomePage.tsx"
Cohesion: 0.09
Nodes (26): createBand(), createBandInvite(), deleteBand(), removeBandMember(), updateBand(), BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated (+18 more)

### Community 23 - "projects.ts"
Cohesion: 0.29
Nodes (11): extractReferencedRecAssetIdsFromPayloadJson(), PROJECT_ID_PATTERN, handleDeleteProject(), handleGetPublicProject(), handleListProjects(), handlePutProject(), parseProjectPayload(), ProjectRow (+3 more)

### Community 24 - "domain/collab.ts"
Cohesion: 0.09
Nodes (30): createProjectComment(), createProjectInvite(), deleteProjectComment(), removeProjectCollaborator(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator() (+22 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.12
Nodes (27): buildDrumGridForGenre(), ChordDegree, chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), extractBpmFromPrompt(), formatChordName() (+19 more)

### Community 26 - "timebase.ts"
Cohesion: 0.15
Nodes (32): Verification Plan, collectScheduledEvents(), computeLatencyCompensation(), trimInt16Chunks(), clampClipFadeSec(), cloneClipForPaste(), cloneStepPattern(), getAudioClipSourceDurationSec() (+24 more)

### Community 27 - "seedProjects.ts"
Cohesion: 0.13
Nodes (37): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, handleCreatePattern(), sanitizeBandId(), collectBandFolders(), getCanonicalSeedFingerprints(), groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH (+29 more)

### Community 28 - "m2.test.ts"
Cohesion: 0.09
Nodes (27): Verification Plan, getOrComputeAutoPitchBuffer(), AUTOMATION_LOOP_RAMP_SEC, analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ (+19 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.07
Nodes (45): CLOUD_GC_GRACE_MS, computeUserStorageLimitBytes(), D1_SHARD_BACKENDS, D1_SHARD_SET, D1ShardBackend, isD1ShardBackend(), MAX_SINGLE_DB_BYTES, MAX_USER_STORAGE_CAP_BYTES (+37 more)

### Community 30 - "builtinSynthCache.ts"
Cohesion: 0.19
Nodes (13): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), renderRecipe() (+5 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.13
Nodes (24): fetchProjectCollab(), TrackDetailSheet(), CLIP_FADE_PRESET_SECS, ExportShareModal, isEditableElement(), StudioPage(), StudioWorkspace(), useProjects() (+16 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "Tick"
Cohesion: 0.14
Nodes (11): BuildImportedAudioClipParams, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment, AutomationWindowSegment (+3 more)

### Community 35 - "cloudClient.ts"
Cohesion: 0.12
Nodes (29): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage (+21 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.17
Nodes (14): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+6 more)

### Community 38 - "micRecorder.ts"
Cohesion: 0.05
Nodes (55): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), CreateMicRecorderOptions (+47 more)

### Community 39 - "projectReducer.ts"
Cohesion: 0.12
Nodes (27): computeProjectEndTick(), deleteAutomationPointInLane(), upsertAutomationPointInLane(), sanitizeProjectTitle(), computeMagneticDragTick(), countProjectMidiNotes(), deleteMidiNoteInClip(), ProjectAction (+19 more)

### Community 40 - "m7_home_folders.test.ts"
Cohesion: 0.37
Nodes (13): useBandFolders(), addBandFolder(), BAND_FOLDERS_STORE_KEY, emitChange(), getBandFoldersSnapshot(), listeners, loadBandFolders(), normalizeFolderList() (+5 more)

### Community 41 - "createAutoPitchClient"
Cohesion: 0.21
Nodes (7): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), buildAutoPitchCacheKey()

### Community 42 - "cloudClient.ts"
Cohesion: 0.14
Nodes (29): CloudUser, deleteCloudProject(), downloadRecordingAsset(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount() (+21 more)

### Community 43 - "applyTrackBusParams"
Cohesion: 0.26
Nodes (15): decodeAndCacheCustomIr(), ensureFxDynamicsWorklet(), getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), applyAutomationOps(), applyTrackBusParams(), createFxBranch(), emitNamStatuses() (+7 more)

### Community 44 - "ProjectsPage"
Cohesion: 0.10
Nodes (18): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, SongstarterApplyMode (+10 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.12
Nodes (17): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する (+9 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "audioFileImport.ts"
Cohesion: 0.14
Nodes (24): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, buildImportedAudioClipMeta(), decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob(), isRiffWaveBytes() (+16 more)

### Community 50 - "FxAutoPitchPanel.tsx"
Cohesion: 0.31
Nodes (19): buildTrackFxChain(), FxAmpCabSection(), FxAutoPitchPanel(), handleConfirmAssetDelete(), updateFxWithResume(), computeFxTopologyKey(), isAmpActive(), isCompressorActive() (+11 more)

### Community 51 - "projectStore.ts"
Cohesion: 0.14
Nodes (22): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Key Decisions & Staging for Next Steps, Non-Functional Requirements, DEFAULT_SEED_MIDI_NOTES, assertValidTick(), sanitizeTimeSignature(), backupCorruptRaw(), classifyStorageError() (+14 more)

### Community 52 - "AutomationOverlay.tsx"
Cohesion: 0.12
Nodes (26): react, AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), AutomationOverlayProps, buildPolylinePoints(), clientYToValue(), DragState (+18 more)

### Community 53 - "createWebAudioEngine"
Cohesion: 0.16
Nodes (37): createZeroLatencySoftClipCurve(), createWebAudioEngine(), cancelActiveSources(), clearStallProbe(), computeAudioLiveTick(), disconnectMonitorNode(), disconnectNodes(), disposeTrackBus() (+29 more)

### Community 54 - "fxPresets.ts"
Cohesion: 0.12
Nodes (25): formatNamStatus(), FxAmpCabSectionProps, PendingFxAssetDelete, ALL_OFF_PATCH, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS, CABINET_MODEL_OPTIONS, FX_PRESETS (+17 more)

### Community 55 - "Project"
Cohesion: 0.21
Nodes (13): Key Decisions & Staging for Next Steps, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, RenderProjectMixdownOptions, BandFolderGroup, GroupedBandProjects, ProjectUndoEntry, UseAudioFileImporterParams, UseAudioInputMonitorParams (+5 more)

### Community 56 - "synthPrimitives.ts"
Cohesion: 0.16
Nodes (16): ActiveVoiceEntry, ClipFadeEnvelopeOptions, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleDrumRow(), scheduleHatCymbal(), scheduleKick() (+8 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.16
Nodes (23): TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback(), finishClipDrag(), finishRulerScrub(), getTickFromClientX() (+15 more)

### Community 59 - "TimelineGrid.tsx"
Cohesion: 0.16
Nodes (14): lucide-react, ClipDragSession, ClipVisual, TimelineGridProps, TrackHeaderRow, TrackHeaderRowProps, TrackKindIcon(), WaveformCanvas (+6 more)

### Community 60 - "stemSplitterDsp.ts"
Cohesion: 0.08
Nodes (31): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress (+23 more)

### Community 61 - "AiToolsPanel.tsx"
Cohesion: 0.10
Nodes (25): AUDIO_FILE_INPUT_ACCEPT, requestSongstarter(), SongstarterResult, SongstarterSource, NewTrackModalProps, NewTrackModalTab, TRACK_KIND_OPTIONS, AI_TOOL_LABELS (+17 more)

### Community 63 - "autoPitchWorker.ts"
Cohesion: 0.09
Nodes (9): AutoPitchClient, AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchQueueController, AutoPitchWorkerPort, AutoPitchWorkerResponse, AutoPitchTrackStatus (+1 more)

### Community 64 - "StudioSessionProvider.tsx"
Cohesion: 0.15
Nodes (19): WebMidiAdapter, transportSyncLabel(), CopiedClipState, LiveMidiTarget, StudioSessionContext, StudioSessionContextValue, DEFAULT_PX_PER_BEAT, MAX_PX_PER_BEAT (+11 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.11
Nodes (28): CloudStorageUsage, fetchCloudStorageUsage(), runCloudStorageGc(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), formatUpdatedAt() (+20 more)

### Community 66 - "exportCodec.ts"
Cohesion: 0.19
Nodes (16): buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav(), encodeStereoWav16(), floatToInt24() (+8 more)

### Community 67 - "createMidiRecordingSession"
Cohesion: 0.11
Nodes (17): ActiveRecordedNote, clampMidiPitch(), compareMidiNotes(), COUNT_IN_PREROLL_MS, createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote(), DEFAULT_MIDI_NOTE_VELOCITY (+9 more)

### Community 68 - "LoopsTab.tsx"
Cohesion: 0.08
Nodes (15): CATEGORIES, CategoryFilter, LoopsTab(), handleAddLoop(), DRAWER_TABS, DrawerTabDefinition, RightDrawer(), RightDrawerProps (+7 more)

### Community 69 - "cloudSync.ts"
Cohesion: 0.21
Nodes (12): handleSubmit(), AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES, mergeCloudProjects(), MergeCloudProjectsResult, shouldSkipAutoPushForUser() (+4 more)

### Community 70 - "Key Decisions & Staging for Next Steps"
Cohesion: 0.15
Nodes (11): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+3 more)

### Community 71 - "midiExport.ts"
Cohesion: 0.23
Nodes (16): appendEncodedEvents(), buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), collectTargetTrackEvents(), encoder, encodeVlq(), exportProjectToMidi() (+8 more)

### Community 72 - "App.tsx"
Cohesion: 0.15
Nodes (11): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+3 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.14
Nodes (34): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+26 more)

### Community 74 - "bands.ts"
Cohesion: 0.28
Nodes (12): validateBandDescription(), validateBandName(), handleCreateSubmit(), BandAuthedUser, BandMemberRow, BandRow, buildBandSummary(), fetchBandSummary() (+4 more)

### Community 75 - "aiMastering.ts"
Cohesion: 0.21
Nodes (16): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MASTERING_PRESET_LIST (+8 more)

### Community 76 - "ExportShareModal.tsx"
Cohesion: 0.14
Nodes (15): MidiFileFormat, MixdownPhase, ExportFormat, ExportScope, ExportShareModal(), handleSubmit(), ExportShareModalProps, isAbortError() (+7 more)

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

### Community 82 - "splitWindowSegments"
Cohesion: 0.12
Nodes (15): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+7 more)

### Community 83 - "PianoRollPanel.tsx"
Cohesion: 0.17
Nodes (10): PianoRollPanel, BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip() (+2 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "BottomDock.tsx"
Cohesion: 0.07
Nodes (25): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, AiToolsPanel, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback() (+17 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "FxSpaceSection.tsx"
Cohesion: 0.10
Nodes (31): formatAutoPitchStatus(), FxAutoPitchSection(), FxAutoPitchSectionProps, ACCENT_CLASS, FxCardAccent, FxModuleCard(), FxModuleCardProps, ParamControl() (+23 more)

### Community 91 - "NewTrackModal"
Cohesion: 0.40
Nodes (4): NewTrackModal(), NewTrackModalContent(), handleAiSubmit(), runSongstarter()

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
Cohesion: 0.10
Nodes (25): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), AuthModal(), AuthModalContent(), AuthMode, ExportShareModalContent() (+17 more)

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 102 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 103 - "assets.ts"
Cohesion: 0.19
Nodes (15): ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState, canAccessAsset() (+7 more)

### Community 104 - "Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）"
Cohesion: 0.24
Nodes (10): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Target Files to Create/Modify, AudioEngineStatus, RecordingAssetRecord, StudioTransportSnapshot (+2 more)

### Community 105 - "MicRecorderPort"
Cohesion: 0.18
Nodes (6): The Problem, 1. 全体アーキテクチャと M1 からの拡張境界, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, Technical Plan (Architecture), MicRecorderPort

### Community 106 - "namRuntime.ts"
Cohesion: 0.16
Nodes (9): BuildTrackFxChainOptions, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, NamNodeHandle, namWorkletContexts (+1 more)

### Community 107 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 108 - "m3_export.test.ts"
Cohesion: 0.32
Nodes (5): parseChannelEvents(), ParsedTrackEvent, parseMtrkChunks(), readAscii(), readVlq()

### Community 109 - "createStemSplitterClient"
Cohesion: 0.27
Nodes (7): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), StemSplitCancelledError, handleRunSplitter(), stripFileExtension()

### Community 110 - "wavCodec.ts"
Cohesion: 0.11
Nodes (18): encodeStemToWav(), computePeaksFromInt16Chunks(), createWavHeader(), DEFAULT_SILENCE_MIN_KEEP_SEC, DEFAULT_SILENCE_PAD_SEC, DEFAULT_SILENCE_THRESHOLD_DB, LatencyCompensationResult, MAX_LATENCY_COMPENSATION_SEC (+10 more)

### Community 112 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.15
Nodes (13): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる, Detailed Implementation Plan, Goals, Non-Goals (+5 more)

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 727 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **19 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `BottomDock()` connect `BottomDock.tsx` to `StudioPage.tsx`, `Project`, `splitWindowSegments`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09388335704125178 - nodes in this community are weakly interconnected._
- **Why does `sanitizeProject()` connect `projectStore.ts` to `Project`, `fx.ts`, `fxExtended.ts`, `timebase.ts`, `seedProjects.ts`, `m2.test.ts`, `StudioPage.tsx`, `projectReducer.ts`, `cloudClient.ts`, `ProjectsPage`, `AutomationOverlay.tsx`, `fxPresets.ts`, `Project`, `cloudSync.ts`, `aiMastering.ts`, `splitWindowSegments`, `BottomDock.tsx`, `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）`, `wavCodec.ts`, `StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Should `Project` be split into smaller, more focused modules?**
  _Cohesion score 0.052429667519181586 - nodes in this community are weakly interconnected._
- **Why does `react` connect `AutomationOverlay.tsx` to `Package Dependencies & Scripts`, `HomePage.tsx`, `domain/collab.ts`, `seedProjects.ts`, `StudioPage.tsx`, `cloudClient.ts`, `micRecorder.ts`, `m7_home_folders.test.ts`, `cloudClient.ts`, `ProjectsPage`, `audioFileImport.ts`, `FxAutoPitchPanel.tsx`, `fxPresets.ts`, `TimelineGrid.tsx`, `AiToolsPanel.tsx`, `StudioSessionProvider.tsx`, `StorageManagerModal.tsx`, `LoopsTab.tsx`, `App.tsx`, `ExportShareModal.tsx`, `PianoRollPanel.tsx`, `BottomDock.tsx`, `FxSpaceSection.tsx`, `useProjects`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._