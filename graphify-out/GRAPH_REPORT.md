# Graph Report - studiofork-pwa  (2026-12-24)

## Corpus Check
- 132 files · ~128,346 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 2, .jsonc 1)

## Summary
- 1502 nodes · 4028 edges · 79 communities (71 shown, 8 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 204 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d8eae8a7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Verification Plan
- seedProjects.ts
- midi.ts
- fx.ts
- Package Dependencies & Scripts
- PianoRollPanel
- automation.ts
- Milestone 0 Base UI & PWA Design Spec
- TypeScript App Configuration
- TypeScript Test Configuration
- StudioPage.tsx
- TypeScript Node Configuration
- Oxlint Linter Configuration
- SVG Favicon Brand Icon
- Apple Touch PWA Icon
- PWA 192px App Icon
- PWA 512px App Icon
- PWA Maskable 512px Icon
- Root TypeScript Project References
- Graphify Agent Instructions
- createWebAudioEngine
- audio.test.ts
- Alternatives Considered
- audio.test.ts
- index.ts
- aiSongstarterCore.ts
- NewTrackModal.tsx
- assetStore.ts
- m2.test.ts
- AutoPitchTrackStatus
- HomePage.tsx
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- createMockTransportClock
- InstrumentPanel.tsx
- StudioForkRecorderProcessor
- studio.ts
- createAutoPitchQueueController
- webMidiAdapter.ts
- AssetStorePort
- stemSplitterDsp.ts
- Tick
- synthPrimitives.ts
- cloudClient.ts
- midiExport.ts
- createWebMidiAdapter
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- AudioEnginePort
- AutoPitchLruCache
- compilerOptions
- react
- webAudioEngine.ts
- Project
- timebase.ts
- autoPitchWorker.ts
- MicRecorderPort
- AiToolsPanel.tsx
- aiMastering.ts
- createMicRecorder
- ProjectsProvider.tsx
- FxAutoPitchPanel.tsx
- Analysis
- projectStore.ts
- TransportPort
- aiSongstarter.ts
- Analysis
- createPolyVoicePool
- createMidiRecordingSession
- Alternatives Considered
- CollabForkTab.tsx
- ExportShareModal.tsx
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング
- createStemSplitterClient
- Technical Plan (Architecture)
- exportCodec.ts
- Key Decisions & Staging for Next Steps
- Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）
- studio.ts
- AudioTransportPort

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 72 edges
2. `useProjects()` - 38 edges
3. `Project` - 37 edges
4. `react` - 35 edges
5. `Tick` - 33 edges
6. `createId()` - 32 edges
7. `clampBpm()` - 32 edges
8. `useStudioSession()` - 31 edges
9. `sanitizeProject()` - 31 edges
10. `handleApiRequest()` - 28 edges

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

## Communities (79 total, 8 thin omitted)

### Community 0 - "Verification Plan"
Cohesion: 0.25
Nodes (21): Verification Plan, buildTrackChain(), createFxBranch(), syncMasterChain(), syncTrackBusFx(), updateFxBranchParams(), clampFilterHz(), computeAmpMakeupGain() (+13 more)

### Community 1 - "seedProjects.ts"
Cohesion: 0.09
Nodes (29): handleCreateClip(), handleCreatePattern(), STEP_INDICES, CATEGORIES, CategoryFilter, handleAddLoop(), cloneAutomation(), cloneAutomationLane() (+21 more)

### Community 2 - "midi.ts"
Cohesion: 0.14
Nodes (15): BLACK_PITCH_CLASSES, LENGTH_PRESETS, ActiveRecordedNote, COUNT_IN_PREROLL_MS, DEFAULT_MIDI_NOTE_VELOCITY, MAX_MIDI_NOTES_PER_CLIP, MAX_MIDI_NOTES_PER_PROJECT, MidiRecordingFinalResult (+7 more)

### Community 3 - "fx.ts"
Cohesion: 0.08
Nodes (45): AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, clamp(), clampOrDefault(), COMP_ATTACK_MS, COMP_ATTACK_SEC (+37 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.07
Nodes (36): devDependencies, @cloudflare/workers-types@^5.20261217.1, oxlint@^1.97.0, @types/node@^26.6.12, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@~7.0.2, vite@^8.4.3 (+28 more)

### Community 5 - "PianoRollPanel"
Cohesion: 0.24
Nodes (7): inferInitialBaseOctave(), PianoRollPanel(), auditionPitch(), handleCellClick(), handleShiftPitch(), clampMidiPitch(), formatMidiPitch()

### Community 6 - "automation.ts"
Cohesion: 0.17
Nodes (18): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, AutomationMobileEditor(), formatValue(), handleAddAtPlayhead(), handleAdjustValue(), clampAutomationTick(), clampAutomationValue() (+10 more)

### Community 7 - "Milestone 0 Base UI & PWA Design Spec"
Cohesion: 0.13
Nodes (16): Additive Solo-Priority Audibility (isTrackAudible), 5-Zone DAW Studio Layout & Mobile Projection, M1-M5 Incremental Roadmap, ProjectStorePort & Safe Local Persistence, PWA Offline Shell & Verification Gate, Native Dialog Shared Modals (NewTrack & ExportShare), Milestone 0 Base UI & PWA Design Spec, 3-Route AppShell & Responsive Navigation (+8 more)

### Community 8 - "TypeScript App Configuration"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 9 - "TypeScript Test Configuration"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 10 - "StudioPage.tsx"
Cohesion: 0.10
Nodes (27): AiToolsPanel, BottomDock(), ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback(), DockTabDefinition, FxAutoPitchPanel, PianoRollPanel (+19 more)

### Community 11 - "TypeScript Node Configuration"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 12 - "Oxlint Linter Configuration"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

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

### Community 20 - "createWebAudioEngine"
Cohesion: 0.15
Nodes (40): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. 480 PPQ Volume / Pan オートメーション設計, splitWindowSegments(), scheduleDrumRow(), scheduleMetronomeClick(), scheduleSynthNote(), createWebAudioEngine(), applyAutomationOps() (+32 more)

### Community 21 - "audio.test.ts"
Cohesion: 0.16
Nodes (14): MAX_RECORDING_BYTES, WAV_HEADER_BYTES, collectReferencedAssetIds(), DEFAULT_GC_GRACE_MS, REC_ASSET_PREFIX, selectOrphanRecAssets(), ASSET_DB_NAME, ASSET_DB_VERSION (+6 more)

### Community 22 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 23 - "audio.test.ts"
Cohesion: 0.14
Nodes (15): classifyMicError(), CreateMicRecorderOptions, formatMicErrorNotice(), MicRecorderError, MicRecorderErrorCode, DEFAULT_PEAK_BINS, computePeaksFromInt16Chunks(), LatencyCompensationResult (+7 more)

### Community 24 - "index.ts"
Cohesion: 0.05
Nodes (92): clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, detectVersionConflict(), INVITE_TTL_MS, isValidInviteToken(), MAX_COMMENT_BODY_CHARS (+84 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.15
Nodes (23): buildDrumGridForGenre(), ChordDegree, chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), extractBpmFromPrompt(), formatChordName() (+15 more)

### Community 26 - "NewTrackModal.tsx"
Cohesion: 0.14
Nodes (14): requestSongstarter(), SongstarterResult, NewTrackModalContent(), handleAiSubmit(), runSongstarter(), NewTrackModalProps, NewTrackModalTab, SongstarterApplyMode (+6 more)

### Community 27 - "assetStore.ts"
Cohesion: 0.13
Nodes (15): AssetStoreError, classifyIdbError(), createAssetStore(), buildProtectedSet(), deleteRecordingInternal(), evictIfOverBudget(), getDatabase(), listRecordingMetaInternal() (+7 more)

### Community 28 - "m2.test.ts"
Cohesion: 0.07
Nodes (30): AutoPitchClientOptions, getOrComputeAutoPitchBuffer(), AUTOMATION_LOOP_RAMP_SEC, analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ (+22 more)

### Community 29 - "AutoPitchTrackStatus"
Cohesion: 0.12
Nodes (6): AutoPitchClient, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchQueueController, AutoPitchTrackStatus, TrackAutoPitchParams

### Community 30 - "HomePage.tsx"
Cohesion: 0.24
Nodes (8): togglePublicProjectLike(), NewTrackModal(), FeedTrackPreviewBars(), formatSyncBadgeLabel(), HomePage(), handleSongstarterFromHome(), handleToggleFeedLike(), TrackPreviewBars()

### Community 31 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.15
Nodes (13): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる, Detailed Implementation Plan, Goals, Non-Goals (+5 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "InstrumentPanel.tsx"
Cohesion: 0.20
Nodes (5): buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS

### Community 35 - "studio.ts"
Cohesion: 0.28
Nodes (13): LiveMidiTarget, StudioSessionContext, StudioSessionContextValue, DEFAULT_PX_PER_BEAT, formatFlushErrorNotice(), MAX_PX_PER_BEAT, MIN_PX_PER_BEAT, ActiveModal (+5 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.08
Nodes (12): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), createAutoPitchLruCache(), evict() (+4 more)

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.16
Nodes (8): MinimalMIDIAccess, MinimalMIDIConnectionEvent, MinimalMIDIInput, MinimalMIDIMessageEvent, NavigatorWithMidi, WebMidiAdapter, WebMidiAdapterCallbacks, WebMidiStatus

### Community 38 - "AssetStorePort"
Cohesion: 0.15
Nodes (3): RenderProjectMixdownOptions, CreateWebAudioEngineOptions, AssetStorePort

### Community 39 - "stemSplitterDsp.ts"
Cohesion: 0.08
Nodes (31): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress (+23 more)

### Community 40 - "Tick"
Cohesion: 0.15
Nodes (11): AudioScheduledEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment, DragState (+3 more)

### Community 41 - "synthPrimitives.ts"
Cohesion: 0.13
Nodes (21): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), renderRecipe() (+13 more)

### Community 42 - "cloudClient.ts"
Cohesion: 0.11
Nodes (37): acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, cloudForkPublicProject(), CloudUser, createProjectInvite(), downloadRecordingAsset() (+29 more)

### Community 43 - "midiExport.ts"
Cohesion: 0.17
Nodes (19): buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), encodeEventsToTrackData(), encoder, encodeVlq(), exportProjectToMidi(), nextMelodicChannel() (+11 more)

### Community 44 - "createWebMidiAdapter"
Cohesion: 0.36
Nodes (7): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported()

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.17
Nodes (12): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Goals, Non-Functional Requirements, Non-Goals (+4 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "react"
Cohesion: 0.08
Nodes (26): dependencies, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, react, react-dom, react-router-dom (+18 more)

### Community 50 - "webAudioEngine.ts"
Cohesion: 0.13
Nodes (30): applyAutomationOps(), computeProjectEndTick(), createAbortError(), MIXDOWN_RELEASE_TAIL_SEC, MIXDOWN_SAMPLE_RATE, MixdownResult, renderProjectMixdown(), throwIfAborted() (+22 more)

### Community 51 - "Project"
Cohesion: 0.18
Nodes (15): handleSubmit(), ExportShareModalProps, AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES, mergeCloudProjects(), MergeCloudProjectsResult (+7 more)

### Community 52 - "timebase.ts"
Cohesion: 0.12
Nodes (31): Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Verification Plan, computeLatencyCompensation(), AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue() (+23 more)

### Community 53 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 54 - "MicRecorderPort"
Cohesion: 0.22
Nodes (3): 1. 全体アーキテクチャと M1 からの拡張境界, MicRecorderInstance, MicRecorderPort

### Community 55 - "AiToolsPanel.tsx"
Cohesion: 0.13
Nodes (12): StemSplitCancelledError, SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleRunSplitter(), formatSignedDb(), ProjectAudioClipOption (+4 more)

### Community 56 - "aiMastering.ts"
Cohesion: 0.22
Nodes (15): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MASTERING_PRESETS (+7 more)

### Community 57 - "createMicRecorder"
Cohesion: 0.28
Nodes (8): createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), stopMediaStream(), computeMaxRecordingSamples()

### Community 58 - "ProjectsProvider.tsx"
Cohesion: 0.15
Nodes (24): AutomationOverlayProps, deleteAutomationPointInLane(), countProjectMidiNotes(), deleteMidiNoteInClip(), upsertMidiNoteInClip(), initialProjectsState, ProjectAction, projectReducer() (+16 more)

### Community 59 - "FxAutoPitchPanel.tsx"
Cohesion: 0.15
Nodes (12): AMP_MODE_OPTIONS, formatAutoPitchStatus(), FX_PRESETS, FxAutoPitchPanel(), ParamControl(), ParamControlProps, SCALE_OPTIONS, AUTOPITCH_NOTE_NAMES (+4 more)

### Community 60 - "Analysis"
Cohesion: 0.29
Nodes (7): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Analysis, Ideal Final Result (IFR)

### Community 61 - "projectStore.ts"
Cohesion: 0.14
Nodes (19): Non-Functional Requirements, createSeedProjects(), DEFAULT_SEED_MIDI_NOTES, backupCorruptRaw(), classifyStorageError(), CORRUPT_BACKUP_KEY, createLocalProjectStore(), getStorage() (+11 more)

### Community 63 - "aiSongstarter.ts"
Cohesion: 0.25
Nodes (10): handleRunSongstarter(), buildTracksFromBlueprint(), createProjectFromBlueprint(), toMidiNotes(), SONGSTARTER_FOUR_BARS_TICKS, SongstarterGenre, SongstarterMood, SongstarterNoteSpec (+2 more)

### Community 64 - "Analysis"
Cohesion: 0.18
Nodes (9): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR), Key Decisions & Staging for Next Steps, Overview (+1 more)

### Community 66 - "createMidiRecordingSession"
Cohesion: 0.29
Nodes (4): compareMidiNotes(), createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote()

### Community 67 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 68 - "CollabForkTab.tsx"
Cohesion: 0.15
Nodes (13): createProjectComment(), deleteProjectComment(), fetchProjectCollab(), removeProjectCollaborator(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator() (+5 more)

### Community 69 - "ExportShareModal.tsx"
Cohesion: 0.10
Nodes (20): lucide-react, buildExportFilename(), MixdownPhase, AuthModal(), AuthModalContent(), AuthMode, ExportFormat, ExportShareModal() (+12 more)

### Community 70 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.29
Nodes (10): Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, TrackBus, FxPreset, TrackFxPatch, AutomationLane, TrackAmpParams, TrackAutomation, TrackCompressorParams (+2 more)

### Community 71 - "5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング"
Cohesion: 0.29
Nodes (7): 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ）, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, Technical Plan (Architecture), ActiveAudioSource

### Community 72 - "createStemSplitterClient"
Cohesion: 0.57
Nodes (4): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker()

### Community 73 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 74 - "exportCodec.ts"
Cohesion: 0.26
Nodes (11): @breezystack/lamejs@^1.2.7, @breezystack/lamejs, copyToOwnedUint8Array(), createAbortError(), encodeStereoMp3(), encodeStereoWav16(), padInt16ToLength(), throwIfAborted() (+3 more)

### Community 75 - "Key Decisions & Staging for Next Steps"
Cohesion: 0.40
Nodes (5): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画

### Community 76 - "Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）"
Cohesion: 0.50
Nodes (4): Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, Target Files to Create/Modify

### Community 77 - "studio.ts"
Cohesion: 0.17
Nodes (14): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, WaveformCanvasProps, AssetPeaksStatus, AudioEngineStatus, ClipKind, MAX_PROJECT_BARS, MIN_CLIP_TICKS, RecordingAssetRecord (+6 more)

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 494 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `seedProjects.ts`, `midi.ts`, `Package Dependencies & Scripts`, `automation.ts`, `StudioPage.tsx`, `NewTrackModal.tsx`, `HomePage.tsx`, `InstrumentPanel.tsx`, `studio.ts`, `cloudClient.ts`, `timebase.ts`, `AiToolsPanel.tsx`, `ProjectsProvider.tsx`, `FxAutoPitchPanel.tsx`, `CollabForkTab.tsx`, `ExportShareModal.tsx`, `studio.ts`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `seedProjects.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0945945945945946 - nodes in this community are weakly interconnected._
- **Why does `createWebAudioEngine()` connect `createWebAudioEngine` to `Verification Plan`, `fx.ts`, `StudioPage.tsx`, `m2.test.ts`, `createMockTransportClock`, `studio.ts`, `createAutoPitchQueueController`, `synthPrimitives.ts`, `webAudioEngine.ts`, `timebase.ts`, `createPolyVoicePool`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Should `midi.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13725490196078433 - nodes in this community are weakly interconnected._
- **Should `fx.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07632850241545894 - nodes in this community are weakly interconnected._