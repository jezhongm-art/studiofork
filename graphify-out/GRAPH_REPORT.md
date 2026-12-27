# Graph Report - studiofork-pwa  (2026-12-27)

## Corpus Check
- 204 files · ~250,892 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2591 nodes · 7434 edges · 119 communities (110 shown, 9 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 271 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8b984c09`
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
- micRecorder.ts
- namRuntime.ts
- projectStore.ts
- projects.ts
- CollabForkTab.tsx
- aiSongstarterCore.ts
- automation.ts
- ProjectsPage.tsx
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
- lucide-react
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- AudioEnginePort
- webAudioEngine.ts
- compilerOptions
- builtinSynthCache.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- m7_home_folders.test.ts
- assetStore.ts
- createWebAudioEngine
- index.ts
- App.tsx
- ProjectsProvider.tsx
- TimelineGrid
- ProjectsPage
- TransportBar
- stemSplitterDsp.ts
- webAudioEngine.ts
- TransportPort
- AutoPitchTrackStatus
- StudioSessionProvider.tsx
- StorageManagerModal.tsx
- Alternatives Considered
- Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）
- aiSongstarter.ts
- MicRecorderPort
- registerPwa.ts
- applyTrackBusParams
- fxExtended.ts
- routes/auth.ts
- HomePage.tsx
- TimelineGrid.tsx
- ExportShareModal.tsx
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- seedProjects.ts
- m3_export.test.ts
- midiExport.ts
- abort
- exportCodec.ts
- fx-dynamics-processor.js
- AiToolsPanel.tsx
- synthPrimitives.ts
- intArrayFromString
- studio.ts
- createMidiRecordingSession
- callRuntimeCallbacks
- collectScheduledEvents
- assertAlive
- getEnvStrings
- useAuthSync
- constructor
- dbToLinear
- aiMastering.ts
- NewTrackModal.tsx
- externalStoragePort.ts
- autoPitchWorker.ts
- resolveTrackAutoPitchParams
- createMemoryStorage
- Analysis
- wavCodec.ts
- createAutoPitchLruCache
- timebase.ts
- AutoPitchQueueController
- AutoPitchLruCache
- git.ts
- react-router-dom
- useStudioSession
- createPolyVoicePool
- createStemSplitterClient
- WaveformCanvas.tsx
- isPanAutomationActive
- fork.ts

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 93 edges
2. `Project` - 61 edges
3. `jsonResponse()` - 60 edges
4. `handleApiRequest()` - 53 edges
5. `react` - 48 edges
6. `sanitizeProject()` - 46 edges
7. `Tick` - 44 edges
8. `useProjects()` - 42 edges
9. `projectReducer()` - 42 edges
10. `buildTrackFxChain()` - 41 edges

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

## Communities (119 total, 9 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.11
Nodes (50): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+42 more)

### Community 1 - "createAssetStore"
Cohesion: 0.13
Nodes (16): AssetStoreError, classifyIdbError(), createAssetStore(), buildProtectedSet(), deleteRecordingInternal(), evictIfOverBudget(), getDatabase(), listRecordingMetaInternal() (+8 more)

### Community 2 - "Project"
Cohesion: 0.11
Nodes (28): ExportShareModalProps, ProjectRowEntry, ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord() (+20 more)

### Community 3 - "fx.ts"
Cohesion: 0.06
Nodes (49): AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, clamp(), clampOrDefault(), COMP_ATTACK_MS, COMP_ATTACK_SEC (+41 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.07
Nodes (37): devDependencies, @cloudflare/workers-types@^5.20261217.1, oxlint@^1.97.0, @types/node@^26.6.12, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@~7.0.2, vite@^8.4.3 (+29 more)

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
Cohesion: 0.08
Nodes (39): formatNamStatus(), FxAmpCabSection(), handleIrFileChange(), handleNamFileChange(), FxAmpCabSectionProps, PendingFxAssetDelete, handleConfirmAssetDelete(), updateFxWithResume() (+31 more)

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
Cohesion: 0.13
Nodes (18): classifyMicError(), CreateMicRecorderOptions, formatMicErrorNotice(), MicRecorderError, MicRecorderErrorCode, buildAudioCaptureConstraints(), ChannelModeGains, createMonoInputMixer() (+10 more)

### Community 21 - "namRuntime.ts"
Cohesion: 0.16
Nodes (9): BuildTrackFxChainOptions, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, NamNodeHandle, namWorkletContexts (+1 more)

### Community 22 - "projectStore.ts"
Cohesion: 0.19
Nodes (18): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, Target Files to Create/Modify, WindowSegment, midiPitchToHz(), sanitizeTimeSignature(), backupCorruptRaw(), classifyStorageError() (+10 more)

### Community 23 - "projects.ts"
Cohesion: 0.31
Nodes (9): extractReferencedRecAssetIdsFromPayloadJson(), PROJECT_ID_PATTERN, AuthedUser, handleDeleteProject(), handlePutProject(), parseProjectPayload(), ProjectRow, deleteProjectAudioAssets() (+1 more)

### Community 24 - "CollabForkTab.tsx"
Cohesion: 0.09
Nodes (30): createProjectComment(), deleteProjectComment(), fetchProjectCollab(), removeProjectCollaborator(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator() (+22 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.15
Nodes (23): buildDrumGridForGenre(), ChordDegree, chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), extractBpmFromPrompt(), formatChordName() (+15 more)

### Community 26 - "automation.ts"
Cohesion: 0.11
Nodes (29): lucide-react, AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), valueToY(), AutomationMobileEditor() (+21 more)

### Community 27 - "ProjectsPage.tsx"
Cohesion: 0.21
Nodes (11): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, SongstarterApplyMode (+3 more)

### Community 28 - "autoPitchDsp.ts"
Cohesion: 0.12
Nodes (22): Verification Plan, analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ, AUTOPITCH_HOP_SEC (+14 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.06
Nodes (58): CloudStorageShardUsage, ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState (+50 more)

### Community 30 - "m8_monitor_import.test.ts"
Cohesion: 0.10
Nodes (27): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, BuildImportedAudioClipParams, decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob(), isPcm16RiffWaveBytes() (+19 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.07
Nodes (31): DRAWER_TABS, DrawerTabDefinition, GitWorkflowTab, RightDrawer(), RightDrawerProps, CLIP_FADE_PRESET_SECS, ExportShareModal, isEditableElement() (+23 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "useProjects"
Cohesion: 0.10
Nodes (33): buildImportedAudioClipMeta(), ContextAdaptiveEditor(), PianoRollPanel, BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch() (+25 more)

### Community 35 - "cloudClient.ts"
Cohesion: 0.10
Nodes (37): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage (+29 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.13
Nodes (15): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+7 more)

### Community 38 - "createMicRecorder"
Cohesion: 0.29
Nodes (8): createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), stopMediaStream(), float32ToInt16()

### Community 39 - "projectReducer.ts"
Cohesion: 0.15
Nodes (24): deleteAutomationPointInLane(), upsertAutomationPointInLane(), sanitizeProjectTitle(), moveClipToTick(), formatDuplicateTrackName(), countProjectMidiNotes(), deleteMidiNoteInClip(), upsertMidiNoteInClip() (+16 more)

### Community 40 - "m8_monitor_import.test.ts"
Cohesion: 0.23
Nodes (18): clampManualLatencyOffsetMs(), AUDIO_CALIBRATION_STORAGE_KEY, AudioCalibrationPatch, computeTapCalibrationOffsetMs(), createDefaultCalibration(), DEFAULT_METRONOME_VOLUME, DEFAULT_OUTPUT_DEVICE_ID, loadAudioCalibration() (+10 more)

### Community 41 - "createAutoPitchClient"
Cohesion: 0.17
Nodes (10): AutoPitchClientOptions, createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), getOrComputeAutoPitchBuffer() (+2 more)

### Community 42 - "cloudClient.ts"
Cohesion: 0.14
Nodes (29): CloudUser, deleteCloudProject(), downloadRecordingAsset(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount() (+21 more)

### Community 43 - "Tick"
Cohesion: 0.08
Nodes (23): DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, DragState, MagneticDragOptions, MagneticDragResult (+15 more)

### Community 44 - "lucide-react"
Cohesion: 0.17
Nodes (17): formatAutoPitchStatus(), FxAutoPitchSection(), FxAutoPitchSectionProps, ACCENT_CLASS, FxCardAccent, FxModuleCard(), FxModuleCardProps, ParamControl() (+9 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.13
Nodes (15): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Goals (+7 more)

### Community 47 - "webAudioEngine.ts"
Cohesion: 0.10
Nodes (30): FxChainHandle, applyAutomationOps(), buildTrackChain(), computeProjectEndTick(), createAbortError(), MIXDOWN_RELEASE_TAIL_SEC, MIXDOWN_SAMPLE_RATE, MixdownResult (+22 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "builtinSynthCache.ts"
Cohesion: 0.25
Nodes (10): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), renderRecipe() (+2 more)

### Community 50 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.09
Nodes (23): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+15 more)

### Community 51 - "m7_home_folders.test.ts"
Cohesion: 0.16
Nodes (25): BandFolderGroup, collectBandFolders(), getCanonicalSeedFingerprints(), GroupedBandProjects, groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH, MAX_PROJECT_TITLE_LENGTH (+17 more)

### Community 52 - "assetStore.ts"
Cohesion: 0.19
Nodes (11): DEFAULT_GC_GRACE_MS, REC_ASSET_PREFIX, selectOrphanRecAssets(), ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreErrorCode, CachedRecBufferEntry, isValidStoredRecord() (+3 more)

### Community 53 - "createWebAudioEngine"
Cohesion: 0.22
Nodes (29): createWebAudioEngine(), cancelActiveSources(), clearStallProbe(), computeAudioLiveTick(), disconnectMonitorNode(), emitFrame(), emitSnapshot(), engageFallbackClock() (+21 more)

### Community 54 - "index.ts"
Cohesion: 0.12
Nodes (47): BAND_ID_PATTERN, isValidBandInviteToken(), validateBandDescription(), validateBandName(), isValidInviteToken(), handleCreateSubmit(), generateSessionToken(), verifyCsrf() (+39 more)

### Community 55 - "App.tsx"
Cohesion: 0.15
Nodes (11): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+3 more)

### Community 56 - "ProjectsProvider.tsx"
Cohesion: 0.22
Nodes (15): AutomationOverlayProps, ProjectsContext, ProjectsContextValue, StorageNotice, ProjectsProviderProps, AutomationLaneKind, AutomationPoint, LoopRange (+7 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.15
Nodes (24): TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback(), finishClipDrag(), finishRulerScrub(), getTickFromClientX() (+16 more)

### Community 58 - "ProjectsPage"
Cohesion: 0.14
Nodes (8): ProjectsPage(), closeOpenChoiceModal(), handleChoiceExportArchive(), handleForkAndOpen(), handleImportArchiveFile(), handleOpenAsIs(), resolveProjectBandName(), SlimSeekBar()

### Community 59 - "TransportBar"
Cohesion: 0.11
Nodes (8): TransportBar(), commitBpm(), transportSyncLabel(), isTrackAudible(), MAX_BPM, SUPPORTED_TIME_SIGNATURES, MAX_PX_PER_BEAT, MIN_PX_PER_BEAT

### Community 60 - "stemSplitterDsp.ts"
Cohesion: 0.08
Nodes (33): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, encodeStemToWav(), scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError (+25 more)

### Community 61 - "webAudioEngine.ts"
Cohesion: 0.14
Nodes (14): createConfiguredAnalyser(), createStereoMeterTap(), disconnectMeterTap(), METER_CLIP_THRESHOLD, MeterAnalyserLike, MeterAudioContextLike, MeterNodeLike, readAnalyserPeak() (+6 more)

### Community 63 - "AutoPitchTrackStatus"
Cohesion: 0.15
Nodes (4): AutoPitchClient, WorkerProcessMessage, AutoPitchWorkerPort, TrackAutoPitchParams

### Community 64 - "StudioSessionProvider.tsx"
Cohesion: 0.16
Nodes (19): WebAudioEngineInstance, UseAudioFileImporterParams, UseAudioInputMonitorParams, CopiedClipState, LiveMidiTarget, StudioSessionContext, StudioSessionContextValue, DEFAULT_PX_PER_BEAT (+11 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.12
Nodes (26): CloudStorageUsage, fetchCloudStorageUsage(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), formatUpdatedAt(), QUALITY_OPTIONS (+18 more)

### Community 66 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 67 - "Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）"
Cohesion: 0.18
Nodes (13): 1. 4 ポート分離アーキテクチャとデータフロー, 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Technical Plan (Architecture) (+5 more)

### Community 68 - "aiSongstarter.ts"
Cohesion: 0.23
Nodes (11): handleRunSongstarter(), buildTracksFromBlueprint(), createProjectFromBlueprint(), toMidiNotes(), SONGSTARTER_FOUR_BARS_TICKS, SongstarterGenre, SongstarterMood, SongstarterNoteSpec (+3 more)

### Community 69 - "MicRecorderPort"
Cohesion: 0.22
Nodes (3): 1. 全体アーキテクチャと M1 からの拡張境界, MicRecorderInstance, MicRecorderPort

### Community 70 - "registerPwa.ts"
Cohesion: 0.14
Nodes (19): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), applyPwaUpdate(), BeforeInstallPromptEvent, createInitialSnapshot(), detectIosSafari() (+11 more)

### Community 71 - "applyTrackBusParams"
Cohesion: 0.20
Nodes (16): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. 480 PPQ Volume / Pan オートメーション設計, decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), applyTrackBusParams() (+8 more)

### Community 72 - "fxExtended.ts"
Cohesion: 0.14
Nodes (35): mergeTrackFxPatch(), sanitizeTrackFxSummary(), applyBiquadInPlace(), BiquadCoeffs, CABINET_SPECS, CabinetSpec, clampOrDefault(), computeHighpassCoeffs() (+27 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.14
Nodes (34): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie(), PBKDF2_ITERATIONS (+26 more)

### Community 74 - "HomePage.tsx"
Cohesion: 0.10
Nodes (24): createBand(), deleteBand(), removeBandMember(), updateBand(), BAND_INVITE_TTL_MS, BandInviteCreated, BandMember, BandRole (+16 more)

### Community 75 - "TimelineGrid.tsx"
Cohesion: 0.22
Nodes (10): ClipDragSession, ClipVisual, TimelineGridProps, TrackHeaderRow, TrackHeaderRowProps, TrackKindIcon(), WaveformCanvas, SiblingClipRange (+2 more)

### Community 76 - "ExportShareModal.tsx"
Cohesion: 0.14
Nodes (15): MixdownPhase, ExportFormat, ExportScope, ExportShareModal(), ExportShareModalContent(), handleSubmit(), isAbortError(), MIDI_FORMAT_OPTIONS (+7 more)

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

### Community 81 - "seedProjects.ts"
Cohesion: 0.07
Nodes (28): sanitizeBandId(), forkProject(), initialProjectsState, BUILTIN_AUDIO_RECIPES, BuiltinDrumHit, cloneMidiNotes(), createBlankProject(), createDefaultStepPattern() (+20 more)

### Community 82 - "m3_export.test.ts"
Cohesion: 0.24
Nodes (8): encodeStereoWav(), encodeStereoWav16(), floatToInt24(), parseChannelEvents(), ParsedTrackEvent, parseMtrkChunks(), readAscii(), readVlq()

### Community 83 - "midiExport.ts"
Cohesion: 0.21
Nodes (17): appendEncodedEvents(), buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), collectTargetTrackEvents(), encoder, encodeVlq(), exportProjectToMidi() (+9 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "exportCodec.ts"
Cohesion: 0.20
Nodes (14): @breezystack/lamejs@^1.2.7, @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), isLikelyMp3Bytes() (+6 more)

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "AiToolsPanel.tsx"
Cohesion: 0.06
Nodes (23): react, SongstarterSource, AiToolsPanel, BottomDock(), BottomDockProps, DOCK_TABS, DockPanelFallback(), DockTabDefinition (+15 more)

### Community 88 - "synthPrimitives.ts"
Cohesion: 0.19
Nodes (14): ActiveVoiceEntry, ClipFadeEnvelopeOptions, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleDrumRow(), scheduleHatCymbal(), scheduleKick() (+6 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "studio.ts"
Cohesion: 0.08
Nodes (49): Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, TrackBus, FxModulationSectionProps, FxSpaceSectionProps, ALL_OFF_PATCH, FX_PRESETS, FxPreset, PHASER_STAGE_OPTIONS (+41 more)

### Community 91 - "createMidiRecordingSession"
Cohesion: 0.26
Nodes (4): compareMidiNotes(), createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote()

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 93 - "collectScheduledEvents"
Cohesion: 0.25
Nodes (7): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音, collectScheduledEvents(), splitWindowSegments()

### Community 94 - "assertAlive"
Cohesion: 0.33
Nodes (6): assertAlive(), dispose(), expectedSampleRate(), freeScratch(), prewarm(), reset()

### Community 95 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 96 - "useAuthSync"
Cohesion: 0.13
Nodes (18): AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, ModalFrame(), ModalFrameProps, AuthValidationResult, ChunkByteRange (+10 more)

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 99 - "aiMastering.ts"
Cohesion: 0.21
Nodes (16): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MASTERING_PRESET_LIST (+8 more)

### Community 100 - "NewTrackModal.tsx"
Cohesion: 0.14
Nodes (14): AUDIO_FILE_INPUT_ACCEPT, requestSongstarter(), SongstarterResult, NewTrackModal(), NewTrackModalContent(), handleAiSubmit(), runSongstarter(), NewTrackModalProps (+6 more)

### Community 101 - "externalStoragePort.ts"
Cohesion: 0.20
Nodes (5): ExternalAssetStoragePort, ExternalAssetUploadMetadata, ExternalStorageProviderDescriptor, ExternalStorageProviderId, getAvailableStorageProviders()

### Community 102 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 103 - "resolveTrackAutoPitchParams"
Cohesion: 0.47
Nodes (6): applyClipFadeEnvelope(), disconnectNodes(), hotSwapActiveSources(), scheduleAudioClipEvent(), syncTrackAutoPitch(), resolveTrackAutoPitchParams()

### Community 105 - "Analysis"
Cohesion: 0.15
Nodes (11): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+3 more)

### Community 106 - "wavCodec.ts"
Cohesion: 0.10
Nodes (20): DEFAULT_PEAK_BINS, MAX_PEAK_BINS, computeMaxRecordingSamples(), createWavHeader(), DEFAULT_SILENCE_MIN_KEEP_SEC, DEFAULT_SILENCE_PAD_SEC, DEFAULT_SILENCE_THRESHOLD_DB, LatencyCompensationResult (+12 more)

### Community 108 - "timebase.ts"
Cohesion: 0.21
Nodes (22): Verification Plan, computeLatencyCompensation(), clampClipFadeSec(), cloneClipForPaste(), cloneStepPattern(), getAudioClipSourceDurationSec(), getAudioClipWaveformRange(), getSafeSourceOffsetSec() (+14 more)

### Community 109 - "AutoPitchQueueController"
Cohesion: 0.20
Nodes (3): AutoPitchJobRequest, AutoPitchQueueController, AutoPitchTrackStatus

### Community 111 - "git.ts"
Cohesion: 0.05
Nodes (90): closeSongPr(), createSongBranch(), createSongCommit(), createSongPrReview(), deleteSongBranch(), fetchSongPrDetail(), CHANGE_TAG_LABEL, formatShortTime() (+82 more)

### Community 112 - "react-router-dom"
Cohesion: 0.14
Nodes (13): dependencies, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, @happysoftware/nam-web, react-dom (+5 more)

### Community 113 - "useStudioSession"
Cohesion: 0.20
Nodes (9): MAX_MANUAL_LATENCY_OFFSET_MS, MIN_MANUAL_LATENCY_OFFSET_MS, AudioDeviceOption, INPUT_CHANNEL_OPTIONS, LATENCY_PRESETS, LatencyCalibrationModal(), commitDraft(), LatencyCalibrationModalProps (+1 more)

### Community 118 - "createStemSplitterClient"
Cohesion: 0.27
Nodes (7): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), StemSplitCancelledError, handleRunSplitter(), stripFileExtension()

### Community 119 - "WaveformCanvas.tsx"
Cohesion: 0.27
Nodes (11): clamp01(), computeChannelPeak(), computePcmColumnMetrics(), computeVisibleWaveformSlice(), PcmColumnMetrics, VisibleWaveformSlice, VisibleWaveformSliceParams, audioBufferPeakCache (+3 more)

### Community 121 - "isPanAutomationActive"
Cohesion: 0.15
Nodes (14): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Analysis, Ideal Final Result (IFR), 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ） (+6 more)

### Community 122 - "fork.ts"
Cohesion: 0.31
Nodes (10): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Key Decisions & Staging for Next Steps, cloneAutomation(), cloneAutomationLane(), cloneClip(), cloneNotes(), clonePattern(), cloneTrack() (+2 more)

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 763 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `AiToolsPanel.tsx` to `fxGraphBuilder.ts`, `Package Dependencies & Scripts`, `FxAmpCabSection.tsx`, `micRecorder.ts`, `CollabForkTab.tsx`, `automation.ts`, `ProjectsPage.tsx`, `StudioPage.tsx`, `useProjects`, `cloudClient.ts`, `cloudClient.ts`, `lucide-react`, `m7_home_folders.test.ts`, `App.tsx`, `ProjectsProvider.tsx`, `TransportBar`, `StudioSessionProvider.tsx`, `StorageManagerModal.tsx`, `registerPwa.ts`, `HomePage.tsx`, `TimelineGrid.tsx`, `ExportShareModal.tsx`, `useAuthSync`, `NewTrackModal.tsx`, `git.ts`, `react-router-dom`, `useStudioSession`, `WaveformCanvas.tsx`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11041229909154437 - nodes in this community are weakly interconnected._
- **Why does `Project` connect `Project` to `micRecorder.ts`, `projectStore.ts`, `ProjectsPage.tsx`, `StudioPage.tsx`, `useProjects`, `cloudClient.ts`, `projectReducer.ts`, `cloudClient.ts`, `Tick`, `webAudioEngine.ts`, `m7_home_folders.test.ts`, `assetStore.ts`, `ProjectsProvider.tsx`, `webAudioEngine.ts`, `StudioSessionProvider.tsx`, `StorageManagerModal.tsx`, `aiSongstarter.ts`, `applyTrackBusParams`, `ExportShareModal.tsx`, `AssetStorePort`, `seedProjects.ts`, `m3_export.test.ts`, `midiExport.ts`, `studio.ts`, `useAuthSync`, `Analysis`, `git.ts`, `fork.ts`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Should `createAssetStore` be split into smaller, more focused modules?**
  _Cohesion score 0.1349206349206349 - nodes in this community are weakly interconnected._
- **Why does `sanitizeProject()` connect `projectStore.ts` to `Project`, `automation.ts`, `ProjectsPage.tsx`, `autoPitchDsp.ts`, `StudioPage.tsx`, `projectReducer.ts`, `m8_monitor_import.test.ts`, `cloudClient.ts`, `StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音`, `m7_home_folders.test.ts`, `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）`, `fxExtended.ts`, `seedProjects.ts`, `studio.ts`, `collectScheduledEvents`, `useAuthSync`, `aiMastering.ts`, `timebase.ts`, `git.ts`, `isPanAutomationActive`, `fork.ts`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._