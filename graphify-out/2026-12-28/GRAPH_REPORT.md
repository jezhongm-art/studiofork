# Graph Report - studiofork-pwa  (2026-12-28)

## Corpus Check
- 209 files · ~262,527 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2688 nodes · 7656 edges · 110 communities (95 shown, 15 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 272 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c79ab1ea`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- assetStore.ts
- aiMixDoctorCore.ts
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
- studioLayoutStore.ts
- namRuntime.ts
- cloudClient.ts
- webAudioEngine.ts
- jsonResponse
- aiSongstarterCore.ts
- useProjects
- usePrAbPreview.ts
- exportCodec.ts
- audioObjectStorage.ts
- m8_monitor_import.test.ts
- StudioPage.tsx
- createMockTransportClock
- seedProjects.ts
- StudioForkRecorderProcessor
- automation.ts
- createAutoPitchQueueController
- webMidiAdapter.ts
- midiExport.ts
- projectReducer.ts
- audioCalibrationStore.ts
- createAutoPitchClient
- cloudClient.ts
- Tick
- aiMastering.ts
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- createWebAudioEngine
- compilerOptions
- builtinSynthCache.ts
- InstrumentPanel.tsx
- FxAutoPitchSection.tsx
- webAudioEngine.ts
- timebase.ts
- index.ts
- react
- m2.test.ts
- TimelineGrid
- ProjectsPage
- CollabForkTab.tsx
- stemSplitterDsp.ts
- reset-user-password.mjs
- TransportPort
- autoPitchDsp.ts
- StudioSessionProvider.tsx
- StorageManagerModal.tsx
- Alternatives Considered
- Technical Plan (Architecture)
- RightDrawer
- createMemoryStorage
- registerPwa.ts
- createMemoryStorage
- studio.ts
- routes/auth.ts
- HomePage.tsx
- createMemoryStorage
- ExportShareModal.tsx
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- projectStore.ts
- createMemoryStorage
- WaveformCanvas.tsx
- abort
- m3_export.test.ts
- fx-dynamics-processor.js
- BottomDock.tsx
- synthPrimitives.ts
- intArrayFromString
- createMemoryStorage
- callRuntimeCallbacks
- assertAlive
- getEnvStrings
- constructor
- dbToLinear
- ai_songstarter.test.ts
- aiSongstarter.ts
- ExternalAssetStoragePort
- createMidiRecordingSession
- MicRecorderPort
- Analysis
- m7_editing_export.test.ts
- AutoPitchLruCache
- git.ts
- createPolyVoicePool
- Alternatives Considered
- createStemSplitterClient
- AiToolsPanel.tsx
- makeMemoryStorage

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 93 edges
2. `Project` - 61 edges
3. `jsonResponse()` - 61 edges
4. `handleApiRequest()` - 54 edges
5. `react` - 49 edges
6. `sanitizeProject()` - 48 edges
7. `Tick` - 44 edges
8. `projectReducer()` - 42 edges
9. `useProjects()` - 42 edges
10. `buildTrackFxChain()` - 41 edges

## Surprising Connections (you probably didn't know these)
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）` --references--> `splitWindowSegments()`  [INFERRED]
  docs/designs/milestone2_daw_dsp_midi.md → src/audio/scheduler.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (110 total, 15 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.12
Nodes (45): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+37 more)

### Community 1 - "assetStore.ts"
Cohesion: 0.05
Nodes (50): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive() (+42 more)

### Community 2 - "aiMixDoctorCore.ts"
Cohesion: 0.11
Nodes (26): analyzeMixLocally(), buildMixDoctorRequest(), clamp(), clampString(), finiteOrUndefined(), isLowEndTrack(), MIX_DOCTOR_MAX_FINDINGS, MIX_DOCTOR_MAX_STRENGTHS (+18 more)

### Community 3 - "fx.ts"
Cohesion: 0.08
Nodes (57): AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, clampOrDefault(), COMP_ATTACK_MS, COMP_ATTACK_SEC, COMP_KNEE_DB (+49 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.06
Nodes (39): @happysoftware/nam-web@^0.2.0, devDependencies, @cloudflare/workers-types@^5.20261217.1, oxlint@^1.97.0, @types/node@^26.6.12, @types/react@^19.3.3, @types/react-dom@^19.3.0, typescript@~7.0.2 (+31 more)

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
Cohesion: 0.09
Nodes (33): formatNamStatus(), handleIrFileChange(), handleNamFileChange(), FxAmpCabSectionProps, PendingFxAssetDelete, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS, CABINET_MODEL_OPTIONS (+25 more)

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

### Community 20 - "studioLayoutStore.ts"
Cohesion: 0.13
Nodes (16): DRAWER_TABS, DrawerTabDefinition, RightDrawerProps, DEFAULT_MOBILE_SHEET_HEIGHT_DVH, DEFAULT_STUDIO_LAYOUT, DOCK_HEIGHT_VIEWPORT_RATIO, DRAWER_WIDTH_MAX, DRAWER_WIDTH_MIN (+8 more)

### Community 21 - "namRuntime.ts"
Cohesion: 0.16
Nodes (9): BuildTrackFxChainOptions, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, NamNodeHandle, namWorkletContexts (+1 more)

### Community 22 - "cloudClient.ts"
Cohesion: 0.05
Nodes (60): apiJson(), closeSongPr(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage, CloudStorageGcResult (+52 more)

### Community 23 - "webAudioEngine.ts"
Cohesion: 0.10
Nodes (39): decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), FxChainHandle, applyAutomationOps(), buildTrackChain(), createAbortError(), getOrComputeAutoPitchBuffer() (+31 more)

### Community 24 - "jsonResponse"
Cohesion: 0.12
Nodes (24): clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, detectVersionConflict(), INVITE_TTL_MS, ProjectCollaborator, ProjectComment (+16 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.08
Nodes (47): BASS_STYLES, buildBassNotesFromStyle(), buildDrumGridForGenre(), buildDrumGridFromStyle(), buildLeadNotesFromStyle(), buildScalePool(), CHORD_QUALITY_INTERVALS, ChordDegree (+39 more)

### Community 26 - "useProjects"
Cohesion: 0.21
Nodes (14): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, TrackDetailSheet(), AutomationMobileEditor(), formatValue(), handleAddAtPlayhead(), handleAdjustValue(), MixerPanel(), clampAutomationValue() (+6 more)

### Community 27 - "usePrAbPreview.ts"
Cohesion: 0.22
Nodes (18): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, PrAbPreviewController, PrAbSide (+10 more)

### Community 28 - "exportCodec.ts"
Cohesion: 0.21
Nodes (15): @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav(), encodeStereoWav16() (+7 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.05
Nodes (62): CloudStorageShardUsage, ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState (+54 more)

### Community 30 - "m8_monitor_import.test.ts"
Cohesion: 0.06
Nodes (55): Verification Plan, AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, buildImportedAudioClipMeta(), decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob() (+47 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.17
Nodes (16): shouldPollCollabProject(), CLIP_FADE_PRESET_SECS, ExportShareModal, isEditableElement(), StudioPage(), StudioWorkspace(), clampDockHeightPx(), clampDrawerWidthPx() (+8 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "seedProjects.ts"
Cohesion: 0.10
Nodes (19): CachedBufferEntry, renderRecipe(), handleCreatePattern(), CATEGORIES, CategoryFilter, BUILTIN_AUDIO_RECIPES, BuiltinAudioRecipe, BuiltinDrumHit (+11 more)

### Community 35 - "automation.ts"
Cohesion: 0.22
Nodes (14): handlePointPointerMove(), handleSvgClick(), clientYToValue(), DragState, AutomationWindowSegment, clampAutomationTick(), deleteAutomationPointInLane(), isRecord() (+6 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.12
Nodes (6): createAutoPitchLruCache(), evict(), createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.13
Nodes (15): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+7 more)

### Community 38 - "midiExport.ts"
Cohesion: 0.23
Nodes (16): appendEncodedEvents(), buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), collectTargetTrackEvents(), encoder, encodeVlq(), exportProjectToMidi() (+8 more)

### Community 39 - "projectReducer.ts"
Cohesion: 0.09
Nodes (45): Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Key Decisions & Staging for Next Steps, AutomationOverlayProps, upsertAutomationPointInLane(), cloneAutomation(), cloneAutomationLane(), cloneClip() (+37 more)

### Community 40 - "audioCalibrationStore.ts"
Cohesion: 0.05
Nodes (50): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), formatMicErrorNotice() (+42 more)

### Community 41 - "createAutoPitchClient"
Cohesion: 0.21
Nodes (7): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), buildAutoPitchCacheKey()

### Community 42 - "cloudClient.ts"
Cohesion: 0.14
Nodes (30): CloudUser, deleteCloudProject(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount(), putCloudProject() (+22 more)

### Community 43 - "Tick"
Cohesion: 0.06
Nodes (32): BuildImportedAudioClipParams, RawMidiEvent, DrumScheduledEvent, MidiScheduledEvent, BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel() (+24 more)

### Community 44 - "aiMastering.ts"
Cohesion: 0.21
Nodes (16): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MASTERING_PRESET_LIST (+8 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.13
Nodes (15): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Goals (+7 more)

### Community 46 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.05
Nodes (36): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. Web MIDI・ピアノロール・MIDI 録音とライブ FX ルーティング, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Alternatives Weighed, Analysis, Goals vs. Non-Goals (+28 more)

### Community 47 - "createWebAudioEngine"
Cohesion: 0.15
Nodes (43): getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), createZeroLatencySoftClipCurve(), scheduleMetronomeClick(), createWebAudioEngine(), applyTrackBusParams(), cancelActiveSources(), clearStallProbe() (+35 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "builtinSynthCache.ts"
Cohesion: 0.36
Nodes (6): createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache()

### Community 50 - "InstrumentPanel.tsx"
Cohesion: 0.20
Nodes (5): buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS

### Community 51 - "FxAutoPitchSection.tsx"
Cohesion: 0.13
Nodes (20): lucide-react, formatAutoPitchStatus(), FxAutoPitchSection(), ACCENT_CLASS, FxCardAccent, FxModuleCard(), FxModuleCardProps, ParamControl() (+12 more)

### Community 52 - "webAudioEngine.ts"
Cohesion: 0.14
Nodes (12): createConfiguredAnalyser(), createStereoMeterTap(), disconnectMeterTap(), METER_CLIP_THRESHOLD, MeterAnalyserLike, MeterAudioContextLike, MeterNodeLike, readAnalyserPeak() (+4 more)

### Community 53 - "timebase.ts"
Cohesion: 0.15
Nodes (3): TransportBar(), commitBpm(), transportSyncLabel()

### Community 54 - "index.ts"
Cohesion: 0.13
Nodes (45): isValidBandInviteToken(), isValidInviteToken(), generateSessionToken(), verifyCsrf(), BandAuthedUser, BandMemberRow, BandRow, buildBandSummary() (+37 more)

### Community 55 - "react"
Cohesion: 0.07
Nodes (32): dependencies, @breezystack/lamejs@^1.2.7, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, react, react-dom (+24 more)

### Community 56 - "m2.test.ts"
Cohesion: 0.12
Nodes (10): AUTOMATION_LOOP_RAMP_SEC, clamp(), computeAmpMakeupGain(), computeAmpPreGain(), computeCompressorMakeupDb(), computeCompressorMakeupGain(), DEFAULT_COMP_PARAMS, DEFAULT_EQ_PARAMS (+2 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.13
Nodes (28): AutomationOverlay(), buildPolylinePoints(), valueToY(), TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback() (+20 more)

### Community 58 - "ProjectsPage"
Cohesion: 0.11
Nodes (27): PreviewSeekTarget, sanitizeFolderName(), formatUpdatedAt(), ProjectsPage(), closeOpenChoiceModal(), handleChoiceExportArchive(), handleForkAndOpen(), handleImportArchiveFile() (+19 more)

### Community 59 - "CollabForkTab.tsx"
Cohesion: 0.14
Nodes (12): createProjectComment(), deleteProjectComment(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator(), handleSubmitComment(), formatShortTime() (+4 more)

### Community 60 - "stemSplitterDsp.ts"
Cohesion: 0.10
Nodes (30): PendingJob, SplitAudioResult, SplitStemOutput, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress, StemSplitterWorkerRequest (+22 more)

### Community 61 - "reset-user-password.mjs"
Cohesion: 0.33
Nodes (5): args, bytesToHex(), hashPassword(), textEncoder, username

### Community 63 - "autoPitchDsp.ts"
Cohesion: 0.05
Nodes (40): Detailed Implementation Plan, Verification Plan, AutoPitchClient, AutoPitchClientOptions, CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage (+32 more)

### Community 64 - "StudioSessionProvider.tsx"
Cohesion: 0.16
Nodes (25): RenderProjectMixdownOptions, BandFolderGroup, GroupedBandProjects, countProjectMidiNotes(), ProjectUndoEntry, formatFlushErrorNotice(), useAudioFileImporter(), UseAudioFileImporterParams (+17 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.11
Nodes (28): CloudStorageUsage, fetchCloudStorageUsage(), runCloudStorageGc(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), formatUpdatedAt() (+20 more)

### Community 66 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 67 - "Technical Plan (Architecture)"
Cohesion: 0.18
Nodes (11): 1. 4 ポート分離アーキテクチャとデータフロー, 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture), AudioEngineStatus (+3 more)

### Community 70 - "registerPwa.ts"
Cohesion: 0.10
Nodes (27): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), AuthModal(), AuthModalContent(), handleSubmit(), AuthMode (+19 more)

### Community 72 - "studio.ts"
Cohesion: 0.06
Nodes (75): FxAutoPitchSectionProps, FxDynamicsEqSectionProps, FxModulationSection(), FxModulationSectionProps, FxSpaceSectionProps, ALL_OFF_PATCH, FX_PRESETS, FxPreset (+67 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.13
Nodes (38): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie(), PBKDF2_ITERATIONS (+30 more)

### Community 74 - "HomePage.tsx"
Cohesion: 0.08
Nodes (31): createBand(), deleteBand(), listBandRepos(), removeBandMember(), updateBand(), BandReposSection(), BandReposSectionProps, BAND_ID_PATTERN (+23 more)

### Community 76 - "ExportShareModal.tsx"
Cohesion: 0.12
Nodes (17): Mp3BitrateKbps, WavBitDepth, MixdownPhase, ExportFormat, ExportScope, ExportShareModal(), ExportShareModalContent(), handleSubmit() (+9 more)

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
Nodes (46): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, Non-Functional Requirements, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, Target Files to Create/Modify, WindowSegment, handleAddLoop(), sanitizeBandId(), collectBandFolders() (+38 more)

### Community 83 - "WaveformCanvas.tsx"
Cohesion: 0.27
Nodes (11): clamp01(), computeChannelPeak(), computePcmColumnMetrics(), computeVisibleWaveformSlice(), PcmColumnMetrics, VisibleWaveformSlice, VisibleWaveformSliceParams, audioBufferPeakCache (+3 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "m3_export.test.ts"
Cohesion: 0.32
Nodes (5): parseChannelEvents(), ParsedTrackEvent, parseMtrkChunks(), readAscii(), readVlq()

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "BottomDock.tsx"
Cohesion: 0.11
Nodes (11): AiToolsPanel, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback(), DockTabDefinition, FxAutoPitchPanel (+3 more)

### Community 88 - "synthPrimitives.ts"
Cohesion: 0.15
Nodes (16): ActiveVoiceEntry, ClipFadeEnvelopeOptions, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleHatCymbal(), scheduleKick(), schedulePerc() (+8 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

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

### Community 99 - "ai_songstarter.test.ts"
Cohesion: 0.15
Nodes (10): parseChordSymbol(), SongstarterBassStyle, SongstarterDensity, SongstarterDrumStyle, SongstarterLeadStyle, AiRouteModule, ALL_BASS_STYLES, ALL_DENSITIES (+2 more)

### Community 100 - "aiSongstarter.ts"
Cohesion: 0.10
Nodes (24): AUDIO_FILE_INPUT_ACCEPT, requestSongstarter(), SongstarterResult, NewTrackModal(), NewTrackModalContent(), handleAiSubmit(), runSongstarter(), NewTrackModalProps (+16 more)

### Community 103 - "createMidiRecordingSession"
Cohesion: 0.33
Nodes (3): createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote()

### Community 104 - "MicRecorderPort"
Cohesion: 0.22
Nodes (3): 1. 全体アーキテクチャと M1 からの拡張境界, MicRecorderInstance, MicRecorderPort

### Community 105 - "Analysis"
Cohesion: 0.15
Nodes (11): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+3 more)

### Community 108 - "m7_editing_export.test.ts"
Cohesion: 0.09
Nodes (50): computeProjectEndTick(), collectScheduledEvents(), MetronomeEvent, ScheduledEvent, ScheduleWindowOptions, SequencerPanel(), LoopsTab(), ClipDragSession (+42 more)

### Community 111 - "git.ts"
Cohesion: 0.07
Nodes (61): handleCreatePr(), BandRepoBranchRef, BandRepoSummary, computeSongDiff(), deepCloneJson(), deepEqual(), DEFAULT_BRANCH_NAME, isValidPrVerdict() (+53 more)

### Community 116 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 117 - "createStemSplitterClient"
Cohesion: 0.27
Nodes (7): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), StemSplitCancelledError, handleRunSplitter(), stripFileExtension()

### Community 118 - "AiToolsPanel.tsx"
Cohesion: 0.11
Nodes (13): StemSplitterClient, requestAiMixDoctor(), SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleRunMixDoctor(), CATEGORY_LABELS (+5 more)

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 804 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `TimelineGrid()` connect `TimelineGrid` to `webAudioEngine.ts`, `useProjects`, `StudioPage.tsx`, `projectReducer.ts`, `FxAutoPitchSection.tsx`, `m7_editing_export.test.ts`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11649659863945579 - nodes in this community are weakly interconnected._
- **Why does `useProjects()` connect `useProjects` to `fxGraphBuilder.ts`, `cloudClient.ts`, `StudioPage.tsx`, `seedProjects.ts`, `projectReducer.ts`, `cloudClient.ts`, `Tick`, `timebase.ts`, `TimelineGrid`, `ProjectsPage`, `CollabForkTab.tsx`, `StudioSessionProvider.tsx`, `StorageManagerModal.tsx`, `registerPwa.ts`, `HomePage.tsx`, `ExportShareModal.tsx`, `BottomDock.tsx`, `m7_editing_export.test.ts`, `AiToolsPanel.tsx`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Should `assetStore.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05336951605608322 - nodes in this community are weakly interconnected._
- **Why does `sanitizeProject()` connect `projectStore.ts` to `assetStore.ts`, `fx.ts`, `cloudClient.ts`, `usePrAbPreview.ts`, `m8_monitor_import.test.ts`, `StudioPage.tsx`, `automation.ts`, `projectReducer.ts`, `cloudClient.ts`, `aiMastering.ts`, `Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）`, `ProjectsPage`, `autoPitchDsp.ts`, `studio.ts`, `m7_editing_export.test.ts`, `git.ts`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._