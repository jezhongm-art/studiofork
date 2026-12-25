# Graph Report - studiofork-pwa  (2026-12-26)

## Corpus Check
- 162 files · ~193,903 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2116 nodes · 5875 edges · 91 communities (81 shown, 10 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 266 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `42e03b10`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- AssetStorePort
- createWebAudioEngine
- fx.ts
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
- auth.ts
- m2.test.ts
- audioObjectStorage.ts
- wavCodec.ts
- StudioPage.tsx
- createMockTransportClock
- timebase.ts
- StudioForkRecorderProcessor
- studio.ts
- createAutoPitchQueueController
- webMidiAdapter.ts
- seedProjects.ts
- projectReducer.ts
- Tick
- midiExport.ts
- cloudClient.ts
- Technical Plan (Architecture)
- ProjectsPage.tsx
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- AutoPitchLruCache
- compilerOptions
- createMemoryStorage
- webAudioEngine.ts
- bandFolderStore.ts
- automation.ts
- MicRecorderPort
- projectStore.ts
- TimelineGrid.tsx
- ProjectsProvider.tsx
- createSeedProjects
- TransportPort
- autoPitchWorker.ts
- AudioTransportPort
- Alternatives Considered
- CollabForkTab.tsx
- AppShell.tsx
- cloudClient.ts
- App.tsx
- createMicRecorder
- assetStore.ts
- stemSplitterDsp.ts
- m7_recording_amp.test.ts
- _strftime
- asyncLoad
- ExceptionInfo
- ExportShareModal.tsx
- createAssetStore
- createMemoryStorage
- abort
- fx-dynamics-processor.js
- builtinSynthCache.ts
- 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング
- intArrayFromString
- sanitizeProject
- callRuntimeCallbacks
- assertAlive
- getEnvStrings
- copy-nam-assets.mjs
- constructor
- dbToLinear
- m3_cloud.test.ts
- AiToolsPanel.tsx
- fork.ts

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 79 edges
2. `Project` - 47 edges
3. `buildTrackFxChain()` - 41 edges
4. `TimelineGrid()` - 41 edges
5. `Tick` - 41 edges
6. `react` - 39 edges
7. `sanitizeProject()` - 39 edges
8. `getWasmTableEntry()` - 38 edges
9. `useProjects()` - 38 edges
10. `FxAutoPitchPanel()` - 37 edges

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

## Communities (91 total, 10 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.14
Nodes (45): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+37 more)

### Community 1 - "AssetStorePort"
Cohesion: 0.15
Nodes (3): RenderProjectMixdownOptions, CreateWebAudioEngineOptions, AssetStorePort

### Community 2 - "createWebAudioEngine"
Cohesion: 0.13
Nodes (49): decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), buildTrackChain(), scheduleMetronomeClick(), createWebAudioEngine() (+41 more)

### Community 3 - "fx.ts"
Cohesion: 0.06
Nodes (68): AMP_CAB_Q, AMP_CURVE_SAMPLES, AMP_DC_BLOCK_HZ, AMP_HPF_HZ, AMP_HPF_Q, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES (+60 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.05
Nodes (46): dependencies, @breezystack/lamejs@^1.2.7, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, devDependencies (+38 more)

### Community 5 - "worklet.js"
Cohesion: 0.04
Nodes (50): convertI32PairToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _fd_read(), _fd_seek(), _fd_write() (+42 more)

### Community 6 - "synthPrimitives.ts"
Cohesion: 0.16
Nodes (13): ActiveVoiceEntry, createPolyVoicePool(), evictOldestIfNeeded(), getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleHatCymbal(), scheduleKick() (+5 more)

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
Nodes (23): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, AiToolsPanel, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS (+15 more)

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
Nodes (29): buildSessionCookie(), parseSessionCookie(), validatePassword(), validateUsername(), AuthedUser, canAccessAsset(), createSessionForUser(), extractJsonFromAiOutput() (+21 more)

### Community 21 - "FxAutoPitchPanel.tsx"
Cohesion: 0.06
Nodes (65): formatAutoPitchStatus(), formatNamStatus(), ParamControl(), ParamControlProps, ALL_OFF_PATCH, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS, CABINET_MODEL_OPTIONS (+57 more)

### Community 22 - "HomePage.tsx"
Cohesion: 0.10
Nodes (23): createBand(), deleteBand(), removeBandMember(), updateBand(), BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated, BandMember (+15 more)

### Community 23 - "bands.ts"
Cohesion: 0.19
Nodes (20): isValidBandInviteToken(), validateBandDescription(), validateBandName(), handleCreateSubmit(), BandAuthedUser, BandMemberRow, BandRow, buildBandSummary() (+12 more)

### Community 24 - "domain/collab.ts"
Cohesion: 0.12
Nodes (33): handleCreateInvite(), buildInviteUrl(), clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, detectVersionConflict(), INVITE_TTL_MS (+25 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.08
Nodes (41): requestSongstarter(), NewTrackModalContent(), handleAiSubmit(), runSongstarter(), handleRunSongstarter(), buildTracksFromBlueprint(), createProjectFromBlueprint(), toMidiNotes() (+33 more)

### Community 26 - "fxAssetStore.ts"
Cohesion: 0.10
Nodes (28): handleDeleteSelectedIr(), handleDeleteSelectedNam(), handleIrFileChange(), handleNamFileChange(), updateFxWithResume(), formatMiB(), MAX_CUSTOM_ASSET_NAME_LENGTH, MAX_IR_DURATION_SEC (+20 more)

### Community 27 - "auth.ts"
Cohesion: 0.15
Nodes (18): buildClearSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), PBKDF2_ITERATIONS, SESSION_COOKIE_NAME (+10 more)

### Community 28 - "m2.test.ts"
Cohesion: 0.07
Nodes (38): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. 480 PPQ Volume / Pan オートメーション設計, Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, Verification Plan, splitWindowSegments(), TrackBus, AUTOMATION_LOOP_RAMP_SEC, analyzeMonophonicPitch() (+30 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.15
Nodes (15): AudioAssetRow, checkQuotaForAddition(), CompleteAssetParams, completeAssetUpload(), createAssetReadStream(), getStorageBackend(), MAX_ASSET_BYTES, MAX_CHUNK_BYTES (+7 more)

### Community 30 - "wavCodec.ts"
Cohesion: 0.13
Nodes (21): copyToOwnedUint8Array(), createAbortError(), encodeStereoMp3(), encodeStereoWav16(), padInt16ToLength(), throwIfAborted(), encodeStemToWav(), computePeaksFromInt16Chunks() (+13 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.08
Nodes (30): DRAWER_TABS, DrawerTabDefinition, RightDrawer(), RightDrawerProps, shouldPollCollabProject(), ExportShareModal, isEditableElement(), StudioPage() (+22 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "timebase.ts"
Cohesion: 0.09
Nodes (32): MicRecorderError, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment, DragState (+24 more)

### Community 35 - "studio.ts"
Cohesion: 0.16
Nodes (30): AutomationOverlayProps, ProjectsContextValue, CopiedClipState, LiveMidiTarget, StudioSessionContext, StudioSessionContextValue, DEFAULT_PX_PER_BEAT, ActiveModal (+22 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.12
Nodes (6): createAutoPitchLruCache(), evict(), createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.06
Nodes (32): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+24 more)

### Community 38 - "seedProjects.ts"
Cohesion: 0.18
Nodes (13): BUILTIN_AUDIO_RECIPES, BuiltinAudioRecipe, BuiltinDrumHit, cloneMidiNotes(), createDefaultStepPattern(), createSeedProjects(), makeSteps(), MOCK_LOOPS (+5 more)

### Community 39 - "projectReducer.ts"
Cohesion: 0.14
Nodes (24): deleteAutomationPointInLane(), BandFolderGroup, GroupedBandProjects, countProjectMidiNotes(), deleteMidiNoteInClip(), ProjectAction, projectReducer(), ProjectsState (+16 more)

### Community 40 - "Tick"
Cohesion: 0.13
Nodes (21): BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip(), handleShiftPitch() (+13 more)

### Community 41 - "midiExport.ts"
Cohesion: 0.16
Nodes (20): buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), encodeEventsToTrackData(), encoder, encodeVlq(), exportProjectToMidi(), ExportProjectToMidiOptions (+12 more)

### Community 42 - "cloudClient.ts"
Cohesion: 0.14
Nodes (28): CloudUser, deleteCloudProject(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount(), putCloudProject() (+20 more)

### Community 43 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 44 - "ProjectsPage.tsx"
Cohesion: 0.09
Nodes (21): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, downloadRecordingAsset() (+13 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.09
Nodes (23): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+15 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 50 - "webAudioEngine.ts"
Cohesion: 0.06
Nodes (48): AutoPitchClientOptions, createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), renderRecipe() (+40 more)

### Community 51 - "bandFolderStore.ts"
Cohesion: 0.22
Nodes (23): collectBandFolders(), getCanonicalSeedFingerprints(), groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH, MAX_PROJECT_TITLE_LENGTH, projectContentFingerprint(), sanitizeFolderName() (+15 more)

### Community 52 - "automation.ts"
Cohesion: 0.20
Nodes (15): AutomationMobileEditor(), formatValue(), handleAddAtPlayhead(), handleAdjustValue(), AutomationWindowSegment, clampAutomationValue(), formatPan(), getDefaultAutomationValue() (+7 more)

### Community 54 - "MicRecorderPort"
Cohesion: 0.11
Nodes (14): The Problem, 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Goals vs. Non-Goals (+6 more)

### Community 56 - "projectStore.ts"
Cohesion: 0.13
Nodes (22): Verification Plan, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Non-Functional Requirements, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, DEFAULT_SEED_MIDI_NOTES, assertValidTick(), rebaseAudioAnchor(), backupCorruptRaw() (+14 more)

### Community 57 - "TimelineGrid.tsx"
Cohesion: 0.06
Nodes (40): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), valueToY() (+32 more)

### Community 58 - "ProjectsProvider.tsx"
Cohesion: 0.19
Nodes (11): createBlankProject(), createEmptyTrack(), canRedoProject(), canUndoProject(), ProjectsContext, StorageNotice, ProjectsProvider(), ProjectsProviderProps (+3 more)

### Community 61 - "createSeedProjects"
Cohesion: 0.15
Nodes (13): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる, Detailed Implementation Plan, Goals, Non-Goals (+5 more)

### Community 63 - "autoPitchWorker.ts"
Cohesion: 0.07
Nodes (15): AutoPitchClient, CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerProcessMessage (+7 more)

### Community 65 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 68 - "CollabForkTab.tsx"
Cohesion: 0.17
Nodes (9): react-router-dom, createProjectComment(), deleteProjectComment(), CollabForkTab(), handleDeleteComment(), handleRemoveCollaborator(), handleSubmitComment(), formatShortTime() (+1 more)

### Community 69 - "AppShell.tsx"
Cohesion: 0.17
Nodes (12): AppShell(), syncStatusLabel(), AuthModal(), AuthModalContent(), AuthMode, applyPwaUpdate(), getPwaSnapshot(), listeners (+4 more)

### Community 70 - "cloudClient.ts"
Cohesion: 0.13
Nodes (28): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, cloudForkPublicProject(), createBandInvite(), createProjectInvite() (+20 more)

### Community 72 - "App.tsx"
Cohesion: 0.15
Nodes (10): App(), BandInvitePage, InvitePage, NotFoundPage(), RouteLoadingFallback(), StudioPage, ErrorBoundary, ErrorBoundaryProps (+2 more)

### Community 74 - "createMicRecorder"
Cohesion: 0.16
Nodes (15): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), CreateMicRecorderOptions (+7 more)

### Community 75 - "assetStore.ts"
Cohesion: 0.19
Nodes (12): collectReferencedAssetIds(), DEFAULT_GC_GRACE_MS, REC_ASSET_PREFIX, selectOrphanRecAssets(), ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreErrorCode, CachedRecBufferEntry (+4 more)

### Community 76 - "stemSplitterDsp.ts"
Cohesion: 0.06
Nodes (38): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), PendingJob, SplitAudioResult, SplitStemOutput, StemSplitCancelledError (+30 more)

### Community 77 - "m7_recording_amp.test.ts"
Cohesion: 0.21
Nodes (12): clampManualLatencyOffsetMs(), computeLatencyCompensation(), LatencyCalibrationModal(), commitDraft(), AUDIO_CALIBRATION_STORAGE_KEY, AudioCalibrationData, computeTapCalibrationOffsetMs(), loadManualLatencyOffsetMs() (+4 more)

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
Cohesion: 0.09
Nodes (31): buildExportFilename(), sanitizeFilenameSegment(), MixdownPhase, ExportFormat, ExportScope, ExportShareModal(), ExportShareModalContent(), handleSubmit() (+23 more)

### Community 82 - "createAssetStore"
Cohesion: 0.12
Nodes (16): AssetStoreError, classifyIdbError(), createAssetStore(), buildProtectedSet(), deleteRecordingInternal(), evictIfOverBudget(), getDatabase(), listRecordingMetaInternal() (+8 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "builtinSynthCache.ts"
Cohesion: 0.24
Nodes (10): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), computePeaksFromSamples() (+2 more)

### Community 88 - "5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング"
Cohesion: 0.20
Nodes (10): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, Analysis, Ideal Final Result (IFR), 1. 全体アーキテクチャと M1 からの拡張境界, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ）, 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持） (+2 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "sanitizeProject"
Cohesion: 0.22
Nodes (5): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音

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

### Community 99 - "m3_cloud.test.ts"
Cohesion: 0.24
Nodes (9): handleSubmit(), AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES, MergeCloudProjectsResult, validatePassword(), validateUsername() (+1 more)

### Community 100 - "AiToolsPanel.tsx"
Cohesion: 0.05
Nodes (27): lucide-react, react, SongstarterResult, LatencyCalibrationModalProps, ModalFrameProps, NewTrackModalProps, NewTrackModalTab, SongstarterApplyMode (+19 more)

### Community 103 - "fork.ts"
Cohesion: 0.24
Nodes (10): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, sanitizeBandId(), cloneAutomation(), cloneAutomationLane(), cloneClip(), cloneNotes(), clonePattern(), cloneTrack() (+2 more)

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 640 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createAssetStore()` connect `createAssetStore` to `AssetStorePort`, `ProjectsPage.tsx`, `assetStore.ts`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14492753623188406 - nodes in this community are weakly interconnected._
- **Why does `createWebAudioEngine()` connect `createWebAudioEngine` to `fxGraphBuilder.ts`, `fx.ts`, `synthPrimitives.ts`, `BottomDock.tsx`, `m2.test.ts`, `createMockTransportClock`, `timebase.ts`, `studio.ts`, `webAudioEngine.ts`, `projectStore.ts`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Should `createWebAudioEngine` be split into smaller, more focused modules?**
  _Cohesion score 0.13010204081632654 - nodes in this community are weakly interconnected._
- **Why does `react` connect `AiToolsPanel.tsx` to `Package Dependencies & Scripts`, `BottomDock.tsx`, `FxAutoPitchPanel.tsx`, `HomePage.tsx`, `StudioPage.tsx`, `studio.ts`, `Tick`, `cloudClient.ts`, `ProjectsPage.tsx`, `bandFolderStore.ts`, `automation.ts`, `TimelineGrid.tsx`, `ProjectsProvider.tsx`, `CollabForkTab.tsx`, `AppShell.tsx`, `cloudClient.ts`, `App.tsx`, `ExportShareModal.tsx`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._