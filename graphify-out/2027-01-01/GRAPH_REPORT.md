# Graph Report - studiofork-pwa  (2026-12-29)

## Corpus Check
- 226 files · ~283,937 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 4, .plist 2, .pbxproj 1)

## Summary
- 2967 nodes · 8292 edges · 130 communities (114 shown, 16 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 286 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `497523a3`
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
- ProjectsProvider.tsx
- studio.ts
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
- domain/collab.ts
- studio.ts
- useAudioInputMonitor.ts
- AiToolsPanel.tsx
- cloudClient.ts
- Tick
- audio_input_channels.test.ts
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- projectArchiveIO.ts
- compilerOptions
- BottomDock.tsx
- CapacitorView
- offlineMixdown.ts
- fork.ts
- index.ts
- automation.ts
- assets.ts
- TimelineGrid
- ProjectsPage
- fxExtended.ts
- stemSplitterWorker.ts
- reset-user-password.mjs
- TransportPort
- m2.test.ts
- projectReducer.ts
- StorageManagerModal.tsx
- Alternatives Considered
- useAuthSync
- RightDrawer
- FxAmpCabSection.tsx
- App.tsx
- webAudioEngine.ts
- Technical Plan (Architecture)
- routes/auth.ts
- HomePage.tsx
- AuthSyncProvider.tsx
- ExportShareModal.tsx
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- createMemoryStorage
- m8_storage_opt.test.ts
- synthPrimitives.ts
- abort
- NativeChannelMode
- fx-dynamics-processor.js
- projectStore.ts
- fxPresets.ts
- intArrayFromString
- m10_band_git.test.ts
- callRuntimeCallbacks
- AutoPitchLruCache
- assertAlive
- getEnvStrings
- InputChannelMode
- constructor
- dbToLinear
- with
- bands.ts
- midiExport.ts
- bandFolderStore.ts
- exportCodec.ts
- MicRecorderPort
- seedProjects.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- micRecorder.ts
- timebase.ts
- TransportBar
- clampBpm
- git.ts
- WaveformCanvas.tsx
- registerPwa.ts
- midi.ts
- AppShell.tsx
- Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）
- createBuiltinSynthCache
- aiMastering.ts
- scripts
- m3_export.test.ts
- react-router-dom
- MonoRingBuffer
- Analysis
- createPolyVoicePool
- ExternalAssetStoragePort
- Package.swift
- README.md
- PianoRollPanel.tsx

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 97 edges
2. `Project` - 63 edges
3. `jsonResponse()` - 61 edges
4. `handleApiRequest()` - 54 edges
5. `react` - 49 edges
6. `sanitizeProject()` - 49 edges
7. `Tick` - 46 edges
8. `projectReducer()` - 45 edges
9. `TimelineGrid()` - 44 edges
10. `buildTrackFxChain()` - 42 edges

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

## Communities (130 total, 16 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.10
Nodes (54): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+46 more)

### Community 1 - "createAssetStore"
Cohesion: 0.09
Nodes (27): DEFAULT_GC_GRACE_MS, REC_ASSET_PREFIX, selectOrphanRecAssets(), ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreError, AssetStoreErrorCode, CachedRecBufferEntry (+19 more)

### Community 2 - "aiMixDoctorCore.ts"
Cohesion: 0.11
Nodes (26): analyzeMixLocally(), buildMixDoctorRequest(), clamp(), clampString(), finiteOrUndefined(), isLowEndTrack(), MIX_DOCTOR_MAX_FINDINGS, MIX_DOCTOR_MAX_STRENGTHS (+18 more)

### Community 3 - "fx.ts"
Cohesion: 0.07
Nodes (44): AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, clamp(), clampOrDefault(), COMP_ATTACK_MS, COMP_ATTACK_SEC (+36 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.09
Nodes (30): config, devDependencies, @capacitor/cli@^9.2.1, @capacitor/ios@^9.2.1, @cloudflare/workers-types@^5.20261217.1, oxlint@^1.97.0, @types/node@^26.6.12, @types/react@^19.3.3 (+22 more)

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

### Community 20 - "nativeAudioInput.ts"
Cohesion: 0.12
Nodes (19): CapacitorGlobalLike, clampUnit(), decodeBase64ToBytes(), getCapacitorGlobal(), getNativeAudioInputPlugin(), getNativeInputLevels(), listNativeAudioInputs(), NativeAudioInputDevice (+11 more)

### Community 21 - "audio.test.ts"
Cohesion: 0.14
Nodes (14): createConfiguredAnalyser(), createStereoMeterTap(), disconnectMeterTap(), METER_CLIP_THRESHOLD, MeterAnalyserLike, MeterAudioContextLike, MeterNodeLike, readAnalyserPeak() (+6 more)

### Community 22 - "songGit.ts"
Cohesion: 0.05
Nodes (47): closeSongPr(), createSongCommit(), createSongPrReview(), deleteSongBranch(), fetchRepoOverview(), fetchSongPrDetail(), CHANGE_TAG_LABEL, formatShortTime() (+39 more)

### Community 23 - "webAudioEngine.ts"
Cohesion: 0.11
Nodes (55): decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), createZeroLatencySoftClipCurve(), buildTrackChain(), createWebAudioEngine() (+47 more)

### Community 24 - "audio_input_channels.test.ts"
Cohesion: 0.10
Nodes (14): createChannelSplitter(), createGain(), createMinimalProject(), createMockFxParam(), createMockNode(), createNoopAssetStore(), FakeAudioContextInstance, makeTestTrack() (+6 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.06
Nodes (60): BASS_STYLES, buildBassNotesFromStyle(), buildDrumGridForGenre(), buildDrumGridFromStyle(), buildLeadNotesFromStyle(), buildScalePool(), CHORD_QUALITY_INTERVALS, ChordDegree (+52 more)

### Community 26 - "ProjectsProvider.tsx"
Cohesion: 0.21
Nodes (15): NudgeAudioClipTimingResult, ProjectsContext, ProjectsContextValue, StorageNotice, ProjectsProviderProps, CopiedClipState, AutomationPoint, Clip (+7 more)

### Community 27 - "studio.ts"
Cohesion: 0.07
Nodes (33): Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, AutoPitchClient, AutoPitchClientOptions, FxAutoPitchSectionProps, FxDynamicsEqSectionProps, FxModulationSectionProps, FxSpaceSectionProps, AutoPitchJobRequest (+25 more)

### Community 28 - ".application"
Cohesion: 0.11
Nodes (3): AppDelegate, SceneDelegate, UIKit

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.07
Nodes (47): CloudStorageShardUsage, CLOUD_GC_GRACE_MS, computeUserStorageLimitBytes(), D1_SHARD_BACKENDS, D1_SHARD_SET, D1ShardBackend, isD1ShardBackend(), MAX_SINGLE_DB_BYTES (+39 more)

### Community 30 - "audioFileImport.ts"
Cohesion: 0.11
Nodes (25): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, buildImportedAudioClipMeta(), decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob(), isPcm16RiffWaveBytes() (+17 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.07
Nodes (38): ModalFrame(), NewTrackModal(), DRAWER_TABS, DrawerTabDefinition, RightDrawerProps, computeManualLatencyOffsetFromClipNudge(), CLIP_FADE_PRESET_SECS, ExportShareModal (+30 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.24
Nodes (7): createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "LatencyCalibrationModal.tsx"
Cohesion: 0.08
Nodes (38): isIosNativeAudioAvailable(), MidiScheduledEvent, clampManualLatencyOffsetMs(), AudioDeviceOption, CalibrationTestMode, getRequiredChannelsForMode(), INPUT_CHANNEL_OPTIONS, InputTestInfo (+30 more)

### Community 35 - "NativeAudioInputPlugin"
Cohesion: 0.13
Nodes (3): NativeAudioInputPlugin, .isAnyMonitorActiveLocked, .shouldOutputMonitorLocked

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.08
Nodes (12): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), createAutoPitchLruCache(), evict() (+4 more)

### Community 37 - "createMidiRecordingSession"
Cohesion: 0.13
Nodes (15): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+7 more)

### Community 38 - "domain/collab.ts"
Cohesion: 0.09
Nodes (30): createProjectComment(), createProjectInvite(), deleteProjectComment(), fetchProjectCollab(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator() (+22 more)

### Community 39 - "studio.ts"
Cohesion: 0.11
Nodes (30): WebAudioEngineInstance, CATEGORIES, CategoryFilter, LoopsTab(), handleAddLoop(), ClipTrimEdge, createEmptyTrack(), createId() (+22 more)

### Community 40 - "useAudioInputMonitor.ts"
Cohesion: 0.19
Nodes (17): formatMicErrorNotice(), MicRecorderError, configureIosAudioSession(), stopNativeMonitor(), stopStreamTracks(), useAudioInputMonitor(), createDefaultCalibration(), loadAudioCalibration() (+9 more)

### Community 41 - "AiToolsPanel.tsx"
Cohesion: 0.08
Nodes (29): requestAiMixDoctor(), requestSongstarter(), SongstarterSource, NewTrackModalContent(), handleAiSubmit(), runSongstarter(), AI_TOOL_LABELS, AiToolKind (+21 more)

### Community 42 - "cloudClient.ts"
Cohesion: 0.09
Nodes (39): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage (+31 more)

### Community 43 - "Tick"
Cohesion: 0.12
Nodes (14): BuildImportedAudioClipParams, AudioScheduledEvent, DrumScheduledEvent, MetronomeEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment, AutomationWindowSegment (+6 more)

### Community 44 - "audio_input_channels.test.ts"
Cohesion: 0.20
Nodes (15): acquireAudioInputStream(), acquireDefault(), AcquiredAudioInputStream, buildAudioCaptureConstraints(), ChannelModeGains, clampMixerChannels(), computeMonoMixedPeak(), createMonoInputMixer() (+7 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.17
Nodes (12): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Goals, Non-Functional Requirements, Non-Goals (+4 more)

### Community 47 - "projectArchiveIO.ts"
Cohesion: 0.11
Nodes (27): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive() (+19 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "BottomDock.tsx"
Cohesion: 0.07
Nodes (30): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, react, AiToolsPanel, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS (+22 more)

### Community 50 - "CapacitorView"
Cohesion: 0.17
Nodes (6): Capacitor, CapacitorApp, .body, CapacitorView, StudioForkBridgeViewController, SwiftUI

### Community 51 - "offlineMixdown.ts"
Cohesion: 0.11
Nodes (25): createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, namWorkletContexts, namWorkletLoading, applyAutomationOps() (+17 more)

### Community 52 - "fork.ts"
Cohesion: 0.36
Nodes (8): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, cloneAutomation(), cloneAutomationLane(), cloneClip(), cloneNotes(), clonePattern(), cloneTrack(), CloneTrackOptions

### Community 54 - "index.ts"
Cohesion: 0.20
Nodes (30): isValidInviteToken(), verifyCsrf(), handleCreateBandInvite(), handleDeleteBand(), handleRemoveBandMember(), CollabAuthedUser, getProjectAccess(), handleAcceptInvite() (+22 more)

### Community 55 - "automation.ts"
Cohesion: 0.15
Nodes (23): AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), AutomationOverlayProps, buildPolylinePoints(), clientYToValue(), DragState, valueToY() (+15 more)

### Community 56 - "assets.ts"
Cohesion: 0.12
Nodes (24): ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState, extractReferencedRecAssetIdsFromPayloadJson() (+16 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.15
Nodes (30): TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), cleanupClipTrimSession(), clearSnapFeedback(), finishClipDrag(), finishClipTrim() (+22 more)

### Community 58 - "ProjectsPage"
Cohesion: 0.13
Nodes (10): SongstarterApplyMode, formatUpdatedAt(), ProjectsPage(), closeOpenChoiceModal(), handleForkAndOpen(), handleOpenAsIs(), resolveProjectBandName(), SlimSeekBar() (+2 more)

### Community 59 - "fxExtended.ts"
Cohesion: 0.15
Nodes (34): mergeTrackFxPatch(), sanitizeTrackFxSummary(), applyBiquadInPlace(), BiquadCoeffs, CabinetSpec, clampOrDefault(), computeHighpassCoeffs(), computeLowpassCoeffs() (+26 more)

### Community 60 - "stemSplitterWorker.ts"
Cohesion: 0.07
Nodes (36): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), PendingJob, SplitAudioResult, SplitStemOutput, StemSplitCancelledError (+28 more)

### Community 61 - "reset-user-password.mjs"
Cohesion: 0.33
Nodes (5): args, bytesToHex(), hashPassword(), textEncoder, username

### Community 63 - "m2.test.ts"
Cohesion: 0.06
Nodes (36): Detailed Implementation Plan, Target Files to Create/Modify, Verification Plan, CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming (+28 more)

### Community 64 - "projectReducer.ts"
Cohesion: 0.14
Nodes (26): deleteAutomationPointInLane(), upsertAutomationPointInLane(), sanitizeProjectTitle(), moveClipToTick(), formatDuplicateTrackName(), countProjectMidiNotes(), deleteMidiNoteInClip(), upsertMidiNoteInClip() (+18 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.11
Nodes (27): CloudStorageUsage, runCloudStorageGc(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), formatUpdatedAt(), ProjectRowEntry (+19 more)

### Community 66 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 67 - "useAuthSync"
Cohesion: 0.17
Nodes (15): AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES (+7 more)

### Community 69 - "FxAmpCabSection.tsx"
Cohesion: 0.10
Nodes (31): formatNamStatus(), FxAmpCabSection(), FxAmpCabSectionProps, PendingFxAssetDelete, formatAutoPitchStatus(), FxAutoPitchSection(), ACCENT_CLASS, FxCardAccent (+23 more)

### Community 70 - "App.tsx"
Cohesion: 0.15
Nodes (11): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+3 more)

### Community 71 - "webAudioEngine.ts"
Cohesion: 0.09
Nodes (24): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. 480 PPQ Volume / Pan オートメーション設計, BuildTrackFxChainOptions, FxChainHandle, NamNodeHandle, splitWindowSegments(), AudioContextWithSinkId, DrainingBranch (+16 more)

### Community 72 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 73 - "routes/auth.ts"
Cohesion: 0.12
Nodes (39): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+31 more)

### Community 74 - "HomePage.tsx"
Cohesion: 0.10
Nodes (22): createBand(), createBandInvite(), deleteBand(), listBandRepos(), removeBandMember(), updateBand(), BandReposSection(), BandReposSectionProps (+14 more)

### Community 75 - "AuthSyncProvider.tsx"
Cohesion: 0.14
Nodes (30): CloudUser, deleteCloudProject(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount(), putCloudProject() (+22 more)

### Community 76 - "ExportShareModal.tsx"
Cohesion: 0.12
Nodes (17): buildExportFilename(), sanitizeFilenameSegment(), MixdownPhase, ExportFormat, ExportScope, ExportShareModal(), ExportShareModalContent(), handleSubmit() (+9 more)

### Community 77 - "AssetStorePort"
Cohesion: 0.08
Nodes (15): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+7 more)

### Community 78 - "_strftime"
Cohesion: 0.14
Nodes (19): addDays(), arraySum(), ___assert_fail(), ccall(), convertReturnValue(), onDone(), cwrap(), getCFunc() (+11 more)

### Community 79 - "asyncLoad"
Cohesion: 0.16
Nodes (17): addOnInit(), addRunDependency(), assert(), asyncLoad(), createWasm(), receiveInstance(), receiveInstantiationResult(), emscripten_realloc_buffer() (+9 more)

### Community 80 - "ExceptionInfo"
Cohesion: 0.17
Nodes (4): ___cxa_begin_catch(), ___cxa_find_matching_catch(), ___cxa_throw(), ExceptionInfo()

### Community 82 - "m8_storage_opt.test.ts"
Cohesion: 0.10
Nodes (12): forkProject(), initialProjectsState, createBlankProject(), AUDIO_CALIBRATION_STORAGE_KEY, STORAGE_SCHEMA_VERSION, StorageLike, makeProject(), makeProject() (+4 more)

### Community 83 - "synthPrimitives.ts"
Cohesion: 0.12
Nodes (22): CachedBufferEntry, renderRecipe(), ActiveVoiceEntry, ClipFadeEnvelopeOptions, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleDrumRow() (+14 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "NativeChannelMode"
Cohesion: 0.18
Nodes (10): AVFoundation, Foundation, NativeChannelMode, autoMono, ch1, ch2, ch3, ch34 (+2 more)

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "projectStore.ts"
Cohesion: 0.18
Nodes (20): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, Non-Functional Requirements, createSeedProjects(), sanitizeGitBranchName(), sanitizeGitRepoId(), ProjectsProvider(), backupCorruptRaw(), classifyStorageError() (+12 more)

### Community 88 - "fxPresets.ts"
Cohesion: 0.14
Nodes (23): ALL_OFF_PATCH, FX_PRESETS, FxPreset, PHASER_STAGE_OPTIONS, REVERB_MODE_OPTIONS, SYNC_DIVISION_OPTIONS, TREMOLO_WAVEFORM_OPTIONS, DEFAULT_AUTO_WAH_PARAMS (+15 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 91 - "m10_band_git.test.ts"
Cohesion: 0.15
Nodes (21): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, PrAbPreviewController (+13 more)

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
Cohesion: 0.14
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

### Community 100 - "bands.ts"
Cohesion: 0.15
Nodes (23): BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated, BandMember, BandRole, BandValidationResult, isValidBandInviteToken(), MAX_BAND_DESCRIPTION_LENGTH (+15 more)

### Community 101 - "midiExport.ts"
Cohesion: 0.21
Nodes (17): appendEncodedEvents(), buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), collectTargetTrackEvents(), encoder, encodeVlq(), exportProjectToMidi() (+9 more)

### Community 102 - "bandFolderStore.ts"
Cohesion: 0.19
Nodes (25): sanitizeBandId(), BandFolderGroup, collectBandFolders(), getCanonicalSeedFingerprints(), GroupedBandProjects, groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH (+17 more)

### Community 103 - "exportCodec.ts"
Cohesion: 0.21
Nodes (15): @breezystack/lamejs, copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav(), encodeStereoWav16(), floatToInt24() (+7 more)

### Community 104 - "MicRecorderPort"
Cohesion: 0.20
Nodes (3): 1. 全体アーキテクチャと M1 からの拡張境界, MicRecorderInstance, MicRecorderPort

### Community 105 - "seedProjects.ts"
Cohesion: 0.09
Nodes (17): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音, BUILTIN_AUDIO_RECIPES, BuiltinAudioRecipe, BuiltinDrumHit (+9 more)

### Community 106 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.10
Nodes (21): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+13 more)

### Community 107 - "micRecorder.ts"
Cohesion: 0.07
Nodes (42): Verification Plan, classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), finalizeRecordedPcm(), handleWorkletMessage(), releaseHardwareSync() (+34 more)

### Community 108 - "timebase.ts"
Cohesion: 0.16
Nodes (18): ClipDragSession, ClipTrimSession, ClipVisual, formatDragBarBeat(), TimelineGridProps, TrackHeaderRow, TrackHeaderRowProps, TrackKindIcon() (+10 more)

### Community 109 - "TransportBar"
Cohesion: 0.07
Nodes (16): lucide-react, AUDIO_FILE_INPUT_ACCEPT, SongstarterResult, ModalFrameProps, NewTrackModalProps, NewTrackModalTab, TRACK_KIND_OPTIONS, TransportBar() (+8 more)

### Community 110 - "clampBpm"
Cohesion: 0.31
Nodes (22): collectScheduledEvents(), clampClipFadeSec(), cloneClipForPaste(), cloneStepPattern(), computeClipTrimBounds(), getAudioClipSourceDurationSec(), getAudioClipWaveformRange(), getAudioPlaybackRate() (+14 more)

### Community 111 - "git.ts"
Cohesion: 0.15
Nodes (36): handleCreatePr(), computeSongDiff(), isValidPrVerdict(), mergeSongProjects(), parseSongProjectSnapshot(), toDiffTrackEntry(), validateBranchName(), validateCommitMessage() (+28 more)

### Community 112 - "WaveformCanvas.tsx"
Cohesion: 0.27
Nodes (11): clamp01(), computeChannelPeak(), computePcmColumnMetrics(), computeVisibleWaveformSlice(), PcmColumnMetrics, VisibleWaveformSlice, VisibleWaveformSliceParams, audioBufferPeakCache (+3 more)

### Community 113 - "registerPwa.ts"
Cohesion: 0.24
Nodes (10): BeforeInstallPromptEvent, createInitialSnapshot(), detectIosSafari(), detectStandalone(), emit(), initPwa(), listeners, PwaSnapshot (+2 more)

### Community 114 - "midi.ts"
Cohesion: 0.17
Nodes (11): ActiveRecordedNote, COUNT_IN_PREROLL_MS, DEFAULT_MIDI_NOTE_VELOCITY, MAX_MIDI_NOTES_PER_CLIP, MAX_MIDI_NOTES_PER_PROJECT, MidiRecordingFinalResult, MidiRecordingSessionOptions, MIN_MIDI_NOTE_TICKS (+3 more)

### Community 115 - "AppShell.tsx"
Cohesion: 0.29
Nodes (8): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), applyPwaUpdate(), getPwaSnapshot(), promptPwaInstall(), subscribePwa()

### Community 116 - "Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）"
Cohesion: 0.24
Nodes (10): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Target Files to Create/Modify, AudioEngineStatus, RecordingAssetRecord, StudioTransportSnapshot (+2 more)

### Community 117 - "createBuiltinSynthCache"
Cohesion: 0.33
Nodes (7): createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), computePeaksFromSamples()

### Community 118 - "aiMastering.ts"
Cohesion: 0.21
Nodes (16): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MASTERING_PRESET_LIST (+8 more)

### Community 119 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, db:migrate:local, db:migrate:remote, deploy, dev, dev:worker, ios:sync (+5 more)

### Community 120 - "m3_export.test.ts"
Cohesion: 0.32
Nodes (5): parseChannelEvents(), ParsedTrackEvent, parseMtrkChunks(), readAscii(), readVlq()

### Community 121 - "react-router-dom"
Cohesion: 0.17
Nodes (12): dependencies, @breezystack/lamejs@^1.2.7, @capacitor/core@^9.2.1, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8 (+4 more)

### Community 123 - "Analysis"
Cohesion: 0.29
Nodes (7): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Analysis, Ideal Final Result (IFR), 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ）, ActiveAudioSource

### Community 132 - "PianoRollPanel.tsx"
Cohesion: 0.09
Nodes (19): 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, Technical Plan (Architecture), BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel() (+11 more)

## Knowledge Gaps
- **26 isolated node(s):** `Foundation`, `AVFoundation`, `os.lock`, `autoMono`, `ch1` (+21 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 916 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `BottomDock.tsx` to `fxGraphBuilder.ts`, `Package Dependencies & Scripts`, `songGit.ts`, `ProjectsProvider.tsx`, `StudioPage.tsx`, `LatencyCalibrationModal.tsx`, `domain/collab.ts`, `studio.ts`, `useAudioInputMonitor.ts`, `AiToolsPanel.tsx`, `cloudClient.ts`, `automation.ts`, `ProjectsPage`, `StorageManagerModal.tsx`, `useAuthSync`, `FxAmpCabSection.tsx`, `App.tsx`, `HomePage.tsx`, `AuthSyncProvider.tsx`, `ExportShareModal.tsx`, `m10_band_git.test.ts`, `bandFolderStore.ts`, `timebase.ts`, `TransportBar`, `WaveformCanvas.tsx`, `AppShell.tsx`, `react-router-dom`, `PianoRollPanel.tsx`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Foundation`, `AVFoundation`, `os.lock` to the rest of the system?**
  _26 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09921355111917725 - nodes in this community are weakly interconnected._
- **Why does `StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音` connect `StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音` to `m2.test.ts`, `projectStore.ts`, `seedProjects.ts`, `PianoRollPanel.tsx`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Should `createAssetStore` be split into smaller, more focused modules?**
  _Cohesion score 0.08826945412311266 - nodes in this community are weakly interconnected._
- **Why does `createWebAudioEngine()` connect `webAudioEngine.ts` to `fxGraphBuilder.ts`, `fx.ts`, `audio.test.ts`, `audio_input_channels.test.ts`, `createMockTransportClock`, `createAutoPitchQueueController`, `studio.ts`, `useAudioInputMonitor.ts`, `audio_input_channels.test.ts`, `offlineMixdown.ts`, `webAudioEngine.ts`, `synthPrimitives.ts`, `clampBpm`, `createPolyVoicePool`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._