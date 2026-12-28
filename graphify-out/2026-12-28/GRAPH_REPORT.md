# Graph Report - studiofork-pwa  (2026-12-28)

## Corpus Check
- 222 files · ~265,880 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 4, .plist 2, .pbxproj 1)

## Summary
- 2773 nodes · 7772 edges · 130 communities (111 shown, 19 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 273 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `791b8f63`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- createAssetStore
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
- cloudClient.ts
- aiSongstarterCore.ts
- automation.ts
- usePrAbPreview.ts
- .application
- audioObjectStorage.ts
- m8_monitor_import.test.ts
- StudioPage.tsx
- createMockTransportClock
- fork.ts
- StudioForkRecorderProcessor
- Tick
- createAutoPitchQueueController
- webMidiAdapter.ts
- projectStore.ts
- studio.ts
- audioCalibrationStore.ts
- aiSongstarter.ts
- cloudClient.ts
- Tick
- audio_input_channels.test.ts
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- projectArchiveIO.ts
- compilerOptions
- BottomDock.tsx
- InstrumentPanel.tsx
- FxAutoPitchSection.tsx
- webAudioEngine.ts
- timebase.ts
- index.ts
- react
- bands.ts
- TimelineGrid
- ProjectsPage
- domain/collab.ts
- stemSplitterWorker.ts
- reset-user-password.mjs
- TransportPort
- AutoPitchQueueController
- projectReducer.ts
- StorageManagerModal.tsx
- Alternatives Considered
- useAuthSync
- RightDrawer
- createMemoryStorage
- registerPwa.ts
- createMemoryStorage
- fxExtended.ts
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
- wavCodec.ts
- createMemoryStorage
- callRuntimeCallbacks
- m2.test.ts
- assertAlive
- getEnvStrings
- monoInputMixer.ts
- constructor
- dbToLinear
- with
- LatencyCalibrationModal.tsx
- ExternalAssetStoragePort
- bandFolderStore.ts
- createMidiRecordingSession
- MicRecorderPort
- Analysis
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- createMicRecorder
- m7_editing_export.test.ts
- projects.ts
- midiExport.ts
- git.ts
- aiMastering.ts
- exportCodec.ts
- ai_songstarter.test.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- assetStore.ts
- createStemSplitterClient
- AiToolsPanel.tsx
- scripts
- fxAssetStore.ts
- react-router-dom
- clampTick
- AudioTransportPort
- AutoPitchClient
- BandReposSection.tsx
- createPolyVoicePool
- Package.swift
- README.md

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

## Communities (130 total, 19 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.11
Nodes (52): AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer(), irBufferCache (+44 more)

### Community 1 - "createAssetStore"
Cohesion: 0.14
Nodes (15): AssetStoreError, classifyIdbError(), createAssetStore(), buildProtectedSet(), deleteRecordingInternal(), evictIfOverBudget(), getDatabase(), listRecordingMetaInternal() (+7 more)

### Community 2 - "aiMixDoctorCore.ts"
Cohesion: 0.12
Nodes (25): analyzeMixLocally(), buildMixDoctorRequest(), clamp(), clampString(), finiteOrUndefined(), isLowEndTrack(), MIX_DOCTOR_MAX_FINDINGS, MIX_DOCTOR_MAX_STRENGTHS (+17 more)

### Community 3 - "fx.ts"
Cohesion: 0.08
Nodes (55): AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, clamp(), clampOrDefault(), COMP_ATTACK_MS, COMP_ATTACK_SEC (+47 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.09
Nodes (30): config, devDependencies, @capacitor/cli@^9.2.1, @capacitor/ios@^9.2.1, @cloudflare/workers-types@^5.20261217.1, oxlint@^1.97.0, @types/node@^26.6.12, @types/react@^19.3.3 (+22 more)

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
Cohesion: 0.20
Nodes (14): handleIrFileChange(), handleNamFileChange(), formatMiB(), MAX_CUSTOM_ASSET_NAME_LENGTH, MAX_IR_DURATION_SEC, MAX_IR_FILE_BYTES, MAX_NAM_FILE_BYTES, sanitizeCustomAssetName() (+6 more)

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
Nodes (17): DRAWER_TABS, DrawerTabDefinition, RightDrawerProps, DEFAULT_MOBILE_SHEET_HEIGHT_DVH, DEFAULT_STUDIO_LAYOUT, DOCK_HEIGHT_VIEWPORT_RATIO, DRAWER_WIDTH_MAX, DRAWER_WIDTH_MIN (+9 more)

### Community 21 - "namRuntime.ts"
Cohesion: 0.16
Nodes (9): BuildTrackFxChainOptions, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, NamNodeHandle, namWorkletContexts (+1 more)

### Community 22 - "cloudClient.ts"
Cohesion: 0.05
Nodes (46): closeSongPr(), createSongCommit(), createSongPrReview(), deleteSongBranch(), fetchRepoOverview(), CHANGE_TAG_LABEL, formatShortTime(), GitSubTab (+38 more)

### Community 23 - "webAudioEngine.ts"
Cohesion: 0.07
Nodes (80): decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), FxChainHandle, getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), disconnectMeterTap(), createZeroLatencySoftClipCurve() (+72 more)

### Community 24 - "cloudClient.ts"
Cohesion: 0.09
Nodes (39): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage (+31 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.08
Nodes (48): BASS_STYLES, buildBassNotesFromStyle(), buildDrumGridForGenre(), buildDrumGridFromStyle(), buildLeadNotesFromStyle(), buildScalePool(), CHORD_QUALITY_INTERVALS, ChordDegree (+40 more)

### Community 26 - "automation.ts"
Cohesion: 0.20
Nodes (19): handlePointPointerMove(), handleSvgClick(), AutomationOverlayProps, clientYToValue(), DragState, handleAddAtPlayhead(), clampAutomationTick(), clampAutomationValue() (+11 more)

### Community 27 - "usePrAbPreview.ts"
Cohesion: 0.16
Nodes (20): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, PrAbPreviewController, PrAbSide (+12 more)

### Community 28 - ".application"
Cohesion: 0.07
Nodes (8): Capacitor, CapacitorApp, .body, AppDelegate, CapacitorView, SceneDelegate, SwiftUI, UIKit

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.05
Nodes (63): CloudStorageShardUsage, ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState (+55 more)

### Community 30 - "m8_monitor_import.test.ts"
Cohesion: 0.11
Nodes (27): AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, BuildImportedAudioClipParams, decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob(), isPcm16RiffWaveBytes() (+19 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.17
Nodes (16): NewTrackModal(), shouldPollCollabProject(), CLIP_FADE_PRESET_SECS, ExportShareModal, isEditableElement(), StudioPage(), StudioWorkspace(), clampDockHeightPx() (+8 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.24
Nodes (7): createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "fork.ts"
Cohesion: 0.15
Nodes (19): 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Key Decisions & Staging for Next Steps, handleAddLoop(), cloneAutomation(), cloneAutomationLane(), cloneClip() (+11 more)

### Community 35 - "Tick"
Cohesion: 0.11
Nodes (29): Goals vs. Non-Goals, AudioScheduledEvent, collectScheduledEvents(), DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, ScheduledEvent, ScheduleWindowOptions (+21 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.08
Nodes (12): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), createAutoPitchLruCache(), evict() (+4 more)

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.13
Nodes (15): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+7 more)

### Community 38 - "projectStore.ts"
Cohesion: 0.14
Nodes (21): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, Non-Functional Requirements, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, sanitizeBandId(), sanitizeGitBranchName(), sanitizeGitRepoId(), sanitizeTimeSignature(), ProjectsProviderProps (+13 more)

### Community 39 - "studio.ts"
Cohesion: 0.14
Nodes (32): TrackHeaderRow, TrackHeaderRowProps, TrackKindIcon(), formatFlushErrorNotice(), useAudioFileImporter(), UseAudioFileImporterParams, CopiedClipState, LiveMidiTarget (+24 more)

### Community 40 - "audioCalibrationStore.ts"
Cohesion: 0.19
Nodes (19): MicRecorderError, stopStreamTracks(), useAudioInputMonitor(), AudioCalibrationData, AudioCalibrationPatch, createDefaultCalibration(), DEFAULT_LOW_LATENCY_MONITOR_MODE, DEFAULT_METRONOME_VOLUME (+11 more)

### Community 41 - "aiSongstarter.ts"
Cohesion: 0.11
Nodes (21): AUDIO_FILE_INPUT_ACCEPT, requestSongstarter(), SongstarterResult, NewTrackModalContent(), handleAiSubmit(), runSongstarter(), NewTrackModalProps, NewTrackModalTab (+13 more)

### Community 42 - "cloudClient.ts"
Cohesion: 0.13
Nodes (31): CloudUser, deleteCloudProject(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount(), putCloudProject() (+23 more)

### Community 43 - "Tick"
Cohesion: 0.10
Nodes (23): BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS, PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip(), handleShiftPitch() (+15 more)

### Community 44 - "audio_input_channels.test.ts"
Cohesion: 0.20
Nodes (8): clampMixerChannels(), createMonoInputMixer(), getMultiChannelModeGains(), createChannelSplitter(), createGain(), createMockNode(), MockAudioParam, MockNode

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.10
Nodes (21): 1. 4 ポート分離アーキテクチャとデータフロー, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する (+13 more)

### Community 47 - "projectArchiveIO.ts"
Cohesion: 0.11
Nodes (24): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive() (+16 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "BottomDock.tsx"
Cohesion: 0.16
Nodes (17): Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockTabDefinition, PianoRollPanel, TrackDetailSheet(), AutomationMobileEditor() (+9 more)

### Community 50 - "InstrumentPanel.tsx"
Cohesion: 0.18
Nodes (6): lucide-react, buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS

### Community 51 - "FxAutoPitchSection.tsx"
Cohesion: 0.16
Nodes (18): formatAutoPitchStatus(), FxAutoPitchSection(), ACCENT_CLASS, FxCardAccent, FxModuleCard(), FxModuleCardProps, ParamControl(), ParamControlProps (+10 more)

### Community 52 - "webAudioEngine.ts"
Cohesion: 0.15
Nodes (11): createConfiguredAnalyser(), createStereoMeterTap(), METER_CLIP_THRESHOLD, MeterAnalyserLike, MeterAudioContextLike, MeterNodeLike, readAnalyserPeak(), readMonoMeterLevel() (+3 more)

### Community 53 - "timebase.ts"
Cohesion: 0.15
Nodes (3): TransportBar(), commitBpm(), transportSyncLabel()

### Community 54 - "index.ts"
Cohesion: 0.17
Nodes (33): isValidInviteToken(), sanitizeCommentTick(), validateCommentBody(), generateSessionToken(), verifyCsrf(), handleCreateBandInvite(), handleDeleteBand(), handleRemoveBandMember() (+25 more)

### Community 55 - "react"
Cohesion: 0.15
Nodes (12): react, App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback() (+4 more)

### Community 56 - "bands.ts"
Cohesion: 0.17
Nodes (21): BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInvitePreview, BandMember, BandRole, BandValidationResult, isValidBandInviteToken(), validateBandDescription() (+13 more)

### Community 57 - "TimelineGrid"
Cohesion: 0.13
Nodes (28): AutomationOverlay(), buildPolylinePoints(), valueToY(), TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback() (+20 more)

### Community 58 - "ProjectsPage"
Cohesion: 0.12
Nodes (11): PreviewSeekTarget, formatUpdatedAt(), ProjectsPage(), closeOpenChoiceModal(), handleForkAndOpen(), handleOpenAsIs(), handleSongstarterFromModal(), resolveProjectBandName() (+3 more)

### Community 59 - "domain/collab.ts"
Cohesion: 0.09
Nodes (26): createProjectComment(), createProjectInvite(), deleteProjectComment(), fetchProjectCollab(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator() (+18 more)

### Community 60 - "stemSplitterWorker.ts"
Cohesion: 0.08
Nodes (33): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, encodeStemToWav(), scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError (+25 more)

### Community 61 - "reset-user-password.mjs"
Cohesion: 0.33
Nodes (5): args, bytesToHex(), hashPassword(), textEncoder, username

### Community 64 - "projectReducer.ts"
Cohesion: 0.13
Nodes (34): RenderProjectMixdownOptions, deleteAutomationPointInLane(), formatDuplicateTrackName(), countProjectMidiNotes(), deleteMidiNoteInClip(), ProjectAction, projectReducer(), ProjectsState (+26 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.09
Nodes (29): CloudStorageUsage, fetchCloudStorageUsage(), runCloudStorageGc(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), formatUpdatedAt() (+21 more)

### Community 66 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 67 - "useAuthSync"
Cohesion: 0.18
Nodes (14): AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES (+6 more)

### Community 70 - "registerPwa.ts"
Cohesion: 0.11
Nodes (21): AppShell(), handleInstallClick(), AuthModal, syncStatusLabel(), ModalFrame(), ModalFrameProps, applyPwaUpdate(), BeforeInstallPromptEvent (+13 more)

### Community 72 - "fxExtended.ts"
Cohesion: 0.05
Nodes (81): 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 4. 480 PPQ Volume / Pan オートメーション設計, Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）, TrackBus, formatNamStatus(), FxAmpCabSectionProps, PendingFxAssetDelete, FxAutoPitchSectionProps (+73 more)

### Community 73 - "routes/auth.ts"
Cohesion: 0.13
Nodes (38): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie(), PBKDF2_ITERATIONS (+30 more)

### Community 74 - "HomePage.tsx"
Cohesion: 0.12
Nodes (19): createBand(), deleteBand(), removeBandMember(), updateBand(), buildBandInviteUrl(), MAX_BAND_DESCRIPTION_LENGTH, MAX_BAND_NAME_LENGTH, BandListItem (+11 more)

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
Nodes (43): handleCreatePattern(), peakToMeterRatio(), BandFolderGroup, collectBandFolders(), getCanonicalSeedFingerprints(), GroupedBandProjects, groupProjectsByBandFolder(), isSeedDemoModified() (+35 more)

### Community 83 - "WaveformCanvas.tsx"
Cohesion: 0.27
Nodes (11): clamp01(), computeChannelPeak(), computePcmColumnMetrics(), computeVisibleWaveformSlice(), PcmColumnMetrics, VisibleWaveformSlice, VisibleWaveformSliceParams, audioBufferPeakCache (+3 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "m3_export.test.ts"
Cohesion: 0.24
Nodes (8): encodeStereoWav(), encodeStereoWav16(), floatToInt24(), parseChannelEvents(), ParsedTrackEvent, parseMtrkChunks(), readAscii(), readVlq()

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "BottomDock.tsx"
Cohesion: 0.09
Nodes (15): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Analysis, Ideal Final Result (IFR), 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ）, 5. Web MIDI・最小ピアノロール・非破壊 MIDI 録音・ライブ FX ルーティング (+7 more)

### Community 88 - "synthPrimitives.ts"
Cohesion: 0.12
Nodes (23): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), renderRecipe() (+15 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "wavCodec.ts"
Cohesion: 0.11
Nodes (21): classifyMicError(), CreateMicRecorderOptions, formatMicErrorNotice(), MicRecorderErrorCode, DEFAULT_PEAK_BINS, MAX_PEAK_BINS, computeMaxRecordingSamples(), DEFAULT_SILENCE_MIN_KEEP_SEC (+13 more)

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 93 - "m2.test.ts"
Cohesion: 0.05
Nodes (47): Verification Plan, AutoPitchClientOptions, CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage (+39 more)

### Community 94 - "assertAlive"
Cohesion: 0.33
Nodes (6): assertAlive(), dispose(), expectedSampleRate(), freeScratch(), prewarm(), reset()

### Community 95 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 96 - "monoInputMixer.ts"
Cohesion: 0.20
Nodes (13): acquireAudioInputStream(), acquireDefault(), AcquiredAudioInputStream, buildAudioCaptureConstraints(), ChannelModeGains, configureIosAudioSession(), extractStreamMeta(), getChannelModeGains() (+5 more)

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 99 - "with"
Cohesion: 0.11
Nodes (17): runs-on, steps, timeout-minutes, jobs, build-ios, name, on, workflow_dispatch (+9 more)

### Community 100 - "LatencyCalibrationModal.tsx"
Cohesion: 0.18
Nodes (13): clampManualLatencyOffsetMs(), MAX_MANUAL_LATENCY_OFFSET_MS, MIN_MANUAL_LATENCY_OFFSET_MS, AudioDeviceOption, getRequiredChannelsForMode(), INPUT_CHANNEL_OPTIONS, InputTestInfo, LATENCY_PRESETS (+5 more)

### Community 102 - "bandFolderStore.ts"
Cohesion: 0.37
Nodes (13): useBandFolders(), addBandFolder(), BAND_FOLDERS_STORE_KEY, emitChange(), getBandFoldersSnapshot(), listeners, loadBandFolders(), normalizeFolderList() (+5 more)

### Community 103 - "createMidiRecordingSession"
Cohesion: 0.29
Nodes (3): createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote()

### Community 104 - "MicRecorderPort"
Cohesion: 0.22
Nodes (3): 1. 全体アーキテクチャと M1 からの拡張境界, MicRecorderInstance, MicRecorderPort

### Community 105 - "Analysis"
Cohesion: 0.20
Nodes (10): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, Alternatives Weighed, Analysis, Ideal Final Result (IFR), Overview (+2 more)

### Community 106 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.09
Nodes (23): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+15 more)

### Community 107 - "createMicRecorder"
Cohesion: 0.29
Nodes (8): createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), stopMediaStream(), float32ToInt16()

### Community 108 - "m7_editing_export.test.ts"
Cohesion: 0.09
Nodes (30): computeProjectEndTick(), SequencerPanel(), CATEGORIES, CategoryFilter, LoopsTab(), ClipDragSession, ClipVisual, formatDragBarBeat() (+22 more)

### Community 109 - "projects.ts"
Cohesion: 0.33
Nodes (9): detectVersionConflict(), extractReferencedRecAssetIdsFromPayloadJson(), PROJECT_ID_PATTERN, handleDeleteProject(), handlePutProject(), parseProjectPayload(), ProjectRow, deleteProjectAudioAssets() (+1 more)

### Community 110 - "midiExport.ts"
Cohesion: 0.21
Nodes (17): appendEncodedEvents(), buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), collectTargetTrackEvents(), encoder, encodeVlq(), exportProjectToMidi() (+9 more)

### Community 111 - "git.ts"
Cohesion: 0.15
Nodes (36): handleCreatePr(), computeSongDiff(), isValidPrVerdict(), mergeSongProjects(), parseSongProjectSnapshot(), toDiffTrackEntry(), validateBranchName(), validateCommitMessage() (+28 more)

### Community 112 - "aiMastering.ts"
Cohesion: 0.21
Nodes (16): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MASTERING_PRESET_LIST (+8 more)

### Community 113 - "exportCodec.ts"
Cohesion: 0.24
Nodes (12): @breezystack/lamejs@^1.2.7, @breezystack/lamejs, buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), isLikelyMp3Bytes() (+4 more)

### Community 114 - "ai_songstarter.test.ts"
Cohesion: 0.14
Nodes (11): SONGSTARTER_FOUR_BARS_TICKS, SongstarterBassStyle, SongstarterDensity, SongstarterDrumStyle, SongstarterLeadStyle, SongstarterNoteSpec, AiRouteModule, ALL_BASS_STYLES (+3 more)

### Community 115 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.22
Nodes (5): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音

### Community 116 - "assetStore.ts"
Cohesion: 0.18
Nodes (11): DEFAULT_GC_GRACE_MS, REC_ASSET_PREFIX, ASSET_DB_NAME, ASSET_DB_VERSION, AssetStoreErrorCode, CachedRecBufferEntry, estimateAudioBufferBytes(), isValidStoredRecord() (+3 more)

### Community 117 - "createStemSplitterClient"
Cohesion: 0.57
Nodes (4): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker()

### Community 118 - "AiToolsPanel.tsx"
Cohesion: 0.10
Nodes (18): StemSplitCancelledError, MixDoctorResult, requestAiMixDoctor(), SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleRunMixDoctor() (+10 more)

### Community 119 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, db:migrate:local, db:migrate:remote, deploy, dev, dev:worker, ios:sync (+5 more)

### Community 120 - "fxAssetStore.ts"
Cohesion: 0.26
Nodes (11): deleteFxAsset(), FX_ASSET_DB_NAME, FX_ASSET_DB_VERSION, FX_ASSETS_STORE_NAME, FxCustomAssetKind, getDatabase(), getFxAsset(), isValidFxCustomAssetRecord() (+3 more)

### Community 121 - "react-router-dom"
Cohesion: 0.18
Nodes (11): dependencies, @capacitor/core@^9.2.1, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, @capacitor/core (+3 more)

### Community 122 - "clampTick"
Cohesion: 0.39
Nodes (8): Verification Plan, buildImportedAudioClipMeta(), computeLatencyCompensation(), trimInt16Chunks(), clampTick(), rebaseAudioAnchor(), secondsToTicks(), selectOrphanRecAssets()

### Community 123 - "AudioTransportPort"
Cohesion: 0.25
Nodes (3): WebAudioEngineInstance, UseAudioInputMonitorParams, AudioTransportPort

### Community 125 - "BandReposSection.tsx"
Cohesion: 0.40
Nodes (4): listBandRepos(), BandReposSection(), BandReposSectionProps, BandRepoSummary

## Knowledge Gaps
- **15 isolated node(s):** `PackageDescription`, `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 845 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **19 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createWebAudioEngine()` connect `webAudioEngine.ts` to `fxGraphBuilder.ts`, `namRuntime.ts`, `createMockTransportClock`, `Tick`, `createAutoPitchQueueController`, `studio.ts`, `audioCalibrationStore.ts`, `audio_input_channels.test.ts`, `FxAutoPitchSection.tsx`, `webAudioEngine.ts`, `synthPrimitives.ts`, `m2.test.ts`, `m7_editing_export.test.ts`, `fxAssetStore.ts`, `clampTick`, `AudioTransportPort`, `createPolyVoicePool`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `PackageDescription`, `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10779220779220779 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `fxGraphBuilder.ts`, `Package Dependencies & Scripts`, `studioLayoutStore.ts`, `cloudClient.ts`, `cloudClient.ts`, `automation.ts`, `usePrAbPreview.ts`, `StudioPage.tsx`, `studio.ts`, `audioCalibrationStore.ts`, `aiSongstarter.ts`, `cloudClient.ts`, `Tick`, `BottomDock.tsx`, `InstrumentPanel.tsx`, `FxAutoPitchSection.tsx`, `ProjectsPage`, `domain/collab.ts`, `projectReducer.ts`, `StorageManagerModal.tsx`, `useAuthSync`, `registerPwa.ts`, `fxExtended.ts`, `HomePage.tsx`, `ExportShareModal.tsx`, `WaveformCanvas.tsx`, `LatencyCalibrationModal.tsx`, `bandFolderStore.ts`, `m7_editing_export.test.ts`, `AiToolsPanel.tsx`, `react-router-dom`, `BandReposSection.tsx`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Should `createAssetStore` be split into smaller, more focused modules?**
  _Cohesion score 0.14245014245014245 - nodes in this community are weakly interconnected._
- **Why does `StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画` connect `StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画` to `Alternatives Considered`, `StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._