# Graph Report - studiofork-pwa  (2026-12-24)

## Corpus Check
- 118 files · ~106,330 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: (none) 2, .jsonc 1)

## Summary
- 1298 nodes · 3400 edges · 61 communities (50 shown, 11 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 204 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5e17cb49`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- m2.test.ts
- studio.ts
- synthPrimitives.ts
- fx.ts
- Package Dependencies & Scripts
- midi.ts
- timebase.ts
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
- createWebAudioEngine
- App.tsx
- Alternatives Considered
- audio.test.ts
- index.ts
- createAutoPitchQueueController
- HomePage.tsx
- assetStore.ts
- m2.test.ts
- AutoPitchTrackStatus
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- midiExport.ts
- TransportPort
- InstrumentPanel.tsx
- StudioForkRecorderProcessor
- createWebMidiAdapter
- createAutoPitchClient
- webMidiAdapter.ts
- StudioPage.tsx
- createAutoPitchLruCache
- createMidiRecordingSession
- Tick
- AuthSyncProvider.tsx
- ExportShareModal.tsx
- AutoPitchQueueController
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- AudioEnginePort
- AutoPitchLruCache
- compilerOptions
- AppShell.tsx
- webAudioEngine.ts
- react
- TransportBar.tsx
- autoPitchWorker.ts
- MicRecorderPort
- createMemoryStorage
- createMicRecorder
- m3_export.test.ts
- AudioTransportPort
- Analysis
- sanitizeProject

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 70 edges
2. `Project` - 36 edges
3. `useProjects()` - 34 edges
4. `Tick` - 33 edges
5. `react` - 32 edges
6. `useStudioSession()` - 31 edges
7. `clampBpm()` - 28 edges
8. `TransportPort` - 27 edges
9. `createMockTransportClock()` - 27 edges
10. `createId()` - 26 edges

## Surprising Connections (you probably didn't know these)
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換` --references--> `TrackBus`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/audio/webAudioEngine.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (61 total, 11 thin omitted)

### Community 0 - "m2.test.ts"
Cohesion: 0.10
Nodes (37): Verification Plan, applyAutomationOps(), buildTrackChain(), createFxBranch(), syncTrackBusFx(), updateFxBranchParams(), AMP_MODE_OPTIONS, formatAutoPitchStatus() (+29 more)

### Community 1 - "studio.ts"
Cohesion: 0.05
Nodes (86): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, AutomationOverlayProps, DockTabDefinition, FxPreset, handleCreateClip(), handleCreatePattern(), CATEGORIES, CategoryFilter (+78 more)

### Community 2 - "synthPrimitives.ts"
Cohesion: 0.10
Nodes (22): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), ActiveVoiceEntry (+14 more)

### Community 3 - "fx.ts"
Cohesion: 0.07
Nodes (47): AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, clamp(), clampOrDefault(), COMP_ATTACK_MS, COMP_ATTACK_SEC (+39 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.06
Nodes (44): dependencies, @breezystack/lamejs@^1.2.7, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, devDependencies, @cloudflare/workers-types@^5.20261217.1 (+36 more)

### Community 5 - "midi.ts"
Cohesion: 0.14
Nodes (14): BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, clampMidiPitch(), COUNT_IN_PREROLL_MS, DEFAULT_MIDI_NOTE_VELOCITY, formatMidiPitch(), MAX_MIDI_NOTES_PER_CLIP (+6 more)

### Community 6 - "timebase.ts"
Cohesion: 0.05
Nodes (61): 1. 4 ポート分離アーキテクチャとデータフロー, 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Technical Plan (Architecture) (+53 more)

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
Cohesion: 0.13
Nodes (20): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング, BottomDock(), ContextAdaptiveEditor(), DOCK_TABS, TrackDetailSheet(), AutomationMobileEditor() (+12 more)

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
Cohesion: 0.17
Nodes (37): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. 480 PPQ Volume / Pan オートメーション設計, splitWindowSegments(), scheduleMetronomeClick(), createWebAudioEngine(), applyAutomationOps(), applyTrackBusParams(), cancelActiveSources() (+29 more)

### Community 21 - "App.tsx"
Cohesion: 0.16
Nodes (8): App(), NotFoundPage(), ErrorBoundary, formatUpdatedAt(), ProjectsPage(), syncStatusText(), StudioPage(), ProjectsProvider()

### Community 22 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 23 - "audio.test.ts"
Cohesion: 0.15
Nodes (22): Verification Plan, classifyMicError(), CreateMicRecorderOptions, formatMicErrorNotice(), MicRecorderErrorCode, computePeaksFromSamples(), DEFAULT_PEAK_BINS, computeLatencyCompensation() (+14 more)

### Community 24 - "index.ts"
Cohesion: 0.08
Nodes (58): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie() (+50 more)

### Community 25 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 26 - "HomePage.tsx"
Cohesion: 0.17
Nodes (9): NewTrackModal(), NewTrackModalContent(), handleAiPreview(), NewTrackModalProps, NewTrackModalTab, TRACK_KIND_OPTIONS, formatSyncBadgeLabel(), HomePage() (+1 more)

### Community 27 - "assetStore.ts"
Cohesion: 0.06
Nodes (29): RenderProjectMixdownOptions, CreateWebAudioEngineOptions, DEFAULT_GC_GRACE_MS, REC_ASSET_PREFIX, selectOrphanRecAssets(), ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreError (+21 more)

### Community 28 - "m2.test.ts"
Cohesion: 0.12
Nodes (18): AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ, AUTOPITCH_HOP_SEC, AUTOPITCH_MAX_SHIFT_SEMITONES, AUTOPITCH_SCALE_INTERVALS (+10 more)

### Community 29 - "AutoPitchTrackStatus"
Cohesion: 0.13
Nodes (7): AutoPitchClient, AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchWorkerPort, AutoPitchWorkerResponse, TrackAutoPitchParams

### Community 30 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.15
Nodes (15): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, Analysis, Ideal Final Result (IFR), 1. 全体アーキテクチャと M1 からの拡張境界, 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ）, 6. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持） (+7 more)

### Community 31 - "midiExport.ts"
Cohesion: 0.30
Nodes (14): buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), encodeEventsToTrackData(), encoder, encodeVlq(), exportProjectToMidi(), nextMelodicChannel() (+6 more)

### Community 33 - "InstrumentPanel.tsx"
Cohesion: 0.20
Nodes (5): buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS

### Community 35 - "createWebMidiAdapter"
Cohesion: 0.33
Nodes (8): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), parseMidiMessage()

### Community 36 - "createAutoPitchClient"
Cohesion: 0.22
Nodes (6): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.15
Nodes (7): MinimalMIDIAccess, MinimalMIDIConnectionEvent, MinimalMIDIInput, MinimalMIDIMessageEvent, NavigatorWithMidi, WebMidiAdapter, WebMidiAdapterCallbacks

### Community 38 - "StudioPage.tsx"
Cohesion: 0.14
Nodes (12): lucide-react, react-router-dom, ExportShareModal(), ModalFrame(), ModalFrameProps, CollabForkTab(), formatTimestamp(), LoopsTab() (+4 more)

### Community 40 - "createMidiRecordingSession"
Cohesion: 0.26
Nodes (5): compareMidiNotes(), createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote(), upsertMidiNoteInClip()

### Community 41 - "Tick"
Cohesion: 0.11
Nodes (13): RawMidiEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, LatencyCompensationResult, DragState, AutomationWindowSegment, ActiveRecordedNote (+5 more)

### Community 42 - "AuthSyncProvider.tsx"
Cohesion: 0.14
Nodes (27): apiJson(), CloudApiError, CloudAssetMeta, downloadRecordingAsset(), fetchAssetMeta(), fetchMe(), fetchPublicProject(), listCloudProjects() (+19 more)

### Community 43 - "ExportShareModal.tsx"
Cohesion: 0.15
Nodes (17): buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeStereoMp3(), encodeStereoWav16(), padInt16ToLength(), throwIfAborted(), MixdownPhase (+9 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.13
Nodes (15): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Goals (+7 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "AppShell.tsx"
Cohesion: 0.12
Nodes (16): AppShell(), syncStatusLabel(), AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, validatePassword(), validateUsername() (+8 more)

### Community 50 - "webAudioEngine.ts"
Cohesion: 0.10
Nodes (36): renderRecipe(), computeProjectEndTick(), createAbortError(), getOrComputeAutoPitchBuffer(), MIXDOWN_RELEASE_TAIL_SEC, MIXDOWN_SAMPLE_RATE, MixdownResult, renderProjectMixdown() (+28 more)

### Community 51 - "react"
Cohesion: 0.25
Nodes (5): react, ErrorBoundaryProps, ErrorBoundaryState, AI_TOOL_LABELS, AiToolKind

### Community 52 - "TransportBar.tsx"
Cohesion: 0.13
Nodes (13): CloudUser, TransportBar(), commitBpm(), transportSyncLabel(), formatTimecode(), MAX_BPM, MIN_BPM, AuthSyncContext (+5 more)

### Community 53 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 57 - "createMicRecorder"
Cohesion: 0.25
Nodes (8): createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), MicRecorderError, stopMediaStream()

### Community 58 - "m3_export.test.ts"
Cohesion: 0.28
Nodes (5): parseChannelEvents(), ParsedTrackEvent, parseMtrkChunks(), readAscii(), readVlq()

### Community 60 - "Analysis"
Cohesion: 0.17
Nodes (12): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Alternatives Weighed, Analysis, Goals vs. Non-Goals (+4 more)

### Community 61 - "sanitizeProject"
Cohesion: 0.06
Nodes (42): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音, Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理 (+34 more)

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 459 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createWebAudioEngine()` connect `createWebAudioEngine` to `m2.test.ts`, `studio.ts`, `synthPrimitives.ts`, `fx.ts`, `timebase.ts`, `createAutoPitchClient`, `Tick`, `webAudioEngine.ts`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `m2.test.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09840425531914894 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `m2.test.ts`, `studio.ts`, `Package Dependencies & Scripts`, `midi.ts`, `timebase.ts`, `BottomDock.tsx`, `App.tsx`, `HomePage.tsx`, `InstrumentPanel.tsx`, `StudioPage.tsx`, `AuthSyncProvider.tsx`, `ExportShareModal.tsx`, `AppShell.tsx`, `TransportBar.tsx`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Should `studio.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05272438723329219 - nodes in this community are weakly interconnected._
- **Why does `StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画` connect `StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画` to `timebase.ts`, `Milestone 0 Base UI & PWA Design Spec`, `Alternatives Considered`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._