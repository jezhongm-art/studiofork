# Graph Report - studiofork-pwa  (2026-12-20)

## Corpus Check
- 92 files · ~72,843 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1 file(s) not represented in the graph (top: (none) 1)

## Summary
- 933 nodes · 2215 edges · 50 communities (42 shown, 8 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 181 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a1844827`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- useProjects
- domain.test.ts
- App.tsx
- TransportBar.tsx
- Package Dependencies & Scripts
- MicRecorderPort
- createMockTransportClock
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- TypeScript App Configuration
- TypeScript Test Configuration
- StudioSessionProvider.tsx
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
- TimelineGrid.tsx
- createMemoryStorage
- audio.test.ts
- webAudioEngine.ts
- react
- ProjectsPage.tsx
- assetStore.ts
- autoPitchDsp.ts
- AutoPitchTrackStatus
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- builtinSynthCache.ts
- TransportPort
- InstrumentPanel.tsx
- StudioForkRecorderProcessor
- RightDrawer.tsx
- createAutoPitchClient
- timebase.ts
- createMicRecorder
- sanitizeProject
- createAutoPitchQueueController
- autoPitchClient.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- autoPitchWorker.ts
- scheduler.ts
- Alternatives Considered
- createAutoPitchLruCache
- AutoPitchLruCache
- Technical Plan (Architecture)
- AudioTransportPort

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 59 edges
2. `useProjects()` - 28 edges
3. `createMockTransportClock()` - 27 edges
4. `TransportPort` - 27 edges
5. `useStudioSession()` - 26 edges
6. `Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）` - 26 edges
7. `react` - 25 edges
8. `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）` - 22 edges
9. `Project` - 21 edges
10. `lucide-react` - 20 edges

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

## Communities (50 total, 8 thin omitted)

### Community 0 - "useProjects"
Cohesion: 0.16
Nodes (15): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, BottomDock(), DOCK_TABS, DockTabDefinition, formatPan(), TrackDetailSheet() (+7 more)

### Community 1 - "domain.test.ts"
Cohesion: 0.05
Nodes (72): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, CreateWebAudioEngineOptions, handleCreatePattern(), CATEGORIES, CategoryFilter, handleAddLoop(), cloneClip(), cloneNotes() (+64 more)

### Community 2 - "App.tsx"
Cohesion: 0.17
Nodes (7): App(), NotFoundPage(), ErrorBoundary, NewTrackModal(), HomePage(), TrackPreviewBars(), StudioPage()

### Community 3 - "TransportBar.tsx"
Cohesion: 0.11
Nodes (12): NewTrackModalContent(), handleAiPreview(), NewTrackModalProps, NewTrackModalTab, TRACK_KIND_OPTIONS, TransportBar(), commitBpm(), formatTimecode() (+4 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.05
Nodes (42): dependencies, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, devDependencies, oxlint@^1.97.0, @types/node@^26.6.12 (+34 more)

### Community 5 - "MicRecorderPort"
Cohesion: 0.11
Nodes (13): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+5 more)

### Community 6 - "createMockTransportClock"
Cohesion: 0.13
Nodes (16): 1. 4 ポート分離アーキテクチャとデータフロー, 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture), createMockTransportClock() (+8 more)

### Community 7 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.05
Nodes (40): Additive Solo-Priority Audibility (isTrackAudible), 5-Zone DAW Studio Layout & Mobile Projection, M1-M5 Incremental Roadmap, ProjectStorePort & Safe Local Persistence, PWA Offline Shell & Verification Gate, Native Dialog Shared Modals (NewTrack & ExportShare), Milestone 0 Base UI & PWA Design Spec, 3-Route AppShell & Responsive Navigation (+32 more)

### Community 8 - "TypeScript App Configuration"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 9 - "TypeScript Test Configuration"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 10 - "StudioSessionProvider.tsx"
Cohesion: 0.35
Nodes (11): StudioSessionContext, StudioSessionContextValue, DEFAULT_PX_PER_BEAT, formatFlushErrorNotice(), StudioSessionProvider(), ActiveModal, AssetPeaksResult, DockTab (+3 more)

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
Cohesion: 0.09
Nodes (47): 4. 480 PPQ Volume / Pan オートメーション設計, ActiveVoiceEntry, createPolyVoicePool(), evictOldestIfNeeded(), getNoiseBuffer(), midiPitchToHz(), noiseBufferCache, scheduleDrumPad() (+39 more)

### Community 21 - "TimelineGrid.tsx"
Cohesion: 0.27
Nodes (9): Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, lucide-react, ClipVisual(), TimelineGrid(), TrackKindIcon(), WaveformCanvas(), WaveformCanvasProps, ticksToPx() (+1 more)

### Community 23 - "audio.test.ts"
Cohesion: 0.15
Nodes (17): Verification Plan, classifyMicError(), CreateMicRecorderOptions, formatMicErrorNotice(), MicRecorderErrorCode, computeMaxRecordingSamples(), computePeaksFromInt16Chunks(), createWavHeader() (+9 more)

### Community 24 - "webAudioEngine.ts"
Cohesion: 0.07
Nodes (58): Verification Plan, createFxBranch(), updateFxBranchParams(), DrainingBranch, FxBranch, TrackBus, formatAutoPitchStatus(), FxAutoPitchPanel() (+50 more)

### Community 25 - "react"
Cohesion: 0.25
Nodes (5): react, ErrorBoundaryProps, ErrorBoundaryState, AI_TOOL_LABELS, AiToolKind

### Community 26 - "ProjectsPage.tsx"
Cohesion: 0.12
Nodes (11): ExportFormat, ExportShareModal(), ExportShareModalContent(), ExportShareModalProps, FORMAT_OPTIONS, ModalFrame(), ModalFrameProps, formatUpdatedAt() (+3 more)

### Community 27 - "assetStore.ts"
Cohesion: 0.07
Nodes (24): DEFAULT_GC_GRACE_MS, REC_ASSET_PREFIX, ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreError, AssetStoreErrorCode, CachedRecBufferEntry, classifyIdbError() (+16 more)

### Community 28 - "autoPitchDsp.ts"
Cohesion: 0.12
Nodes (21): analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ, AUTOPITCH_HOP_SEC, AUTOPITCH_MAX_SHIFT_SEMITONES (+13 more)

### Community 29 - "AutoPitchTrackStatus"
Cohesion: 0.14
Nodes (3): AutoPitchClient, AutoPitchQueueController, AutoPitchTrackStatus

### Community 30 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.16
Nodes (8): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. Web MIDI・ピアノロール・MIDI 録音とライブ FX ルーティング, Analysis, Ideal Final Result (IFR), Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, The Problem, AudioEnginePort

### Community 31 - "builtinSynthCache.ts"
Cohesion: 0.21
Nodes (12): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), renderRecipe() (+4 more)

### Community 33 - "InstrumentPanel.tsx"
Cohesion: 0.18
Nodes (5): InstrumentPanel(), InstrumentView, KeySpec, OCTAVE_KEYS, PAD_LABELS

### Community 35 - "RightDrawer.tsx"
Cohesion: 0.26
Nodes (8): react-router-dom, CollabForkTab(), formatTimestamp(), LoopsTab(), DRAWER_TABS, DrawerTabDefinition, RightDrawer(), useStudioSession()

### Community 36 - "createAutoPitchClient"
Cohesion: 0.21
Nodes (7): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), buildAutoPitchCacheKey()

### Community 37 - "timebase.ts"
Cohesion: 0.17
Nodes (22): computeLatencyCompensation(), handleRulerClick(), initialProjectsState, ProjectAction, projectReducer(), updateProject(), updateTrack(), assertValidTick() (+14 more)

### Community 38 - "createMicRecorder"
Cohesion: 0.24
Nodes (9): createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), MicRecorderError, stopMediaStream() (+1 more)

### Community 39 - "sanitizeProject"
Cohesion: 0.21
Nodes (13): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音, Detailed Implementation Plan, Goals (+5 more)

### Community 40 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 41 - "autoPitchClient.ts"
Cohesion: 0.18
Nodes (7): AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchWorkerPort, AutoPitchWorkerResponse, isWithinAutoPitchDurationLimit(), TrackAutoPitchParams

### Community 42 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.18
Nodes (9): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる, Non-Goals, Open Questions, Overview (+1 more)

### Community 43 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 44 - "scheduler.ts"
Cohesion: 0.29
Nodes (10): AudioScheduledEvent, collectScheduledEvents(), DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions, WindowSegment (+2 more)

### Community 45 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 48 - "Technical Plan (Architecture)"
Cohesion: 0.29
Nodes (7): 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 1. 全体アーキテクチャと M1 からの拡張境界, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ）, 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, Technical Plan (Architecture), ActiveAudioSource

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 351 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `useProjects`, `domain.test.ts`, `App.tsx`, `TransportBar.tsx`, `Package Dependencies & Scripts`, `StudioSessionProvider.tsx`, `TimelineGrid.tsx`, `ProjectsPage.tsx`, `InstrumentPanel.tsx`, `RightDrawer.tsx`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `createMockTransportClock()` (e.g. with `1. 4 ポート分離アーキテクチャとデータフロー` and `2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態`) actually correct?**
  _`createMockTransportClock()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `domain.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05276907001044932 - nodes in this community are weakly interconnected._
- **Why does `createWebAudioEngine()` connect `createWebAudioEngine` to `useProjects`, `createMockTransportClock`, `StudioSessionProvider.tsx`, `webAudioEngine.ts`, `createAutoPitchClient`, `timebase.ts`, `scheduler.ts`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `TransportPort` (e.g. with `1. 4 ポート分離アーキテクチャとデータフロー` and `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）`) actually correct?**
  _`TransportPort` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Should `TransportBar.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.11052631578947368 - nodes in this community are weakly interconnected._