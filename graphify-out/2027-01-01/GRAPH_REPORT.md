# Graph Report - studiofork-pwa  (2027-01-01)

## Corpus Check
- 234 files · ~294,491 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 4, .plist 2, .ico 1)

## Summary
- 3181 nodes · 8776 edges · 140 communities (119 shown, 21 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 290 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b2b94d20`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- createAssetStore
- aiMixDoctorCore.ts
- fx.ts
- package.json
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
- nativeAudioInput.ts
- audio.test.ts
- songGit.ts
- projectReducer.ts
- audio_input_channels.test.ts
- aiSongstarterCore.ts
- cloudClient.ts
- lib.rs
- .application
- audioObjectStorage.ts
- audioFileImport.ts
- StudioPage.tsx
- createMockTransportClock
- LatencyCalibrationModal.tsx
- StudioForkRecorderProcessor
- NativeAudioInputPlugin
- createAutoPitchClient
- createMidiRecordingSession
- domain/collab.ts
- studio.ts
- audio_engine.rs
- AiToolsPanel.tsx
- createWebAudioEngine
- midi.ts
- audio_input_channels.test.ts
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- AudioEnginePort
- audioCalibrationStore.ts
- compilerOptions
- BottomDock
- CapacitorView
- webAudioEngine.ts
- ProjectsProvider.tsx
- bands.ts
- automation.ts
- jsonResponse
- TimelineGrid
- ProjectsPage.tsx
- sanitizeTrackFxSummary
- stemSplitterWorker.ts
- reset-user-password.mjs
- TransportPort
- autoPitchDsp.ts
- m7_home_folders.test.ts
- StorageManagerModal.tsx
- Alternatives Considered
- useAuthSync
- RightDrawer.tsx
- m2.test.ts
- App.tsx
- createMemoryStorage
- NewTrackModal.tsx
- routes/auth.ts
- HomePage.tsx
- AuthSyncProvider.tsx
- exportCodec.ts
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- createMemoryStorage
- createMemoryStorage
- synthPrimitives.ts
- abort
- NativeAudioInputPlugin.swift
- fx-dynamics-processor.js
- projectStore.ts
- fxExtended.ts
- intArrayFromString
- ExportShareModal.tsx
- Alternatives Considered
- callRuntimeCallbacks
- AutoPitchLruCache
- assertAlive
- getEnvStrings
- steps
- constructor
- dbToLinear
- with
- useHomePreviewPlayer.ts
- EngineWorker
- bandFolderStore.ts
- Analysis
- MicRecorderPort
- Tick
- TimelineGrid.tsx
- micRecorder.ts
- useAuthSync
- TransportBar
- timebase.ts
- git.ts
- WaveformCanvas.tsx
- react
- createStemSplitterClient
- midiExport.ts
- RealtimeSharedState
- createBuiltinSynthCache
- InputChannelMode
- lucide-react
- createMemoryStorage
- projects.ts
- MonoRingBuffer
- ChannelMode
- Critical User Journeys (CUJs)
- tauri.conf.json
- createMemoryStorage
- Package.swift
- README.md
- makeMemoryStorage
- SpscRingBuffer
- useStudioSession
- createAutoPitchLruCache
- Technical Plan (Architecture)
- BandReposSection.tsx
- ExternalAssetStoragePort
- studiofork-desktop

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 97 edges
2. `Project` - 63 edges
3. `jsonResponse()` - 61 edges
4. `handleApiRequest()` - 54 edges
5. `sanitizeProject()` - 49 edges
6. `react` - 49 edges
7. `Tick` - 46 edges
8. `projectReducer()` - 45 edges
9. `TimelineGrid()` - 44 edges
10. `buildTrackFxChain()` - 42 edges

## Surprising Connections (you probably didn't know these)
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/types/studio.ts

## Import Cycles
- 2-file cycle: `desktop/src-tauri/src/audio_engine.rs -> desktop/src-tauri/src/lib.rs -> desktop/src-tauri/src/audio_engine.rs`

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (140 total, 21 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.11
Nodes (50): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+42 more)

### Community 1 - "createAssetStore"
Cohesion: 0.05
Nodes (49): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive() (+41 more)

### Community 2 - "aiMixDoctorCore.ts"
Cohesion: 0.12
Nodes (25): analyzeMixLocally(), buildMixDoctorRequest(), clamp(), clampString(), finiteOrUndefined(), isLowEndTrack(), MIX_DOCTOR_MAX_FINDINGS, MIX_DOCTOR_MAX_STRENGTHS (+17 more)

### Community 3 - "fx.ts"
Cohesion: 0.06
Nodes (57): FxPreset, AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, clamp(), clampOrDefault(), COMP_ATTACK_MS (+49 more)

### Community 4 - "package.json"
Cohesion: 0.05
Nodes (47): config, @capacitor/core@^9.2.1, @happysoftware/nam-web@^0.2.0, devDependencies, @capacitor/cli@^9.2.1, @capacitor/ios@^9.2.1, @cloudflare/workers-types@^5.20261217.1, oxlint@^1.97.0 (+39 more)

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
Cohesion: 0.09
Nodes (33): formatNamStatus(), FxAmpCabSection(), handleIrFileChange(), handleNamFileChange(), FxAmpCabSectionProps, PendingFxAssetDelete, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS (+25 more)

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

### Community 20 - "nativeAudioInput.ts"
Cohesion: 0.10
Nodes (28): callNative(), CapacitorGlobalLike, clampUnit(), decodeBase64ToBytes(), getCapacitorGlobal(), getNativeAudioBackend(), getNativeAudioInputPlugin(), getNativeInputLevels() (+20 more)

### Community 21 - "audio.test.ts"
Cohesion: 0.11
Nodes (18): FxChainHandle, createConfiguredAnalyser(), createStereoMeterTap(), disconnectMeterTap(), METER_CLIP_THRESHOLD, MeterAnalyserLike, MeterAudioContextLike, MeterNodeLike (+10 more)

### Community 22 - "songGit.ts"
Cohesion: 0.05
Nodes (48): closeSongPr(), createSongCommit(), createSongPrReview(), deleteSongBranch(), CHANGE_TAG_LABEL, formatShortTime(), GitSubTab, GitWorkflowTab() (+40 more)

### Community 23 - "projectReducer.ts"
Cohesion: 0.09
Nodes (41): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Key Decisions & Staging for Next Steps, 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, deleteAutomationPointInLane(), sanitizeBandId(), NudgeAudioClipTimingResult, cloneAutomation(), cloneAutomationLane() (+33 more)

### Community 24 - "audio_input_channels.test.ts"
Cohesion: 0.07
Nodes (21): DEFAULT_INPUT_GAIN_DB, DEFAULT_PREFERRED_BUFFER_SIZE, MAX_INPUT_GAIN_DB, MIN_INPUT_GAIN_DB, createChannelSplitter(), createGain(), createMemoryStorage(), createMinimalProject() (+13 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.05
Nodes (62): BASS_STYLES, buildBassNotesFromStyle(), buildDrumGridForGenre(), buildDrumGridFromStyle(), buildLeadNotesFromStyle(), buildScalePool(), CHORD_QUALITY_INTERVALS, ChordDegree (+54 more)

### Community 26 - "cloudClient.ts"
Cohesion: 0.09
Nodes (40): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage (+32 more)

### Community 27 - "lib.rs"
Cohesion: 0.13
Nodes (26): AbortRecordingResponse, AudioEngineHandle, EngineCommand, AbortRecording, ListInputs, StartMonitor, StartRecording, StopMonitor (+18 more)

### Community 28 - ".application"
Cohesion: 0.11
Nodes (3): AppDelegate, SceneDelegate, UIKit

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.05
Nodes (62): CloudStorageShardUsage, ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState (+54 more)

### Community 30 - "audioFileImport.ts"
Cohesion: 0.07
Nodes (40): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, BuildImportedAudioClipParams, decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob(), isPcm16RiffWaveBytes() (+32 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.11
Nodes (25): CLIP_FADE_PRESET_SECS, ExportShareModal, isEditableElement(), LatencyCalibrationModal, StudioPage(), StudioWorkspace(), handleSaveAudioTimingAsDeviceCalibration(), clampDockHeightPx() (+17 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "LatencyCalibrationModal.tsx"
Cohesion: 0.09
Nodes (32): AudioInputProcessingFlags, inputGainDbToLinear(), isNativeAudioAvailable(), NativeDriverType, clampManualLatencyOffsetMs(), AudioDeviceOption, CalibrationTestMode, estimateNativeRawMixedPeak() (+24 more)

### Community 35 - "NativeAudioInputPlugin"
Cohesion: 0.13
Nodes (3): NativeAudioInputPlugin, .isAnyMonitorActiveLocked, .shouldOutputMonitorLocked

### Community 36 - "createAutoPitchClient"
Cohesion: 0.12
Nodes (11): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), buildAutoPitchCacheKey(), createAutoPitchQueueController() (+3 more)

### Community 37 - "createMidiRecordingSession"
Cohesion: 0.13
Nodes (16): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+8 more)

### Community 38 - "domain/collab.ts"
Cohesion: 0.09
Nodes (28): createProjectComment(), deleteProjectComment(), fetchProjectCollab(), removeProjectCollaborator(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator() (+20 more)

### Community 39 - "studio.ts"
Cohesion: 0.09
Nodes (46): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, buildImportedAudioClipMeta(), formatMicErrorNotice(), configureIosAudioSession(), DockTabDefinition (+38 more)

### Community 40 - "audio_engine.rs"
Cohesion: 0.07
Nodes (18): apply_input_gain_and_soft_clip(), atomic_max_unit_f32(), DEFAULT_PREFERRED_BUFFER_SIZE, enumerate_all_inputs(), f32_to_pcm_i16(), looks_like_usb_interface(), make_wav_header(), MAX_METER_CHANNELS (+10 more)

### Community 41 - "AiToolsPanel.tsx"
Cohesion: 0.09
Nodes (29): requestAiMixDoctor(), SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleAnalyzeMastering(), handleRunMixDoctor(), CATEGORY_LABELS (+21 more)

### Community 42 - "createWebAudioEngine"
Cohesion: 0.11
Nodes (51): decodeAndCacheCustomIr(), ensureFxDynamicsWorklet(), getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), createMonoInputMixer(), createZeroLatencySoftClipCurve(), scheduleMetronomeClick(), createWebAudioEngine() (+43 more)

### Community 43 - "midi.ts"
Cohesion: 0.13
Nodes (14): ActiveRecordedNote, clampMidiPitch(), compareMidiNotes(), COUNT_IN_PREROLL_MS, createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote(), MAX_MIDI_NOTES_PER_CLIP (+6 more)

### Community 44 - "audio_input_channels.test.ts"
Cohesion: 0.18
Nodes (16): acquireAudioInputStream(), acquireDefault(), AcquiredAudioInputStream, applyZeroLatencySoftClip(), buildAudioCaptureConstraints(), ChannelModeGains, clampMixerChannels(), computeMonoMixedPeak() (+8 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.14
Nodes (14): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Goals (+6 more)

### Community 46 - "AudioEnginePort"
Cohesion: 0.05
Nodes (31): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. Web MIDI・ピアノロール・MIDI 録音とライブ FX ルーティング, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Alternatives Weighed, Analysis, Goals vs. Non-Goals (+23 more)

### Community 47 - "audioCalibrationStore.ts"
Cohesion: 0.11
Nodes (32): AudioCalibrationPatch, AUTO_GAIN_TARGET_DBFS, computeRecommendedInputGainDb(), createDefaultCalibration(), DEFAULT_INPUT_CHANNEL_MODE, DEFAULT_LOW_LATENCY_MONITOR_MODE, DEFAULT_METRONOME_VOLUME, DEFAULT_OUTPUT_DEVICE_ID (+24 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "BottomDock"
Cohesion: 0.12
Nodes (8): AiToolsPanel, BottomDock(), BottomDockProps, DOCK_TABS, DockPanelFallback(), FxAutoPitchPanel, DOCK_HEIGHT_MAX, DOCK_HEIGHT_MIN

### Community 50 - "CapacitorView"
Cohesion: 0.17
Nodes (6): Capacitor, CapacitorApp, .body, CapacitorView, StudioForkBridgeViewController, SwiftUI

### Community 51 - "webAudioEngine.ts"
Cohesion: 0.08
Nodes (32): BuildTrackFxChainOptions, disposeFxChain(), createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, NamNodeHandle (+24 more)

### Community 52 - "ProjectsProvider.tsx"
Cohesion: 0.14
Nodes (21): RenderProjectMixdownOptions, MagneticDragOptions, MagneticTrimOptions, createBlankProject(), createEmptyTrack(), canRedoProject(), canUndoProject(), ProjectsContext (+13 more)

### Community 54 - "bands.ts"
Cohesion: 0.17
Nodes (21): BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInvitePreview, BandMember, BandRole, BandValidationResult, isValidBandInviteToken(), validateBandDescription() (+13 more)

### Community 55 - "automation.ts"
Cohesion: 0.12
Nodes (28): AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), valueToY(), handleRunSongstarter(), handleRunSplitter() (+20 more)

### Community 56 - "jsonResponse"
Cohesion: 0.18
Nodes (32): isValidInviteToken(), sanitizeCommentTick(), verifyCsrf(), handleCreateBandInvite(), handleDeleteBand(), handleRemoveBandMember(), CollabAuthedUser, getProjectAccess() (+24 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.15
Nodes (30): TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), cleanupClipTrimSession(), clearSnapFeedback(), finishClipDrag(), finishClipTrim() (+22 more)

### Community 58 - "ProjectsPage.tsx"
Cohesion: 0.14
Nodes (9): formatUpdatedAt(), ProjectsPage(), closeOpenChoiceModal(), handleForkAndOpen(), handleOpenAsIs(), resolveProjectBandName(), SlimSeekBar(), StorageManagerModal (+1 more)

### Community 59 - "sanitizeTrackFxSummary"
Cohesion: 0.45
Nodes (15): mergeTrackFxPatch(), sanitizeTrackFxSummary(), clampOrDefault(), isFxSyncDivision(), isRecord(), round1(), round2(), sanitizeTrackAutoWahParams() (+7 more)

### Community 60 - "stemSplitterWorker.ts"
Cohesion: 0.08
Nodes (31): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress (+23 more)

### Community 61 - "reset-user-password.mjs"
Cohesion: 0.33
Nodes (5): args, bytesToHex(), hashPassword(), textEncoder, username

### Community 63 - "autoPitchDsp.ts"
Cohesion: 0.05
Nodes (41): Verification Plan, AutoPitchClient, AutoPitchClientOptions, CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming (+33 more)

### Community 64 - "m7_home_folders.test.ts"
Cohesion: 0.18
Nodes (13): BandFolderGroup, collectBandFolders(), getCanonicalSeedFingerprints(), GroupedBandProjects, groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH, MAX_PROJECT_TITLE_LENGTH (+5 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.11
Nodes (27): CloudStorageUsage, fetchCloudStorageUsage(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), formatUpdatedAt(), ProjectRowEntry (+19 more)

### Community 66 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 67 - "useAuthSync"
Cohesion: 0.14
Nodes (19): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), applyPwaUpdate(), BeforeInstallPromptEvent, createInitialSnapshot(), detectIosSafari() (+11 more)

### Community 68 - "RightDrawer.tsx"
Cohesion: 0.10
Nodes (11): DRAWER_TABS, DrawerTabDefinition, GitWorkflowTab, RightDrawer(), RightDrawerProps, DEFAULT_MOBILE_SHEET_HEIGHT_DVH, DRAWER_WIDTH_MAX, DRAWER_WIDTH_MIN (+3 more)

### Community 69 - "m2.test.ts"
Cohesion: 0.08
Nodes (29): formatAutoPitchStatus(), FxAutoPitchSection(), FxAutoPitchSectionProps, ACCENT_CLASS, FxCardAccent, FxModuleCard(), FxModuleCardProps, ParamControl() (+21 more)

### Community 70 - "App.tsx"
Cohesion: 0.11
Nodes (18): dependencies, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, react-dom, react-router-dom, App() (+10 more)

### Community 72 - "NewTrackModal.tsx"
Cohesion: 0.11
Nodes (16): AUDIO_FILE_INPUT_ACCEPT, requestSongstarter(), SongstarterResult, ModalFrame(), ModalFrameProps, NewTrackModal(), NewTrackModalContent(), handleAiSubmit() (+8 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.13
Nodes (38): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+30 more)

### Community 74 - "HomePage.tsx"
Cohesion: 0.12
Nodes (19): createBand(), deleteBand(), removeBandMember(), updateBand(), buildBandInviteUrl(), MAX_BAND_DESCRIPTION_LENGTH, MAX_BAND_NAME_LENGTH, BandListItem (+11 more)

### Community 75 - "AuthSyncProvider.tsx"
Cohesion: 0.14
Nodes (28): CloudUser, deleteCloudProject(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount(), putCloudProject() (+20 more)

### Community 76 - "exportCodec.ts"
Cohesion: 0.14
Nodes (20): @breezystack/lamejs@^1.2.7, @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav() (+12 more)

### Community 78 - "_strftime"
Cohesion: 0.14
Nodes (19): addDays(), arraySum(), ___assert_fail(), ccall(), convertReturnValue(), onDone(), cwrap(), getCFunc() (+11 more)

### Community 79 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), assert(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), emscripten_realloc_buffer() (+9 more)

### Community 80 - "ExceptionInfo"
Cohesion: 0.17
Nodes (4): ___cxa_begin_catch(), ___cxa_find_matching_catch(), ___cxa_throw(), ExceptionInfo()

### Community 83 - "synthPrimitives.ts"
Cohesion: 0.12
Nodes (17): ActiveVoiceEntry, ClipFadeEnvelopeOptions, createPolyVoicePool(), evictOldestIfNeeded(), getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleDrumRow() (+9 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "NativeAudioInputPlugin.swift"
Cohesion: 0.22
Nodes (5): AVFoundation, Foundation, applyInputGainAndSoftClip(), inputGainDbToLinear(), os.lock

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "projectStore.ts"
Cohesion: 0.10
Nodes (28): Non-Functional Requirements, handleCreatePattern(), BuiltinDrumHit, cloneMidiNotes(), createDefaultStepPattern(), createSeedProjects(), DEFAULT_SEED_MIDI_NOTES, makeSteps() (+20 more)

### Community 88 - "fxExtended.ts"
Cohesion: 0.08
Nodes (47): ALL_OFF_PATCH, FX_PRESETS, PHASER_STAGE_OPTIONS, REVERB_MODE_OPTIONS, SYNC_DIVISION_OPTIONS, TREMOLO_WAVEFORM_OPTIONS, ResolvedTrackAmpParams, AMP_MODEL_PROFILES (+39 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "ExportShareModal.tsx"
Cohesion: 0.11
Nodes (18): Mp3BitrateKbps, WavBitDepth, MixdownPhase, ExportFormat, ExportScope, ExportShareModal(), ExportShareModalContent(), handleSubmit() (+10 more)

### Community 91 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 94 - "assertAlive"
Cohesion: 0.33
Nodes (6): assertAlive(), dispose(), expectedSampleRate(), freeScratch(), prewarm(), reset()

### Community 95 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 96 - "steps"
Cohesion: 0.10
Nodes (19): runs-on, steps, timeout-minutes, GITHUB_TOKEN, jobs, build-windows-asio, name, on (+11 more)

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 99 - "with"
Cohesion: 0.07
Nodes (26): runs-on, steps, timeout-minutes, GITHUB_TOKEN, runner, jobs, build-ios, name (+18 more)

### Community 100 - "useHomePreviewPlayer.ts"
Cohesion: 0.14
Nodes (19): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, PrAbPreviewController (+11 more)

### Community 101 - "EngineWorker"
Cohesion: 0.29
Nodes (3): EngineWorker, input_gain_db_to_linear(), run()

### Community 102 - "bandFolderStore.ts"
Cohesion: 0.34
Nodes (15): sanitizeFolderName(), useBandFolders(), addBandFolder(), BAND_FOLDERS_STORE_KEY, emitChange(), getBandFoldersSnapshot(), listeners, loadBandFolders() (+7 more)

### Community 103 - "Analysis"
Cohesion: 0.17
Nodes (10): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Ideal Final Result (IFR), Overview (+2 more)

### Community 104 - "MicRecorderPort"
Cohesion: 0.20
Nodes (3): The Problem, MicRecorderInstance, MicRecorderPort

### Community 105 - "Tick"
Cohesion: 0.13
Nodes (13): AudioScheduledEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment, DragState (+5 more)

### Community 106 - "TimelineGrid.tsx"
Cohesion: 0.17
Nodes (16): AutomationOverlayProps, ClipDragSession, ClipTrimSession, ClipVisual, TimelineGridProps, TrackHeaderRow, TrackHeaderRowProps, TrackKindIcon() (+8 more)

### Community 107 - "micRecorder.ts"
Cohesion: 0.07
Nodes (41): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), finalizeRecordedPcm(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers() (+33 more)

### Community 108 - "useAuthSync"
Cohesion: 0.16
Nodes (16): AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES (+8 more)

### Community 109 - "TransportBar"
Cohesion: 0.15
Nodes (3): TransportBar(), commitBpm(), transportSyncLabel()

### Community 110 - "timebase.ts"
Cohesion: 0.14
Nodes (39): Verification Plan, collectScheduledEvents(), computeLatencyCompensation(), clampClipFadeSec(), cloneClipForPaste(), cloneStepPattern(), computeAudioClipTimingDeltaMs(), computeClipTrimBounds() (+31 more)

### Community 111 - "git.ts"
Cohesion: 0.13
Nodes (39): handleCreatePr(), computeSongDiff(), isValidPrVerdict(), mergeSongProjects(), parseSongProjectSnapshot(), toDiffTrackEntry(), validateBranchName(), validateCommitMessage() (+31 more)

### Community 112 - "WaveformCanvas.tsx"
Cohesion: 0.27
Nodes (11): clamp01(), computeChannelPeak(), computePcmColumnMetrics(), computeVisibleWaveformSlice(), PcmColumnMetrics, VisibleWaveformSlice, VisibleWaveformSliceParams, audioBufferPeakCache (+3 more)

### Community 113 - "react"
Cohesion: 0.20
Nodes (13): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, react, TrackDetailSheet(), AutomationMobileEditor(), formatValue(), MixerPanel() (+5 more)

### Community 114 - "createStemSplitterClient"
Cohesion: 0.39
Nodes (5): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), StemSplitCancelledError

### Community 115 - "midiExport.ts"
Cohesion: 0.21
Nodes (17): appendEncodedEvents(), buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), collectTargetTrackEvents(), encoder, encodeVlq(), exportProjectToMidi() (+9 more)

### Community 116 - "RealtimeSharedState"
Cohesion: 0.30
Nodes (6): build_input_stream_with_fallback(), build_output_stream_with_fallback(), build_typed_input_stream(), build_typed_output_stream(), RealtimeSharedState, select_buffer_size()

### Community 117 - "createBuiltinSynthCache"
Cohesion: 0.36
Nodes (6): createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache()

### Community 118 - "InputChannelMode"
Cohesion: 0.13
Nodes (6): MonoInputMixerHandle, NativeAudioInputPluginBridge, StartNativeMonitorOptions, StartNativeRecordingOptions, AudioCalibrationData, InputChannelMode

### Community 119 - "lucide-react"
Cohesion: 0.18
Nodes (6): lucide-react, buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS

### Community 121 - "projects.ts"
Cohesion: 0.27
Nodes (10): detectVersionConflict(), extractReferencedRecAssetIdsFromPayloadJson(), PROJECT_ID_PATTERN, AuthedUser, handleDeleteProject(), handlePutProject(), parseProjectPayload(), ProjectRow (+2 more)

### Community 122 - "MonoRingBuffer"
Cohesion: 0.18
Nodes (8): MonoRingBuffer, NativeChannelMode, autoMono, ch1, ch2, ch3, ch34, ch4

### Community 123 - "ChannelMode"
Cohesion: 0.15
Nodes (9): ChannelMode, AutoMono, Ch1, Ch2, Ch3, Ch34, Ch4, compute_estimated_round_trip_ms() (+1 more)

### Community 124 - "Critical User Journeys (CUJs)"
Cohesion: 0.40
Nodes (5): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる

### Community 125 - "tauri.conf.json"
Cohesion: 0.14
Nodes (13): app, windows, withGlobalTauri, build, frontendDist, bundle, active, icon (+5 more)

### Community 131 - "SpscRingBuffer"
Cohesion: 0.20
Nodes (4): ActiveStreamMeta, spsc_ring_buffer_pull_interleaved_centers_mono_and_zero_pads(), spsc_ring_buffer_push_pop_and_max_lag_drop(), SpscRingBuffer

### Community 132 - "useStudioSession"
Cohesion: 0.11
Nodes (24): ContextAdaptiveEditor(), PianoRollPanel, BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick() (+16 more)

### Community 136 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 137 - "BandReposSection.tsx"
Cohesion: 0.40
Nodes (4): listBandRepos(), BandReposSection(), BandReposSectionProps, BandRepoSummary

## Knowledge Gaps
- **33 isolated node(s):** `AutoMono`, `Ch1`, `Ch2`, `Ch3`, `Ch4` (+28 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 975 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **21 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createWebAudioEngine()` connect `createWebAudioEngine` to `fxGraphBuilder.ts`, `fx.ts`, `audio.test.ts`, `audio_input_channels.test.ts`, `createMockTransportClock`, `createAutoPitchClient`, `studio.ts`, `AudioEnginePort`, `webAudioEngine.ts`, `synthPrimitives.ts`, `timebase.ts`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `AutoMono`, `Ch1`, `Ch2` to the rest of the system?**
  _33 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1090146750524109 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `fxGraphBuilder.ts`, `package.json`, `FxAmpCabSection.tsx`, `songGit.ts`, `cloudClient.ts`, `StudioPage.tsx`, `LatencyCalibrationModal.tsx`, `domain/collab.ts`, `studio.ts`, `AiToolsPanel.tsx`, `BottomDock`, `ProjectsProvider.tsx`, `automation.ts`, `ProjectsPage.tsx`, `m7_home_folders.test.ts`, `StorageManagerModal.tsx`, `useAuthSync`, `RightDrawer.tsx`, `m2.test.ts`, `App.tsx`, `NewTrackModal.tsx`, `HomePage.tsx`, `AuthSyncProvider.tsx`, `ExportShareModal.tsx`, `useHomePreviewPlayer.ts`, `bandFolderStore.ts`, `TimelineGrid.tsx`, `useAuthSync`, `WaveformCanvas.tsx`, `lucide-react`, `useStudioSession`, `BandReposSection.tsx`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `sanitizeProject()` (e.g. with `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）` and `Verification Plan`) actually correct?**
  _`sanitizeProject()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `createAssetStore` be split into smaller, more focused modules?**
  _Cohesion score 0.05384615384615385 - nodes in this community are weakly interconnected._