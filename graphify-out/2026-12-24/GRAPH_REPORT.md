# Graph Report - studiofork-pwa  (2026-12-24)

## Corpus Check
- 101 files · ~87,160 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1 file(s) not represented in the graph (top: (none) 1)

## Summary
- 1060 nodes · 2682 edges · 58 communities (49 shown, 9 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 180 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2928201a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- automation.ts
- ProjectsProvider.tsx
- ErrorBoundary
- createId
- Package Dependencies & Scripts
- MicRecorderPort
- timebase.ts
- Milestone 0 Base UI & PWA Design Spec
- TypeScript App Configuration
- TypeScript Test Configuration
- FxAutoPitchPanel.tsx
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
- AppShell.tsx
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- audio.test.ts
- webAudioEngine.ts
- Alternatives Considered
- StudioPage.tsx
- assetStore.ts
- m2.test.ts
- AutoPitchTrackStatus
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- StudioSessionProvider.tsx
- TransportPort
- StudioSessionProvider
- StudioForkRecorderProcessor
- createFxBranch
- createAutoPitchQueueController
- webMidiAdapter.ts
- mergeTrackFxPatch
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- PianoRollPanel.tsx
- studio.ts
- sanitizeProject
- AutoPitchQueueController
- Technical Plan (Architecture)
- AutoPitchLruCache
- Technical Plan (Architecture)
- projectReducer.ts
- seedProjects.ts
- App.tsx
- autoPitchWorker.ts
- MicRecorderPort
- createMidiRecordingSession
- react
- scripts
- AudioTransportPort
- projectStore.ts

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 69 edges
2. `useProjects()` - 32 edges
3. `useStudioSession()` - 31 edges
4. `Tick` - 30 edges
5. `react` - 28 edges
6. `TransportPort` - 27 edges
7. `createMockTransportClock()` - 27 edges
8. `createId()` - 26 edges
9. `lucide-react` - 23 edges
10. `Project` - 22 edges

## Surprising Connections (you probably didn't know these)
- `1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/audio/webAudioEngine.ts
- `2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_daw_dsp_midi.md → src/audio/webAudioEngine.ts
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (58 total, 9 thin omitted)

### Community 0 - "automation.ts"
Cohesion: 0.05
Nodes (62): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints(), clientYToValue() (+54 more)

### Community 1 - "ProjectsProvider.tsx"
Cohesion: 0.23
Nodes (13): NewTrackModalProps, AutomationOverlayProps, ProjectsContext, ProjectsContextValue, StorageNotice, ProjectsProviderProps, AutomationLaneKind, AutomationPoint (+5 more)

### Community 3 - "createId"
Cohesion: 0.26
Nodes (13): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, Analysis, Ideal Final Result (IFR), cloneAutomation(), cloneAutomationLane(), cloneClip(), cloneNotes() (+5 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.13
Nodes (21): devDependencies, oxlint@^1.97.0, @types/node@^26.6.12, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@~7.0.2, vite@^8.4.3, vite-plugin-pwa@^2.0.0 (+13 more)

### Community 5 - "MicRecorderPort"
Cohesion: 0.17
Nodes (12): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Alternatives Weighed, Analysis, Goals vs. Non-Goals (+4 more)

### Community 6 - "timebase.ts"
Cohesion: 0.07
Nodes (37): Verification Plan, AudioScheduledEvent, collectScheduledEvents(), DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions (+29 more)

### Community 7 - "Milestone 0 Base UI & PWA Design Spec"
Cohesion: 0.13
Nodes (16): Additive Solo-Priority Audibility (isTrackAudible), 5-Zone DAW Studio Layout & Mobile Projection, M1-M5 Incremental Roadmap, ProjectStorePort & Safe Local Persistence, PWA Offline Shell & Verification Gate, Native Dialog Shared Modals (NewTrack & ExportShare), Milestone 0 Base UI & PWA Design Spec, 3-Route AppShell & Responsive Navigation (+8 more)

### Community 8 - "TypeScript App Configuration"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 9 - "TypeScript Test Configuration"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 10 - "FxAutoPitchPanel.tsx"
Cohesion: 0.24
Nodes (9): formatAutoPitchStatus(), FxAutoPitchPanel(), SCALE_OPTIONS, AUTOPITCH_NOTE_NAMES, resolveTrackAmpParams(), resolveTrackAutoPitchParams(), resolveTrackCompressorParams(), resolveTrackEqParams() (+1 more)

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
Cohesion: 0.08
Nodes (57): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. 480 PPQ Volume / Pan オートメーション設計, renderRecipe(), splitWindowSegments(), ActiveVoiceEntry, createPolyVoicePool(), evictOldestIfNeeded(), getNoiseBuffer() (+49 more)

### Community 21 - "AppShell.tsx"
Cohesion: 0.17
Nodes (8): AppShell(), applyPwaUpdate(), getPwaSnapshot(), initPwa(), listeners, PwaSnapshot, snapshot, subscribePwa()

### Community 22 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.14
Nodes (14): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Goals (+6 more)

### Community 23 - "audio.test.ts"
Cohesion: 0.07
Nodes (41): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), classifyMicError() (+33 more)

### Community 24 - "webAudioEngine.ts"
Cohesion: 0.12
Nodes (24): DrainingBranch, FxBranch, TrackBus, AMP_CAB_Q, AMP_CURVE_SAMPLES, AMP_HPF_HZ, AMP_HPF_Q, ampCurveCache (+16 more)

### Community 25 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 26 - "StudioPage.tsx"
Cohesion: 0.12
Nodes (14): ExportFormat, ExportShareModal(), ExportShareModalContent(), ExportShareModalProps, FORMAT_OPTIONS, ModalFrame(), ModalFrameProps, NewTrackModal() (+6 more)

### Community 27 - "assetStore.ts"
Cohesion: 0.08
Nodes (22): CreateWebAudioEngineOptions, REC_ASSET_PREFIX, ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreError, AssetStoreErrorCode, CachedRecBufferEntry, classifyIdbError() (+14 more)

### Community 28 - "m2.test.ts"
Cohesion: 0.09
Nodes (26): Verification Plan, AUTOMATION_LOOP_RAMP_SEC, analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ (+18 more)

### Community 29 - "AutoPitchTrackStatus"
Cohesion: 0.15
Nodes (8): AutoPitchClient, AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchWorkerPort, AutoPitchWorkerResponse, AutoPitchTrackStatus, TrackAutoPitchParams

### Community 31 - "StudioSessionProvider.tsx"
Cohesion: 0.30
Nodes (13): DockTabDefinition, LiveMidiTarget, StudioSessionContext, StudioSessionContextValue, DEFAULT_PX_PER_BEAT, StudioSessionProviderProps, ActiveModal, AssetPeaksResult (+5 more)

### Community 33 - "StudioSessionProvider"
Cohesion: 0.25
Nodes (11): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), parseMidiMessage() (+3 more)

### Community 35 - "createFxBranch"
Cohesion: 0.29
Nodes (14): createFxBranch(), updateFxBranchParams(), clamp(), computeAmpCabinetCutoffHz(), computeAmpMakeupGain(), computeAmpPreGain(), computeCompressorMakeupDb(), computeCompressorMakeupGain() (+6 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.08
Nodes (13): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), createAutoPitchLruCache(), evict() (+5 more)

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.16
Nodes (8): MinimalMIDIAccess, MinimalMIDIConnectionEvent, MinimalMIDIInput, MinimalMIDIMessageEvent, NavigatorWithMidi, WebMidiAdapter, WebMidiAdapterCallbacks, WebMidiStatus

### Community 38 - "mergeTrackFxPatch"
Cohesion: 0.50
Nodes (9): clampOrDefault(), isAutoPitchScale(), isRecord(), mergeTrackFxPatch(), sanitizeTrackAmpParams(), sanitizeTrackAutoPitchParams(), sanitizeTrackCompressorParams(), sanitizeTrackEqParams() (+1 more)

### Community 39 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.24
Nodes (10): 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ）, Detailed Implementation Plan, Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, Target Files to Create/Modify, ActiveAudioSource, TrackFxPatch, TrackAmpParams (+2 more)

### Community 40 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.10
Nodes (21): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+13 more)

### Community 41 - "PianoRollPanel.tsx"
Cohesion: 0.10
Nodes (23): BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip(), handleShiftPitch() (+15 more)

### Community 42 - "studio.ts"
Cohesion: 0.21
Nodes (13): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, AudioEngineStatus, ClipKind, MAX_PROJECT_BARS, MIN_CLIP_TICKS, RecordingAssetRecord, StepRow (+5 more)

### Community 43 - "sanitizeProject"
Cohesion: 0.16
Nodes (15): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音, Non-Functional Requirements, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, backupCorruptRaw() (+7 more)

### Community 45 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 48 - "Technical Plan (Architecture)"
Cohesion: 0.50
Nodes (4): 1. 全体アーキテクチャと M1 からの拡張境界, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, Technical Plan (Architecture)

### Community 50 - "projectReducer.ts"
Cohesion: 0.33
Nodes (10): deleteAutomationPointInLane(), countProjectMidiNotes(), deleteMidiNoteInClip(), upsertMidiNoteInClip(), ProjectAction, projectReducer(), ProjectsState, updateProject() (+2 more)

### Community 51 - "seedProjects.ts"
Cohesion: 0.14
Nodes (16): handleCreatePattern(), CATEGORIES, CategoryFilter, BuiltinDrumHit, cloneMidiNotes(), createBlankProject(), createDefaultStepPattern(), createEmptyTrack() (+8 more)

### Community 52 - "App.tsx"
Cohesion: 0.17
Nodes (10): react-router-dom@^7.18.8, react-router-dom, App(), NotFoundPage(), HomePage(), TrackPreviewBars(), formatUpdatedAt(), ProjectsPage() (+2 more)

### Community 53 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 54 - "MicRecorderPort"
Cohesion: 0.22
Nodes (3): The Problem, MicRecorderInstance, MicRecorderPort

### Community 55 - "createMidiRecordingSession"
Cohesion: 0.29
Nodes (4): compareMidiNotes(), createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote()

### Community 57 - "react"
Cohesion: 0.18
Nodes (11): dependencies, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, lucide-react, react, react-dom, ErrorBoundaryProps (+3 more)

### Community 58 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, preview, test:domain, typecheck

### Community 61 - "projectStore.ts"
Cohesion: 0.12
Nodes (14): initialProjectsState, DEFAULT_SEED_MIDI_NOTES, SEED_DEMO_IDS, assertValidTick(), CORRUPT_BACKUP_KEY, isValidOptionalBpm(), resolveDefaultStorage(), sanitizeClip() (+6 more)

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 381 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `automation.ts`, `ProjectsProvider.tsx`, `Package Dependencies & Scripts`, `timebase.ts`, `AppShell.tsx`, `StudioPage.tsx`, `StudioSessionProvider.tsx`, `PianoRollPanel.tsx`, `seedProjects.ts`, `App.tsx`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `automation.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.050560512468542665 - nodes in this community are weakly interconnected._
- **Why does `StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画` connect `StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画` to `Milestone 0 Base UI & PWA Design Spec`, `Alternatives Considered`, `Technical Plan (Architecture)`, `MicRecorderPort`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Should `Package Dependencies & Scripts` be split into smaller, more focused modules?**
  _Cohesion score 0.12648221343873517 - nodes in this community are weakly interconnected._
- **Why does `createWebAudioEngine()` connect `createWebAudioEngine` to `automation.ts`, `timebase.ts`, `FxAutoPitchPanel.tsx`, `webAudioEngine.ts`, `StudioSessionProvider.tsx`, `StudioSessionProvider`, `createFxBranch`, `createAutoPitchQueueController`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Should `timebase.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06586538461538462 - nodes in this community are weakly interconnected._