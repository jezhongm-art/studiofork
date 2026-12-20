# Graph Report - studiofork-pwa  (2026-12-20)

## Corpus Check
- 92 files · ~73,099 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1 file(s) not represented in the graph (top: (none) 1)

## Summary
- 934 nodes · 2222 edges · 49 communities (44 shown, 5 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 181 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a1844827`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- useProjects
- domain.test.ts
- react
- TransportBar.tsx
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
- ProjectsPage.tsx
- assetStore.ts
- m2.test.ts
- studio.ts
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- builtinSynthCache.ts
- TransportPort
- InstrumentPanel.tsx
- StudioForkRecorderProcessor
- RightDrawer.tsx
- createAutoPitchQueueController
- Analysis
- mergeTrackFxPatch
- sanitizeProject
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- Technical Plan (Architecture)
- Critical User Journeys (CUJs)
- Analysis
- Critical User Journeys (CUJs)
- Alternatives Considered
- Key Decisions & Staging for Next Steps
- AutoPitchLruCache
- Technical Plan (Architecture)

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 60 edges
2. `useProjects()` - 28 edges
3. `TransportPort` - 27 edges
4. `createMockTransportClock()` - 27 edges
5. `useStudioSession()` - 26 edges
6. `Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）` - 26 edges
7. `react` - 25 edges
8. `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）` - 22 edges
9. `Project` - 21 edges
10. `AudioEnginePort` - 20 edges

## Surprising Connections (you probably didn't know these)
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/audio/webAudioEngine.ts
- `2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_daw_dsp_midi.md → src/audio/webAudioEngine.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (49 total, 5 thin omitted)

### Community 0 - "useProjects"
Cohesion: 0.14
Nodes (14): 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, BottomDock(), DOCK_TABS, DockTabDefinition, formatPan(), TrackDetailSheet(), formatPan() (+6 more)

### Community 1 - "domain.test.ts"
Cohesion: 0.05
Nodes (68): 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, handleCreatePattern(), CATEGORIES, CategoryFilter, cloneClip(), cloneNotes(), clonePattern() (+60 more)

### Community 2 - "react"
Cohesion: 0.11
Nodes (14): dependencies, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, react, react-dom, react-router-dom (+6 more)

### Community 3 - "TransportBar.tsx"
Cohesion: 0.14
Nodes (10): lucide-react, NewTrackModal(), NewTrackModalContent(), handleAiPreview(), NewTrackModalProps, NewTrackModalTab, TRACK_KIND_OPTIONS, MAX_BPM (+2 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.09
Nodes (28): devDependencies, oxlint@^1.97.0, @types/node@^26.6.12, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@~7.0.2, vite@^8.4.3, vite-plugin-pwa@^2.0.0 (+20 more)

### Community 5 - "MicRecorderPort"
Cohesion: 0.22
Nodes (3): The Problem, MicRecorderInstance, MicRecorderPort

### Community 6 - "timebase.ts"
Cohesion: 0.06
Nodes (50): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, AudioScheduledEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions (+42 more)

### Community 7 - "Milestone 0 Base UI & PWA Design Spec"
Cohesion: 0.15
Nodes (16): Additive Solo-Priority Audibility (isTrackAudible), 5-Zone DAW Studio Layout & Mobile Projection, M1-M5 Incremental Roadmap, ProjectStorePort & Safe Local Persistence, PWA Offline Shell & Verification Gate, Native Dialog Shared Modals (NewTrack & ExportShare), Milestone 0 Base UI & PWA Design Spec, 3-Route AppShell & Responsive Navigation (+8 more)

### Community 8 - "TypeScript App Configuration"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 9 - "TypeScript Test Configuration"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 10 - "FxAutoPitchPanel.tsx"
Cohesion: 0.21
Nodes (14): createFxBranch(), formatAutoPitchStatus(), FxAutoPitchPanel(), SCALE_OPTIONS, AUTOPITCH_NOTE_NAMES, computeFxTopologyKey(), isAmpActive(), isCompressorActive() (+6 more)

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
Cohesion: 0.21
Nodes (30): scheduleMetronomeClick(), createWebAudioEngine(), applyTrackBusParams(), cancelActiveSources(), clearStallProbe(), computeAudioLiveTick(), disconnectNodes(), disposeTrackBus() (+22 more)

### Community 21 - "AppShell.tsx"
Cohesion: 0.21
Nodes (7): AppShell(), applyPwaUpdate(), getPwaSnapshot(), listeners, PwaSnapshot, snapshot, subscribePwa()

### Community 22 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.20
Nodes (6): Goals, Non-Functional Requirements, Non-Goals, Open Questions, Overview, StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画

### Community 23 - "audio.test.ts"
Cohesion: 0.08
Nodes (35): Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, Target Files to Create/Modify, Verification Plan, classifyMicError(), createMicRecorder(), disconnectNodesSync() (+27 more)

### Community 24 - "webAudioEngine.ts"
Cohesion: 0.11
Nodes (32): updateFxBranchParams(), DrainingBranch, FxBranch, getAudioContextConstructor(), AMP_CAB_Q, AMP_CURVE_SAMPLES, AMP_HPF_HZ, AMP_HPF_Q (+24 more)

### Community 25 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 26 - "ProjectsPage.tsx"
Cohesion: 0.14
Nodes (9): ExportFormat, ExportShareModal(), ExportShareModalContent(), ExportShareModalProps, FORMAT_OPTIONS, ModalFrame(), ModalFrameProps, formatUpdatedAt() (+1 more)

### Community 27 - "assetStore.ts"
Cohesion: 0.08
Nodes (22): CreateWebAudioEngineOptions, REC_ASSET_PREFIX, ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreError, AssetStoreErrorCode, CachedRecBufferEntry, classifyIdbError() (+14 more)

### Community 28 - "m2.test.ts"
Cohesion: 0.07
Nodes (30): Verification Plan, AutoPitchClientOptions, analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ (+22 more)

### Community 29 - "studio.ts"
Cohesion: 0.05
Nodes (35): AutoPitchClient, CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerProcessMessage (+27 more)

### Community 30 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.18
Nodes (6): 4. Web MIDI・ピアノロール・MIDI 録音とライブ FX ルーティング, Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, AudioEnginePort, TrackAmpParams, TrackCompressorParams, TrackEqParams

### Community 31 - "builtinSynthCache.ts"
Cohesion: 0.09
Nodes (27): Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache() (+19 more)

### Community 33 - "InstrumentPanel.tsx"
Cohesion: 0.18
Nodes (5): InstrumentPanel(), InstrumentView, KeySpec, OCTAVE_KEYS, PAD_LABELS

### Community 35 - "RightDrawer.tsx"
Cohesion: 0.21
Nodes (11): CollabForkTab(), formatTimestamp(), LoopsTab(), DRAWER_TABS, RightDrawer(), isEditableElement(), StudioPage(), StudioWorkspace() (+3 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.08
Nodes (12): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), createAutoPitchLruCache(), evict() (+4 more)

### Community 37 - "Analysis"
Cohesion: 0.28
Nodes (8): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, Analysis, Ideal Final Result (IFR), 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 4. 480 PPQ Volume / Pan オートメーション設計, The Problem, TrackBus

### Community 38 - "mergeTrackFxPatch"
Cohesion: 0.50
Nodes (9): clampOrDefault(), isAutoPitchScale(), isRecord(), mergeTrackFxPatch(), sanitizeTrackAmpParams(), sanitizeTrackAutoPitchParams(), sanitizeTrackCompressorParams(), sanitizeTrackEqParams() (+1 more)

### Community 39 - "sanitizeProject"
Cohesion: 0.29
Nodes (8): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音, Goals, collectScheduledEvents(), splitWindowSegments()

### Community 40 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.29
Nodes (7): Detailed Implementation Plan, Non-Functional Requirements, Non-Goals, Open Questions, Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音, Target Files to Create/Modify

### Community 41 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture)

### Community 42 - "Critical User Journeys (CUJs)"
Cohesion: 0.40
Nodes (5): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる

### Community 43 - "Analysis"
Cohesion: 0.33
Nodes (6): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Analysis, Ideal Final Result (IFR)

### Community 44 - "Critical User Journeys (CUJs)"
Cohesion: 0.40
Nodes (5): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する

### Community 45 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 46 - "Key Decisions & Staging for Next Steps"
Cohesion: 0.40
Nodes (5): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画

### Community 48 - "Technical Plan (Architecture)"
Cohesion: 0.33
Nodes (6): 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 1. 全体アーキテクチャと M1 からの拡張境界, 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ）, 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, Technical Plan (Architecture), ActiveAudioSource

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 351 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `useProjects`, `domain.test.ts`, `TransportBar.tsx`, `Package Dependencies & Scripts`, `timebase.ts`, `AppShell.tsx`, `ProjectsPage.tsx`, `studio.ts`, `InstrumentPanel.tsx`, `RightDrawer.tsx`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `TransportPort` (e.g. with `1. 4 ポート分離アーキテクチャとデータフロー` and `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）`) actually correct?**
  _`TransportPort` has 7 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `useProjects` be split into smaller, more focused modules?**
  _Cohesion score 0.1422924901185771 - nodes in this community are weakly interconnected._
- **Why does `createWebAudioEngine()` connect `createWebAudioEngine` to `useProjects`, `timebase.ts`, `FxAutoPitchPanel.tsx`, `webAudioEngine.ts`, `m2.test.ts`, `studio.ts`, `builtinSynthCache.ts`, `RightDrawer.tsx`, `createAutoPitchQueueController`, `sanitizeProject`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `createMockTransportClock()` (e.g. with `1. 4 ポート分離アーキテクチャとデータフロー` and `2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態`) actually correct?**
  _`createMockTransportClock()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `domain.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.052795031055900624 - nodes in this community are weakly interconnected._