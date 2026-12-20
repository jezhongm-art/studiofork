# Graph Report - studiofork-pwa  (2026-12-20)

## Corpus Check
- 79 files · ~48,456 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1 file(s) not represented in the graph (top: (none) 1)

## Summary
- 618 nodes · 1417 edges · 35 communities (27 shown, 8 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 81 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `401d6ca8`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- DAW Studio Workspace UI
- domain.test.ts
- AppShell.tsx
- lucide-react
- Package Dependencies & Scripts
- TransportPort
- webAudioEngine.ts
- Milestone 0 Architecture & Specs
- TypeScript App Configuration
- TypeScript Test Configuration
- react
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
- AudioTransportPort
- App.tsx
- builtinSynthCache.ts
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- lucide-react
- ProjectsPage.tsx
- AssetStorePort
- Analysis
- Key Decisions & Staging for Next Steps
- AudioEnginePort
- MicRecorderPort
- ExportShareModal.tsx
- StudioForkRecorderProcessor
- createMemoryStorage

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 37 edges
2. `useProjects()` - 28 edges
3. `createMockTransportClock()` - 27 edges
4. `TransportPort` - 25 edges
5. `useStudioSession()` - 24 edges
6. `react` - 24 edges
7. `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）` - 22 edges
8. `clampBpm()` - 20 edges
9. `Project` - 19 edges
10. `lucide-react` - 19 edges

## Surprising Connections (you probably didn't know these)
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）` --references--> `RecordingAssetRecord`  [INFERRED]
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

## Communities (35 total, 8 thin omitted)

### Community 0 - "DAW Studio Workspace UI"
Cohesion: 0.06
Nodes (46): ExportShareModal(), BottomDock(), DOCK_TABS, DockTabDefinition, formatPan(), TrackDetailSheet(), InstrumentPanel(), InstrumentView (+38 more)

### Community 1 - "domain.test.ts"
Cohesion: 0.05
Nodes (74): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, handleCreatePattern(), STEP_INDICES, CATEGORIES, CategoryFilter, handleAddLoop(), cloneClip(), cloneNotes() (+66 more)

### Community 2 - "AppShell.tsx"
Cohesion: 0.19
Nodes (8): AppShell(), applyPwaUpdate(), getPwaSnapshot(), initPwa(), listeners, PwaSnapshot, snapshot, subscribePwa()

### Community 3 - "lucide-react"
Cohesion: 0.23
Nodes (7): NewTrackModal(), NewTrackModalContent(), handleAiPreview(), NewTrackModalProps, NewTrackModalTab, TRACK_KIND_OPTIONS, TrackKind

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.08
Nodes (30): react-dom@^19.3.1, devDependencies, oxlint@^1.97.0, @types/node@^26.6.12, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@~7.0.2, vite@^8.4.3 (+22 more)

### Community 6 - "webAudioEngine.ts"
Cohesion: 0.08
Nodes (48): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Goals vs. Non-Goals, AudioScheduledEvent, collectScheduledEvents(), DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent (+40 more)

### Community 7 - "Milestone 0 Architecture & Specs"
Cohesion: 0.13
Nodes (16): Additive Solo-Priority Audibility (isTrackAudible), 5-Zone DAW Studio Layout & Mobile Projection, M1-M5 Incremental Roadmap, ProjectStorePort & Safe Local Persistence, PWA Offline Shell & Verification Gate, Native Dialog Shared Modals (NewTrack & ExportShare), Milestone 0 Base UI & PWA Design Spec, 3-Route AppShell & Responsive Navigation (+8 more)

### Community 8 - "TypeScript App Configuration"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 9 - "TypeScript Test Configuration"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 10 - "react"
Cohesion: 0.33
Nodes (5): react, ErrorBoundaryProps, ErrorBoundaryState, WaveformCanvasProps, AssetPeaksStatus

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
Cohesion: 0.10
Nodes (41): renderRecipe(), ActiveVoiceEntry, createPolyVoicePool(), evictOldestIfNeeded(), getNoiseBuffer(), midiPitchToHz(), noiseBufferCache, scheduleDrumPad() (+33 more)

### Community 22 - "App.tsx"
Cohesion: 0.19
Nodes (4): App(), NotFoundPage(), ErrorBoundary, HomePage()

### Community 23 - "builtinSynthCache.ts"
Cohesion: 0.24
Nodes (10): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), computePeaksFromSamples() (+2 more)

### Community 24 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.07
Nodes (30): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持） (+22 more)

### Community 25 - "lucide-react"
Cohesion: 0.33
Nodes (6): dependencies, lucide-react@^1.94.0, react@^19.3.1, react-router-dom@^7.18.8, lucide-react, react-router-dom

### Community 26 - "ProjectsPage.tsx"
Cohesion: 0.24
Nodes (4): ModalFrame(), ModalFrameProps, formatUpdatedAt(), ProjectsPage()

### Community 27 - "AssetStorePort"
Cohesion: 0.29
Nodes (3): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, CreateWebAudioEngineOptions, AssetStorePort

### Community 28 - "Analysis"
Cohesion: 0.33
Nodes (6): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Analysis, Ideal Final Result (IFR)

### Community 29 - "Key Decisions & Staging for Next Steps"
Cohesion: 0.50
Nodes (4): Alternatives Weighed, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画

### Community 32 - "ExportShareModal.tsx"
Cohesion: 0.29
Nodes (4): ExportFormat, ExportShareModalContent(), ExportShareModalProps, FORMAT_OPTIONS

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 246 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画` connect `StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画` to `Milestone 0 Architecture & Specs`, `MicRecorderPort`?**
  _High betweenness centrality (0.102) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `createMockTransportClock()` (e.g. with `1. 4 ポート分離アーキテクチャとデータフロー` and `2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態`) actually correct?**
  _`createMockTransportClock()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `DAW Studio Workspace UI` be split into smaller, more focused modules?**
  _Cohesion score 0.05789473684210526 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `DAW Studio Workspace UI`, `domain.test.ts`, `AppShell.tsx`, `lucide-react`, `Package Dependencies & Scripts`, `webAudioEngine.ts`, `App.tsx`, `lucide-react`, `ProjectsPage.tsx`, `ExportShareModal.tsx`?**
  _High betweenness centrality (0.089) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `TransportPort` (e.g. with `1. 4 ポート分離アーキテクチャとデータフロー` and `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）`) actually correct?**
  _`TransportPort` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Should `domain.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05304982817869416 - nodes in this community are weakly interconnected._