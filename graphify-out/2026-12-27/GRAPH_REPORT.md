# Graph Report - studiofork-pwa  (2026-12-27)

## Corpus Check
- 202 files · ~248,718 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2581 nodes · 7411 edges · 118 communities (101 shown, 17 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 271 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `fc72bc17`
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
- useAudioInputMonitor.ts
- namRuntime.ts
- sanitizeProject
- projects.ts
- CollabForkTab.tsx
- aiSongstarterCore.ts
- automation.ts
- bands.ts
- autoPitchDsp.ts
- audioObjectStorage.ts
- builtinSynthCache.ts
- StudioPage.tsx
- createMockTransportClock
- PianoRollPanel.tsx
- StudioForkRecorderProcessor
- cloudClient.ts
- createAutoPitchQueueController
- webMidiAdapter.ts
- createMicRecorder
- projectReducer.ts
- audioCalibrationStore.ts
- createAutoPitchClient
- cloudClient.ts
- Tick
- ProjectsPage.tsx
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- AudioEnginePort
- NewTrackModal.tsx
- compilerOptions
- audioFileImport.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- projectStore.ts
- fxAssetStore.ts
- webAudioEngine.ts
- worker/collab.ts
- cloudClient.ts
- ProjectsProvider.tsx
- TimelineGrid
- ProjectsPage
- TransportBar
- stemSplitterDsp.ts
- Analysis
- TransportPort
- AutoPitchTrackStatus
- studio.ts
- StorageManagerModal.tsx
- Alternatives Considered
- Technical Plan (Architecture)
- AiToolsPanel.tsx
- MicRecorderPort
- registerPwa.ts
- scripts
- App.tsx
- routes/auth.ts
- HomePage.tsx
- react
- ExportShareModal.tsx
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- AppShell.tsx
- Alternatives Considered
- m10_band_git.test.ts
- abort
- m3_export.test.ts
- fx-dynamics-processor.js
- BottomDock.tsx
- synthPrimitives.ts
- intArrayFromString
- fxExtended.ts
- createMidiRecordingSession
- callRuntimeCallbacks
- NewTrackModalContent
- assertAlive
- getEnvStrings
- useAuthSync
- constructor
- dbToLinear
- createMemoryStorage
- timebase.ts
- ExternalAssetStoragePort
- autoPitchWorker.ts
- react-router-dom
- createMemoryStorage
- Analysis
- wavCodec.ts
- createAutoPitchLruCache
- ErrorBoundary
- AutoPitchQueueController
- AutoPitchLruCache
- index.ts
- BandReposSection.tsx
- makeMemoryStorage
- createMemoryStorage
- createPolyVoicePool
- createMemoryStorage
- AutoPitchWorkerPort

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
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `Verification Plan` --references--> `computePeaksFromSamples()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/audio/peaks.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (118 total, 17 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.12
Nodes (52): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+44 more)

### Community 1 - "createAssetStore"
Cohesion: 0.05
Nodes (43): createConfiguredAnalyser(), createStereoMeterTap(), disconnectMeterTap(), METER_CLIP_THRESHOLD, MeterAnalyserLike, MeterAudioContextLike, MeterNodeLike, readAnalyserPeak() (+35 more)

### Community 2 - "Project"
Cohesion: 0.10
Nodes (30): RenderProjectMixdownOptions, BandFolderGroup, GroupedBandProjects, ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry (+22 more)

### Community 3 - "fx.ts"
Cohesion: 0.07
Nodes (59): AMP_CAB_Q, AMP_CURVE_SAMPLES, AMP_DC_BLOCK_HZ, AMP_HPF_HZ, AMP_HPF_Q, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES (+51 more)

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

### Community 10 - "FxAmpCabSection.tsx"
Cohesion: 0.20
Nodes (14): handleIrFileChange(), handleNamFileChange(), formatMiB(), MAX_CUSTOM_ASSET_NAME_LENGTH, MAX_IR_DURATION_SEC, MAX_IR_FILE_BYTES, MAX_NAM_FILE_BYTES, sanitizeCustomAssetName() (+6 more)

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
Cohesion: 0.15
Nodes (13): classifyMicError(), formatMicErrorNotice(), MicRecorderError, buildAudioCaptureConstraints(), ChannelModeGains, createMonoInputMixer(), getChannelModeGains(), LowLatencyAudioTrackConstraints (+5 more)

### Community 21 - "namRuntime.ts"
Cohesion: 0.12
Nodes (14): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, BuildTrackFxChainOptions, FxChainHandle, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL (+6 more)

### Community 22 - "sanitizeProject"
Cohesion: 0.10
Nodes (29): Verification Plan, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Key Decisions & Staging for Next Steps, 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, Key Decisions & Staging for Next Steps, cloneAutomation(), cloneAutomationLane(), cloneClip() (+21 more)

### Community 23 - "projects.ts"
Cohesion: 0.27
Nodes (11): detectVersionConflict(), extractReferencedRecAssetIdsFromPayloadJson(), PROJECT_ID_PATTERN, handleDeleteProject(), handleGetPublicProject(), handleListProjects(), handlePutProject(), parseProjectPayload() (+3 more)

### Community 24 - "CollabForkTab.tsx"
Cohesion: 0.15
Nodes (13): createProjectComment(), createProjectInvite(), deleteProjectComment(), fetchProjectCollab(), removeProjectCollaborator(), CollabForkTab(), handleCreateInvite(), handleDeleteComment() (+5 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.12
Nodes (29): buildDrumGridForGenre(), ChordDegree, chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), extractBpmFromPrompt(), formatChordName() (+21 more)

### Community 26 - "automation.ts"
Cohesion: 0.15
Nodes (23): Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), valueToY(), AutomationMobileEditor() (+15 more)

### Community 27 - "bands.ts"
Cohesion: 0.15
Nodes (22): BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated, BandMember, BandRole, BandValidationResult, isValidBandInviteToken(), MAX_BAND_DESCRIPTION_LENGTH (+14 more)

### Community 28 - "autoPitchDsp.ts"
Cohesion: 0.06
Nodes (40): Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, Verification Plan, getOrComputeAutoPitchBuffer(), AUTOMATION_LOOP_RAMP_SEC, analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC (+32 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.05
Nodes (64): CloudStorageShardUsage, ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState (+56 more)

### Community 30 - "builtinSynthCache.ts"
Cohesion: 0.22
Nodes (11): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), computePeaksFromSamples() (+3 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.07
Nodes (35): DRAWER_TABS, DrawerTabDefinition, GitWorkflowTab, RightDrawer(), RightDrawerProps, shouldPollCollabProject(), CLIP_FADE_PRESET_SECS, ExportShareModal (+27 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.20
Nodes (9): rebaseAnchor(), wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame() (+1 more)

### Community 33 - "PianoRollPanel.tsx"
Cohesion: 0.17
Nodes (12): PianoRollPanel, BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip() (+4 more)

### Community 35 - "cloudClient.ts"
Cohesion: 0.06
Nodes (42): closeSongPr(), createSongCommit(), createSongPrReview(), deleteSongBranch(), fetchRepoOverview(), fetchSongPrDetail(), CHANGE_TAG_LABEL, formatShortTime() (+34 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.13
Nodes (14): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+6 more)

### Community 38 - "createMicRecorder"
Cohesion: 0.29
Nodes (8): createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), stopMediaStream(), float32ToInt16()

### Community 39 - "projectReducer.ts"
Cohesion: 0.11
Nodes (35): deleteAutomationPointInLane(), sanitizeProjectTitle(), clampClipFadeSec(), cloneClipForPaste(), cloneStepPattern(), getAudioClipSourceDurationSec(), getAudioClipWaveformRange(), getSafeSourceOffsetSec() (+27 more)

### Community 40 - "audioCalibrationStore.ts"
Cohesion: 0.13
Nodes (25): clampManualLatencyOffsetMs(), MAX_MANUAL_LATENCY_OFFSET_MS, MIN_MANUAL_LATENCY_OFFSET_MS, AudioDeviceOption, INPUT_CHANNEL_OPTIONS, LATENCY_PRESETS, LatencyCalibrationModal(), commitDraft() (+17 more)

### Community 41 - "createAutoPitchClient"
Cohesion: 0.22
Nodes (6): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer()

### Community 42 - "cloudClient.ts"
Cohesion: 0.13
Nodes (31): CloudApiError, CloudUser, deleteCloudProject(), downloadRecordingAsset(), fetchAssetMeta(), fetchMe(), listBands(), listCloudProjects() (+23 more)

### Community 43 - "Tick"
Cohesion: 0.08
Nodes (21): DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, WindowSegment, DragState, AutomationWindowSegment, MagneticDragOptions, MagneticDragResult (+13 more)

### Community 44 - "ProjectsPage.tsx"
Cohesion: 0.22
Nodes (11): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, fetchPublicProject() (+3 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.14
Nodes (14): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Goals (+6 more)

### Community 47 - "NewTrackModal.tsx"
Cohesion: 0.15
Nodes (11): AUDIO_FILE_INPUT_ACCEPT, SongstarterResult, ModalFrame(), ModalFrameProps, NewTrackModal(), NewTrackModalProps, NewTrackModalTab, SongstarterApplyMode (+3 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "audioFileImport.ts"
Cohesion: 0.11
Nodes (23): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, BuildImportedAudioClipParams, decodeAudioFileForImport(), DecodedAudioImportResult, isPcm16RiffWaveBytes(), isRiffWaveBytes() (+15 more)

### Community 50 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.14
Nodes (14): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる, Detailed Implementation Plan, Goals, Non-Functional Requirements (+6 more)

### Community 51 - "projectStore.ts"
Cohesion: 0.11
Nodes (35): sanitizeBandId(), collectBandFolders(), getCanonicalSeedFingerprints(), groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH, MAX_PROJECT_TITLE_LENGTH, projectContentFingerprint() (+27 more)

### Community 52 - "fxAssetStore.ts"
Cohesion: 0.21
Nodes (12): handleConfirmAssetDelete(), updateFxWithResume(), deleteFxAsset(), FX_ASSET_DB_NAME, FX_ASSET_DB_VERSION, FX_ASSETS_STORE_NAME, FxCustomAssetKind, getDatabase() (+4 more)

### Community 53 - "webAudioEngine.ts"
Cohesion: 0.07
Nodes (85): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. 480 PPQ Volume / Pan オートメーション設計, decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), createZeroLatencySoftClipCurve() (+77 more)

### Community 54 - "worker/collab.ts"
Cohesion: 0.16
Nodes (21): clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, INVITE_TTL_MS, isValidInviteToken(), MAX_COMMENT_BODY_CHARS, ProjectCollaborator (+13 more)

### Community 55 - "cloudClient.ts"
Cohesion: 0.08
Nodes (38): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage, CloudStorageGcResult (+30 more)

### Community 56 - "ProjectsProvider.tsx"
Cohesion: 0.20
Nodes (17): AutomationOverlayProps, TrackHeaderRowProps, ProjectsContext, ProjectsContextValue, StorageNotice, ProjectsProviderProps, AutomationLaneKind, AutomationPoint (+9 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.16
Nodes (24): TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback(), finishClipDrag(), finishRulerScrub(), getTickFromClientX() (+16 more)

### Community 58 - "ProjectsPage"
Cohesion: 0.16
Nodes (6): ProjectsPage(), closeOpenChoiceModal(), handleForkAndOpen(), handleOpenAsIs(), resolveProjectBandName(), SlimSeekBar()

### Community 59 - "TransportBar"
Cohesion: 0.15
Nodes (3): TransportBar(), commitBpm(), transportSyncLabel()

### Community 60 - "stemSplitterDsp.ts"
Cohesion: 0.06
Nodes (38): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), PendingJob, SplitAudioResult, SplitStemOutput, StemSplitCancelledError (+30 more)

### Community 61 - "Analysis"
Cohesion: 0.15
Nodes (13): 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR), Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音 (+5 more)

### Community 63 - "AutoPitchTrackStatus"
Cohesion: 0.16
Nodes (7): AutoPitchClient, AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchWorkerResponse, AutoPitchTrackStatus, TrackAutoPitchParams

### Community 64 - "studio.ts"
Cohesion: 0.11
Nodes (37): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, WebAudioEngineInstance, formatFlushErrorNotice(), useAudioFileImporter(), UseAudioFileImporterParams, UseAudioInputMonitorParams, CopiedClipState (+29 more)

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
Cohesion: 0.13
Nodes (18): SongstarterSource, AiToolsPanel, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleRunSongstarter(), formatSignedDb(), ProjectAudioClipOption (+10 more)

### Community 69 - "MicRecorderPort"
Cohesion: 0.22
Nodes (3): The Problem, MicRecorderInstance, MicRecorderPort

### Community 70 - "registerPwa.ts"
Cohesion: 0.24
Nodes (10): BeforeInstallPromptEvent, createInitialSnapshot(), detectIosSafari(), detectStandalone(), emit(), initPwa(), listeners, PwaSnapshot (+2 more)

### Community 71 - "scripts"
Cohesion: 0.17
Nodes (12): scripts, build, db:migrate:local, db:migrate:remote, deploy, dev, dev:worker, lint (+4 more)

### Community 72 - "App.tsx"
Cohesion: 0.33
Nodes (8): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage

### Community 73 - "routes/auth.ts"
Cohesion: 0.14
Nodes (34): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+26 more)

### Community 74 - "HomePage.tsx"
Cohesion: 0.11
Nodes (31): createBand(), createBandInvite(), deleteBand(), removeBandMember(), updateBand(), buildBandInviteUrl(), BandListItem, BandReposSection (+23 more)

### Community 75 - "react"
Cohesion: 0.11
Nodes (12): lucide-react, react, buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS, TrackHeaderRow (+4 more)

### Community 76 - "ExportShareModal.tsx"
Cohesion: 0.05
Nodes (64): @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav(), encodeStereoWav16() (+56 more)

### Community 78 - "_strftime"
Cohesion: 0.14
Nodes (19): addDays(), arraySum(), ___assert_fail(), ccall(), convertReturnValue(), onDone(), cwrap(), getCFunc() (+11 more)

### Community 79 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), assert(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), emscripten_realloc_buffer() (+9 more)

### Community 80 - "ExceptionInfo"
Cohesion: 0.17
Nodes (4): ___cxa_begin_catch(), ___cxa_find_matching_catch(), ___cxa_throw(), ExceptionInfo()

### Community 81 - "AppShell.tsx"
Cohesion: 0.26
Nodes (9): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), applyPwaUpdate(), getPwaSnapshot(), promptPwaInstall(), subscribePwa() (+1 more)

### Community 82 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 83 - "m10_band_git.test.ts"
Cohesion: 0.20
Nodes (9): handleCreatePr(), isValidPrVerdict(), mergeSongProjects(), validatePrDescription(), validatePrReviewBody(), validatePrTitle(), makeProject(), makeTrack() (+1 more)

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
Cohesion: 0.10
Nodes (18): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback(), DockTabDefinition (+10 more)

### Community 88 - "synthPrimitives.ts"
Cohesion: 0.15
Nodes (17): renderRecipe(), ActiveVoiceEntry, ClipFadeEnvelopeOptions, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleDrumRow(), scheduleHatCymbal() (+9 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "fxExtended.ts"
Cohesion: 0.05
Nodes (78): formatNamStatus(), FxAmpCabSectionProps, PendingFxAssetDelete, formatAutoPitchStatus(), FxAutoPitchSectionProps, ACCENT_CLASS, FxCardAccent, FxModuleCardProps (+70 more)

### Community 91 - "createMidiRecordingSession"
Cohesion: 0.26
Nodes (4): compareMidiNotes(), createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote()

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 93 - "NewTrackModalContent"
Cohesion: 0.40
Nodes (4): requestSongstarter(), NewTrackModalContent(), handleAiSubmit(), runSongstarter()

### Community 94 - "assertAlive"
Cohesion: 0.33
Nodes (6): assertAlive(), dispose(), expectedSampleRate(), freeScratch(), prewarm(), reset()

### Community 95 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 96 - "useAuthSync"
Cohesion: 0.16
Nodes (16): AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES (+8 more)

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 100 - "timebase.ts"
Cohesion: 0.11
Nodes (29): SequencerPanel(), CATEGORIES, CategoryFilter, LoopsTab(), ClipDragSession, ClipVisual, formatDragBarBeat(), TimelineGridProps (+21 more)

### Community 102 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 103 - "react-router-dom"
Cohesion: 0.20
Nodes (10): dependencies, @breezystack/lamejs@^1.2.7, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, @happysoftware/nam-web (+2 more)

### Community 105 - "Analysis"
Cohesion: 0.13
Nodes (11): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+3 more)

### Community 106 - "wavCodec.ts"
Cohesion: 0.10
Nodes (30): buildImportedAudioClipMeta(), encodeMonoFloat32ToWavBlob(), CreateMicRecorderOptions, MicRecorderErrorCode, encodeStemToWav(), computeLatencyCompensation(), computeMaxRecordingSamples(), computePeaksFromInt16Chunks() (+22 more)

### Community 108 - "ErrorBoundary"
Cohesion: 0.22
Nodes (3): ErrorBoundary, ErrorBoundaryProps, ErrorBoundaryState

### Community 111 - "index.ts"
Cohesion: 0.13
Nodes (54): computeSongDiff(), parseSongProjectSnapshot(), toDiffTrackEntry(), validateBranchName(), validateCommitMessage(), verifyCsrf(), handleCreateBand(), handleCreateBandInvite() (+46 more)

### Community 112 - "BandReposSection.tsx"
Cohesion: 0.40
Nodes (4): listBandRepos(), BandReposSection(), BandReposSectionProps, BandRepoSummary

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 760 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createMockTransportClock()` connect `createMockTransportClock` to `webAudioEngine.ts`, `studio.ts`, `Technical Plan (Architecture)`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12280701754385964 - nodes in this community are weakly interconnected._
- **Why does `Project` connect `Project` to `createAssetStore`, `useAudioInputMonitor.ts`, `sanitizeProject`, `aiSongstarterCore.ts`, `StudioPage.tsx`, `projectReducer.ts`, `cloudClient.ts`, `Tick`, `ProjectsPage.tsx`, `projectStore.ts`, `webAudioEngine.ts`, `cloudClient.ts`, `ProjectsProvider.tsx`, `studio.ts`, `StorageManagerModal.tsx`, `ExportShareModal.tsx`, `AssetStorePort`, `m10_band_git.test.ts`, `m3_export.test.ts`, `useAuthSync`, `Analysis`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `createAssetStore` be split into smaller, more focused modules?**
  _Cohesion score 0.05311676909569798 - nodes in this community are weakly interconnected._
- **Why does `TransportPort` connect `TransportPort` to `sanitizeProject`, `autoPitchDsp.ts`, `createMockTransportClock`, `webAudioEngine.ts`, `Analysis`, `studio.ts`, `Technical Plan (Architecture)`, `MicRecorderPort`, `Analysis`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._