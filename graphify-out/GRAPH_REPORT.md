# Graph Report - studiofork-pwa  (2026-12-26)

## Corpus Check
- 173 files · ~212,119 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2303 nodes · 6409 edges · 109 communities (96 shown, 13 thin omitted)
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
- m7_recording_amp.test.ts
- m8_bands.test.ts
- m7_editing_export.test.ts
- createAutoPitchClient
- cloudClient.ts
- applyTrackBusParams
- ProjectsPage
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- AutoPitchLruCache
- compilerOptions
- audioFileImport.ts
- AppShell.tsx
- midiExport.ts
- automation.ts
- builtinSynthCache.ts
- fork.ts
- seedProjects.ts
- projectStore.ts
- TimelineGrid.tsx
- StudioSessionProvider.tsx
- m7_home_folders.test.ts
- stemSplitterDsp.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- TransportPort
- autoPitchWorker.ts
- AudioTransportPort
- StorageManagerModal.tsx
- AiToolsPanel.tsx
- Alternatives Considered
- CollabForkTab.tsx
- cloudSync.ts
- createMemoryStorage
- aiMastering.ts
- App.tsx
- auth.ts
- createMicRecorder
- bandFolderStore.ts
- exportCodec.ts
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- ExportShareModal.tsx
- audio.test.ts
- createMidiRecordingSession
- abort
- m3_export.test.ts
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
- useHomePreviewPlayer.ts
- constructor
- dbToLinear
- ProjectStorePort
- timebase.ts
- ExternalAssetStoragePort
- createMemoryStorage
- makeMemoryStorage
- handleAiSongstarter
- MicRecorderPort
- namRuntime.ts
- wavCodec.ts
- splitWindowSegments

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 83 edges
2. `Project` - 56 edges
3. `TimelineGrid()` - 46 edges
4. `Tick` - 43 edges
5. `sanitizeProject()` - 42 edges
6. `buildTrackFxChain()` - 41 edges
7. `useProjects()` - 40 edges
8. `react` - 40 edges
9. `handleApiRequest()` - 38 edges
10. `getWasmTableEntry()` - 38 edges

## Surprising Connections (you probably didn't know these)
- `1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/audio/webAudioEngine.ts
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (109 total, 13 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.12
Nodes (48): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+40 more)

### Community 1 - "Project"
Cohesion: 0.08
Nodes (39): HomePreviewPlayer, ProjectRowEntry, ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord() (+31 more)

### Community 2 - "createWebAudioEngine"
Cohesion: 0.22
Nodes (29): createZeroLatencySoftClipCurve(), scheduleMetronomeClick(), createWebAudioEngine(), cancelActiveSources(), clearStallProbe(), computeAudioLiveTick(), disconnectNodes(), emitFrame() (+21 more)

### Community 3 - "studio.ts"
Cohesion: 0.06
Nodes (50): AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, COMP_ATTACK_MS, COMP_ATTACK_SEC, COMP_KNEE_DB, COMP_RELEASE_MS (+42 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.06
Nodes (45): dependencies, @breezystack/lamejs@^1.2.7, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, devDependencies (+37 more)

### Community 5 - "worklet.js"
Cohesion: 0.04
Nodes (50): convertI32PairToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _fd_read(), _fd_seek(), _fd_write() (+42 more)

### Community 6 - "synthPrimitives.ts"
Cohesion: 0.18
Nodes (14): renderRecipe(), ActiveVoiceEntry, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleDrumRow(), scheduleHatCymbal(), scheduleKick() (+6 more)

### Community 7 - "Milestone 0 Base UI & PWA Design Spec"
Cohesion: 0.13
Nodes (16): Additive Solo-Priority Audibility (isTrackAudible), 5-Zone DAW Studio Layout & Mobile Projection, M1-M5 Incremental Roadmap, ProjectStorePort & Safe Local Persistence, PWA Offline Shell & Verification Gate, Native Dialog Shared Modals (NewTrack & ExportShare), Milestone 0 Base UI & PWA Design Spec, 3-Route AppShell & Responsive Navigation (+8 more)

### Community 8 - "TypeScript App Configuration"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 9 - "TypeScript Test Configuration"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 10 - "BottomDock.tsx"
Cohesion: 0.08
Nodes (23): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, AiToolsPanel, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback(), FxAutoPitchPanel (+15 more)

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
Cohesion: 0.19
Nodes (29): parseSessionCookie(), sha256Hex(), validatePassword(), validateUsername(), verifyCsrf(), AuthedUser, canAccessAsset(), createSessionForUser() (+21 more)

### Community 21 - "FxAutoPitchPanel.tsx"
Cohesion: 0.16
Nodes (33): clampOrDefault(), computeAmpCabinetCutoffHz(), finiteOrDefault(), isAmpDistortionMode(), isAutoPitchScale(), isRecord(), mergeTrackFxPatch(), resolveTrackAmpParams() (+25 more)

### Community 22 - "HomePage.tsx"
Cohesion: 0.15
Nodes (14): createBand(), deleteBand(), removeBandMember(), updateBand(), BandListItem, formatDate(), formatDateTime(), formatSyncBadgeLabel() (+6 more)

### Community 23 - "bands.ts"
Cohesion: 0.18
Nodes (22): isValidBandInviteToken(), validateBandDescription(), validateBandName(), handleCreateSubmit(), generateSessionToken(), BandAuthedUser, BandMemberRow, BandRow (+14 more)

### Community 24 - "domain/collab.ts"
Cohesion: 0.12
Nodes (34): handleCreateInvite(), buildInviteUrl(), clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, detectVersionConflict(), INVITE_TTL_MS (+26 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.11
Nodes (31): buildDrumGridForGenre(), ChordDegree, chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), extractBpmFromPrompt(), formatChordName() (+23 more)

### Community 26 - "fxAssetStore.ts"
Cohesion: 0.10
Nodes (28): handleDeleteSelectedIr(), handleDeleteSelectedNam(), handleIrFileChange(), handleNamFileChange(), updateFxWithResume(), formatMiB(), MAX_CUSTOM_ASSET_NAME_LENGTH, MAX_IR_DURATION_SEC (+20 more)

### Community 27 - "webAudioEngine.ts"
Cohesion: 0.11
Nodes (35): AutoPitchClientOptions, FxChainHandle, applyAutomationOps(), buildTrackChain(), computeProjectEndTick(), createAbortError(), getOrComputeAutoPitchBuffer(), MIXDOWN_RELEASE_TAIL_SEC (+27 more)

### Community 28 - "m2.test.ts"
Cohesion: 0.05
Nodes (46): Verification Plan, CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerProcessMessage (+38 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.08
Nodes (44): CloudStorageShardUsage, CLOUD_GC_GRACE_MS, computeUserStorageLimitBytes(), D1_SHARD_BACKENDS, D1_SHARD_SET, D1ShardBackend, extractReferencedRecAssetIdsFromPayloadJson(), isD1ShardBackend() (+36 more)

### Community 30 - "Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）"
Cohesion: 0.17
Nodes (14): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Target Files to Create/Modify, ClipVisual(), WaveformCanvas(), WaveformCanvasProps (+6 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.07
Nodes (43): lucide-react, react, react-router-dom, SongstarterResult, ModalFrame(), ModalFrameProps, NewTrackModal(), NewTrackModalProps (+35 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "Tick"
Cohesion: 0.06
Nodes (36): RawMidiEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, DragState, BLACK_PITCH_CLASSES (+28 more)

### Community 35 - "cloudClient.ts"
Cohesion: 0.10
Nodes (33): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage (+25 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.12
Nodes (6): createAutoPitchLruCache(), evict(), createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.13
Nodes (16): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+8 more)

### Community 38 - "m7_recording_amp.test.ts"
Cohesion: 0.14
Nodes (24): clampManualLatencyOffsetMs(), MAX_MANUAL_LATENCY_OFFSET_MS, MIN_MANUAL_LATENCY_OFFSET_MS, AudioInputOption, INPUT_CHANNEL_OPTIONS, LATENCY_PRESETS, LatencyCalibrationModal(), commitDraft() (+16 more)

### Community 39 - "m8_bands.test.ts"
Cohesion: 0.11
Nodes (18): destDir, srcDir, BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated, BandInvitePreview, BandMember, BandRole (+10 more)

### Community 40 - "m7_editing_export.test.ts"
Cohesion: 0.13
Nodes (35): AutomationOverlayProps, deleteAutomationPointInLane(), countProjectMidiNotes(), deleteMidiNoteInClip(), upsertMidiNoteInClip(), ProjectAction, projectReducer(), ProjectsState (+27 more)

### Community 41 - "createAutoPitchClient"
Cohesion: 0.23
Nodes (6): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer()

### Community 42 - "cloudClient.ts"
Cohesion: 0.16
Nodes (26): CloudUser, deleteCloudProject(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount(), registerAccount() (+18 more)

### Community 43 - "applyTrackBusParams"
Cohesion: 0.19
Nodes (20): decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), applyTrackBusParams(), createFxBranch(), disconnectMonitorNode() (+12 more)

### Community 44 - "ProjectsPage"
Cohesion: 0.11
Nodes (9): formatUpdatedAt(), ProjectsPage(), handleChoiceExportArchive(), handleImportArchiveFile(), handleSongstarterFromModal(), resolveProjectBandName(), SlimSeekBar(), StorageManagerModal (+1 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.10
Nodes (21): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+13 more)

### Community 46 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.13
Nodes (5): 4. Web MIDI・ピアノロール・MIDI 録音とライブ FX ルーティング, Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, The Problem, AudioEnginePort, AutomationLane

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "audioFileImport.ts"
Cohesion: 0.12
Nodes (25): AUDIO_FILE_INPUT_ACCEPT, AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, BuildImportedAudioClipParams, decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob() (+17 more)

### Community 50 - "AppShell.tsx"
Cohesion: 0.18
Nodes (9): AppShell(), syncStatusLabel(), applyPwaUpdate(), getPwaSnapshot(), initPwa(), listeners, PwaSnapshot, snapshot (+1 more)

### Community 51 - "midiExport.ts"
Cohesion: 0.26
Nodes (15): buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), encodeEventsToTrackData(), encoder, encodeVlq(), exportProjectToMidi(), ExportProjectToMidiOptions (+7 more)

### Community 52 - "automation.ts"
Cohesion: 0.14
Nodes (22): AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), valueToY(), handleAddAtPlayhead(), handleAdjustValue() (+14 more)

### Community 53 - "builtinSynthCache.ts"
Cohesion: 0.20
Nodes (12): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), computePeaksFromSamples() (+4 more)

### Community 54 - "fork.ts"
Cohesion: 0.36
Nodes (9): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, sanitizeBandId(), cloneAutomation(), cloneAutomationLane(), cloneClip(), cloneNotes(), clonePattern(), cloneTrack() (+1 more)

### Community 55 - "seedProjects.ts"
Cohesion: 0.12
Nodes (17): BuiltinDrumHit, cloneMidiNotes(), createDefaultStepPattern(), createSeedProjects(), DEFAULT_SEED_MIDI_NOTES, makeSteps(), MOCK_LOOPS, MockLoopItem (+9 more)

### Community 56 - "projectStore.ts"
Cohesion: 0.19
Nodes (19): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, Non-Functional Requirements, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, WindowSegment, isRecord(), sanitizeAutomationLane(), sanitizeTrackAutomation(), backupCorruptRaw() (+11 more)

### Community 57 - "TimelineGrid.tsx"
Cohesion: 0.11
Nodes (21): TimelineGrid(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback(), finishClipDrag(), finishRulerScrub(), getTickFromClientX(), handleClipPointerDown() (+13 more)

### Community 58 - "StudioSessionProvider.tsx"
Cohesion: 0.28
Nodes (15): DockTabDefinition, CopiedClipState, LiveMidiTarget, StudioSessionContext, StudioSessionContextValue, DEFAULT_PX_PER_BEAT, ActiveModal, AssetPeaksResult (+7 more)

### Community 59 - "m7_home_folders.test.ts"
Cohesion: 0.28
Nodes (13): BandFolderGroup, collectBandFolders(), getCanonicalSeedFingerprints(), GroupedBandProjects, groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH, MAX_PROJECT_TITLE_LENGTH (+5 more)

### Community 60 - "stemSplitterDsp.ts"
Cohesion: 0.06
Nodes (38): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), PendingJob, SplitAudioResult, SplitStemOutput, StemSplitCancelledError (+30 more)

### Community 61 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.17
Nodes (12): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる, Detailed Implementation Plan, Goals, Non-Goals (+4 more)

### Community 63 - "autoPitchWorker.ts"
Cohesion: 0.13
Nodes (3): AutoPitchClient, AutoPitchQueueController, AutoPitchTrackStatus

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.12
Nodes (25): CloudStorageUsage, fetchCloudStorageUsage(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), QUALITY_OPTIONS, StorageManagerModal() (+17 more)

### Community 66 - "AiToolsPanel.tsx"
Cohesion: 0.11
Nodes (18): requestSongstarter(), NewTrackModalContent(), handleAiSubmit(), runSongstarter(), AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleRunSongstarter() (+10 more)

### Community 67 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 68 - "CollabForkTab.tsx"
Cohesion: 0.11
Nodes (8): deleteProjectComment(), fetchProjectCollab(), CollabForkTab(), handleDeleteComment(), handleRemoveCollaborator(), formatShortTime(), formatTimestamp(), RightDrawer()

### Community 69 - "cloudSync.ts"
Cohesion: 0.19
Nodes (12): AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES (+4 more)

### Community 71 - "aiMastering.ts"
Cohesion: 0.22
Nodes (15): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MASTERING_PRESET_LIST (+7 more)

### Community 72 - "App.tsx"
Cohesion: 0.18
Nodes (9): App(), BandInvitePage, InvitePage, NotFoundPage(), RouteLoadingFallback(), StudioPage, ErrorBoundary, ErrorBoundaryProps (+1 more)

### Community 73 - "auth.ts"
Cohesion: 0.20
Nodes (14): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), hashPassword(), hexToBytes(), isSecureRequest(), PBKDF2_ITERATIONS, SESSION_COOKIE_NAME (+6 more)

### Community 74 - "createMicRecorder"
Cohesion: 0.10
Nodes (22): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), CreateMicRecorderOptions (+14 more)

### Community 75 - "bandFolderStore.ts"
Cohesion: 0.42
Nodes (12): useBandFolders(), addBandFolder(), emitChange(), getBandFoldersSnapshot(), listeners, loadBandFolders(), normalizeFolderList(), removeBandFolder() (+4 more)

### Community 76 - "exportCodec.ts"
Cohesion: 0.27
Nodes (11): @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), isLikelyMp3Bytes(), padInt16ToLength() (+3 more)

### Community 77 - "AssetStorePort"
Cohesion: 0.15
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

### Community 81 - "ExportShareModal.tsx"
Cohesion: 0.14
Nodes (15): encodeStereoWav16(), MixdownPhase, ExportFormat, ExportScope, ExportShareModal(), ExportShareModalContent(), handleSubmit(), ExportShareModalProps (+7 more)

### Community 82 - "audio.test.ts"
Cohesion: 0.12
Nodes (16): AssetStoreError, classifyIdbError(), createAssetStore(), buildProtectedSet(), deleteRecordingInternal(), evictIfOverBudget(), getDatabase(), listRecordingMetaInternal() (+8 more)

### Community 83 - "createMidiRecordingSession"
Cohesion: 0.29
Nodes (4): compareMidiNotes(), createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote()

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "m3_export.test.ts"
Cohesion: 0.28
Nodes (5): parseChannelEvents(), ParsedTrackEvent, parseMtrkChunks(), readAscii(), readVlq()

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 88 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.14
Nodes (12): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR), Key Decisions & Staging for Next Steps (+4 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "FxAutoPitchPanel.tsx"
Cohesion: 0.07
Nodes (48): ALL_OFF_PATCH, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS, CABINET_MODEL_OPTIONS, FX_PRESETS, FxPreset, PHASER_STAGE_OPTIONS, REVERB_MODE_OPTIONS (+40 more)

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 94 - "assertAlive"
Cohesion: 0.33
Nodes (6): assertAlive(), dispose(), expectedSampleRate(), freeScratch(), prewarm(), reset()

### Community 95 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 96 - "useHomePreviewPlayer.ts"
Cohesion: 0.39
Nodes (7): computePreviewTotalTicks(), preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, downloadRecordingAsset()

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 100 - "timebase.ts"
Cohesion: 0.08
Nodes (36): LoopsTab(), ClipDragSession, TimelineGridProps, TransportBar(), commitBpm(), transportSyncLabel(), cloneClipForPaste(), cloneStepPattern() (+28 more)

### Community 104 - "handleAiSongstarter"
Cohesion: 0.67
Nodes (3): extractJsonFromAiOutput(), handleAiSongstarter(), runWithTimeout()

### Community 108 - "MicRecorderPort"
Cohesion: 0.11
Nodes (14): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+6 more)

### Community 109 - "namRuntime.ts"
Cohesion: 0.15
Nodes (9): BuildTrackFxChainOptions, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, NamNodeHandle, namWorkletContexts (+1 more)

### Community 110 - "wavCodec.ts"
Cohesion: 0.10
Nodes (28): Verification Plan, buildImportedAudioClipMeta(), encodeStemToWav(), computeLatencyCompensation(), computePeaksFromInt16Chunks(), createWavHeader(), DEFAULT_SILENCE_MIN_KEEP_SEC, DEFAULT_SILENCE_PAD_SEC (+20 more)

### Community 112 - "splitWindowSegments"
Cohesion: 0.17
Nodes (11): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 4. 480 PPQ Volume / Pan オートメーション設計, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, Technical Plan (Architecture), splitWindowSegments(), createPolyVoicePool() (+3 more)

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 705 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `StudioPage.tsx` to `fxGraphBuilder.ts`, `Package Dependencies & Scripts`, `BottomDock.tsx`, `HomePage.tsx`, `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）`, `Tick`, `cloudClient.ts`, `m7_recording_amp.test.ts`, `m7_editing_export.test.ts`, `cloudClient.ts`, `AppShell.tsx`, `automation.ts`, `StudioSessionProvider.tsx`, `StorageManagerModal.tsx`, `AiToolsPanel.tsx`, `CollabForkTab.tsx`, `cloudSync.ts`, `App.tsx`, `bandFolderStore.ts`, `ExportShareModal.tsx`, `useHomePreviewPlayer.ts`, `timebase.ts`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1207843137254902 - nodes in this community are weakly interconnected._
- **Why does `Project` connect `Project` to `studio.ts`, `aiSongstarterCore.ts`, `webAudioEngine.ts`, `StudioPage.tsx`, `Tick`, `cloudClient.ts`, `m8_bands.test.ts`, `m7_editing_export.test.ts`, `cloudClient.ts`, `midiExport.ts`, `fork.ts`, `seedProjects.ts`, `projectStore.ts`, `StudioSessionProvider.tsx`, `m7_home_folders.test.ts`, `StorageManagerModal.tsx`, `cloudSync.ts`, `AssetStorePort`, `ExportShareModal.tsx`, `m3_export.test.ts`, `useHomePreviewPlayer.ts`, `MicRecorderPort`, `wavCodec.ts`, `splitWindowSegments`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `sanitizeProject()` (e.g. with `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）` and `Verification Plan`) actually correct?**
  _`sanitizeProject()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `Project` be split into smaller, more focused modules?**
  _Cohesion score 0.08080808080808081 - nodes in this community are weakly interconnected._