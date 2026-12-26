# Graph Report - studiofork-pwa  (2026-12-26)

## Corpus Check
- 173 files · ~211,590 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2301 nodes · 6404 edges · 106 communities (93 shown, 13 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 267 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2cd1e167`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- Project
- createWebAudioEngine
- studio.ts
- Package Dependencies & Scripts
- worklet.js
- synthPrimitives.ts
- Milestone 0 Base UI & PWA Design Spec
- TypeScript App Configuration
- TypeScript Test Configuration
- BottomDock.tsx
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
- FxAutoPitchPanel.tsx
- HomePage.tsx
- bands.ts
- domain/collab.ts
- aiSongstarterCore.ts
- fxAssetStore.ts
- webAudioEngine.ts
- autoPitchDsp.ts
- audioObjectStorage.ts
- Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）
- StudioPage.tsx
- createMockTransportClock
- Tick
- StudioForkRecorderProcessor
- cloudClient.ts
- createAutoPitchQueueController
- webMidiAdapter.ts
- m8_monitor_import.test.ts
- NewTrackModal.tsx
- projectReducer.ts
- createAutoPitchClient
- cloudClient.ts
- useProjects
- ProjectsPage.tsx
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- AutoPitchLruCache
- compilerOptions
- audioFileImport.ts
- timebase.ts
- m2.test.ts
- automation.ts
- builtinSynthCache.ts
- Analysis
- seedProjects.ts
- projectStore.ts
- TimelineGrid.tsx
- studio.ts
- resolveTrackAmpParams
- stemSplitterDsp.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- TransportPort
- autoPitchWorker.ts
- AudioTransportPort
- StorageManagerModal.tsx
- AiToolsPanel.tsx
- Alternatives Considered
- CollabForkTab.tsx
- AppShell.tsx
- createMemoryStorage
- aiMastering.ts
- App.tsx
- fxAssetStore.ts
- createMicRecorder
- autoPitchWorker.ts
- StemSplitterClient
- m7_recording_amp.test.ts
- _strftime
- asyncLoad
- ExceptionInfo
- ExportShareModal.tsx
- audio.test.ts
- monoInputMixer.ts
- abort
- createAutoPitchLruCache
- fx-dynamics-processor.js
- Technical Plan (Architecture)
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- intArrayFromString
- FxAutoPitchPanel.tsx
- createMemoryStorage
- callRuntimeCallbacks
- createMemoryStorage
- assertAlive
- getEnvStrings
- constructor
- dbToLinear
- Key Decisions & Staging for Next Steps
- TimelineGrid.tsx
- createStemSplitterClient
- Alternatives Considered
- MicRecorderPort
- namRuntime.ts
- wavCodec.ts
- createPolyVoicePool

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 83 edges
2. `Project` - 56 edges
3. `TimelineGrid()` - 46 edges
4. `Tick` - 43 edges
5. `sanitizeProject()` - 42 edges
6. `buildTrackFxChain()` - 41 edges
7. `react` - 40 edges
8. `useProjects()` - 40 edges
9. `getWasmTableEntry()` - 38 edges
10. `handleApiRequest()` - 38 edges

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

## Communities (106 total, 13 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.11
Nodes (50): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+42 more)

### Community 1 - "Project"
Cohesion: 0.11
Nodes (27): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive() (+19 more)

### Community 2 - "createWebAudioEngine"
Cohesion: 0.17
Nodes (36): disposeFxChain(), createZeroLatencySoftClipCurve(), scheduleMetronomeClick(), createWebAudioEngine(), cancelActiveSources(), clearStallProbe(), computeAudioLiveTick(), disconnectMonitorNode() (+28 more)

### Community 3 - "studio.ts"
Cohesion: 0.06
Nodes (43): Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, FxPreset, AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, COMP_ATTACK_MS, COMP_ATTACK_SEC (+35 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.05
Nodes (46): dependencies, @breezystack/lamejs@^1.2.7, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, devDependencies (+38 more)

### Community 5 - "worklet.js"
Cohesion: 0.04
Nodes (50): convertI32PairToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _fd_read(), _fd_seek(), _fd_write() (+42 more)

### Community 6 - "synthPrimitives.ts"
Cohesion: 0.18
Nodes (14): renderRecipe(), ActiveVoiceEntry, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleDrumRow(), scheduleHatCymbal(), scheduleKick() (+6 more)

### Community 7 - "Milestone 0 Base UI & PWA Design Spec"
Cohesion: 0.15
Nodes (16): Additive Solo-Priority Audibility (isTrackAudible), 5-Zone DAW Studio Layout & Mobile Projection, M1-M5 Incremental Roadmap, ProjectStorePort & Safe Local Persistence, PWA Offline Shell & Verification Gate, Native Dialog Shared Modals (NewTrack & ExportShare), Milestone 0 Base UI & PWA Design Spec, 3-Route AppShell & Responsive Navigation (+8 more)

### Community 8 - "TypeScript App Configuration"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 9 - "TypeScript Test Configuration"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 10 - "BottomDock.tsx"
Cohesion: 0.07
Nodes (20): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, AiToolsPanel, BottomDock(), BottomDockProps, DOCK_TABS, DockPanelFallback() (+12 more)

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
Cohesion: 0.11
Nodes (47): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+39 more)

### Community 21 - "FxAutoPitchPanel.tsx"
Cohesion: 0.15
Nodes (34): mergeTrackFxPatch(), sanitizeTrackFxSummary(), applyBiquadInPlace(), BiquadCoeffs, CABINET_SPECS, CabinetSpec, clampOrDefault(), computeHighpassCoeffs() (+26 more)

### Community 22 - "HomePage.tsx"
Cohesion: 0.13
Nodes (17): createBand(), createBandInvite(), deleteBand(), removeBandMember(), updateBand(), buildBandInviteUrl(), BandListItem, formatDate() (+9 more)

### Community 23 - "bands.ts"
Cohesion: 0.11
Nodes (31): destDir, srcDir, BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated, BandMember, BandRole, BandValidationResult (+23 more)

### Community 24 - "domain/collab.ts"
Cohesion: 0.12
Nodes (34): handleCreateInvite(), buildInviteUrl(), clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, detectVersionConflict(), INVITE_TTL_MS (+26 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.12
Nodes (28): buildDrumGridForGenre(), ChordDegree, chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), extractBpmFromPrompt(), formatChordName() (+20 more)

### Community 26 - "fxAssetStore.ts"
Cohesion: 0.19
Nodes (15): handleIrFileChange(), handleNamFileChange(), formatMiB(), MAX_CUSTOM_ASSET_NAME_LENGTH, MAX_IR_DURATION_SEC, MAX_IR_FILE_BYTES, MAX_NAM_FILE_BYTES, sanitizeCustomAssetName() (+7 more)

### Community 27 - "webAudioEngine.ts"
Cohesion: 0.12
Nodes (36): decodeAndCacheCustomIr(), ensureFxDynamicsWorklet(), FxChainHandle, getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), applyAutomationOps(), buildTrackChain(), computeProjectEndTick() (+28 more)

### Community 28 - "autoPitchDsp.ts"
Cohesion: 0.11
Nodes (22): analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ, AUTOPITCH_HOP_SEC, AUTOPITCH_MAX_SHIFT_SEMITONES (+14 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.05
Nodes (52): CloudStorageShardUsage, CLOUD_GC_GRACE_MS, computeUserStorageLimitBytes(), D1_SHARD_BACKENDS, D1_SHARD_SET, D1ShardBackend, extractReferencedRecAssetIdsFromPayloadJson(), isD1ShardBackend() (+44 more)

### Community 30 - "Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）"
Cohesion: 0.24
Nodes (11): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Target Files to Create/Modify, ClipVisual(), WaveformCanvas(), AudioEngineStatus (+3 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.09
Nodes (31): DRAWER_TABS, DrawerTabDefinition, RightDrawerProps, shouldPollCollabProject(), SUPPORTED_TIME_SIGNATURES, ExportShareModal, isEditableElement(), StudioPage() (+23 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.23
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "Tick"
Cohesion: 0.12
Nodes (14): AudioScheduledEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment, ClipDragSession (+6 more)

### Community 35 - "cloudClient.ts"
Cohesion: 0.11
Nodes (31): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage (+23 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.13
Nodes (15): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+7 more)

### Community 38 - "m8_monitor_import.test.ts"
Cohesion: 0.15
Nodes (22): initialProjectsState, SEED_DEMO_IDS, AUDIO_CALIBRATION_STORAGE_KEY, AudioCalibrationData, AudioCalibrationPatch, createDefaultCalibration(), DEFAULT_INPUT_CHANNEL_MODE, DEFAULT_LOW_LATENCY_MONITOR_MODE (+14 more)

### Community 39 - "NewTrackModal.tsx"
Cohesion: 0.12
Nodes (15): AUDIO_FILE_INPUT_ACCEPT, requestSongstarter(), SongstarterResult, NewTrackModalContent(), handleAiSubmit(), runSongstarter(), NewTrackModalProps, NewTrackModalTab (+7 more)

### Community 40 - "projectReducer.ts"
Cohesion: 0.05
Nodes (66): deleteAutomationPointInLane(), BandFolderGroup, collectBandFolders(), getCanonicalSeedFingerprints(), GroupedBandProjects, groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH (+58 more)

### Community 41 - "createAutoPitchClient"
Cohesion: 0.17
Nodes (10): AutoPitchClientOptions, createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), getOrComputeAutoPitchBuffer() (+2 more)

### Community 42 - "cloudClient.ts"
Cohesion: 0.16
Nodes (26): CloudUser, deleteCloudProject(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount(), registerAccount() (+18 more)

### Community 43 - "useProjects"
Cohesion: 0.12
Nodes (23): formatMicErrorNotice(), MicRecorderError, buildAudioCaptureConstraints(), ContextAdaptiveEditor(), PianoRollPanel, BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS (+15 more)

### Community 44 - "ProjectsPage.tsx"
Cohesion: 0.08
Nodes (20): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, downloadRecordingAsset() (+12 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.18
Nodes (11): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Goals, Non-Functional Requirements, Non-Goals (+3 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "audioFileImport.ts"
Cohesion: 0.17
Nodes (15): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, BuildImportedAudioClipParams, decodeAudioFileForImport(), DecodedAudioImportResult, isRiffWaveBytes(), isSupportedAudioFileMeta() (+7 more)

### Community 50 - "timebase.ts"
Cohesion: 0.14
Nodes (29): Verification Plan, collectScheduledEvents(), computeLatencyCompensation(), computePeaksFromInt16Chunks(), trimInt16Chunks(), cloneClipForPaste(), cloneStepPattern(), getAudioClipSourceDurationSec() (+21 more)

### Community 51 - "m2.test.ts"
Cohesion: 0.15
Nodes (9): AUTOMATION_LOOP_RAMP_SEC, clamp(), computeAmpCabinetCutoffHz(), computeAmpPreGain(), computeCompressorEffectiveMakeupGain(), computeCompressorMakeupDb(), computeCompressorMakeupGain(), dbToLinearGain() (+1 more)

### Community 52 - "automation.ts"
Cohesion: 0.14
Nodes (25): buildImportedAudioClipMeta(), AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), DragState, valueToY() (+17 more)

### Community 53 - "builtinSynthCache.ts"
Cohesion: 0.24
Nodes (10): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), computePeaksFromSamples() (+2 more)

### Community 54 - "Analysis"
Cohesion: 0.29
Nodes (7): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Analysis, Ideal Final Result (IFR)

### Community 55 - "seedProjects.ts"
Cohesion: 0.11
Nodes (25): handleCreateClip(), handleCreatePattern(), CATEGORIES, CategoryFilter, handleAddLoop(), cloneAutomation(), cloneAutomationLane(), cloneClip() (+17 more)

### Community 56 - "projectStore.ts"
Cohesion: 0.19
Nodes (19): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, Non-Functional Requirements, createSeedProjects(), sanitizeTimeSignature(), backupCorruptRaw(), classifyStorageError(), CORRUPT_BACKUP_KEY, createLocalProjectStore() (+11 more)

### Community 57 - "TimelineGrid.tsx"
Cohesion: 0.11
Nodes (21): TimelineGrid(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback(), finishClipDrag(), finishRulerScrub(), getTickFromClientX(), handleClipPointerDown() (+13 more)

### Community 58 - "studio.ts"
Cohesion: 0.13
Nodes (37): AutomationOverlayProps, ProjectsContext, ProjectsContextValue, StorageNotice, ProjectsProviderProps, CopiedClipState, LiveMidiTarget, StudioSessionContext (+29 more)

### Community 59 - "resolveTrackAmpParams"
Cohesion: 0.22
Nodes (17): clampOrDefault(), createGuitarAmpCurve(), finiteOrDefault(), isAmpDistortionMode(), isAutoPitchScale(), isRecord(), resolveTrackAmpParams(), resolveTrackCompressorParams() (+9 more)

### Community 60 - "stemSplitterDsp.ts"
Cohesion: 0.10
Nodes (30): PendingJob, SplitAudioResult, SplitStemOutput, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress, StemSplitterWorkerRequest (+22 more)

### Community 61 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.18
Nodes (11): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる, Goals, Non-Goals, Open Questions (+3 more)

### Community 63 - "autoPitchWorker.ts"
Cohesion: 0.10
Nodes (7): AutoPitchClient, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchQueueController, AutoPitchWorkerPort, AutoPitchTrackStatus, TrackAutoPitchParams

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.11
Nodes (26): CloudStorageUsage, clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), ProjectRowEntry, QUALITY_OPTIONS, StorageManagerModal() (+18 more)

### Community 66 - "AiToolsPanel.tsx"
Cohesion: 0.11
Nodes (18): StemSplitCancelledError, SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleRunSongstarter(), handleRunSplitter(), formatSignedDb() (+10 more)

### Community 67 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 68 - "CollabForkTab.tsx"
Cohesion: 0.10
Nodes (9): createProjectComment(), deleteProjectComment(), CollabForkTab(), handleDeleteComment(), handleRemoveCollaborator(), handleSubmitComment(), formatShortTime(), formatTimestamp() (+1 more)

### Community 69 - "AppShell.tsx"
Cohesion: 0.11
Nodes (21): AppShell(), syncStatusLabel(), AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, AuthValidationResult, ChunkByteRange (+13 more)

### Community 71 - "aiMastering.ts"
Cohesion: 0.23
Nodes (15): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), createSoftTapeSaturationCurve(), finiteOr(), isMasteringPreset(), isRecord() (+7 more)

### Community 72 - "App.tsx"
Cohesion: 0.13
Nodes (13): App(), BandInvitePage, InvitePage, NotFoundPage(), RouteLoadingFallback(), StudioPage, ErrorBoundary, ErrorBoundaryProps (+5 more)

### Community 73 - "fxAssetStore.ts"
Cohesion: 0.18
Nodes (13): handleDeleteSelectedIr(), handleDeleteSelectedNam(), updateFxWithResume(), deleteFxAsset(), FX_ASSET_DB_NAME, FX_ASSET_DB_VERSION, FX_ASSETS_STORE_NAME, FxCustomAssetKind (+5 more)

### Community 74 - "createMicRecorder"
Cohesion: 0.14
Nodes (16): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), CreateMicRecorderOptions (+8 more)

### Community 75 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 77 - "m7_recording_amp.test.ts"
Cohesion: 0.21
Nodes (11): clampManualLatencyOffsetMs(), MAX_MANUAL_LATENCY_OFFSET_MS, MIN_MANUAL_LATENCY_OFFSET_MS, AudioInputOption, INPUT_CHANNEL_OPTIONS, LATENCY_PRESETS, LatencyCalibrationModal(), commitDraft() (+3 more)

### Community 78 - "_strftime"
Cohesion: 0.14
Nodes (19): addDays(), arraySum(), ___assert_fail(), ccall(), convertReturnValue(), onDone(), cwrap(), getCFunc() (+11 more)

### Community 79 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), assert(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), emscripten_realloc_buffer() (+9 more)

### Community 80 - "ExceptionInfo"
Cohesion: 0.17
Nodes (4): ___cxa_begin_catch(), ___cxa_find_matching_catch(), ___cxa_throw(), ExceptionInfo()

### Community 81 - "ExportShareModal.tsx"
Cohesion: 0.07
Nodes (46): @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav16(), isLikelyMp3Bytes() (+38 more)

### Community 82 - "audio.test.ts"
Cohesion: 0.07
Nodes (25): RenderProjectMixdownOptions, CreateWebAudioEngineOptions, ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreError, AssetStoreErrorCode, CachedRecBufferEntry, classifyIdbError() (+17 more)

### Community 83 - "monoInputMixer.ts"
Cohesion: 0.24
Nodes (5): ChannelModeGains, createMonoInputMixer(), getChannelModeGains(), LowLatencyAudioTrackConstraints, MonoInputMixerHandle

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 88 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.11
Nodes (22): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR), Key Decisions & Staging for Next Steps (+14 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "FxAutoPitchPanel.tsx"
Cohesion: 0.10
Nodes (35): ParamControlProps, ALL_OFF_PATCH, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS, CABINET_MODEL_OPTIONS, FX_PRESETS, PHASER_STAGE_OPTIONS, REVERB_MODE_OPTIONS (+27 more)

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 94 - "assertAlive"
Cohesion: 0.33
Nodes (6): assertAlive(), dispose(), expectedSampleRate(), freeScratch(), prewarm(), reset()

### Community 95 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 99 - "Key Decisions & Staging for Next Steps"
Cohesion: 0.29
Nodes (5): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画

### Community 100 - "TimelineGrid.tsx"
Cohesion: 0.09
Nodes (15): lucide-react, react, TimelineGridProps, TransportBar(), commitBpm(), transportSyncLabel(), WaveformCanvasProps, isTrackAudible() (+7 more)

### Community 101 - "createStemSplitterClient"
Cohesion: 0.57
Nodes (4): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker()

### Community 107 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 108 - "MicRecorderPort"
Cohesion: 0.18
Nodes (6): The Problem, 1. 全体アーキテクチャと M1 からの拡張境界, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, Technical Plan (Architecture), MicRecorderPort

### Community 109 - "namRuntime.ts"
Cohesion: 0.15
Nodes (9): BuildTrackFxChainOptions, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, NamNodeHandle, namWorkletContexts (+1 more)

### Community 110 - "wavCodec.ts"
Cohesion: 0.14
Nodes (16): encodeMonoFloat32ToWavBlob(), encodeStemToWav(), createWavHeader(), DEFAULT_SILENCE_MIN_KEEP_SEC, DEFAULT_SILENCE_PAD_SEC, DEFAULT_SILENCE_THRESHOLD_DB, float32ToInt16(), LatencyCompensationResult (+8 more)

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 704 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useProjects()` connect `useProjects` to `fxGraphBuilder.ts`, `BottomDock.tsx`, `HomePage.tsx`, `StudioPage.tsx`, `cloudClient.ts`, `ProjectsPage.tsx`, `automation.ts`, `seedProjects.ts`, `TimelineGrid.tsx`, `studio.ts`, `StorageManagerModal.tsx`, `AiToolsPanel.tsx`, `CollabForkTab.tsx`, `AppShell.tsx`, `ExportShareModal.tsx`, `FxAutoPitchPanel.tsx`, `TimelineGrid.tsx`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10823529411764705 - nodes in this community are weakly interconnected._
- **Why does `createWebAudioEngine()` connect `createWebAudioEngine` to `fxGraphBuilder.ts`, `synthPrimitives.ts`, `BottomDock.tsx`, `webAudioEngine.ts`, `createMockTransportClock`, `createAutoPitchClient`, `useProjects`, `timebase.ts`, `m2.test.ts`, `studio.ts`, `resolveTrackAmpParams`, `aiMastering.ts`, `monoInputMixer.ts`, `Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）`, `TimelineGrid.tsx`, `namRuntime.ts`, `createPolyVoicePool`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `sanitizeProject()` (e.g. with `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）` and `Verification Plan`) actually correct?**
  _`sanitizeProject()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `Project` be split into smaller, more focused modules?**
  _Cohesion score 0.1103448275862069 - nodes in this community are weakly interconnected._