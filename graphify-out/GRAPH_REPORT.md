# Graph Report - studiofork-pwa  (2026-12-26)

## Corpus Check
- 193 files · ~224,115 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2414 nodes · 6891 edges · 103 communities (89 shown, 14 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 265 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `75f099e0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- Project
- createWebAudioEngine
- studio.ts
- Package Dependencies & Scripts
- worklet.js
- smoke.mjs
- Milestone 0 Base UI & PWA Design Spec
- TypeScript App Configuration
- TypeScript Test Configuration
- MicRecorderPort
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
- webAudioEngine.ts
- m2.test.ts
- audioObjectStorage.ts
- Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）
- StudioPage.tsx
- createMockTransportClock
- Tick
- StudioForkRecorderProcessor
- cloudClient.ts
- createAutoPitchQueueController
- webMidiAdapter.ts
- audioCalibrationStore.ts
- Alternatives Considered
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
- 3-Layer State Topology & Clock Isolation
- projectStore.ts
- automation.ts
- builtinSynthCache.ts
- 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界
- projectArchiveIO.ts
- seedProjects.ts
- TimelineGrid.tsx
- studio.ts
- createMemoryStorage
- stemSplitterWorker.ts
- TransportPort
- autoPitchWorker.ts
- AudioTransportPort
- StorageManagerModal.tsx
- registerPwa.ts
- CollabForkTab.tsx
- Project
- createMemoryStorage
- App.tsx
- routes/auth.ts
- ExportShareModal.tsx
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- Analysis
- midi.ts
- abort
- fx-dynamics-processor.js
- InstrumentPanel.tsx
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- intArrayFromString
- fxExtended.ts
- createMicRecorder
- callRuntimeCallbacks
- createMemoryStorage
- assertAlive
- getEnvStrings
- LatencyCalibrationModal.tsx
- constructor
- dbToLinear
- createMidiRecordingSession
- timebase.ts
- ExternalAssetStoragePort
- autoPitchWorker.ts
- assets.ts
- createAutoPitchLruCache
- Alternatives Considered
- micRecorder.ts
- wavCodec.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- createMemoryStorage

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 88 edges
2. `Project` - 60 edges
3. `react` - 46 edges
4. `jsonResponse()` - 46 edges
5. `Tick` - 44 edges
6. `sanitizeProject()` - 43 edges
7. `buildTrackFxChain()` - 41 edges
8. `handleApiRequest()` - 41 edges
9. `projectReducer()` - 40 edges
10. `useProjects()` - 40 edges

## Surprising Connections (you probably didn't know these)
- `1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/audio/webAudioEngine.ts
- `2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_daw_dsp_midi.md → src/audio/webAudioEngine.ts
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (103 total, 14 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.10
Nodes (57): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+49 more)

### Community 1 - "Project"
Cohesion: 0.10
Nodes (23): ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreError, AssetStoreErrorCode, CachedRecBufferEntry, classifyIdbError(), createAssetStore(), buildProtectedSet() (+15 more)

### Community 2 - "createWebAudioEngine"
Cohesion: 0.07
Nodes (66): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. 480 PPQ Volume / Pan オートメーション設計, renderRecipe(), createZeroLatencySoftClipCurve(), applyAutomationOps(), buildTrackChain(), splitWindowSegments(), ActiveVoiceEntry (+58 more)

### Community 3 - "studio.ts"
Cohesion: 0.08
Nodes (57): AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, clamp(), clampOrDefault(), COMP_ATTACK_MS, COMP_ATTACK_SEC (+49 more)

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
Cohesion: 0.22
Nodes (10): Additive Solo-Priority Audibility (isTrackAudible), 5-Zone DAW Studio Layout & Mobile Projection, PWA Offline Shell & Verification Gate, Native Dialog Shared Modals (NewTrack & ExportShare), Milestone 0 Base UI & PWA Design Spec, 3-Route AppShell & Responsive Navigation, Zero-Dependency Domain Tests (node --test), HTML Entry Point (index.html) (+2 more)

### Community 8 - "TypeScript App Configuration"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 9 - "TypeScript Test Configuration"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 10 - "MicRecorderPort"
Cohesion: 0.11
Nodes (14): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Alternatives Weighed, Analysis, Ideal Final Result (IFR) (+6 more)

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
Nodes (41): isValidBandInviteToken(), validateBandDescription(), validateBandName(), handleCreateSubmit(), verifyCsrf(), BandAuthedUser, BandMemberRow, BandRow (+33 more)

### Community 21 - "FxAutoPitchSection.tsx"
Cohesion: 0.16
Nodes (15): formatNamStatus(), FxAmpCabSection(), formatAutoPitchStatus(), FxAutoPitchSection(), FxAutoPitchSectionProps, ACCENT_CLASS, FxCardAccent, FxModuleCard() (+7 more)

### Community 22 - "HomePage.tsx"
Cohesion: 0.07
Nodes (54): createBand(), deleteBand(), removeBandMember(), updateBand(), BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated, BandMember (+46 more)

### Community 23 - "projects.ts"
Cohesion: 0.31
Nodes (10): detectVersionConflict(), extractReferencedRecAssetIdsFromPayloadJson(), PROJECT_ID_PATTERN, handleDeleteProject(), handlePutProject(), parseProjectPayload(), ProjectRow, deleteProjectAudioAssets() (+2 more)

### Community 24 - "domain/collab.ts"
Cohesion: 0.18
Nodes (19): clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, INVITE_TTL_MS, isValidInviteToken(), MAX_COMMENT_BODY_CHARS, ProjectCollaborator (+11 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.06
Nodes (49): AUDIO_FILE_INPUT_ACCEPT, requestSongstarter(), SongstarterResult, NewTrackModal(), NewTrackModalContent(), handleAiSubmit(), runSongstarter(), NewTrackModalProps (+41 more)

### Community 26 - "fxAssetStore.ts"
Cohesion: 0.09
Nodes (33): handleIrFileChange(), handleNamFileChange(), FxAmpCabSectionProps, PendingFxAssetDelete, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS, CABINET_MODEL_OPTIONS, DEFAULT_AMP_PARAMS (+25 more)

### Community 27 - "webAudioEngine.ts"
Cohesion: 0.07
Nodes (43): Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, BuildTrackFxChainOptions, decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), FxChainHandle, getCachedCustomIrBuffer(), createNamAudioNode() (+35 more)

### Community 28 - "m2.test.ts"
Cohesion: 0.09
Nodes (24): AUTOMATION_LOOP_RAMP_SEC, analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ, AUTOPITCH_HOP_SEC (+16 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.07
Nodes (47): CloudStorageShardUsage, CLOUD_GC_GRACE_MS, computeUserStorageLimitBytes(), D1_SHARD_BACKENDS, D1_SHARD_SET, D1ShardBackend, isD1ShardBackend(), MAX_SINGLE_DB_BYTES (+39 more)

### Community 30 - "Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）"
Cohesion: 0.22
Nodes (9): 1. 4 ポート分離アーキテクチャとデータフロー, 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture), AudioEngineStatus (+1 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.04
Nodes (51): Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, Target Files to Create/Modify, Goals vs. Non-Goals, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, AiToolsPanel, BottomDock() (+43 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "Tick"
Cohesion: 0.08
Nodes (23): BuildImportedAudioClipParams, AudioScheduledEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment (+15 more)

### Community 35 - "cloudClient.ts"
Cohesion: 0.12
Nodes (30): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage (+22 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.13
Nodes (16): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+8 more)

### Community 38 - "audioCalibrationStore.ts"
Cohesion: 0.18
Nodes (22): clampManualLatencyOffsetMs(), initialProjectsState, AUDIO_CALIBRATION_STORAGE_KEY, AudioCalibrationPatch, computeTapCalibrationOffsetMs(), createDefaultCalibration(), DEFAULT_INPUT_CHANNEL_MODE, DEFAULT_LOW_LATENCY_MONITOR_MODE (+14 more)

### Community 39 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 40 - "projectReducer.ts"
Cohesion: 0.13
Nodes (36): Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, collectScheduledEvents(), clampClipFadeSec(), cloneClipForPaste(), cloneStepPattern(), getAudioClipSourceDurationSec(), getAudioClipWaveformRange(), getSafeSourceOffsetSec() (+28 more)

### Community 41 - "createAutoPitchClient"
Cohesion: 0.21
Nodes (7): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), buildAutoPitchCacheKey()

### Community 42 - "cloudClient.ts"
Cohesion: 0.16
Nodes (26): CloudUser, deleteCloudProject(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount(), putCloudProject() (+18 more)

### Community 43 - "react-router-dom"
Cohesion: 0.22
Nodes (9): dependencies, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, @happysoftware/nam-web, react-dom (+1 more)

### Community 44 - "ProjectsPage"
Cohesion: 0.11
Nodes (15): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, downloadRecordingAsset() (+7 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.17
Nodes (12): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Goals, Non-Functional Requirements, Non-Goals (+4 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "audioFileImport.ts"
Cohesion: 0.16
Nodes (20): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob(), isRiffWaveBytes(), isSupportedAudioFileMeta() (+12 more)

### Community 50 - "3-Layer State Topology & Clock Isolation"
Cohesion: 0.33
Nodes (6): M1-M5 Incremental Roadmap, ProjectStorePort & Safe Local Persistence, 480 PPQ Integer Tick Timebase, Unified Transport & Silent Arm+Rec Contract, Oxlint Configuration Guidelines, React + TypeScript + Vite Template

### Community 51 - "projectStore.ts"
Cohesion: 0.32
Nodes (9): Non-Functional Requirements, backupCorruptRaw(), classifyStorageError(), createLocalProjectStore(), getStorage(), recoverCorrupt(), isRecord(), resolveDefaultStorage() (+1 more)

### Community 52 - "automation.ts"
Cohesion: 0.18
Nodes (22): Detailed Implementation Plan, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, Target Files to Create/Modify, Verification Plan, AutomationMobileEditor(), formatValue(), handleAddAtPlayhead(), handleAdjustValue() (+14 more)

### Community 53 - "builtinSynthCache.ts"
Cohesion: 0.26
Nodes (9): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), computePeaksFromSamples() (+1 more)

### Community 54 - "6. データ契約・後方互換・観測性・`node --test` 純粋検証境界"
Cohesion: 0.29
Nodes (7): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, Analysis, Ideal Final Result (IFR), isValidOptionalBpm(), sanitizeClip(), sanitizeMidiNotes()

### Community 55 - "projectArchiveIO.ts"
Cohesion: 0.11
Nodes (25): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive() (+17 more)

### Community 56 - "seedProjects.ts"
Cohesion: 0.10
Nodes (31): WAV_HEADER_BYTES, handleCreatePattern(), CATEGORIES, CategoryFilter, sanitizeBandId(), cloneAutomation(), cloneAutomationLane(), cloneClip() (+23 more)

### Community 57 - "TimelineGrid.tsx"
Cohesion: 0.07
Nodes (47): lucide-react, ModalFrameProps, AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), DragState (+39 more)

### Community 58 - "studio.ts"
Cohesion: 0.10
Nodes (53): react, RenderProjectMixdownOptions, SongstarterSource, AutomationOverlayProps, AI_TOOL_LABELS, AiToolKind, ProjectAudioClipOption, SplitterSourceMode (+45 more)

### Community 60 - "stemSplitterWorker.ts"
Cohesion: 0.06
Nodes (42): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), PendingJob, SplitAudioResult, SplitStemOutput, StemSplitCancelledError (+34 more)

### Community 63 - "autoPitchWorker.ts"
Cohesion: 0.09
Nodes (10): AutoPitchClient, AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchQueueController, AutoPitchWorkerPort, AutoPitchWorkerResponse, isWithinAutoPitchDurationLimit() (+2 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.12
Nodes (25): CloudStorageUsage, clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), ProjectRowEntry, QUALITY_OPTIONS, StorageManagerModal() (+17 more)

### Community 67 - "registerPwa.ts"
Cohesion: 0.12
Nodes (19): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), ModalFrame(), applyPwaUpdate(), BeforeInstallPromptEvent, createInitialSnapshot() (+11 more)

### Community 68 - "CollabForkTab.tsx"
Cohesion: 0.15
Nodes (13): createProjectComment(), deleteProjectComment(), fetchProjectCollab(), removeProjectCollaborator(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator() (+5 more)

### Community 69 - "Project"
Cohesion: 0.18
Nodes (14): AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES (+6 more)

### Community 72 - "App.tsx"
Cohesion: 0.17
Nodes (11): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+3 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.14
Nodes (35): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+27 more)

### Community 76 - "ExportShareModal.tsx"
Cohesion: 0.05
Nodes (63): @breezystack/lamejs@^1.2.7, @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav16() (+55 more)

### Community 78 - "_strftime"
Cohesion: 0.14
Nodes (19): addDays(), arraySum(), ___assert_fail(), ccall(), convertReturnValue(), onDone(), cwrap(), getCFunc() (+11 more)

### Community 79 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), assert(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), emscripten_realloc_buffer() (+9 more)

### Community 80 - "ExceptionInfo"
Cohesion: 0.17
Nodes (4): ___cxa_begin_catch(), ___cxa_find_matching_catch(), ___cxa_throw(), ExceptionInfo()

### Community 82 - "Analysis"
Cohesion: 0.29
Nodes (7): 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 1. 全体アーキテクチャと M1 からの拡張境界, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ）, 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, Technical Plan (Architecture), ActiveAudioSource

### Community 83 - "midi.ts"
Cohesion: 0.13
Nodes (22): 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, computeProjectEndTick(), ContextAdaptiveEditor(), PianoRollPanel, BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel() (+14 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "InstrumentPanel.tsx"
Cohesion: 0.20
Nodes (5): buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS

### Community 88 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.22
Nodes (5): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "fxExtended.ts"
Cohesion: 0.06
Nodes (64): FxDynamicsEqSectionProps, FxModulationSectionProps, FxSpaceSectionProps, ALL_OFF_PATCH, FX_PRESETS, FxPreset, PHASER_STAGE_OPTIONS, REVERB_MODE_OPTIONS (+56 more)

### Community 91 - "createMicRecorder"
Cohesion: 0.25
Nodes (9): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), stopMediaStream() (+1 more)

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 94 - "assertAlive"
Cohesion: 0.33
Nodes (6): assertAlive(), dispose(), expectedSampleRate(), freeScratch(), prewarm(), reset()

### Community 95 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 96 - "LatencyCalibrationModal.tsx"
Cohesion: 0.20
Nodes (9): MAX_MANUAL_LATENCY_OFFSET_MS, MIN_MANUAL_LATENCY_OFFSET_MS, AudioDeviceOption, INPUT_CHANNEL_OPTIONS, LATENCY_PRESETS, LatencyCalibrationModal(), commitDraft(), LatencyCalibrationModalProps (+1 more)

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 99 - "createMidiRecordingSession"
Cohesion: 0.23
Nodes (6): clampMidiPitch(), compareMidiNotes(), createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote(), upsertMidiNoteInClip()

### Community 100 - "timebase.ts"
Cohesion: 0.06
Nodes (32): Verification Plan, buildImportedAudioClipMeta(), computeLatencyCompensation(), trimInt16Chunks(), TransportBar(), commitBpm(), transportSyncLabel(), MAX_MIDI_NOTES_PER_CLIP (+24 more)

### Community 102 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 103 - "assets.ts"
Cohesion: 0.18
Nodes (15): ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState, canAccessAsset() (+7 more)

### Community 107 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 108 - "micRecorder.ts"
Cohesion: 0.13
Nodes (17): CreateMicRecorderOptions, formatMicErrorNotice(), MicRecorderError, MicRecorderErrorCode, buildAudioCaptureConstraints(), ChannelModeGains, createMonoInputMixer(), getChannelModeGains() (+9 more)

### Community 110 - "wavCodec.ts"
Cohesion: 0.11
Nodes (14): createWavHeader(), DEFAULT_SILENCE_MIN_KEEP_SEC, DEFAULT_SILENCE_PAD_SEC, DEFAULT_SILENCE_THRESHOLD_DB, LatencyCompensationResult, MAX_LATENCY_COMPENSATION_SEC, MAX_TOTAL_LATENCY_COMPENSATION_SEC, TrimmedInt16Chunks (+6 more)

### Community 112 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.18
Nodes (11): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる, Goals, Non-Goals, Open Questions (+3 more)

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 726 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `studio.ts` to `fxGraphBuilder.ts`, `Package Dependencies & Scripts`, `FxAutoPitchSection.tsx`, `HomePage.tsx`, `aiSongstarterCore.ts`, `fxAssetStore.ts`, `StudioPage.tsx`, `cloudClient.ts`, `cloudClient.ts`, `react-router-dom`, `ProjectsPage`, `automation.ts`, `seedProjects.ts`, `TimelineGrid.tsx`, `StorageManagerModal.tsx`, `registerPwa.ts`, `CollabForkTab.tsx`, `Project`, `App.tsx`, `ExportShareModal.tsx`, `midi.ts`, `InstrumentPanel.tsx`, `fxExtended.ts`, `LatencyCalibrationModal.tsx`, `timebase.ts`, `micRecorder.ts`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0994535519125683 - nodes in this community are weakly interconnected._
- **Why does `AudioEnginePort` connect `Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）` to `createWebAudioEngine`, `MicRecorderPort`, `webAudioEngine.ts`, `projectReducer.ts`, `StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画`, `studio.ts`, `AudioTransportPort`, `Analysis`, `StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Should `Project` be split into smaller, more focused modules?**
  _Cohesion score 0.0990990990990991 - nodes in this community are weakly interconnected._
- **Why does `sanitizeProject()` connect `projectStore.ts` to `studio.ts`, `MicRecorderPort`, `HomePage.tsx`, `webAudioEngine.ts`, `StudioPage.tsx`, `audioCalibrationStore.ts`, `projectReducer.ts`, `cloudClient.ts`, `ProjectsPage`, `automation.ts`, `6. データ契約・後方互換・観測性・`node --test` 純粋検証境界`, `projectArchiveIO.ts`, `seedProjects.ts`, `Project`, `ExportShareModal.tsx`, `midi.ts`, `StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音`, `fxExtended.ts`, `timebase.ts`, `wavCodec.ts`, `StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._