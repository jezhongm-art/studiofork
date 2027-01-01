# Graph Report - studiofork-pwa  (2027-01-01)

## Corpus Check
- 226 files · ~286,593 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 4, .plist 2, .pbxproj 1)

## Summary
- 2994 nodes · 8372 edges · 129 communities (112 shown, 17 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 286 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a51c160f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- createAssetStore
- aiMixDoctorCore.ts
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
- nativeAudioInput.ts
- audio.test.ts
- songGit.ts
- webAudioEngine.ts
- audio_input_channels.test.ts
- aiSongstarterCore.ts
- micRecorder.ts
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- .application
- audioObjectStorage.ts
- audioFileImport.ts
- StudioPage.tsx
- createMockTransportClock
- LatencyCalibrationModal.tsx
- StudioForkRecorderProcessor
- NativeAudioInputPlugin
- createAutoPitchQueueController
- createMidiRecordingSession
- worker/collab.ts
- studio.ts
- audioCalibrationStore.ts
- AiToolsPanel.tsx
- runSchedulerTick
- Tick
- audio_input_channels.test.ts
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- CollabForkTab.tsx
- compilerOptions
- BottomDock.tsx
- CapacitorView
- webAudioEngine.ts
- stemSplitterDsp.ts
- index.ts
- automation.ts
- projects.ts
- TimelineGrid
- ProjectsPage.tsx
- lucide-react
- stemSplitterWorker.ts
- reset-user-password.mjs
- TransportPort
- m2.test.ts
- projectReducer.ts
- StorageManagerModal.tsx
- Alternatives Considered
- useAuthSync
- RightDrawer
- FxAutoPitchSection.tsx
- App.tsx
- createMemoryStorage
- NewTrackModal.tsx
- routes/auth.ts
- HomePage.tsx
- AuthSyncProvider.tsx
- ExportShareModal.tsx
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
- createMidiRecordingSession
- Alternatives Considered
- callRuntimeCallbacks
- AutoPitchLruCache
- assertAlive
- getEnvStrings
- InputChannelMode
- constructor
- dbToLinear
- with
- useAudioInputMonitor.ts
- security.ts
- bandFolderStore.ts
- Analysis
- MicRecorderPort
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- micRecorder.ts
- TimelineGrid.tsx
- react
- clampBpm
- git.ts
- WaveformCanvas.tsx
- vite
- createStemSplitterClient
- @capacitor/cli
- makeMemoryStorage
- createBuiltinSynthCache
- aiMastering.ts
- scripts
- createMemoryStorage
- react-router-dom
- MonoRingBuffer
- Analysis
- createPolyVoicePool
- Package.swift
- README.md
- createId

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
- `1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/audio/webAudioEngine.ts
- `2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_daw_dsp_midi.md → src/audio/webAudioEngine.ts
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

## Communities (129 total, 17 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.12
Nodes (49): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+41 more)

### Community 1 - "createAssetStore"
Cohesion: 0.05
Nodes (48): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive() (+40 more)

### Community 2 - "aiMixDoctorCore.ts"
Cohesion: 0.12
Nodes (25): analyzeMixLocally(), buildMixDoctorRequest(), clamp(), clampString(), finiteOrUndefined(), isLowEndTrack(), MIX_DOCTOR_MAX_FINDINGS, MIX_DOCTOR_MAX_STRENGTHS (+17 more)

### Community 3 - "fx.ts"
Cohesion: 0.07
Nodes (65): AMP_CAB_Q, AMP_CURVE_SAMPLES, AMP_DC_BLOCK_HZ, AMP_HPF_HZ, AMP_HPF_Q, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES (+57 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.13
Nodes (21): devDependencies, @capacitor/ios@^9.2.1, @cloudflare/workers-types@^5.20261217.1, oxlint@^1.97.0, @types/node@^26.6.12, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@~7.0.2 (+13 more)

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
Nodes (35): formatNamStatus(), FxAmpCabSection(), handleIrFileChange(), handleNamFileChange(), FxAmpCabSectionProps, PendingFxAssetDelete, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS (+27 more)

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
Cohesion: 0.12
Nodes (19): CapacitorGlobalLike, clampUnit(), decodeBase64ToBytes(), getCapacitorGlobal(), getNativeAudioInputPlugin(), getNativeInputLevels(), listNativeAudioInputs(), NativeAudioInputDevice (+11 more)

### Community 21 - "audio.test.ts"
Cohesion: 0.15
Nodes (11): createConfiguredAnalyser(), createStereoMeterTap(), METER_CLIP_THRESHOLD, MeterAnalyserLike, MeterAudioContextLike, MeterNodeLike, readAnalyserPeak(), readMonoMeterLevel() (+3 more)

### Community 22 - "songGit.ts"
Cohesion: 0.04
Nodes (71): apiJson(), closeSongPr(), CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage, CloudStorageGcResult, createSongBranch() (+63 more)

### Community 23 - "webAudioEngine.ts"
Cohesion: 0.16
Nodes (30): getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), disconnectMeterTap(), createZeroLatencySoftClipCurve(), createWebAudioEngine(), applyAutomationOps(), applyTrackBusParams(), createFxBranch() (+22 more)

### Community 24 - "audio_input_channels.test.ts"
Cohesion: 0.07
Nodes (20): DEFAULT_INPUT_GAIN_DB, MAX_INPUT_GAIN_DB, MIN_INPUT_GAIN_DB, createChannelSplitter(), createGain(), createMemoryStorage(), createMinimalProject(), createMockFxParam() (+12 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.05
Nodes (65): BASS_STYLES, buildBassNotesFromStyle(), buildDrumGridForGenre(), buildDrumGridFromStyle(), buildLeadNotesFromStyle(), buildScalePool(), CHORD_QUALITY_INTERVALS, ChordDegree (+57 more)

### Community 26 - "micRecorder.ts"
Cohesion: 0.15
Nodes (17): classifyMicError(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), stopNativeLevelPolling(), CreateMicRecorderOptions (+9 more)

### Community 27 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.11
Nodes (23): Detailed Implementation Plan, Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, Target Files to Create/Modify, TrackBus, FxDynamicsEqSectionProps, FxModulationSectionProps, FxSpaceSectionProps, FxPreset (+15 more)

### Community 28 - ".application"
Cohesion: 0.11
Nodes (3): AppDelegate, SceneDelegate, UIKit

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.05
Nodes (59): CloudStorageShardUsage, normalizeAllowedAudioMimeType(), CLOUD_GC_GRACE_MS, computeUserStorageLimitBytes(), D1_SHARD_BACKENDS, D1_SHARD_SET, D1ShardBackend, isD1ShardBackend() (+51 more)

### Community 30 - "audioFileImport.ts"
Cohesion: 0.10
Nodes (28): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, buildImportedAudioClipMeta(), decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob(), isPcm16RiffWaveBytes() (+20 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.08
Nodes (36): fetchProjectCollab(), DRAWER_TABS, DrawerTabDefinition, RightDrawerProps, shouldPollCollabProject(), CLIP_FADE_PRESET_SECS, ExportShareModal, isEditableElement() (+28 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "LatencyCalibrationModal.tsx"
Cohesion: 0.11
Nodes (29): applyZeroLatencySoftClip(), isIosNativeAudioAvailable(), clampManualLatencyOffsetMs(), AudioDeviceOption, CalibrationTestMode, estimateNativeRawMixedPeak(), formatMeasuredDb(), formatSignedGainDb() (+21 more)

### Community 35 - "NativeAudioInputPlugin"
Cohesion: 0.13
Nodes (3): NativeAudioInputPlugin, .isAnyMonitorActiveLocked, .shouldOutputMonitorLocked

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.08
Nodes (12): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), createAutoPitchLruCache(), evict() (+4 more)

### Community 37 - "createMidiRecordingSession"
Cohesion: 0.13
Nodes (16): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+8 more)

### Community 38 - "worker/collab.ts"
Cohesion: 0.17
Nodes (20): clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, INVITE_TTL_MS, isValidInviteToken(), MAX_COMMENT_BODY_CHARS, ProjectCollaborator (+12 more)

### Community 39 - "studio.ts"
Cohesion: 0.07
Nodes (56): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, AutomationOverlayProps, TrackHeaderRow, TrackHeaderRowProps, TrackKindIcon(), TrackInaudibleReason (+48 more)

### Community 40 - "audioCalibrationStore.ts"
Cohesion: 0.13
Nodes (27): AudioCalibrationPatch, AUTO_GAIN_TARGET_DBFS, createDefaultCalibration(), DEFAULT_METRONOME_VOLUME, DEFAULT_OUTPUT_DEVICE_ID, InputPeakSample, loadAudioCalibration(), loadManualLatencyOffsetMs() (+19 more)

### Community 41 - "AiToolsPanel.tsx"
Cohesion: 0.09
Nodes (22): StemSplitCancelledError, requestAiMixDoctor(), SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleRunMixDoctor(), handleRunSongstarter() (+14 more)

### Community 42 - "runSchedulerTick"
Cohesion: 0.27
Nodes (19): cancelActiveSources(), clearStallProbe(), computeAudioLiveTick(), emitFrame(), emitSnapshot(), engageFallbackClock(), handleVisibilityChange(), isPlayingState() (+11 more)

### Community 43 - "Tick"
Cohesion: 0.09
Nodes (20): BuildImportedAudioClipParams, DragState, AutomationWindowSegment, ClipTrimBounds, MagneticDragOptions, MagneticDragResult, MagneticTrimOptions, ActiveRecordedNote (+12 more)

### Community 44 - "audio_input_channels.test.ts"
Cohesion: 0.21
Nodes (14): acquireAudioInputStream(), acquireDefault(), AcquiredAudioInputStream, ChannelModeGains, clampMixerChannels(), computeMonoMixedPeak(), createMonoInputMixer(), extractStreamMeta() (+6 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.10
Nodes (20): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する (+12 more)

### Community 47 - "CollabForkTab.tsx"
Cohesion: 0.15
Nodes (12): react-router-dom, createProjectComment(), createProjectInvite(), deleteProjectComment(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator() (+4 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "BottomDock.tsx"
Cohesion: 0.10
Nodes (17): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, AiToolsPanel, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS (+9 more)

### Community 50 - "CapacitorView"
Cohesion: 0.17
Nodes (6): Capacitor, CapacitorApp, .body, CapacitorView, StudioForkBridgeViewController, SwiftUI

### Community 51 - "webAudioEngine.ts"
Cohesion: 0.08
Nodes (39): BuildTrackFxChainOptions, decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), FxChainHandle, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary() (+31 more)

### Community 52 - "stemSplitterDsp.ts"
Cohesion: 0.18
Nodes (14): applyMaskAndSynthesize(), buildBandWeights(), ensureFftTables(), fftRadix2(), getHannWindow(), median11(), splitAudioStems(), analyzeFrameIntoSlot() (+6 more)

### Community 54 - "index.ts"
Cohesion: 0.15
Nodes (38): isValidBandInviteToken(), verifyCsrf(), BandAuthedUser, BandMemberRow, BandRow, buildBandSummary(), fetchBandSummary(), handleAcceptBandInvite() (+30 more)

### Community 55 - "automation.ts"
Cohesion: 0.18
Nodes (19): AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), valueToY(), handleAddAtPlayhead(), handleAdjustValue() (+11 more)

### Community 56 - "projects.ts"
Cohesion: 0.31
Nodes (9): detectVersionConflict(), extractReferencedRecAssetIdsFromPayloadJson(), PROJECT_ID_PATTERN, handleDeleteProject(), handlePutProject(), parseProjectPayload(), ProjectRow, deleteProjectAudioAssets() (+1 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.13
Nodes (32): TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), cleanupClipTrimSession(), clearSnapFeedback(), finishClipDrag(), finishClipTrim() (+24 more)

### Community 58 - "ProjectsPage.tsx"
Cohesion: 0.09
Nodes (28): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, PrAbPreviewController (+20 more)

### Community 59 - "lucide-react"
Cohesion: 0.14
Nodes (7): lucide-react, ModalFrameProps, buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS

### Community 60 - "stemSplitterWorker.ts"
Cohesion: 0.13
Nodes (17): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress (+9 more)

### Community 61 - "reset-user-password.mjs"
Cohesion: 0.33
Nodes (5): args, bytesToHex(), hashPassword(), textEncoder, username

### Community 63 - "m2.test.ts"
Cohesion: 0.04
Nodes (47): Verification Plan, AutoPitchClient, AutoPitchClientOptions, CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming (+39 more)

### Community 64 - "projectReducer.ts"
Cohesion: 0.13
Nodes (25): computePeaksFromSamples(), MAX_PEAK_BINS, deleteAutomationPointInLane(), sanitizeProjectTitle(), formatDuplicateTrackName(), countProjectMidiNotes(), deleteMidiNoteInClip(), upsertMidiNoteInClip() (+17 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.11
Nodes (28): CloudStorageUsage, fetchCloudStorageUsage(), runCloudStorageGc(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), formatUpdatedAt() (+20 more)

### Community 66 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 67 - "useAuthSync"
Cohesion: 0.08
Nodes (32): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), AuthModal(), AuthModalContent(), handleSubmit(), AuthMode (+24 more)

### Community 69 - "FxAutoPitchSection.tsx"
Cohesion: 0.16
Nodes (15): formatAutoPitchStatus(), FxAutoPitchSection(), ACCENT_CLASS, FxCardAccent, FxModuleCard(), FxModuleCardProps, ParamControl(), ParamControlProps (+7 more)

### Community 70 - "App.tsx"
Cohesion: 0.09
Nodes (23): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+15 more)

### Community 72 - "NewTrackModal.tsx"
Cohesion: 0.17
Nodes (11): AUDIO_FILE_INPUT_ACCEPT, requestSongstarter(), SongstarterResult, NewTrackModal(), NewTrackModalContent(), handleAiSubmit(), runSongstarter(), NewTrackModalProps (+3 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.12
Nodes (37): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+29 more)

### Community 74 - "HomePage.tsx"
Cohesion: 0.09
Nodes (29): createBand(), createBandInvite(), deleteBand(), removeBandMember(), updateBand(), BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated (+21 more)

### Community 75 - "AuthSyncProvider.tsx"
Cohesion: 0.11
Nodes (37): CloudApiError, CloudUser, deleteCloudProject(), downloadRecordingAsset(), fetchAssetMeta(), fetchMe(), fetchPublicFeed(), listBands() (+29 more)

### Community 76 - "ExportShareModal.tsx"
Cohesion: 0.06
Nodes (55): @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav(), encodeStereoWav16() (+47 more)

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

### Community 83 - "synthPrimitives.ts"
Cohesion: 0.17
Nodes (15): ActiveVoiceEntry, ClipFadeEnvelopeOptions, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleHatCymbal(), scheduleKick(), scheduleMetronomeClick() (+7 more)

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
Cohesion: 0.07
Nodes (60): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Key Decisions & Staging for Next Steps, sanitizeBandId(), BandFolderGroup, collectBandFolders(), getCanonicalSeedFingerprints(), GroupedBandProjects, groupProjectsByBandFolder() (+52 more)

### Community 88 - "fxExtended.ts"
Cohesion: 0.08
Nodes (47): ALL_OFF_PATCH, FX_PRESETS, PHASER_STAGE_OPTIONS, REVERB_MODE_OPTIONS, SYNC_DIVISION_OPTIONS, TREMOLO_WAVEFORM_OPTIONS, ResolvedTrackAmpParams, AMP_MODEL_PROFILES (+39 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "createMidiRecordingSession"
Cohesion: 0.26
Nodes (4): compareMidiNotes(), createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote()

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

### Community 96 - "InputChannelMode"
Cohesion: 0.13
Nodes (6): MonoInputMixerHandle, NativeAudioInputPluginBridge, StartNativeMonitorOptions, StartNativeRecordingOptions, AudioCalibrationData, InputChannelMode

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 99 - "with"
Cohesion: 0.07
Nodes (26): runs-on, steps, timeout-minutes, GITHUB_TOKEN, runner, jobs, build-ios, name (+18 more)

### Community 100 - "useAudioInputMonitor.ts"
Cohesion: 0.43
Nodes (6): formatMicErrorNotice(), MicRecorderError, configureIosAudioSession(), stopNativeMonitor(), stopStreamTracks(), useAudioInputMonitor()

### Community 101 - "security.ts"
Cohesion: 0.32
Nodes (6): ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), RateLimitWindowDecision, RateLimitWindowState

### Community 102 - "bandFolderStore.ts"
Cohesion: 0.37
Nodes (13): useBandFolders(), addBandFolder(), BAND_FOLDERS_STORE_KEY, emitChange(), getBandFoldersSnapshot(), listeners, loadBandFolders(), normalizeFolderList() (+5 more)

### Community 103 - "Analysis"
Cohesion: 0.29
Nodes (7): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Analysis, Ideal Final Result (IFR), decodeAudioData()

### Community 104 - "MicRecorderPort"
Cohesion: 0.20
Nodes (3): The Problem, MicRecorderInstance, MicRecorderPort

### Community 105 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.17
Nodes (8): Alternatives Weighed, Overview, StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画, Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音

### Community 106 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.12
Nodes (17): 1. 全体アーキテクチャと M1 からの拡張境界, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 4. 480 PPQ Volume / Pan オートメーション設計, 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる (+9 more)

### Community 107 - "micRecorder.ts"
Cohesion: 0.06
Nodes (43): Verification Plan, createMicRecorder(), finalizeRecordedPcm(), encodeStemToWav(), computeLatencyCompensation(), computePeaksFromInt16Chunks(), createWavHeader(), DEFAULT_SILENCE_MIN_KEEP_SEC (+35 more)

### Community 108 - "TimelineGrid.tsx"
Cohesion: 0.43
Nodes (6): ClipDragSession, ClipTrimSession, ClipVisual, TimelineGridProps, WaveformCanvas, SiblingClipRange

### Community 109 - "react"
Cohesion: 0.11
Nodes (17): Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, react, AutomationMobileEditor(), formatValue(), MixerPanel(), TransportBar(), commitBpm(), transportSyncLabel() (+9 more)

### Community 110 - "clampBpm"
Cohesion: 0.16
Nodes (35): Goals vs. Non-Goals, collectScheduledEvents(), DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment (+27 more)

### Community 111 - "git.ts"
Cohesion: 0.13
Nodes (40): handleCreatePr(), computeSongDiff(), isValidPrVerdict(), mergeSongProjects(), parseSongProjectSnapshot(), toDiffTrackEntry(), validateBranchName(), validateCommitMessage() (+32 more)

### Community 112 - "WaveformCanvas.tsx"
Cohesion: 0.27
Nodes (11): clamp01(), computeChannelPeak(), computePcmColumnMetrics(), computeVisibleWaveformSlice(), PcmColumnMetrics, VisibleWaveformSlice, VisibleWaveformSliceParams, audioBufferPeakCache (+3 more)

### Community 113 - "vite"
Cohesion: 0.29
Nodes (6): vite@^8.4.3, vite-plugin-pwa@^2.0.0, @vitejs/plugin-react@^6.3.1, vite, vite-plugin-pwa, @vitejs/plugin-react

### Community 114 - "createStemSplitterClient"
Cohesion: 0.57
Nodes (4): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker()

### Community 115 - "@capacitor/cli"
Cohesion: 0.50
Nodes (3): config, @capacitor/cli@^9.2.1, @capacitor/cli

### Community 117 - "createBuiltinSynthCache"
Cohesion: 0.19
Nodes (12): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), renderRecipe() (+4 more)

### Community 118 - "aiMastering.ts"
Cohesion: 0.23
Nodes (15): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MASTERING_PRESET_LIST (+7 more)

### Community 119 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, db:migrate:local, db:migrate:remote, deploy, dev, dev:worker, ios:sync (+5 more)

### Community 121 - "react-router-dom"
Cohesion: 0.18
Nodes (11): dependencies, @breezystack/lamejs@^1.2.7, @capacitor/core@^9.2.1, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8 (+3 more)

### Community 122 - "MonoRingBuffer"
Cohesion: 0.18
Nodes (8): MonoRingBuffer, NativeChannelMode, autoMono, ch1, ch2, ch3, ch34, ch4

### Community 123 - "Analysis"
Cohesion: 0.29
Nodes (7): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, Analysis, Ideal Final Result (IFR), 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ）, ActiveAudioSource

### Community 132 - "createId"
Cohesion: 0.10
Nodes (26): BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip(), handleShiftPitch() (+18 more)

## Knowledge Gaps
- **26 isolated node(s):** `Foundation`, `AVFoundation`, `os.lock`, `autoMono`, `ch1` (+21 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 922 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `fxGraphBuilder.ts`, `Package Dependencies & Scripts`, `FxAmpCabSection.tsx`, `songGit.ts`, `StudioPage.tsx`, `LatencyCalibrationModal.tsx`, `studio.ts`, `AiToolsPanel.tsx`, `CollabForkTab.tsx`, `BottomDock.tsx`, `automation.ts`, `ProjectsPage.tsx`, `lucide-react`, `StorageManagerModal.tsx`, `useAuthSync`, `FxAutoPitchSection.tsx`, `App.tsx`, `NewTrackModal.tsx`, `HomePage.tsx`, `AuthSyncProvider.tsx`, `ExportShareModal.tsx`, `useAudioInputMonitor.ts`, `bandFolderStore.ts`, `TimelineGrid.tsx`, `WaveformCanvas.tsx`, `react-router-dom`, `createId`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Foundation`, `AVFoundation`, `os.lock` to the rest of the system?**
  _26 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12409288824383163 - nodes in this community are weakly interconnected._
- **Why does `createAssetStore()` connect `createAssetStore` to `ProjectsPage.tsx`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `sanitizeProject()` (e.g. with `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）` and `Verification Plan`) actually correct?**
  _`sanitizeProject()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `createAssetStore` be split into smaller, more focused modules?**
  _Cohesion score 0.053075396825396824 - nodes in this community are weakly interconnected._