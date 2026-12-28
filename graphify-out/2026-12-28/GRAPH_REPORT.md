# Graph Report - studiofork-pwa  (2026-12-28)

## Corpus Check
- 207 files · ~258,068 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2648 nodes · 7567 edges · 124 communities (110 shown, 14 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 272 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6fd995c5`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- createAssetStore
- Project
- fx.ts
- Package Dependencies & Scripts
- worklet.js
- smoke.mjs
- Milestone 0 Base UI & PWA Design Spec
- TypeScript App Configuration
- TypeScript Test Configuration
- fxCustomAsset.ts
- TypeScript Node Configuration
- Oxlint Linter Configuration
- SVG Favicon Brand Icon
- Apple Touch PWA Icon
- PWA 192px App Icon
- PWA 512px App Icon
- PWA Maskable 512px Icon
- Root TypeScript Project References
- Graphify Agent Instructions
- micRecorder.ts
- namRuntime.ts
- cloudClient.ts
- offlineMixdown.ts
- jsonResponse
- aiSongstarterCore.ts
- automation.ts
- usePrAbPreview.ts
- autoPitchDsp.ts
- audioObjectStorage.ts
- m8_monitor_import.test.ts
- StudioPage.tsx
- createMockTransportClock
- useProjects
- StudioForkRecorderProcessor
- cloudClient.ts
- createAutoPitchQueueController
- webMidiAdapter.ts
- createMicRecorder
- projectReducer.ts
- m8_monitor_import.test.ts
- createAutoPitchClient
- cloudClient.ts
- Tick
- fxAssetStore.ts
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- AudioEnginePort
- createWebAudioEngine
- compilerOptions
- builtinSynthCache.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- FxAutoPitchSection.tsx
- webAudioEngine.ts
- timebase.ts
- bands.ts
- App.tsx
- m2.test.ts
- TimelineGrid
- ProjectsPage
- CollabForkTab.tsx
- stemSplitterDsp.ts
- reset-user-password.mjs
- TransportPort
- AutoPitchTrackStatus
- StudioSessionProvider.tsx
- StorageManagerModal.tsx
- Alternatives Considered
- Technical Plan (Architecture)
- sanitizeTrackFxSummary
- projectStore.ts
- registerPwa.ts
- createMemoryStorage
- fxExtended.ts
- routes/auth.ts
- HomePage.tsx
- synthesizeBlueprintFromDirection
- ExportShareModal.tsx
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- seedProjects.ts
- m8_monitor_import.test.ts
- WaveformCanvas.tsx
- abort
- m3_export.test.ts
- fx-dynamics-processor.js
- BottomDock.tsx
- synthPrimitives.ts
- intArrayFromString
- fxPresets.ts
- createMemoryStorage
- callRuntimeCallbacks
- Analysis
- assertAlive
- getEnvStrings
- useAuthSync
- constructor
- dbToLinear
- ai_songstarter.test.ts
- aiSongstarter.ts
- ExternalAssetStoragePort
- autoPitchWorker.ts
- createMidiRecordingSession
- MicRecorderPort
- Analysis
- wavCodec.ts
- createAutoPitchLruCache
- clipEdit.ts
- stemSplitterClient.ts
- AutoPitchLruCache
- git.ts
- assetStore.ts
- react
- monoInputMixer.ts
- createPolyVoicePool
- Alternatives Considered
- createStemSplitterClient
- AiToolsPanel.tsx
- BandReposSection.tsx
- WebMidiAdapter
- sanitizeSongstarterBlueprint
- studio.ts
- makeMemoryStorage

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 93 edges
2. `Project` - 61 edges
3. `jsonResponse()` - 60 edges
4. `handleApiRequest()` - 53 edges
5. `react` - 49 edges
6. `sanitizeProject()` - 48 edges
7. `Tick` - 44 edges
8. `projectReducer()` - 42 edges
9. `useProjects()` - 42 edges
10. `buildTrackFxChain()` - 41 edges

## Surprising Connections (you probably didn't know these)
- `2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_daw_dsp_midi.md → src/audio/webAudioEngine.ts
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (124 total, 14 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.12
Nodes (49): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), decodeAndCacheCustomIr(), ensureFxDynamicsWorklet(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getCachedCustomIrBuffer() (+41 more)

### Community 1 - "createAssetStore"
Cohesion: 0.12
Nodes (18): selectOrphanRecAssets(), AssetStoreError, classifyIdbError(), createAssetStore(), buildProtectedSet(), deleteRecordingInternal(), evictIfOverBudget(), getDatabase() (+10 more)

### Community 2 - "Project"
Cohesion: 0.12
Nodes (23): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive() (+15 more)

### Community 3 - "fx.ts"
Cohesion: 0.05
Nodes (54): FxPreset, AMP_CAB_Q, AMP_CURVE_SAMPLES, AMP_DC_BLOCK_HZ, AMP_HPF_HZ, AMP_HPF_Q, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES (+46 more)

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

### Community 10 - "fxCustomAsset.ts"
Cohesion: 0.13
Nodes (22): formatNamStatus(), handleIrFileChange(), handleNamFileChange(), FxAmpCabSectionProps, PendingFxAssetDelete, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS, CABINET_MODEL_OPTIONS (+14 more)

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

### Community 20 - "micRecorder.ts"
Cohesion: 0.18
Nodes (14): classifyMicError(), CreateMicRecorderOptions, formatMicErrorNotice(), MicRecorderError, MicRecorderErrorCode, buildAudioCaptureConstraints(), computeMaxRecordingSamples(), trimInt16Chunks() (+6 more)

### Community 21 - "namRuntime.ts"
Cohesion: 0.16
Nodes (9): BuildTrackFxChainOptions, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, NamNodeHandle, namWorkletContexts (+1 more)

### Community 22 - "cloudClient.ts"
Cohesion: 0.05
Nodes (52): closeSongPr(), createSongCommit(), createSongPr(), createSongPrReview(), deleteSongBranch(), fetchRepoOverview(), CHANGE_TAG_LABEL, formatShortTime() (+44 more)

### Community 23 - "offlineMixdown.ts"
Cohesion: 0.12
Nodes (25): renderRecipe(), applyAutomationOps(), computeProjectEndTick(), createAbortError(), MIXDOWN_RELEASE_TAIL_SEC, MIXDOWN_SAMPLE_RATE, MixdownResult, renderProjectMixdown() (+17 more)

### Community 24 - "jsonResponse"
Cohesion: 0.10
Nodes (45): buildInviteUrl(), clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, detectVersionConflict(), INVITE_TTL_MS, isValidInviteToken() (+37 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.10
Nodes (27): BASS_STYLES, buildBassNotesFromStyle(), buildDrumGridForGenre(), buildDrumGridFromStyle(), buildLeadNotesFromStyle(), buildScalePool(), CHORD_QUALITY_INTERVALS, ChordDegree (+19 more)

### Community 26 - "automation.ts"
Cohesion: 0.10
Nodes (36): Detailed Implementation Plan, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, Target Files to Create/Modify, WindowSegment, AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), AutomationOverlayProps (+28 more)

### Community 27 - "usePrAbPreview.ts"
Cohesion: 0.16
Nodes (21): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, PrAbPreviewController, PrAbSide (+13 more)

### Community 28 - "autoPitchDsp.ts"
Cohesion: 0.11
Nodes (17): AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ, AUTOPITCH_HOP_SEC, AUTOPITCH_SCALE_INTERVALS, AUTOPITCH_TARGET_ANALYSIS_SR, AutoPitchWorkerPort (+9 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.05
Nodes (67): CloudStorageShardUsage, ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState (+59 more)

### Community 30 - "m8_monitor_import.test.ts"
Cohesion: 0.13
Nodes (20): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, BuildImportedAudioClipParams, decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob(), isPcm16RiffWaveBytes() (+12 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.10
Nodes (29): ClipDragSession, ClipVisual, TimelineGridProps, WaveformCanvas, SiblingClipRange, CLIP_FADE_PRESET_SECS, isEditableElement(), StudioPage() (+21 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.20
Nodes (9): rebaseAnchor(), wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame() (+1 more)

### Community 33 - "useProjects"
Cohesion: 0.10
Nodes (25): BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip(), handleShiftPitch() (+17 more)

### Community 35 - "cloudClient.ts"
Cohesion: 0.09
Nodes (39): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage (+31 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.17
Nodes (14): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+6 more)

### Community 38 - "createMicRecorder"
Cohesion: 0.32
Nodes (7): createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), stopMediaStream()

### Community 39 - "projectReducer.ts"
Cohesion: 0.15
Nodes (27): Verification Plan, deleteAutomationPointInLane(), formatDuplicateTrackName(), ProjectAction, projectReducer(), ProjectsState, updateProject(), updateTrack() (+19 more)

### Community 40 - "m8_monitor_import.test.ts"
Cohesion: 0.20
Nodes (18): AudioCalibrationData, AudioCalibrationPatch, createDefaultCalibration(), DEFAULT_INPUT_CHANNEL_MODE, DEFAULT_LOW_LATENCY_MONITOR_MODE, DEFAULT_METRONOME_VOLUME, DEFAULT_OUTPUT_DEVICE_ID, loadAudioCalibration() (+10 more)

### Community 41 - "createAutoPitchClient"
Cohesion: 0.17
Nodes (10): AutoPitchClientOptions, createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), getOrComputeAutoPitchBuffer() (+2 more)

### Community 42 - "cloudClient.ts"
Cohesion: 0.14
Nodes (30): CloudUser, deleteCloudProject(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount(), putCloudProject() (+22 more)

### Community 43 - "Tick"
Cohesion: 0.14
Nodes (10): RawMidiEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, AutomationWindowSegment, MagneticDragResult, ActiveRecordedNote, MidiRecordingFinalResult (+2 more)

### Community 44 - "fxAssetStore.ts"
Cohesion: 0.21
Nodes (13): handleConfirmAssetDelete(), updateFxWithResume(), deleteFxAsset(), FX_ASSET_DB_NAME, FX_ASSET_DB_VERSION, FX_ASSETS_STORE_NAME, FxCustomAssetKind, getDatabase() (+5 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.14
Nodes (14): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Goals (+6 more)

### Community 47 - "createWebAudioEngine"
Cohesion: 0.13
Nodes (48): disposeFxChain(), buildTrackChain(), applyClipFadeEnvelope(), scheduleMetronomeClick(), createWebAudioEngine(), applyAutomationOps(), applyTrackBusParams(), cancelActiveSources() (+40 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "builtinSynthCache.ts"
Cohesion: 0.22
Nodes (11): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), computePeaksFromSamples() (+3 more)

### Community 50 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.17
Nodes (12): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる, Goals, Non-Functional Requirements, Non-Goals (+4 more)

### Community 51 - "FxAutoPitchSection.tsx"
Cohesion: 0.12
Nodes (23): formatAutoPitchStatus(), FxAutoPitchSection(), FxAutoPitchSectionProps, ACCENT_CLASS, FxCardAccent, FxModuleCard(), FxModuleCardProps, ParamControl() (+15 more)

### Community 52 - "webAudioEngine.ts"
Cohesion: 0.10
Nodes (21): FxChainHandle, createConfiguredAnalyser(), createStereoMeterTap(), disconnectMeterTap(), METER_CLIP_THRESHOLD, MeterAnalyserLike, MeterAudioContextLike, MeterNodeLike (+13 more)

### Community 53 - "timebase.ts"
Cohesion: 0.10
Nodes (12): TransportBar(), commitBpm(), transportSyncLabel(), assertValidTick(), DEFAULT_TIME_SIGNATURE, formatTimecode(), MAX_BPM, MIN_BPM (+4 more)

### Community 54 - "bands.ts"
Cohesion: 0.13
Nodes (25): BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated, BandMember, BandRole, BandValidationResult, isValidBandInviteToken(), MAX_BAND_DESCRIPTION_LENGTH (+17 more)

### Community 55 - "App.tsx"
Cohesion: 0.15
Nodes (11): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+3 more)

### Community 56 - "m2.test.ts"
Cohesion: 0.10
Nodes (15): AUTOMATION_LOOP_RAMP_SEC, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_MAX_SHIFT_SEMITONES, MAX_AUTOPITCH_DURATION_SEC, COUNT_IN_PREROLL_MS, DEFAULT_MIDI_NOTE_VELOCITY, deleteMidiNoteInClip(), MAX_MIDI_NOTES_PER_CLIP (+7 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.15
Nodes (26): TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback(), finishClipDrag(), finishRulerScrub(), getPlayheadSnapGrid() (+18 more)

### Community 58 - "ProjectsPage"
Cohesion: 0.11
Nodes (13): PreviewSeekTarget, formatUpdatedAt(), ProjectsPage(), closeOpenChoiceModal(), handleChoiceExportArchive(), handleForkAndOpen(), handleImportArchiveFile(), handleOpenAsIs() (+5 more)

### Community 59 - "CollabForkTab.tsx"
Cohesion: 0.07
Nodes (21): react-router-dom, createProjectComment(), deleteProjectComment(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator(), handleSubmitComment() (+13 more)

### Community 60 - "stemSplitterDsp.ts"
Cohesion: 0.11
Nodes (25): encodeStemToWav(), scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress, WorkerScope, computePeaksFromInt16Chunks(), applyMaskAndSynthesize() (+17 more)

### Community 61 - "reset-user-password.mjs"
Cohesion: 0.33
Nodes (5): args, bytesToHex(), hashPassword(), textEncoder, username

### Community 63 - "AutoPitchTrackStatus"
Cohesion: 0.12
Nodes (6): AutoPitchClient, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchQueueController, AutoPitchTrackStatus, TrackAutoPitchParams

### Community 64 - "StudioSessionProvider.tsx"
Cohesion: 0.10
Nodes (31): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, buildImportedAudioClipMeta(), DockTabDefinition, TrackDetailSheet(), isTrackAudible(), countProjectMidiNotes() (+23 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.11
Nodes (28): CloudStorageUsage, fetchCloudStorageUsage(), runCloudStorageGc(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), formatUpdatedAt() (+20 more)

### Community 66 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 67 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 68 - "sanitizeTrackFxSummary"
Cohesion: 0.28
Nodes (23): clampOrDefault(), finiteOrDefault(), isRecord(), mergeTrackFxPatch(), round1(), sanitizeTrackAmpParams(), sanitizeTrackAutoPitchParams(), sanitizeTrackCompressorParams() (+15 more)

### Community 69 - "projectStore.ts"
Cohesion: 0.24
Nodes (15): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, sanitizeGitBranchName(), sanitizeGitRepoId(), sanitizeTimeSignature(), backupCorruptRaw(), classifyStorageError(), createLocalProjectStore(), getStorage() (+7 more)

### Community 70 - "registerPwa.ts"
Cohesion: 0.12
Nodes (22): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), AuthModal(), AuthModalContent(), AuthMode, applyPwaUpdate() (+14 more)

### Community 72 - "fxExtended.ts"
Cohesion: 0.09
Nodes (30): ResolvedTrackAmpParams, AmpModelProfile, applyBiquadInPlace(), BiquadCoeffs, CABINET_SPECS, CabinetSpec, computeHighpassCoeffs(), computeLowpassCoeffs() (+22 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.12
Nodes (40): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+32 more)

### Community 74 - "HomePage.tsx"
Cohesion: 0.11
Nodes (30): createBand(), deleteBand(), removeBandMember(), updateBand(), buildBandInviteUrl(), BandListItem, BandReposSection, formatDate() (+22 more)

### Community 75 - "synthesizeBlueprintFromDirection"
Cohesion: 0.16
Nodes (17): chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), defaultStylesFor(), extractBpmFromPrompt(), formatChordName(), generateSongstarterBlueprint() (+9 more)

### Community 76 - "ExportShareModal.tsx"
Cohesion: 0.05
Nodes (65): @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav(), encodeStereoWav16() (+57 more)

### Community 78 - "_strftime"
Cohesion: 0.14
Nodes (19): addDays(), arraySum(), ___assert_fail(), ccall(), convertReturnValue(), onDone(), cwrap(), getCFunc() (+11 more)

### Community 79 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), assert(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), emscripten_realloc_buffer() (+9 more)

### Community 80 - "ExceptionInfo"
Cohesion: 0.17
Nodes (4): ___cxa_begin_catch(), ___cxa_find_matching_catch(), ___cxa_throw(), ExceptionInfo()

### Community 81 - "seedProjects.ts"
Cohesion: 0.12
Nodes (29): sanitizeBandId(), collectBandFolders(), getCanonicalSeedFingerprints(), groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH, MAX_PROJECT_TITLE_LENGTH, projectContentFingerprint() (+21 more)

### Community 82 - "m8_monitor_import.test.ts"
Cohesion: 0.09
Nodes (17): AMP_MODEL_PROFILES, initialProjectsState, SEED_DEMO_IDS, AUDIO_CALIBRATION_STORAGE_KEY, CORRUPT_BACKUP_KEY, STORE_KEY, MIN_CLIP_TICKS, PPQ (+9 more)

### Community 83 - "WaveformCanvas.tsx"
Cohesion: 0.27
Nodes (11): clamp01(), computeChannelPeak(), computePcmColumnMetrics(), computeVisibleWaveformSlice(), PcmColumnMetrics, VisibleWaveformSlice, VisibleWaveformSliceParams, audioBufferPeakCache (+3 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "m3_export.test.ts"
Cohesion: 0.32
Nodes (5): parseChannelEvents(), ParsedTrackEvent, parseMtrkChunks(), readAscii(), readVlq()

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "BottomDock.tsx"
Cohesion: 0.09
Nodes (15): lucide-react, AiToolsPanel, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback(), FxAutoPitchPanel (+7 more)

### Community 88 - "synthPrimitives.ts"
Cohesion: 0.21
Nodes (13): ActiveVoiceEntry, ClipFadeEnvelopeOptions, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleDrumRow(), scheduleHatCymbal(), scheduleKick() (+5 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "fxPresets.ts"
Cohesion: 0.14
Nodes (23): FxModulationSection(), ALL_OFF_PATCH, FX_PRESETS, PHASER_STAGE_OPTIONS, REVERB_MODE_OPTIONS, SYNC_DIVISION_OPTIONS, TREMOLO_WAVEFORM_OPTIONS, DEFAULT_AUTO_WAH_PARAMS (+15 more)

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 93 - "Analysis"
Cohesion: 0.12
Nodes (22): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR), Key Decisions & Staging for Next Steps (+14 more)

### Community 94 - "assertAlive"
Cohesion: 0.33
Nodes (6): assertAlive(), dispose(), expectedSampleRate(), freeScratch(), prewarm(), reset()

### Community 95 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 96 - "useAuthSync"
Cohesion: 0.16
Nodes (15): RenderProjectMixdownOptions, handleSubmit(), BandFolderGroup, GroupedBandProjects, AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES (+7 more)

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 99 - "ai_songstarter.test.ts"
Cohesion: 0.14
Nodes (11): SONGSTARTER_FOUR_BARS_TICKS, SongstarterBassStyle, SongstarterDensity, SongstarterDrumStyle, SongstarterLeadStyle, SongstarterNoteSpec, AiRouteModule, ALL_BASS_STYLES (+3 more)

### Community 100 - "aiSongstarter.ts"
Cohesion: 0.13
Nodes (17): AUDIO_FILE_INPUT_ACCEPT, requestSongstarter(), SongstarterResult, NewTrackModal(), NewTrackModalContent(), handleAiSubmit(), runSongstarter(), NewTrackModalProps (+9 more)

### Community 102 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 103 - "createMidiRecordingSession"
Cohesion: 0.23
Nodes (6): clampMidiPitch(), compareMidiNotes(), createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote(), upsertMidiNoteInClip()

### Community 104 - "MicRecorderPort"
Cohesion: 0.15
Nodes (7): The Problem, 1. 全体アーキテクチャと M1 からの拡張境界, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, Technical Plan (Architecture), MicRecorderInstance, MicRecorderPort

### Community 105 - "Analysis"
Cohesion: 0.15
Nodes (11): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+3 more)

### Community 106 - "wavCodec.ts"
Cohesion: 0.10
Nodes (22): clampManualLatencyOffsetMs(), DEFAULT_SILENCE_MIN_KEEP_SEC, DEFAULT_SILENCE_PAD_SEC, DEFAULT_SILENCE_THRESHOLD_DB, LatencyCompensationResult, MAX_LATENCY_COMPENSATION_SEC, MAX_MANUAL_LATENCY_OFFSET_MS, MAX_RECORDING_BYTES (+14 more)

### Community 108 - "clipEdit.ts"
Cohesion: 0.32
Nodes (12): clampClipFadeSec(), cloneClipForPaste(), cloneStepPattern(), getAudioClipSourceDurationSec(), getAudioClipWaveformRange(), getSafeSourceOffsetSec(), MagneticDragOptions, MagneticSnapKind (+4 more)

### Community 109 - "stemSplitterClient.ts"
Cohesion: 0.21
Nodes (8): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, StemSplitterWorkerRequest, StemSplitterWorkerResponse, StemSplitterWorkerResult, StemSplitMode

### Community 111 - "git.ts"
Cohesion: 0.17
Nodes (33): computeSongDiff(), isValidPrVerdict(), parseSongProjectSnapshot(), toDiffTrackEntry(), validateBranchName(), validateCommitMessage(), readJsonBody(), BranchRow (+25 more)

### Community 112 - "assetStore.ts"
Cohesion: 0.21
Nodes (9): DEFAULT_GC_GRACE_MS, REC_ASSET_PREFIX, ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreErrorCode, CachedRecBufferEntry, RECORDINGS_STORE_NAME, RecordingAssetMeta (+1 more)

### Community 113 - "react"
Cohesion: 0.22
Nodes (7): react, ModalFrameProps, TrackHeaderRow, TrackHeaderRowProps, TrackKindIcon(), TRACK_COLOR_PALETTE, FxCategory

### Community 114 - "monoInputMixer.ts"
Cohesion: 0.22
Nodes (6): ChannelModeGains, createMonoInputMixer(), createZeroLatencySoftClipCurve(), getChannelModeGains(), LowLatencyAudioTrackConstraints, MonoInputMixerHandle

### Community 116 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 117 - "createStemSplitterClient"
Cohesion: 0.57
Nodes (4): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker()

### Community 118 - "AiToolsPanel.tsx"
Cohesion: 0.11
Nodes (17): StemSplitCancelledError, SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleRunSongstarter(), handleRunSplitter(), formatSignedDb() (+9 more)

### Community 119 - "BandReposSection.tsx"
Cohesion: 0.40
Nodes (4): listBandRepos(), BandReposSection(), BandReposSectionProps, BandRepoSummary

### Community 121 - "sanitizeSongstarterBlueprint"
Cohesion: 0.67
Nodes (4): isRecord(), sanitizeDrumRow(), sanitizeNoteList(), sanitizeSongstarterBlueprint()

### Community 122 - "studio.ts"
Cohesion: 0.09
Nodes (28): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Key Decisions & Staging for Next Steps, cloneAutomation(), cloneAutomationLane(), cloneClip(), cloneNotes() (+20 more)

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 787 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `fxGraphBuilder.ts`, `Package Dependencies & Scripts`, `fxCustomAsset.ts`, `micRecorder.ts`, `cloudClient.ts`, `automation.ts`, `usePrAbPreview.ts`, `StudioPage.tsx`, `useProjects`, `cloudClient.ts`, `projectReducer.ts`, `cloudClient.ts`, `FxAutoPitchSection.tsx`, `timebase.ts`, `App.tsx`, `ProjectsPage`, `CollabForkTab.tsx`, `StudioSessionProvider.tsx`, `StorageManagerModal.tsx`, `registerPwa.ts`, `HomePage.tsx`, `ExportShareModal.tsx`, `WaveformCanvas.tsx`, `BottomDock.tsx`, `aiSongstarter.ts`, `wavCodec.ts`, `AiToolsPanel.tsx`, `BandReposSection.tsx`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12159329140461216 - nodes in this community are weakly interconnected._
- **Why does `useProjects()` connect `useProjects` to `fxGraphBuilder.ts`, `cloudClient.ts`, `automation.ts`, `StudioPage.tsx`, `cloudClient.ts`, `timebase.ts`, `TimelineGrid`, `ProjectsPage`, `CollabForkTab.tsx`, `StudioSessionProvider.tsx`, `StorageManagerModal.tsx`, `registerPwa.ts`, `HomePage.tsx`, `ExportShareModal.tsx`, `BottomDock.tsx`, `AiToolsPanel.tsx`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `createAssetStore` be split into smaller, more focused modules?**
  _Cohesion score 0.12183908045977011 - nodes in this community are weakly interconnected._
- **Why does `Project` connect `useAuthSync` to `Project`, `micRecorder.ts`, `offlineMixdown.ts`, `usePrAbPreview.ts`, `StudioPage.tsx`, `useProjects`, `cloudClient.ts`, `projectReducer.ts`, `cloudClient.ts`, `webAudioEngine.ts`, `m2.test.ts`, `ProjectsPage`, `StudioSessionProvider.tsx`, `StorageManagerModal.tsx`, `projectStore.ts`, `ExportShareModal.tsx`, `AssetStorePort`, `seedProjects.ts`, `m8_monitor_import.test.ts`, `m3_export.test.ts`, `Analysis`, `aiSongstarter.ts`, `Analysis`, `assetStore.ts`, `studio.ts`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._