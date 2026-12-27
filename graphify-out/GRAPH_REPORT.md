# Graph Report - studiofork-pwa  (2026-12-27)

## Corpus Check
- 204 files · ~250,348 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2589 nodes · 7429 edges · 123 communities (111 shown, 12 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 271 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b1c4ed3e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- createAssetStore
- studio.ts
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
- useAudioInputMonitor.ts
- namRuntime.ts
- projectStore.ts
- projects.ts
- CollabForkTab.tsx
- aiSongstarterCore.ts
- automation.ts
- bands.ts
- autoPitchDsp.ts
- audioObjectStorage.ts
- audioFileImport.ts
- StudioPage.tsx
- createMockTransportClock
- PianoRollPanel.tsx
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
- offlineMixdown.ts
- compilerOptions
- createMemoryStorage
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- sanitizeProject
- RightDrawer.tsx
- createWebAudioEngine
- index.ts
- react
- ProjectsProvider.tsx
- TimelineGrid
- ProjectsPage.tsx
- TransportBar
- stemSplitterDsp.ts
- webAudioEngine.ts
- TransportPort
- AutoPitchTrackStatus
- StudioSessionProvider.tsx
- StorageManagerModal.tsx
- Alternatives Considered
- Technical Plan (Architecture)
- AiToolsPanel.tsx
- MicRecorderPort
- registerPwa.ts
- applyTrackBusParams
- sanitizeTrackFxSummary
- routes/auth.ts
- HomePage.tsx
- InstrumentPanel.tsx
- ExportShareModal.tsx
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- seedProjects.ts
- Alternatives Considered
- midiExport.ts
- abort
- exportCodec.ts
- fx-dynamics-processor.js
- BottomDock.tsx
- synthPrimitives.ts
- intArrayFromString
- fxExtended.ts
- midi.ts
- callRuntimeCallbacks
- useAudioInputMonitor.ts
- assertAlive
- getEnvStrings
- useAuthSync
- constructor
- dbToLinear
- aiMastering.ts
- timebase.ts
- m8_storage_opt.test.ts
- autoPitchWorker.ts
- useProjects
- createMemoryStorage
- Analysis
- wavCodec.ts
- createAutoPitchLruCache
- clipEdit.ts
- AutoPitchQueueController
- AutoPitchLruCache
- git.ts
- BandReposSection.tsx
- useStudioSession
- stemSplitterClient.ts
- createPolyVoicePool
- createMemoryStorage
- AutoPitchWorkerPort
- createStemSplitterClient
- WaveformCanvas.tsx
- createWebMidiAdapter
- Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）
- fork.ts

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 93 edges
2. `Project` - 61 edges
3. `jsonResponse()` - 60 edges
4. `handleApiRequest()` - 53 edges
5. `react` - 48 edges
6. `sanitizeProject()` - 46 edges
7. `Tick` - 44 edges
8. `projectReducer()` - 42 edges
9. `useProjects()` - 42 edges
10. `buildTrackFxChain()` - 41 edges

## Surprising Connections (you probably didn't know these)
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `4. 480 PPQ Volume / Pan オートメーション設計` --references--> `linearRampToValueAtTime()`  [INFERRED]
  docs/designs/milestone2_daw_dsp_midi.md → tests/m9_wave2_ux.test.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (123 total, 12 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.11
Nodes (48): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+40 more)

### Community 1 - "createAssetStore"
Cohesion: 0.05
Nodes (51): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive() (+43 more)

### Community 2 - "studio.ts"
Cohesion: 0.09
Nodes (37): formatNamStatus(), FxAmpCabSectionProps, PendingFxAssetDelete, FxAutoPitchSectionProps, FxDynamicsEqSectionProps, FxModulationSectionProps, FxSpaceSectionProps, AMP_MODE_OPTIONS (+29 more)

### Community 3 - "fx.ts"
Cohesion: 0.06
Nodes (45): AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, clamp(), COMP_ATTACK_MS, COMP_ATTACK_SEC, COMP_KNEE_DB (+37 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.06
Nodes (39): @happysoftware/nam-web@^0.2.0, devDependencies, @cloudflare/workers-types@^5.20261217.1, oxlint@^1.97.0, @types/node@^26.6.12, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@~7.0.2 (+31 more)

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

### Community 20 - "useAudioInputMonitor.ts"
Cohesion: 0.21
Nodes (7): ChannelModeGains, createMonoInputMixer(), getChannelModeGains(), LowLatencyAudioTrackConstraints, MonoInputMixerHandle, AudioCalibrationData, InputChannelMode

### Community 21 - "namRuntime.ts"
Cohesion: 0.16
Nodes (9): BuildTrackFxChainOptions, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, NamNodeHandle, namWorkletContexts (+1 more)

### Community 22 - "projectStore.ts"
Cohesion: 0.11
Nodes (20): DEFAULT_SEED_MIDI_NOTES, sanitizeGitBranchName(), sanitizeGitRepoId(), assertValidTick(), backupCorruptRaw(), classifyStorageError(), CORRUPT_BACKUP_KEY, createLocalProjectStore() (+12 more)

### Community 23 - "projects.ts"
Cohesion: 0.29
Nodes (10): detectVersionConflict(), extractReferencedRecAssetIdsFromPayloadJson(), PROJECT_ID_PATTERN, AuthedUser, handleDeleteProject(), handlePutProject(), parseProjectPayload(), ProjectRow (+2 more)

### Community 24 - "CollabForkTab.tsx"
Cohesion: 0.08
Nodes (28): createProjectComment(), createProjectInvite(), deleteProjectComment(), fetchProjectCollab(), removeProjectCollaborator(), CollabForkTab(), handleCreateInvite(), handleDeleteComment() (+20 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.11
Nodes (31): buildDrumGridForGenre(), ChordDegree, chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), extractBpmFromPrompt(), formatChordName() (+23 more)

### Community 26 - "automation.ts"
Cohesion: 0.14
Nodes (24): AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), valueToY(), ClipDragSession, ClipVisual (+16 more)

### Community 27 - "bands.ts"
Cohesion: 0.15
Nodes (23): BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated, BandMember, BandRole, BandValidationResult, isValidBandInviteToken(), MAX_BAND_DESCRIPTION_LENGTH (+15 more)

### Community 28 - "autoPitchDsp.ts"
Cohesion: 0.12
Nodes (19): AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ, AUTOPITCH_HOP_SEC, AUTOPITCH_MAX_SHIFT_SEMITONES, AUTOPITCH_NOTE_NAMES (+11 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.07
Nodes (49): CloudStorageShardUsage, ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState (+41 more)

### Community 30 - "audioFileImport.ts"
Cohesion: 0.11
Nodes (25): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, decodeAudioFileForImport(), DecodedAudioImportResult, isPcm16RiffWaveBytes(), isRiffWaveBytes(), isSupportedAudioFileMeta() (+17 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.13
Nodes (23): shouldPollCollabProject(), CLIP_FADE_PRESET_SECS, ExportShareModal, isEditableElement(), StudioWorkspace(), clampDockHeightPx(), clampDrawerWidthPx(), clampMobileSheetHeightDvh() (+15 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.24
Nodes (7): createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "PianoRollPanel.tsx"
Cohesion: 0.16
Nodes (11): BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip(), handleShiftPitch() (+3 more)

### Community 35 - "cloudClient.ts"
Cohesion: 0.06
Nodes (54): apiJson(), closeSongPr(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage, CloudStorageGcResult (+46 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.16
Nodes (8): MinimalMIDIAccess, MinimalMIDIConnectionEvent, MinimalMIDIInput, MinimalMIDIMessageEvent, NavigatorWithMidi, WebMidiAdapter, WebMidiAdapterCallbacks, WebMidiStatus

### Community 38 - "createMicRecorder"
Cohesion: 0.28
Nodes (8): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), stopMediaStream()

### Community 39 - "projectReducer.ts"
Cohesion: 0.12
Nodes (31): computeProjectEndTick(), ProjectRowEntry, deleteAutomationPointInLane(), sanitizeProjectTitle(), moveClipToTick(), cloneTrack(), formatDuplicateTrackName(), deleteMidiNoteInClip() (+23 more)

### Community 40 - "m8_monitor_import.test.ts"
Cohesion: 0.11
Nodes (28): clampManualLatencyOffsetMs(), SEED_DEMO_IDS, TRACK_COLOR_PALETTE, AUDIO_CALIBRATION_STORAGE_KEY, AudioCalibrationPatch, computeTapCalibrationOffsetMs(), createDefaultCalibration(), DEFAULT_INPUT_CHANNEL_MODE (+20 more)

### Community 41 - "createAutoPitchClient"
Cohesion: 0.21
Nodes (7): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), buildAutoPitchCacheKey()

### Community 42 - "cloudClient.ts"
Cohesion: 0.14
Nodes (30): CloudUser, deleteCloudProject(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount(), putCloudProject() (+22 more)

### Community 43 - "Tick"
Cohesion: 0.12
Nodes (12): BuildImportedAudioClipParams, RawMidiEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, WindowSegment, LatencyCompensationResult, DragState (+4 more)

### Community 44 - "lucide-react"
Cohesion: 0.13
Nodes (21): lucide-react, formatAutoPitchStatus(), FxAutoPitchSection(), ACCENT_CLASS, FxCardAccent, FxModuleCard(), FxModuleCardProps, ParamControl() (+13 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.17
Nodes (12): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Goals, Non-Functional Requirements, Non-Goals (+4 more)

### Community 47 - "offlineMixdown.ts"
Cohesion: 0.12
Nodes (24): disposeFxChain(), applyAutomationOps(), createAbortError(), getOrComputeAutoPitchBuffer(), MIXDOWN_RELEASE_TAIL_SEC, MIXDOWN_SAMPLE_RATE, MixdownResult, renderProjectMixdown() (+16 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 50 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.07
Nodes (37): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+29 more)

### Community 51 - "sanitizeProject"
Cohesion: 0.16
Nodes (20): Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, sanitizeBandId(), BandFolderGroup, collectBandFolders(), getCanonicalSeedFingerprints(), GroupedBandProjects, groupProjectsByBandFolder(), isSeedDemoModified() (+12 more)

### Community 52 - "RightDrawer.tsx"
Cohesion: 0.10
Nodes (13): LoopsTab(), handleAddLoop(), DRAWER_TABS, DrawerTabDefinition, GitWorkflowTab, RightDrawer(), RightDrawerProps, DEFAULT_MOBILE_SHEET_HEIGHT_DVH (+5 more)

### Community 53 - "createWebAudioEngine"
Cohesion: 0.17
Nodes (36): createZeroLatencySoftClipCurve(), applyClipFadeEnvelope(), scheduleMetronomeClick(), createWebAudioEngine(), cancelActiveSources(), clearStallProbe(), computeAudioLiveTick(), disconnectMonitorNode() (+28 more)

### Community 54 - "index.ts"
Cohesion: 0.17
Nodes (33): isValidInviteToken(), sanitizeCommentTick(), validateCommentBody(), verifyCsrf(), handleCreateBandInvite(), handleDeleteBand(), handleRemoveBandMember(), CollabAuthedUser (+25 more)

### Community 55 - "react"
Cohesion: 0.08
Nodes (29): dependencies, @breezystack/lamejs@^1.2.7, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, react, react-dom (+21 more)

### Community 56 - "ProjectsProvider.tsx"
Cohesion: 0.19
Nodes (19): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, AutomationOverlayProps, ProjectsContext, ProjectsContextValue, StorageNotice, ProjectsProviderProps, CopiedClipState, AutomationLaneKind (+11 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.14
Nodes (25): formatDragBarBeat(), TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback(), finishClipDrag(), finishRulerScrub() (+17 more)

### Community 58 - "ProjectsPage.tsx"
Cohesion: 0.09
Nodes (21): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, downloadRecordingAsset() (+13 more)

### Community 59 - "TransportBar"
Cohesion: 0.15
Nodes (3): TransportBar(), commitBpm(), transportSyncLabel()

### Community 60 - "stemSplitterDsp.ts"
Cohesion: 0.15
Nodes (17): applyMaskAndSynthesize(), buildBandWeights(), ensureFftTables(), fftRadix2(), FOUR_STEM_DESCRIPTORS, getHannWindow(), median11(), splitAudioStems() (+9 more)

### Community 61 - "webAudioEngine.ts"
Cohesion: 0.14
Nodes (16): FxChainHandle, createConfiguredAnalyser(), createStereoMeterTap(), disconnectMeterTap(), MeterAudioContextLike, MeterNodeLike, readAnalyserPeak(), readMonoMeterLevel() (+8 more)

### Community 63 - "AutoPitchTrackStatus"
Cohesion: 0.15
Nodes (7): AutoPitchClient, AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchWorkerResponse, AutoPitchTrackStatus, TrackAutoPitchParams

### Community 64 - "StudioSessionProvider.tsx"
Cohesion: 0.23
Nodes (18): countProjectMidiNotes(), getTicksPerBeat(), ticksToBarBeatTick(), formatFlushErrorNotice(), useAudioFileImporter(), UseAudioFileImporterParams, LiveMidiTarget, StudioSessionContext (+10 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.11
Nodes (28): CloudStorageUsage, fetchCloudStorageUsage(), runCloudStorageGc(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), formatUpdatedAt() (+20 more)

### Community 66 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 67 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 68 - "AiToolsPanel.tsx"
Cohesion: 0.10
Nodes (19): requestSongstarter(), SongstarterSource, NewTrackModalContent(), handleAiSubmit(), runSongstarter(), AI_TOOL_LABELS, AiToolKind, AiToolsPanel() (+11 more)

### Community 69 - "MicRecorderPort"
Cohesion: 0.22
Nodes (3): 1. 全体アーキテクチャと M1 からの拡張境界, MicRecorderInstance, MicRecorderPort

### Community 70 - "registerPwa.ts"
Cohesion: 0.14
Nodes (19): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), applyPwaUpdate(), BeforeInstallPromptEvent, createInitialSnapshot(), detectIosSafari() (+11 more)

### Community 71 - "applyTrackBusParams"
Cohesion: 0.19
Nodes (21): Verification Plan, decodeAndCacheCustomIr(), ensureFxDynamicsWorklet(), getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), buildTrackChain(), applyAutomationOps(), applyTrackBusParams() (+13 more)

### Community 72 - "sanitizeTrackFxSummary"
Cohesion: 0.30
Nodes (21): clampOrDefault(), isRecord(), mergeTrackFxPatch(), round1(), sanitizeTrackAutoPitchParams(), sanitizeTrackCompressorParams(), sanitizeTrackEqParams(), sanitizeTrackFxSummary() (+13 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.13
Nodes (33): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+25 more)

### Community 74 - "HomePage.tsx"
Cohesion: 0.11
Nodes (32): createBand(), createBandInvite(), deleteBand(), removeBandMember(), updateBand(), buildBandInviteUrl(), sanitizeFolderName(), BandListItem (+24 more)

### Community 75 - "InstrumentPanel.tsx"
Cohesion: 0.20
Nodes (5): buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS

### Community 76 - "ExportShareModal.tsx"
Cohesion: 0.13
Nodes (16): MidiFileFormat, MixdownPhase, ExportFormat, ExportScope, ExportShareModal(), ExportShareModalContent(), handleSubmit(), ExportShareModalProps (+8 more)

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
Cohesion: 0.15
Nodes (14): CATEGORIES, CategoryFilter, BUILTIN_AUDIO_RECIPES, BuiltinAudioRecipe, BuiltinDrumHit, cloneMidiNotes(), createDefaultStepPattern(), createSeedProjects() (+6 more)

### Community 82 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 83 - "midiExport.ts"
Cohesion: 0.24
Nodes (16): appendEncodedEvents(), buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), collectTargetTrackEvents(), encoder, encodeVlq(), exportProjectToMidi() (+8 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "exportCodec.ts"
Cohesion: 0.13
Nodes (21): @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav(), encodeStereoWav16() (+13 more)

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "BottomDock.tsx"
Cohesion: 0.10
Nodes (14): AiToolsPanel, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback(), DockTabDefinition, FxAutoPitchPanel (+6 more)

### Community 88 - "synthPrimitives.ts"
Cohesion: 0.15
Nodes (17): ActiveVoiceEntry, ClipFadeEnvelopeOptions, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleDrumRow(), scheduleHatCymbal(), scheduleKick() (+9 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "fxExtended.ts"
Cohesion: 0.09
Nodes (43): ALL_OFF_PATCH, FX_PRESETS, PHASER_STAGE_OPTIONS, REVERB_MODE_OPTIONS, SYNC_DIVISION_OPTIONS, TREMOLO_WAVEFORM_OPTIONS, AMP_MODEL_PROFILES, applyBiquadInPlace() (+35 more)

### Community 91 - "midi.ts"
Cohesion: 0.12
Nodes (16): ActiveRecordedNote, clampMidiPitch(), compareMidiNotes(), COUNT_IN_PREROLL_MS, createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote(), formatMidiPitch() (+8 more)

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 93 - "useAudioInputMonitor.ts"
Cohesion: 0.18
Nodes (8): formatMicErrorNotice(), MicRecorderError, buildAudioCaptureConstraints(), WebAudioEngineInstance, stopStreamTracks(), useAudioInputMonitor(), UseAudioInputMonitorParams, AudioTransportPort

### Community 94 - "assertAlive"
Cohesion: 0.33
Nodes (6): assertAlive(), dispose(), expectedSampleRate(), freeScratch(), prewarm(), reset()

### Community 95 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 96 - "useAuthSync"
Cohesion: 0.20
Nodes (12): AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES (+4 more)

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 99 - "aiMastering.ts"
Cohesion: 0.26
Nodes (14): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MasteringPresetProfile (+6 more)

### Community 100 - "timebase.ts"
Cohesion: 0.12
Nodes (21): AUDIO_FILE_INPUT_ACCEPT, SongstarterResult, NewTrackModalProps, NewTrackModalTab, SongstarterApplyMode, TRACK_KIND_OPTIONS, MASTERING_PRESETS, MAX_PROJECT_TITLE_LENGTH (+13 more)

### Community 101 - "m8_storage_opt.test.ts"
Cohesion: 0.09
Nodes (18): DEFAULT_SILENCE_PAD_SEC, CLOUD_GC_GRACE_MS, D1_SHARD_SET, MAX_SINGLE_DB_BYTES, MAX_USER_STORAGE_CAP_BYTES, R2_STORAGE_LIMIT_HINT_BYTES, selectBestD1Shard(), SelectShardResult (+10 more)

### Community 102 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 103 - "useProjects"
Cohesion: 0.22
Nodes (9): AutomationMobileEditor(), formatValue(), handleAddAtPlayhead(), handleAdjustValue(), MixerPanel(), formatVolumeDb(), peakToMeterRatio(), StudioPage() (+1 more)

### Community 105 - "Analysis"
Cohesion: 0.13
Nodes (13): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Alternatives Weighed, Analysis, Goals vs. Non-Goals (+5 more)

### Community 106 - "wavCodec.ts"
Cohesion: 0.07
Nodes (42): Verification Plan, buildImportedAudioClipMeta(), encodeMonoFloat32ToWavBlob(), METER_CLIP_THRESHOLD, MeterAnalyserLike, CreateMicRecorderOptions, MicRecorderErrorCode, encodeStemToWav() (+34 more)

### Community 108 - "clipEdit.ts"
Cohesion: 0.33
Nodes (12): clampClipFadeSec(), cloneClipForPaste(), cloneStepPattern(), getAudioClipSourceDurationSec(), getAudioClipWaveformRange(), getSafeSourceOffsetSec(), MagneticDragResult, MagneticSnapKind (+4 more)

### Community 111 - "git.ts"
Cohesion: 0.08
Nodes (59): handleCreatePr(), BandRepoBranchRef, computeSongDiff(), deepCloneJson(), deepEqual(), isValidPrVerdict(), mergeSongProjects(), MergeSongProjectsOptions (+51 more)

### Community 112 - "BandReposSection.tsx"
Cohesion: 0.40
Nodes (4): listBandRepos(), BandReposSection(), BandReposSectionProps, BandRepoSummary

### Community 113 - "useStudioSession"
Cohesion: 0.20
Nodes (10): MAX_MANUAL_LATENCY_OFFSET_MS, MIN_MANUAL_LATENCY_OFFSET_MS, AudioDeviceOption, INPUT_CHANNEL_OPTIONS, LATENCY_PRESETS, LatencyCalibrationModal(), commitDraft(), LatencyCalibrationModalProps (+2 more)

### Community 114 - "stemSplitterClient.ts"
Cohesion: 0.21
Nodes (8): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, StemSplitterWorkerRequest, StemSplitterWorkerResponse, StemSplitterWorkerResult, StemSplitMode

### Community 115 - "createPolyVoicePool"
Cohesion: 0.38
Nodes (3): 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, createPolyVoicePool(), evictOldestIfNeeded()

### Community 118 - "createStemSplitterClient"
Cohesion: 0.27
Nodes (7): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), StemSplitCancelledError, handleRunSplitter(), stripFileExtension()

### Community 119 - "WaveformCanvas.tsx"
Cohesion: 0.30
Nodes (9): clamp01(), computePcmColumnMetrics(), computeVisibleWaveformSlice(), PcmColumnMetrics, VisibleWaveformSlice, VisibleWaveformSliceParams, WaveformCanvasInner(), WaveformCanvasProps (+1 more)

### Community 120 - "createWebMidiAdapter"
Cohesion: 0.36
Nodes (7): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported()

### Community 121 - "Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）"
Cohesion: 0.24
Nodes (10): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, Target Files to Create/Modify, AudioEngineStatus, StudioTransportSnapshot (+2 more)

### Community 122 - "fork.ts"
Cohesion: 0.31
Nodes (8): cloneAutomation(), cloneAutomationLane(), cloneClip(), cloneNotes(), clonePattern(), CloneTrackOptions, AutomationLane, StepPattern

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 762 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createWebAudioEngine()` connect `createWebAudioEngine` to `fxGraphBuilder.ts`, `fx.ts`, `useAudioInputMonitor.ts`, `namRuntime.ts`, `createMockTransportClock`, `createAutoPitchClient`, `offlineMixdown.ts`, `Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）`, `webAudioEngine.ts`, `StudioSessionProvider.tsx`, `applyTrackBusParams`, `synthPrimitives.ts`, `useAudioInputMonitor.ts`, `timebase.ts`, `wavCodec.ts`, `clipEdit.ts`, `createPolyVoicePool`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1138763197586727 - nodes in this community are weakly interconnected._
- **Why does `Project` connect `projectReducer.ts` to `createAssetStore`, `studio.ts`, `projectStore.ts`, `aiSongstarterCore.ts`, `StudioPage.tsx`, `cloudClient.ts`, `cloudClient.ts`, `offlineMixdown.ts`, `Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）`, `sanitizeProject`, `ProjectsProvider.tsx`, `ProjectsPage.tsx`, `webAudioEngine.ts`, `StudioSessionProvider.tsx`, `StorageManagerModal.tsx`, `ExportShareModal.tsx`, `AssetStorePort`, `seedProjects.ts`, `midiExport.ts`, `exportCodec.ts`, `midi.ts`, `useAudioInputMonitor.ts`, `useAuthSync`, `m8_storage_opt.test.ts`, `Analysis`, `wavCodec.ts`, `git.ts`, `fork.ts`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Should `createAssetStore` be split into smaller, more focused modules?**
  _Cohesion score 0.05179982440737489 - nodes in this community are weakly interconnected._
- **Why does `StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画` connect `StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画` to `Alternatives Considered`, `Technical Plan (Architecture)`, `Analysis`, `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._