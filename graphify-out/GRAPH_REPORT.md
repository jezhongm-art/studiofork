# Graph Report - studiofork-pwa  (2026-12-26)

## Corpus Check
- 161 files · ~192,716 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2111 nodes · 5866 edges · 114 communities (102 shown, 12 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 266 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `42e03b10`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- AssetStorePort
- runSchedulerTick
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
- handleApiRequest
- aiSongstarterCore.ts
- fxAssetStore.ts
- auth.ts
- autoPitchDsp.ts
- audioObjectStorage.ts
- timebase.ts
- StudioPage.tsx
- createMockTransportClock
- Tick
- StudioForkRecorderProcessor
- StudioSessionProvider.tsx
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
- AutomationOverlay.tsx
- resolveTrackAmpParams
- MicRecorderPort
- createAutoPitchClient
- projectStore.ts
- TimelineGrid.tsx
- ProjectsProvider.tsx
- createWebAudioEngine
- stemSplitterDsp.ts
- createSeedProjects
- TransportPort
- autoPitchWorker.ts
- AudioTransportPort
- Alternatives Considered
- AiToolsPanel.tsx
- exportCodec.ts
- CollabForkTab.tsx
- AppShell.tsx
- cloudClient.ts
- aiMastering.ts
- App.tsx
- domain/collab.ts
- createMicRecorder
- assetStore.ts
- stemSplitterWorker.ts
- m7_recording_amp.test.ts
- _strftime
- asyncLoad
- ExceptionInfo
- ExportShareModal.tsx
- createAssetStore
- NewTrackModal.tsx
- abort
- m8_bands.test.ts
- fx-dynamics-processor.js
- builtinSynthCache.ts
- 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング
- intArrayFromString
- m2.test.ts
- automation.ts
- callRuntimeCallbacks
- clipEdit.ts
- assertAlive
- getEnvStrings
- copy-nam-assets.mjs
- constructor
- dbToLinear
- m3_cloud.test.ts
- TransportBar.tsx
- createStemSplitterClient
- autoPitchWorker.ts
- fork.ts
- m7_home_folders.test.ts
- createMidiRecordingSession
- createAutoPitchLruCache
- Alternatives Considered
- MicRecorderPort
- namRuntime.ts
- react
- RightDrawer
- createPolyVoicePool
- AutoPitchWorkerPort

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 79 edges
2. `Project` - 47 edges
3. `Tick` - 41 edges
4. `buildTrackFxChain()` - 41 edges
5. `TimelineGrid()` - 41 edges
6. `sanitizeProject()` - 39 edges
7. `react` - 39 edges
8. `useProjects()` - 38 edges
9. `getWasmTableEntry()` - 38 edges
10. `FxAutoPitchPanel()` - 37 edges

## Surprising Connections (you probably didn't know these)
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/audio/webAudioEngine.ts
- `2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_daw_dsp_midi.md → src/audio/webAudioEngine.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (114 total, 12 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.11
Nodes (53): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+45 more)

### Community 1 - "AssetStorePort"
Cohesion: 0.15
Nodes (3): RenderProjectMixdownOptions, CreateWebAudioEngineOptions, AssetStorePort

### Community 2 - "runSchedulerTick"
Cohesion: 0.24
Nodes (21): cancelActiveSources(), clearStallProbe(), computeAudioLiveTick(), emitFrame(), emitSnapshot(), engageFallbackClock(), ensureAudioContext(), handleVisibilityChange() (+13 more)

### Community 3 - "studio.ts"
Cohesion: 0.05
Nodes (57): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, COMP_ATTACK_MS, COMP_ATTACK_SEC, COMP_KNEE_DB (+49 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.06
Nodes (40): @breezystack/lamejs@^1.2.7, @happysoftware/nam-web@^0.2.0, devDependencies, @cloudflare/workers-types@^5.20261217.1, oxlint@^1.97.0, @types/node@^26.6.12, @types/react@^19.3.3, @types/react-dom@^19.3.0 (+32 more)

### Community 5 - "worklet.js"
Cohesion: 0.04
Nodes (50): convertI32PairToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _fd_read(), _fd_seek(), _fd_write() (+42 more)

### Community 6 - "synthPrimitives.ts"
Cohesion: 0.16
Nodes (16): renderRecipe(), ActiveVoiceEntry, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleDrumRow(), scheduleHatCymbal(), scheduleKick() (+8 more)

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
Cohesion: 0.06
Nodes (20): Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, Target Files to Create/Modify, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, AiToolsPanel, BottomDock(), BottomDockProps (+12 more)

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
Cohesion: 0.17
Nodes (28): parseSessionCookie(), sha256Hex(), validatePassword(), validateUsername(), AuthedUser, canAccessAsset(), createSessionForUser(), extractJsonFromAiOutput() (+20 more)

### Community 21 - "FxAutoPitchPanel.tsx"
Cohesion: 0.06
Nodes (50): ALL_OFF_PATCH, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS, CABINET_MODEL_OPTIONS, FX_PRESETS, FxPreset, PHASER_STAGE_OPTIONS, REVERB_MODE_OPTIONS (+42 more)

### Community 22 - "HomePage.tsx"
Cohesion: 0.16
Nodes (17): createBand(), deleteBand(), removeBandMember(), updateBand(), validateBandDescription(), validateBandName(), sanitizeFolderName(), BandListItem (+9 more)

### Community 23 - "bands.ts"
Cohesion: 0.24
Nodes (17): isValidBandInviteToken(), BandAuthedUser, BandMemberRow, BandRow, buildBandSummary(), fetchBandSummary(), handleAcceptBandInvite(), handleCreateBand() (+9 more)

### Community 24 - "handleApiRequest"
Cohesion: 0.23
Nodes (19): ProjectCollabSnapshot, ProjectComment, PublicFeedItem, generateSessionToken(), CollabAuthedUser, getProjectAccess(), handleAcceptInvite(), handleCloudForkPublicProject() (+11 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.12
Nodes (29): requestSongstarter(), buildDrumGridForGenre(), ChordDegree, chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), extractBpmFromPrompt() (+21 more)

### Community 26 - "fxAssetStore.ts"
Cohesion: 0.10
Nodes (28): handleDeleteSelectedIr(), handleDeleteSelectedNam(), handleIrFileChange(), handleNamFileChange(), updateFxWithResume(), formatMiB(), MAX_CUSTOM_ASSET_NAME_LENGTH, MAX_IR_DURATION_SEC (+20 more)

### Community 27 - "auth.ts"
Cohesion: 0.18
Nodes (15): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), hashPassword(), hexToBytes(), isSecureRequest(), PBKDF2_ITERATIONS, SESSION_COOKIE_NAME (+7 more)

### Community 28 - "autoPitchDsp.ts"
Cohesion: 0.11
Nodes (22): analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ, AUTOPITCH_HOP_SEC, AUTOPITCH_MAX_SHIFT_SEMITONES (+14 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.14
Nodes (16): Env, handlePutAssetChunk(), AudioAssetRow, checkQuotaForAddition(), CompleteAssetParams, completeAssetUpload(), getStorageBackend(), MAX_ASSET_BYTES (+8 more)

### Community 30 - "timebase.ts"
Cohesion: 0.17
Nodes (18): Verification Plan, computeLatencyCompensation(), LatencyCompensationResult, MAX_LATENCY_COMPENSATION_SEC, MAX_RECORDING_BYTES, MAX_RECORDING_DURATION_SEC, MAX_TOTAL_LATENCY_COMPENSATION_SEC, TrimmedInt16Chunks (+10 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.10
Nodes (31): LatencyCalibrationModal(), ModalFrame(), NewTrackModal(), DRAWER_TABS, DrawerTabDefinition, RightDrawerProps, shouldPollCollabProject(), ExportShareModal (+23 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.24
Nodes (7): createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "Tick"
Cohesion: 0.09
Nodes (20): RawMidiEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, WindowSegment, AutomationWindowSegment, ActiveRecordedNote, COUNT_IN_PREROLL_MS (+12 more)

### Community 35 - "StudioSessionProvider.tsx"
Cohesion: 0.21
Nodes (18): MicRecorderError, StudioPage(), CopiedClipState, LiveMidiTarget, StudioSessionContext, StudioSessionContextValue, DEFAULT_PX_PER_BEAT, formatFlushErrorNotice() (+10 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.13
Nodes (15): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+7 more)

### Community 38 - "seedProjects.ts"
Cohesion: 0.17
Nodes (11): BuiltinDrumHit, cloneMidiNotes(), createDefaultStepPattern(), createEmptyTrack(), createSeedProjects(), makeSteps(), MOCK_LOOPS, MockLoopItem (+3 more)

### Community 39 - "projectReducer.ts"
Cohesion: 0.15
Nodes (23): deleteAutomationPointInLane(), upsertAutomationPointInLane(), sanitizeProjectTitle(), moveClipToTick(), countProjectMidiNotes(), deleteMidiNoteInClip(), upsertMidiNoteInClip(), ProjectAction (+15 more)

### Community 40 - "Tick"
Cohesion: 0.10
Nodes (31): Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, lucide-react, ContextAdaptiveEditor(), PianoRollPanel, AutomationMobileEditor(), formatValue(), MixerPanel(), BLACK_PITCH_CLASSES (+23 more)

### Community 41 - "midiExport.ts"
Cohesion: 0.25
Nodes (16): buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), encodeEventsToTrackData(), encoder, encodeVlq(), exportProjectToMidi(), ExportProjectToMidiOptions (+8 more)

### Community 42 - "cloudClient.ts"
Cohesion: 0.15
Nodes (27): CloudUser, deleteCloudProject(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount(), putCloudProject() (+19 more)

### Community 43 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 44 - "ProjectsPage.tsx"
Cohesion: 0.12
Nodes (15): computePreviewTotalTicks(), preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, downloadRecordingAsset(), formatUpdatedAt() (+7 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.18
Nodes (11): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Goals, Non-Functional Requirements, Non-Goals (+3 more)

### Community 46 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.15
Nodes (4): 4. Web MIDI・ピアノロール・MIDI 録音とライブ FX ルーティング, Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, The Problem, AudioEnginePort

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 50 - "webAudioEngine.ts"
Cohesion: 0.11
Nodes (31): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. 480 PPQ Volume / Pan オートメーション設計, BuildTrackFxChainOptions, FxChainHandle, NamNodeHandle, computeProjectEndTick(), createAbortError(), MIXDOWN_RELEASE_TAIL_SEC (+23 more)

### Community 51 - "bandFolderStore.ts"
Cohesion: 0.42
Nodes (12): useBandFolders(), addBandFolder(), emitChange(), getBandFoldersSnapshot(), listeners, loadBandFolders(), normalizeFolderList(), removeBandFolder() (+4 more)

### Community 52 - "AutomationOverlay.tsx"
Cohesion: 0.18
Nodes (16): AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue(), DragState, valueToY(), handleAddAtPlayhead() (+8 more)

### Community 53 - "resolveTrackAmpParams"
Cohesion: 0.21
Nodes (28): clampOrDefault(), computeAmpCabinetCutoffHz(), finiteOrDefault(), isAmpDistortionMode(), isRecord(), mergeTrackFxPatch(), resolveTrackAmpParams(), round1() (+20 more)

### Community 54 - "MicRecorderPort"
Cohesion: 0.11
Nodes (19): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Alternatives Weighed, Analysis, Goals vs. Non-Goals (+11 more)

### Community 55 - "createAutoPitchClient"
Cohesion: 0.13
Nodes (15): AutoPitchClientOptions, createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), getOrComputeAutoPitchBuffer() (+7 more)

### Community 56 - "projectStore.ts"
Cohesion: 0.10
Nodes (24): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音, Non-Functional Requirements, DEFAULT_SEED_MIDI_NOTES, assertValidTick() (+16 more)

### Community 57 - "TimelineGrid.tsx"
Cohesion: 0.08
Nodes (27): Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, handleAddLoop(), ClipVisual(), TimelineGrid(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback(), finishClipDrag() (+19 more)

### Community 58 - "ProjectsProvider.tsx"
Cohesion: 0.22
Nodes (15): AutomationOverlayProps, ProjectsContext, ProjectsContextValue, StorageNotice, ProjectsProviderProps, AutomationLaneKind, AutomationPoint, Clip (+7 more)

### Community 59 - "createWebAudioEngine"
Cohesion: 0.25
Nodes (22): decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), createWebAudioEngine(), applyAutomationOps(), applyTrackBusParams() (+14 more)

### Community 60 - "stemSplitterDsp.ts"
Cohesion: 0.17
Nodes (14): applyMaskAndSynthesize(), buildBandWeights(), ensureFftTables(), fftRadix2(), getHannWindow(), median11(), splitAudioStems(), analyzeFrameIntoSlot() (+6 more)

### Community 61 - "createSeedProjects"
Cohesion: 0.17
Nodes (12): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる, Detailed Implementation Plan, Goals, Non-Goals (+4 more)

### Community 63 - "autoPitchWorker.ts"
Cohesion: 0.12
Nodes (6): AutoPitchClient, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchQueueController, AutoPitchTrackStatus, TrackAutoPitchParams

### Community 65 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 66 - "AiToolsPanel.tsx"
Cohesion: 0.14
Nodes (14): SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleRunSongstarter(), formatSignedDb(), ProjectAudioClipOption, SplitterSourceMode (+6 more)

### Community 67 - "exportCodec.ts"
Cohesion: 0.18
Nodes (12): buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeStereoMp3(), padInt16ToLength(), sanitizeFilenameSegment(), throwIfAborted(), parseChannelEvents() (+4 more)

### Community 68 - "CollabForkTab.tsx"
Cohesion: 0.17
Nodes (10): createProjectComment(), deleteProjectComment(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator(), handleSubmitComment(), formatShortTime() (+2 more)

### Community 69 - "AppShell.tsx"
Cohesion: 0.16
Nodes (13): AppShell(), syncStatusLabel(), AuthModal(), AuthModalContent(), AuthMode, applyPwaUpdate(), getPwaSnapshot(), initPwa() (+5 more)

### Community 70 - "cloudClient.ts"
Cohesion: 0.14
Nodes (26): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, cloudForkPublicProject(), createBandInvite(), createProjectInvite() (+18 more)

### Community 71 - "aiMastering.ts"
Cohesion: 0.24
Nodes (14): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MasteringPresetProfile (+6 more)

### Community 72 - "App.tsx"
Cohesion: 0.11
Nodes (16): dependencies, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, react-dom, react-router-dom, App() (+8 more)

### Community 73 - "domain/collab.ts"
Cohesion: 0.20
Nodes (15): clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, detectVersionConflict(), INVITE_TTL_MS, isValidInviteToken(), MAX_COMMENT_BODY_CHARS (+7 more)

### Community 74 - "createMicRecorder"
Cohesion: 0.13
Nodes (22): encodeStereoWav16(), classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers() (+14 more)

### Community 75 - "assetStore.ts"
Cohesion: 0.21
Nodes (11): collectReferencedAssetIds(), DEFAULT_GC_GRACE_MS, REC_ASSET_PREFIX, selectOrphanRecAssets(), ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreErrorCode, CachedRecBufferEntry (+3 more)

### Community 76 - "stemSplitterWorker.ts"
Cohesion: 0.13
Nodes (17): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress (+9 more)

### Community 77 - "m7_recording_amp.test.ts"
Cohesion: 0.22
Nodes (11): clampManualLatencyOffsetMs(), commitDraft(), initialProjectsState, AUDIO_CALIBRATION_STORAGE_KEY, AudioCalibrationData, computeTapCalibrationOffsetMs(), loadManualLatencyOffsetMs(), resolveDefaultStorage() (+3 more)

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
Nodes (14): MixdownPhase, ExportFormat, ExportScope, ExportShareModal(), ExportShareModalContent(), handleSubmit(), ExportShareModalProps, FORMAT_OPTIONS (+6 more)

### Community 82 - "createAssetStore"
Cohesion: 0.12
Nodes (16): AssetStoreError, classifyIdbError(), createAssetStore(), buildProtectedSet(), deleteRecordingInternal(), evictIfOverBudget(), getDatabase(), listRecordingMetaInternal() (+8 more)

### Community 83 - "NewTrackModal.tsx"
Cohesion: 0.14
Nodes (13): SongstarterResult, NewTrackModalContent(), handleAiSubmit(), runSongstarter(), NewTrackModalProps, NewTrackModalTab, SongstarterApplyMode, TRACK_KIND_OPTIONS (+5 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "m8_bands.test.ts"
Cohesion: 0.17
Nodes (14): BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated, BandMember, BandRole, BandValidationResult, buildBandInviteUrl(), MAX_BAND_DESCRIPTION_LENGTH (+6 more)

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "builtinSynthCache.ts"
Cohesion: 0.20
Nodes (12): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), computePeaksFromSamples() (+4 more)

### Community 88 - "5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング"
Cohesion: 0.18
Nodes (11): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Analysis, Ideal Final Result (IFR), 1. 全体アーキテクチャと M1 からの拡張境界, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ） (+3 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "m2.test.ts"
Cohesion: 0.14
Nodes (7): clamp(), computeCompressorMakeupDb(), computeCompressorMakeupGain(), DEFAULT_AMP_PARAMS, DEFAULT_AUTOPITCH_PARAMS, DEFAULT_COMP_PARAMS, DEFAULT_EQ_PARAMS

### Community 91 - "automation.ts"
Cohesion: 0.27
Nodes (12): Verification Plan, applyAutomationOps(), buildTrackChain(), AUTOMATION_LOOP_RAMP_SEC, AutomationRampOp, evaluateAutomation(), isRecord(), planAutomationRamps() (+4 more)

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 93 - "clipEdit.ts"
Cohesion: 0.23
Nodes (12): ClipDragSession, cloneClipForPaste(), cloneStepPattern(), getAudioClipSourceDurationSec(), getAudioClipWaveformRange(), getSafeSourceOffsetSec(), MagneticDragOptions, MagneticDragResult (+4 more)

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
Cohesion: 0.27
Nodes (9): handleSubmit(), AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES, mergeCloudProjects(), sliceBlobToChunkRanges(), validatePassword() (+1 more)

### Community 100 - "TransportBar.tsx"
Cohesion: 0.12
Nodes (7): TransportBar(), commitBpm(), transportSyncLabel(), formatTimecode(), SUPPORTED_TIME_SIGNATURES, MAX_PX_PER_BEAT, MIN_PX_PER_BEAT

### Community 101 - "createStemSplitterClient"
Cohesion: 0.27
Nodes (7): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), StemSplitCancelledError, handleRunSplitter(), stripFileExtension()

### Community 102 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 103 - "fork.ts"
Cohesion: 0.30
Nodes (11): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, sanitizeBandId(), cloneAutomation(), cloneAutomationLane(), cloneClip(), cloneNotes(), clonePattern(), cloneTrack() (+3 more)

### Community 104 - "m7_home_folders.test.ts"
Cohesion: 0.36
Nodes (9): collectBandFolders(), getCanonicalSeedFingerprints(), groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH, MAX_PROJECT_TITLE_LENGTH, projectContentFingerprint(), sortByUpdatedDesc() (+1 more)

### Community 105 - "createMidiRecordingSession"
Cohesion: 0.29
Nodes (4): compareMidiNotes(), createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote()

### Community 107 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 108 - "MicRecorderPort"
Cohesion: 0.22
Nodes (3): The Problem, MicRecorderInstance, MicRecorderPort

### Community 109 - "namRuntime.ts"
Cohesion: 0.28
Nodes (7): createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, namWorkletContexts, namWorkletLoading

### Community 110 - "react"
Cohesion: 0.25
Nodes (5): react, MAX_MANUAL_LATENCY_OFFSET_MS, MIN_MANUAL_LATENCY_OFFSET_MS, LatencyCalibrationModalProps, ModalFrameProps

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 639 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `fxGraphBuilder.ts`, `Package Dependencies & Scripts`, `BottomDock.tsx`, `HomePage.tsx`, `StudioPage.tsx`, `StudioSessionProvider.tsx`, `Tick`, `cloudClient.ts`, `ProjectsPage.tsx`, `bandFolderStore.ts`, `AutomationOverlay.tsx`, `TimelineGrid.tsx`, `ProjectsProvider.tsx`, `AiToolsPanel.tsx`, `CollabForkTab.tsx`, `AppShell.tsx`, `cloudClient.ts`, `App.tsx`, `ExportShareModal.tsx`, `NewTrackModal.tsx`, `TransportBar.tsx`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11298701298701298 - nodes in this community are weakly interconnected._
- **Why does `createWebAudioEngine()` connect `createWebAudioEngine` to `fxGraphBuilder.ts`, `runSchedulerTick`, `synthPrimitives.ts`, `timebase.ts`, `createMockTransportClock`, `StudioSessionProvider.tsx`, `webAudioEngine.ts`, `resolveTrackAmpParams`, `createAutoPitchClient`, `automation.ts`, `namRuntime.ts`, `createPolyVoicePool`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Should `studio.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.054354178842782 - nodes in this community are weakly interconnected._
- **Why does `TimelineGrid()` connect `TimelineGrid.tsx` to `fxGraphBuilder.ts`, `StudioPage.tsx`, `Tick`, `midiExport.ts`, `webAudioEngine.ts`, `AutomationOverlay.tsx`, `createWebAudioEngine`, `TransportBar.tsx`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._