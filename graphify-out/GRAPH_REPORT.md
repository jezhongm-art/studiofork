# Graph Report - studiofork-pwa  (2026-12-28)

## Corpus Check
- 210 files · ~265,220 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2709 nodes · 7706 edges · 119 communities (104 shown, 15 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 272 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d7ba1d51`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- assetStore.ts
- aiMixDoctorCore.ts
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
- studioLayoutStore.ts
- namRuntime.ts
- cloudClient.ts
- webAudioEngine.ts
- jsonResponse
- aiSongstarterCore.ts
- automation.ts
- usePrAbPreview.ts
- fxExtended.ts
- audioObjectStorage.ts
- m8_monitor_import.test.ts
- StudioPage.tsx
- createMockTransportClock
- fork.ts
- StudioForkRecorderProcessor
- Tick
- createAutoPitchQueueController
- webMidiAdapter.ts
- createWebAudioEngine
- studio.ts
- audioCalibrationStore.ts
- createAutoPitchClient
- cloudClient.ts
- Tick
- monoInputMixer.ts
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- createWebAudioEngine
- compilerOptions
- builtinSynthCache.ts
- InstrumentPanel.tsx
- lucide-react
- webAudioEngine.ts
- timebase.ts
- index.ts
- react
- bands.ts
- TimelineGrid
- ProjectsPage
- CollabForkTab.tsx
- stemSplitterWorker.ts
- reset-user-password.mjs
- TransportPort
- AutoPitchTrackStatus
- projectReducer.ts
- StorageManagerModal.tsx
- Alternatives Considered
- Technical Plan (Architecture)
- RightDrawer
- createMemoryStorage
- registerPwa.ts
- createMemoryStorage
- fxPresets.ts
- routes/auth.ts
- HomePage.tsx
- createMemoryStorage
- ExportShareModal.tsx
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- projectStore.ts
- createMemoryStorage
- WaveformCanvas.tsx
- abort
- m3_export.test.ts
- fx-dynamics-processor.js
- BottomDock.tsx
- synthPrimitives.ts
- intArrayFromString
- wavCodec.ts
- createMemoryStorage
- callRuntimeCallbacks
- autoPitchDsp.ts
- assertAlive
- getEnvStrings
- micRecorder.ts
- constructor
- dbToLinear
- stemSplitterDsp.ts
- LatencyCalibrationModal.tsx
- ExternalAssetStoragePort
- bandFolderStore.ts
- createMidiRecordingSession
- MicRecorderPort
- Analysis
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- createMicRecorder
- m7_editing_export.test.ts
- projects.ts
- AutoPitchLruCache
- git.ts
- autoPitchWorker.ts
- createAutoPitchLruCache
- splitWindowSegments
- Alternatives Considered
- createStemSplitterClient
- AiToolsPanel.tsx
- makeMemoryStorage

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 93 edges
2. `Project` - 61 edges
3. `jsonResponse()` - 61 edges
4. `handleApiRequest()` - 54 edges
5. `react` - 49 edges
6. `sanitizeProject()` - 48 edges
7. `Tick` - 44 edges
8. `useProjects()` - 42 edges
9. `projectReducer()` - 42 edges
10. `buildTrackFxChain()` - 41 edges

## Surprising Connections (you probably didn't know these)
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts
- `1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/audio/webAudioEngine.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (119 total, 15 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.10
Nodes (53): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+45 more)

### Community 1 - "assetStore.ts"
Cohesion: 0.05
Nodes (52): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive() (+44 more)

### Community 2 - "aiMixDoctorCore.ts"
Cohesion: 0.13
Nodes (24): analyzeMixLocally(), buildMixDoctorRequest(), clamp(), clampString(), finiteOrUndefined(), isLowEndTrack(), MIX_DOCTOR_MAX_FINDINGS, MIX_DOCTOR_MAX_STRENGTHS (+16 more)

### Community 3 - "fx.ts"
Cohesion: 0.07
Nodes (45): AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, clamp(), clampOrDefault(), COMP_ATTACK_MS, COMP_ATTACK_SEC (+37 more)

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
Cohesion: 0.09
Nodes (34): formatNamStatus(), FxAmpCabSection(), handleIrFileChange(), handleNamFileChange(), FxAmpCabSectionProps, PendingFxAssetDelete, ResolvedTrackAmpParams, formatMiB() (+26 more)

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

### Community 20 - "studioLayoutStore.ts"
Cohesion: 0.12
Nodes (19): DRAWER_TABS, DrawerTabDefinition, RightDrawerProps, DEFAULT_MOBILE_SHEET_HEIGHT_DVH, DEFAULT_STUDIO_LAYOUT, DOCK_HEIGHT_VIEWPORT_RATIO, DRAWER_WIDTH_MAX, DRAWER_WIDTH_MIN (+11 more)

### Community 21 - "namRuntime.ts"
Cohesion: 0.16
Nodes (9): BuildTrackFxChainOptions, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, NamNodeHandle, namWorkletContexts (+1 more)

### Community 22 - "cloudClient.ts"
Cohesion: 0.04
Nodes (78): apiJson(), closeSongPr(), CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage, CloudStorageGcResult, createBandInvite() (+70 more)

### Community 23 - "webAudioEngine.ts"
Cohesion: 0.11
Nodes (35): ensureFxDynamicsWorklet(), FxChainHandle, applyAutomationOps(), buildTrackChain(), computeProjectEndTick(), createAbortError(), MIXDOWN_RELEASE_TAIL_SEC, MIXDOWN_SAMPLE_RATE (+27 more)

### Community 24 - "jsonResponse"
Cohesion: 0.17
Nodes (20): clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, INVITE_TTL_MS, isValidInviteToken(), MAX_COMMENT_BODY_CHARS, ProjectCollaborator (+12 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.05
Nodes (62): BASS_STYLES, buildBassNotesFromStyle(), buildDrumGridForGenre(), buildDrumGridFromStyle(), buildLeadNotesFromStyle(), buildScalePool(), CHORD_QUALITY_INTERVALS, ChordDegree (+54 more)

### Community 26 - "automation.ts"
Cohesion: 0.10
Nodes (33): Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), valueToY(), AutomationMobileEditor() (+25 more)

### Community 27 - "usePrAbPreview.ts"
Cohesion: 0.20
Nodes (19): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, PrAbPreviewController, PrAbSide (+11 more)

### Community 28 - "fxExtended.ts"
Cohesion: 0.14
Nodes (35): mergeTrackFxPatch(), sanitizeTrackFxSummary(), applyBiquadInPlace(), BiquadCoeffs, CABINET_SPECS, CabinetSpec, clampOrDefault(), computeHighpassCoeffs() (+27 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.05
Nodes (62): CloudStorageShardUsage, ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState (+54 more)

### Community 30 - "m8_monitor_import.test.ts"
Cohesion: 0.15
Nodes (22): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, buildImportedAudioClipMeta(), BuildImportedAudioClipParams, decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob() (+14 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.18
Nodes (15): TrackDetailSheet(), shouldPollCollabProject(), CLIP_FADE_PRESET_SECS, ExportShareModal, isEditableElement(), StudioPage(), StudioWorkspace(), useProjects() (+7 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "fork.ts"
Cohesion: 0.14
Nodes (18): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Key Decisions & Staging for Next Steps, handleCreatePattern(), CATEGORIES, CategoryFilter, toMidiNotes(), cloneAutomation(), cloneAutomationLane() (+10 more)

### Community 35 - "Tick"
Cohesion: 0.13
Nodes (11): DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, WindowSegment, DragState, AutomationWindowSegment, MagneticDragOptions, MagneticDragResult (+3 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.13
Nodes (14): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+6 more)

### Community 38 - "createWebAudioEngine"
Cohesion: 0.17
Nodes (32): decodeAndCacheCustomIr(), disposeFxChain(), getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), createWebAudioEngine(), applyAutomationOps(), applyTrackBusParams(), createFxBranch() (+24 more)

### Community 39 - "studio.ts"
Cohesion: 0.08
Nodes (52): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, AutomationOverlayProps, handleAddLoop(), TrackHeaderRow, TrackHeaderRowProps, TrackKindIcon(), formatFlushErrorNotice() (+44 more)

### Community 40 - "audioCalibrationStore.ts"
Cohesion: 0.22
Nodes (16): AUDIO_CALIBRATION_STORAGE_KEY, AudioCalibrationPatch, createDefaultCalibration(), DEFAULT_INPUT_CHANNEL_MODE, DEFAULT_LOW_LATENCY_MONITOR_MODE, DEFAULT_METRONOME_VOLUME, DEFAULT_OUTPUT_DEVICE_ID, loadAudioCalibration() (+8 more)

### Community 41 - "createAutoPitchClient"
Cohesion: 0.17
Nodes (10): AutoPitchClientOptions, createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), getOrComputeAutoPitchBuffer() (+2 more)

### Community 42 - "cloudClient.ts"
Cohesion: 0.11
Nodes (35): CloudApiError, CloudUser, deleteCloudProject(), fetchAssetMeta(), fetchMe(), fetchPublicFeed(), listBands(), listCloudProjects() (+27 more)

### Community 43 - "Tick"
Cohesion: 0.07
Nodes (32): Verification Plan, BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip() (+24 more)

### Community 44 - "monoInputMixer.ts"
Cohesion: 0.12
Nodes (21): acquireAudioInputStream(), acquireDefault(), AcquiredAudioInputStream, buildAudioCaptureConstraints(), ChannelModeGains, clampMixerChannels(), createMonoInputMixer(), extractStreamMeta() (+13 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.17
Nodes (12): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Goals, Non-Functional Requirements, Non-Goals (+4 more)

### Community 46 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.10
Nodes (4): 4. Web MIDI・ピアノロール・MIDI 録音とライブ FX ルーティング, Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, The Problem, AudioEnginePort

### Community 47 - "createWebAudioEngine"
Cohesion: 0.23
Nodes (22): createZeroLatencySoftClipCurve(), cancelActiveSources(), clearStallProbe(), computeAudioLiveTick(), emitFrame(), emitSnapshot(), engageFallbackClock(), ensureAudioContext() (+14 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "builtinSynthCache.ts"
Cohesion: 0.20
Nodes (12): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), computePeaksFromSamples() (+4 more)

### Community 50 - "InstrumentPanel.tsx"
Cohesion: 0.20
Nodes (5): buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS

### Community 51 - "lucide-react"
Cohesion: 0.08
Nodes (31): lucide-react, formatAutoPitchStatus(), FxAutoPitchSectionProps, ACCENT_CLASS, FxCardAccent, FxModuleCardProps, ParamControlProps, FxDynamicsEqSectionProps (+23 more)

### Community 52 - "webAudioEngine.ts"
Cohesion: 0.13
Nodes (15): createConfiguredAnalyser(), createStereoMeterTap(), disconnectMeterTap(), METER_CLIP_THRESHOLD, MeterAnalyserLike, MeterAudioContextLike, MeterNodeLike, readAnalyserPeak() (+7 more)

### Community 53 - "timebase.ts"
Cohesion: 0.15
Nodes (3): TransportBar(), commitBpm(), transportSyncLabel()

### Community 54 - "index.ts"
Cohesion: 0.19
Nodes (29): verifyCsrf(), handleAcceptBandInvite(), handleCreateBandInvite(), handleDeleteBand(), handleGetBandInvitePreview(), handleRemoveBandMember(), getProjectAccess(), handleAcceptInvite() (+21 more)

### Community 55 - "react"
Cohesion: 0.10
Nodes (21): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+13 more)

### Community 56 - "bands.ts"
Cohesion: 0.15
Nodes (22): BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated, BandInvitePreview, BandMember, BandRole, BandValidationResult, isValidBandInviteToken() (+14 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.19
Nodes (20): TimelineGrid(), abortRulerScrub(), cleanupClipDragSession(), clearSnapFeedback(), finishClipDrag(), finishRulerScrub(), getPlayheadSnapGrid(), getTickFromClientX() (+12 more)

### Community 58 - "ProjectsPage"
Cohesion: 0.07
Nodes (25): AUDIO_FILE_INPUT_ACCEPT, PreviewSeekTarget, requestSongstarter(), SongstarterResult, NewTrackModal(), NewTrackModalContent(), handleAiSubmit(), runSongstarter() (+17 more)

### Community 59 - "CollabForkTab.tsx"
Cohesion: 0.17
Nodes (10): createProjectComment(), deleteProjectComment(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator(), handleSubmitComment(), formatShortTime() (+2 more)

### Community 60 - "stemSplitterWorker.ts"
Cohesion: 0.13
Nodes (17): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress (+9 more)

### Community 61 - "reset-user-password.mjs"
Cohesion: 0.33
Nodes (5): args, bytesToHex(), hashPassword(), textEncoder, username

### Community 63 - "AutoPitchTrackStatus"
Cohesion: 0.10
Nodes (7): AutoPitchClient, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchQueueController, AutoPitchWorkerPort, AutoPitchTrackStatus, TrackAutoPitchParams

### Community 64 - "projectReducer.ts"
Cohesion: 0.10
Nodes (39): RenderProjectMixdownOptions, deleteAutomationPointInLane(), upsertAutomationPointInLane(), sanitizeBandId(), BandFolderGroup, collectBandFolders(), getCanonicalSeedFingerprints(), GroupedBandProjects (+31 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.11
Nodes (27): CloudStorageUsage, fetchCloudStorageUsage(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), formatUpdatedAt(), ProjectRowEntry (+19 more)

### Community 66 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 67 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 70 - "registerPwa.ts"
Cohesion: 0.10
Nodes (27): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), AuthModal(), AuthModalContent(), handleSubmit(), AuthMode (+19 more)

### Community 72 - "fxPresets.ts"
Cohesion: 0.13
Nodes (24): ALL_OFF_PATCH, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS, CABINET_MODEL_OPTIONS, FX_PRESETS, PHASER_STAGE_OPTIONS, REVERB_MODE_OPTIONS, SYNC_DIVISION_OPTIONS (+16 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.13
Nodes (38): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+30 more)

### Community 74 - "HomePage.tsx"
Cohesion: 0.10
Nodes (22): react, react-router-dom, createBand(), deleteBand(), listBandRepos(), removeBandMember(), updateBand(), BandReposSection() (+14 more)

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

### Community 81 - "projectStore.ts"
Cohesion: 0.09
Nodes (41): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, mergeCloudProjects(), forkProject(), AMP_MODEL_PROFILES, initialProjectsState, BUILTIN_AUDIO_RECIPES, BuiltinDrumHit, cloneMidiNotes() (+33 more)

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
Cohesion: 0.11
Nodes (11): AiToolsPanel, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback(), DockTabDefinition, FxAutoPitchPanel (+3 more)

### Community 88 - "synthPrimitives.ts"
Cohesion: 0.15
Nodes (16): renderRecipe(), ActiveVoiceEntry, ClipFadeEnvelopeOptions, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleHatCymbal(), scheduleKick() (+8 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "wavCodec.ts"
Cohesion: 0.12
Nodes (19): encodeStemToWav(), computePeaksFromInt16Chunks(), createWavHeader(), DEFAULT_SILENCE_MIN_KEEP_SEC, DEFAULT_SILENCE_PAD_SEC, DEFAULT_SILENCE_THRESHOLD_DB, LatencyCompensationResult, MAX_LATENCY_COMPENSATION_SEC (+11 more)

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 93 - "autoPitchDsp.ts"
Cohesion: 0.12
Nodes (20): analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ, AUTOPITCH_HOP_SEC, AUTOPITCH_MAX_SHIFT_SEMITONES (+12 more)

### Community 94 - "assertAlive"
Cohesion: 0.33
Nodes (6): assertAlive(), dispose(), expectedSampleRate(), freeScratch(), prewarm(), reset()

### Community 95 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 96 - "micRecorder.ts"
Cohesion: 0.15
Nodes (14): classifyMicError(), CreateMicRecorderOptions, formatMicErrorNotice(), MicRecorderError, MicRecorderErrorCode, MonoInputMixerHandle, computeMaxRecordingSamples(), stopStreamTracks() (+6 more)

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 99 - "stemSplitterDsp.ts"
Cohesion: 0.18
Nodes (14): applyMaskAndSynthesize(), buildBandWeights(), ensureFftTables(), fftRadix2(), getHannWindow(), median11(), splitAudioStems(), analyzeFrameIntoSlot() (+6 more)

### Community 100 - "LatencyCalibrationModal.tsx"
Cohesion: 0.18
Nodes (13): clampManualLatencyOffsetMs(), MAX_MANUAL_LATENCY_OFFSET_MS, MIN_MANUAL_LATENCY_OFFSET_MS, AudioDeviceOption, getRequiredChannelsForMode(), INPUT_CHANNEL_OPTIONS, InputTestInfo, LATENCY_PRESETS (+5 more)

### Community 102 - "bandFolderStore.ts"
Cohesion: 0.37
Nodes (13): useBandFolders(), addBandFolder(), BAND_FOLDERS_STORE_KEY, emitChange(), getBandFoldersSnapshot(), listeners, loadBandFolders(), normalizeFolderList() (+5 more)

### Community 103 - "createMidiRecordingSession"
Cohesion: 0.29
Nodes (3): createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote()

### Community 104 - "MicRecorderPort"
Cohesion: 0.15
Nodes (7): Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, Target Files to Create/Modify, 1. 全体アーキテクチャと M1 からの拡張境界, MicRecorderInstance, MicRecorderPort

### Community 105 - "Analysis"
Cohesion: 0.15
Nodes (11): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+3 more)

### Community 106 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.15
Nodes (13): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる, Detailed Implementation Plan, Goals, Non-Functional Requirements (+5 more)

### Community 107 - "createMicRecorder"
Cohesion: 0.32
Nodes (7): createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), stopMediaStream()

### Community 108 - "m7_editing_export.test.ts"
Cohesion: 0.10
Nodes (43): Verification Plan, computeLatencyCompensation(), SequencerPanel(), LoopsTab(), ClipDragSession, ClipVisual, formatDragBarBeat(), TimelineGridProps (+35 more)

### Community 109 - "projects.ts"
Cohesion: 0.27
Nodes (10): detectVersionConflict(), extractReferencedRecAssetIdsFromPayloadJson(), PROJECT_ID_PATTERN, AuthedUser, handleDeleteProject(), handlePutProject(), parseProjectPayload(), ProjectRow (+2 more)

### Community 111 - "git.ts"
Cohesion: 0.13
Nodes (40): handleCreatePr(), computeSongDiff(), isValidPrVerdict(), mergeSongProjects(), parseSongProjectSnapshot(), toDiffTrackEntry(), validateBranchName(), validateCommitMessage() (+32 more)

### Community 112 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 115 - "splitWindowSegments"
Cohesion: 0.09
Nodes (23): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+15 more)

### Community 116 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 117 - "createStemSplitterClient"
Cohesion: 0.27
Nodes (7): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), StemSplitCancelledError, handleRunSplitter(), stripFileExtension()

### Community 118 - "AiToolsPanel.tsx"
Cohesion: 0.11
Nodes (19): requestAiMixDoctor(), SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleRunMixDoctor(), handleRunSongstarter(), CATEGORY_LABELS (+11 more)

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 811 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `HomePage.tsx` to `fxGraphBuilder.ts`, `Package Dependencies & Scripts`, `fxCustomAsset.ts`, `studioLayoutStore.ts`, `cloudClient.ts`, `automation.ts`, `usePrAbPreview.ts`, `StudioPage.tsx`, `fork.ts`, `studio.ts`, `cloudClient.ts`, `Tick`, `InstrumentPanel.tsx`, `lucide-react`, `react`, `ProjectsPage`, `CollabForkTab.tsx`, `StorageManagerModal.tsx`, `registerPwa.ts`, `ExportShareModal.tsx`, `WaveformCanvas.tsx`, `BottomDock.tsx`, `micRecorder.ts`, `LatencyCalibrationModal.tsx`, `bandFolderStore.ts`, `m7_editing_export.test.ts`, `AiToolsPanel.tsx`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09962406015037593 - nodes in this community are weakly interconnected._
- **Why does `Project` connect `projectReducer.ts` to `assetStore.ts`, `cloudClient.ts`, `webAudioEngine.ts`, `usePrAbPreview.ts`, `StudioPage.tsx`, `fork.ts`, `studio.ts`, `cloudClient.ts`, `Tick`, `webAudioEngine.ts`, `ProjectsPage`, `StorageManagerModal.tsx`, `ExportShareModal.tsx`, `AssetStorePort`, `projectStore.ts`, `m3_export.test.ts`, `micRecorder.ts`, `Analysis`, `git.ts`, `splitWindowSegments`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Should `assetStore.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.051577152600170505 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `lucide-react` to `fxGraphBuilder.ts`, `Package Dependencies & Scripts`, `fxCustomAsset.ts`, `studioLayoutStore.ts`, `cloudClient.ts`, `automation.ts`, `StudioPage.tsx`, `fork.ts`, `studio.ts`, `Tick`, `InstrumentPanel.tsx`, `react`, `ProjectsPage`, `CollabForkTab.tsx`, `StorageManagerModal.tsx`, `registerPwa.ts`, `fxPresets.ts`, `HomePage.tsx`, `ExportShareModal.tsx`, `WaveformCanvas.tsx`, `BottomDock.tsx`, `LatencyCalibrationModal.tsx`, `m7_editing_export.test.ts`, `AiToolsPanel.tsx`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._