# Graph Report - studiofork-pwa  (2026-12-27)

## Corpus Check
- 206 files · ~253,186 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2611 nodes · 7497 edges · 115 communities (98 shown, 17 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 272 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4df61ccc`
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
- projects.ts
- CollabForkTab.tsx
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
- webAudioEngine.ts
- compilerOptions
- builtinSynthCache.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- createMemoryStorage
- audio.test.ts
- InstrumentPanel.tsx
- index.ts
- App.tsx
- ProjectStorePort
- TimelineGrid
- ProjectsPage
- RightDrawer
- stemSplitterDsp.ts
- reset-user-password.mjs
- TransportPort
- AutoPitchTrackStatus
- StudioSessionProvider.tsx
- StorageManagerModal.tsx
- Alternatives Considered
- Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）
- createProjectFromBlueprint
- AutoPitchWorkerPort
- registerPwa.ts
- createMemoryStorage
- fxExtended.ts
- routes/auth.ts
- HomePage.tsx
- studioLayoutStore.ts
- ExportShareModal.tsx
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- projectStore.ts
- createMemoryStorage
- midiExport.ts
- abort
- exportCodec.ts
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
- aiMastering.ts
- NewTrackModal.tsx
- ExternalAssetStoragePort
- autoPitchWorker.ts
- createMemoryStorage
- Analysis
- wavCodec.ts
- createAutoPitchLruCache
- timebase.ts
- AutoPitchQueueController
- AutoPitchLruCache
- git.ts
- useStudioSession
- createPolyVoicePool
- AiToolsPanel.tsx
- fork.ts

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 93 edges
2. `Project` - 62 edges
3. `jsonResponse()` - 60 edges
4. `handleApiRequest()` - 53 edges
5. `react` - 49 edges
6. `sanitizeProject()` - 48 edges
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

## Communities (115 total, 17 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.10
Nodes (59): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+51 more)

### Community 1 - "createAssetStore"
Cohesion: 0.13
Nodes (17): AssetStoreError, classifyIdbError(), createAssetStore(), buildProtectedSet(), deleteRecordingInternal(), evictIfOverBudget(), getDatabase(), listRecordingMetaInternal() (+9 more)

### Community 2 - "Project"
Cohesion: 0.09
Nodes (32): HomePreviewPlayer, BandFolderGroup, GroupedBandProjects, MergeCloudProjectsResult, ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput (+24 more)

### Community 3 - "fx.ts"
Cohesion: 0.05
Nodes (59): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. 480 PPQ Volume / Pan オートメーション設計, Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, splitWindowSegments(), TrackBus, formatAutoPitchStatus(), FxAutoPitchSection(), FxAutoPitchSectionProps (+51 more)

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

### Community 20 - "micRecorder.ts"
Cohesion: 0.12
Nodes (19): classifyMicError(), CreateMicRecorderOptions, formatMicErrorNotice(), MicRecorderError, MicRecorderErrorCode, buildAudioCaptureConstraints(), ChannelModeGains, createMonoInputMixer() (+11 more)

### Community 21 - "namRuntime.ts"
Cohesion: 0.14
Nodes (11): BuildTrackFxChainOptions, FxChainHandle, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, NamNodeHandle (+3 more)

### Community 22 - "cloudClient.ts"
Cohesion: 0.06
Nodes (46): apiJson(), closeSongPr(), CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage, CloudStorageGcResult, CloudStorageShardUsage (+38 more)

### Community 23 - "projects.ts"
Cohesion: 0.29
Nodes (9): extractReferencedRecAssetIdsFromPayloadJson(), PROJECT_ID_PATTERN, AuthedUser, handleDeleteProject(), handlePutProject(), parseProjectPayload(), ProjectRow, deleteProjectAudioAssets() (+1 more)

### Community 24 - "CollabForkTab.tsx"
Cohesion: 0.09
Nodes (30): createProjectComment(), deleteProjectComment(), fetchProjectCollab(), removeProjectCollaborator(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator() (+22 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.12
Nodes (28): buildDrumGridForGenre(), ChordDegree, chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), extractBpmFromPrompt(), formatChordName() (+20 more)

### Community 26 - "automation.ts"
Cohesion: 0.09
Nodes (35): lucide-react, react, AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), DragState (+27 more)

### Community 27 - "usePrAbPreview.ts"
Cohesion: 0.19
Nodes (18): computePreviewTotalTicks(), preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, PrAbPreviewController, PrAbSide (+10 more)

### Community 28 - "autoPitchDsp.ts"
Cohesion: 0.08
Nodes (32): Verification Plan, AUTOMATION_LOOP_RAMP_SEC, analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ (+24 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.06
Nodes (60): ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState, CLOUD_GC_GRACE_MS (+52 more)

### Community 30 - "m8_monitor_import.test.ts"
Cohesion: 0.14
Nodes (23): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, buildImportedAudioClipMeta(), decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob(), isPcm16RiffWaveBytes() (+15 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.19
Nodes (14): CLIP_FADE_PRESET_SECS, ExportShareModal, isEditableElement(), StudioPage(), StudioWorkspace(), clampDockHeightPx(), clampDrawerWidthPx(), clampMobileSheetHeightDvh() (+6 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "useProjects"
Cohesion: 0.11
Nodes (30): BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip(), handleShiftPitch() (+22 more)

### Community 35 - "cloudClient.ts"
Cohesion: 0.11
Nodes (22): react-router-dom, acceptBandInvite(), acceptProjectInvite(), CloudApiError, fetchAssetMeta(), fetchBandInvitePreview(), fetchInvitePreview(), fetchPublicFeed() (+14 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.08
Nodes (21): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+13 more)

### Community 38 - "createMicRecorder"
Cohesion: 0.32
Nodes (7): createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), stopMediaStream()

### Community 39 - "projectReducer.ts"
Cohesion: 0.13
Nodes (34): AutomationOverlayProps, deleteAutomationPointInLane(), deleteMidiNoteInClip(), initialProjectsState, ProjectAction, projectReducer(), ProjectsState, updateProject() (+26 more)

### Community 40 - "m8_monitor_import.test.ts"
Cohesion: 0.22
Nodes (18): clampManualLatencyOffsetMs(), AudioCalibrationPatch, computeTapCalibrationOffsetMs(), createDefaultCalibration(), DEFAULT_INPUT_CHANNEL_MODE, DEFAULT_LOW_LATENCY_MONITOR_MODE, DEFAULT_METRONOME_VOLUME, DEFAULT_OUTPUT_DEVICE_ID (+10 more)

### Community 41 - "createAutoPitchClient"
Cohesion: 0.22
Nodes (6): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer()

### Community 42 - "cloudClient.ts"
Cohesion: 0.13
Nodes (31): CloudUser, deleteCloudProject(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount(), putCloudProject() (+23 more)

### Community 43 - "Tick"
Cohesion: 0.08
Nodes (25): BuildImportedAudioClipParams, RawMidiEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment (+17 more)

### Community 44 - "fxAssetStore.ts"
Cohesion: 0.21
Nodes (12): handleConfirmAssetDelete(), updateFxWithResume(), deleteFxAsset(), FX_ASSET_DB_NAME, FX_ASSET_DB_VERSION, FX_ASSETS_STORE_NAME, FxCustomAssetKind, getDatabase() (+4 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.09
Nodes (18): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Goals (+10 more)

### Community 47 - "webAudioEngine.ts"
Cohesion: 0.06
Nodes (94): renderRecipe(), decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), getCachedCustomIrBuffer(), createConfiguredAnalyser(), createStereoMeterTap(), disconnectMeterTap() (+86 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "builtinSynthCache.ts"
Cohesion: 0.27
Nodes (9): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), computePeaksFromSamples() (+1 more)

### Community 50 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.08
Nodes (24): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+16 more)

### Community 52 - "audio.test.ts"
Cohesion: 0.10
Nodes (16): METER_CLIP_THRESHOLD, MeterAnalyserLike, MeterNodeLike, DEFAULT_GC_GRACE_MS, REC_ASSET_PREFIX, selectOrphanRecAssets(), ASSET_DB_NAME, ASSET_DB_VERSION (+8 more)

### Community 53 - "InstrumentPanel.tsx"
Cohesion: 0.20
Nodes (5): buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS

### Community 54 - "index.ts"
Cohesion: 0.13
Nodes (43): isValidBandInviteToken(), isValidInviteToken(), verifyCsrf(), BandAuthedUser, BandMemberRow, BandRow, buildBandSummary(), fetchBandSummary() (+35 more)

### Community 55 - "App.tsx"
Cohesion: 0.15
Nodes (11): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+3 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.09
Nodes (38): clamp01(), computeChannelPeak(), computePcmColumnMetrics(), computeVisibleWaveformSlice(), PcmColumnMetrics, VisibleWaveformSlice, VisibleWaveformSliceParams, ClipVisual (+30 more)

### Community 58 - "ProjectsPage"
Cohesion: 0.13
Nodes (11): NewTrackModal(), formatUpdatedAt(), ProjectsPage(), closeOpenChoiceModal(), handleForkAndOpen(), handleImportArchiveFile(), handleOpenAsIs(), resolveProjectBandName() (+3 more)

### Community 60 - "stemSplitterDsp.ts"
Cohesion: 0.08
Nodes (31): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress (+23 more)

### Community 61 - "reset-user-password.mjs"
Cohesion: 0.33
Nodes (5): args, bytesToHex(), hashPassword(), textEncoder, username

### Community 63 - "AutoPitchTrackStatus"
Cohesion: 0.16
Nodes (7): AutoPitchClient, AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchWorkerResponse, AutoPitchTrackStatus, TrackAutoPitchParams

### Community 64 - "StudioSessionProvider.tsx"
Cohesion: 0.14
Nodes (24): UseAudioFileImporterParams, UseAudioInputMonitorParams, CopiedClipState, LiveMidiTarget, StudioSessionContext, StudioSessionContextValue, DEFAULT_PX_PER_BEAT, ActiveModal (+16 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.09
Nodes (28): CloudStorageUsage, fetchCloudStorageUsage(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), formatUpdatedAt(), ProjectRowEntry (+20 more)

### Community 66 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 67 - "Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）"
Cohesion: 0.18
Nodes (13): 1. 4 ポート分離アーキテクチャとデータフロー, 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Technical Plan (Architecture) (+5 more)

### Community 68 - "createProjectFromBlueprint"
Cohesion: 0.21
Nodes (10): requestSongstarter(), NewTrackModalContent(), handleAiSubmit(), runSongstarter(), handleRunSongstarter(), buildTracksFromBlueprint(), createProjectFromBlueprint(), toMidiNotes() (+2 more)

### Community 70 - "registerPwa.ts"
Cohesion: 0.12
Nodes (20): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), ModalFrame(), ModalFrameProps, applyPwaUpdate(), BeforeInstallPromptEvent (+12 more)

### Community 72 - "fxExtended.ts"
Cohesion: 0.11
Nodes (45): clampOrDefault(), finiteOrDefault(), isRecord(), mergeTrackFxPatch(), round1(), sanitizeTrackAmpParams(), sanitizeTrackAutoPitchParams(), sanitizeTrackCompressorParams() (+37 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.14
Nodes (32): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+24 more)

### Community 74 - "HomePage.tsx"
Cohesion: 0.06
Nodes (49): createBand(), createBandInvite(), deleteBand(), removeBandMember(), updateBand(), TransportBar(), commitBpm(), transportSyncLabel() (+41 more)

### Community 75 - "studioLayoutStore.ts"
Cohesion: 0.13
Nodes (17): DRAWER_TABS, DrawerTabDefinition, RightDrawerProps, DEFAULT_MOBILE_SHEET_HEIGHT_DVH, DEFAULT_STUDIO_LAYOUT, DOCK_HEIGHT_VIEWPORT_RATIO, DRAWER_WIDTH_MAX, DRAWER_WIDTH_MIN (+9 more)

### Community 76 - "ExportShareModal.tsx"
Cohesion: 0.12
Nodes (17): Mp3BitrateKbps, WavBitDepth, MixdownPhase, ExportFormat, ExportScope, ExportShareModal(), ExportShareModalContent(), handleSubmit() (+9 more)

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

### Community 81 - "projectStore.ts"
Cohesion: 0.08
Nodes (48): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, handleCreatePattern(), sanitizeBandId(), getCanonicalSeedFingerprints(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH, MAX_PROJECT_TITLE_LENGTH (+40 more)

### Community 83 - "midiExport.ts"
Cohesion: 0.23
Nodes (16): appendEncodedEvents(), buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), collectTargetTrackEvents(), encoder, encodeVlq(), exportProjectToMidi() (+8 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "exportCodec.ts"
Cohesion: 0.14
Nodes (20): @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav(), encodeStereoWav16() (+12 more)

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "BottomDock.tsx"
Cohesion: 0.11
Nodes (11): AiToolsPanel, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback(), DockTabDefinition, FxAutoPitchPanel (+3 more)

### Community 88 - "synthPrimitives.ts"
Cohesion: 0.20
Nodes (13): ActiveVoiceEntry, ClipFadeEnvelopeOptions, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleHatCymbal(), scheduleKick(), schedulePerc() (+5 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "fxPresets.ts"
Cohesion: 0.08
Nodes (40): formatNamStatus(), FxAmpCabSectionProps, PendingFxAssetDelete, ACCENT_CLASS, FxCardAccent, FxModuleCardProps, ParamControlProps, ALL_OFF_PATCH (+32 more)

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 93 - "Analysis"
Cohesion: 0.14
Nodes (12): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR), Key Decisions & Staging for Next Steps (+4 more)

### Community 94 - "assertAlive"
Cohesion: 0.33
Nodes (6): assertAlive(), dispose(), expectedSampleRate(), freeScratch(), prewarm(), reset()

### Community 95 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 96 - "useAuthSync"
Cohesion: 0.19
Nodes (13): AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES (+5 more)

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 99 - "aiMastering.ts"
Cohesion: 0.23
Nodes (15): analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MASTERING_PRESET_LIST, MASTERING_PRESETS (+7 more)

### Community 100 - "NewTrackModal.tsx"
Cohesion: 0.20
Nodes (9): AUDIO_FILE_INPUT_ACCEPT, SongstarterResult, NewTrackModalProps, NewTrackModalTab, SongstarterApplyMode, TRACK_KIND_OPTIONS, SONGSTARTER_GENRES, SONGSTARTER_MOODS (+1 more)

### Community 102 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 105 - "Analysis"
Cohesion: 0.15
Nodes (11): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+3 more)

### Community 106 - "wavCodec.ts"
Cohesion: 0.12
Nodes (21): encodeStemToWav(), computeLatencyCompensation(), computePeaksFromInt16Chunks(), createWavHeader(), DEFAULT_SILENCE_MIN_KEEP_SEC, DEFAULT_SILENCE_PAD_SEC, DEFAULT_SILENCE_THRESHOLD_DB, LatencyCompensationResult (+13 more)

### Community 108 - "timebase.ts"
Cohesion: 0.15
Nodes (25): Verification Plan, clampClipFadeSec(), cloneClipForPaste(), cloneStepPattern(), getAudioClipSourceDurationSec(), getAudioClipWaveformRange(), getSafeSourceOffsetSec(), MagneticSnapKind (+17 more)

### Community 111 - "git.ts"
Cohesion: 0.07
Nodes (65): handleCreatePr(), BandRepoBranchRef, BandRepoSummary, computeSongDiff(), deepCloneJson(), deepEqual(), DEFAULT_BRANCH_NAME, isValidPrVerdict() (+57 more)

### Community 113 - "useStudioSession"
Cohesion: 0.20
Nodes (9): MAX_MANUAL_LATENCY_OFFSET_MS, MIN_MANUAL_LATENCY_OFFSET_MS, AudioDeviceOption, INPUT_CHANNEL_OPTIONS, LATENCY_PRESETS, LatencyCalibrationModal(), commitDraft(), LatencyCalibrationModalProps (+1 more)

### Community 115 - "createPolyVoicePool"
Cohesion: 0.22
Nodes (7): 1. 全体アーキテクチャと M1 からの拡張境界, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, Technical Plan (Architecture), createPolyVoicePool(), evictOldestIfNeeded()

### Community 118 - "AiToolsPanel.tsx"
Cohesion: 0.12
Nodes (16): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), StemSplitCancelledError, SongstarterSource, AI_TOOL_LABELS, AiToolKind (+8 more)

### Community 122 - "fork.ts"
Cohesion: 0.22
Nodes (13): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Key Decisions & Staging for Next Steps, cloneAutomation(), cloneAutomationLane(), cloneClip(), cloneNotes(), clonePattern(), cloneTrack() (+5 more)

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 771 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createWebAudioEngine()` connect `webAudioEngine.ts` to `fxGraphBuilder.ts`, `fx.ts`, `micRecorder.ts`, `namRuntime.ts`, `createMockTransportClock`, `useProjects`, `createAutoPitchClient`, `fxAssetStore.ts`, `StudioSessionProvider.tsx`, `synthPrimitives.ts`, `timebase.ts`, `createPolyVoicePool`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10069444444444445 - nodes in this community are weakly interconnected._
- **Why does `react` connect `automation.ts` to `fxGraphBuilder.ts`, `Package Dependencies & Scripts`, `micRecorder.ts`, `cloudClient.ts`, `CollabForkTab.tsx`, `usePrAbPreview.ts`, `StudioPage.tsx`, `useProjects`, `cloudClient.ts`, `projectReducer.ts`, `cloudClient.ts`, `InstrumentPanel.tsx`, `App.tsx`, `TimelineGrid`, `ProjectsPage`, `StudioSessionProvider.tsx`, `StorageManagerModal.tsx`, `registerPwa.ts`, `HomePage.tsx`, `studioLayoutStore.ts`, `ExportShareModal.tsx`, `BottomDock.tsx`, `fxPresets.ts`, `useAuthSync`, `NewTrackModal.tsx`, `timebase.ts`, `useStudioSession`, `AiToolsPanel.tsx`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Should `createAssetStore` be split into smaller, more focused modules?**
  _Cohesion score 0.12807881773399016 - nodes in this community are weakly interconnected._
- **Why does `sanitizeProject()` connect `projectStore.ts` to `Project`, `fx.ts`, `automation.ts`, `usePrAbPreview.ts`, `autoPitchDsp.ts`, `StudioPage.tsx`, `projectReducer.ts`, `cloudClient.ts`, `StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音`, `StorageManagerModal.tsx`, `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）`, `fxExtended.ts`, `HomePage.tsx`, `fxPresets.ts`, `Analysis`, `useAuthSync`, `aiMastering.ts`, `timebase.ts`, `git.ts`, `createPolyVoicePool`, `fork.ts`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._