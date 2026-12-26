# Graph Report - studiofork-pwa  (2026-12-26)

## Corpus Check
- 178 files · ~214,495 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2330 nodes · 6482 edges · 116 communities (101 shown, 15 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 265 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `86ebd8c0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fxGraphBuilder.ts
- Project
- createWebAudioEngine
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
- domain/collab.ts
- aiSongstarterCore.ts
- fxAssetStore.ts
- webAudioEngine.ts
- m2.test.ts
- audioObjectStorage.ts
- Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）
- StudioPage.tsx
- createMockTransportClock
- Tick
- StudioForkRecorderProcessor
- cloudClient.ts
- createAutoPitchQueueController
- webMidiAdapter.ts
- m7_recording_amp.test.ts
- copy-nam-assets.mjs
- m7_editing_export.test.ts
- createAutoPitchClient
- cloudClient.ts
- BottomDock.tsx
- ProjectsPage
- StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- AutoPitchLruCache
- compilerOptions
- audioFileImport.ts
- AppShell.tsx
- midiExport.ts
- TimelineGrid.tsx
- timebase.ts
- fork.ts
- seedProjects.ts
- projectStore.ts
- TimelineGrid.tsx
- StudioSessionProvider.tsx
- m7_home_folders.test.ts
- stemSplitterWorker.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- TransportPort
- autoPitchWorker.ts
- AudioTransportPort
- StorageManagerModal.tsx
- AiToolsPanel.tsx
- Alternatives Considered
- CollabForkTab.tsx
- cloudSync.ts
- m8_storage_opt.test.ts
- aiMastering.ts
- App.tsx
- auth.ts
- createMicRecorder
- bandFolderStore.ts
- exportCodec.ts
- AssetStorePort
- _strftime
- asyncLoad
- ExceptionInfo
- ExportShareModal.tsx
- fxExtended.ts
- midi.ts
- abort
- stemSplitterDsp.ts
- fx-dynamics-processor.js
- NewTrackModal.tsx
- Analysis
- intArrayFromString
- FxAutoPitchPanel.tsx
- createMicRecorder
- callRuntimeCallbacks
- createMemoryStorage
- assertAlive
- getEnvStrings
- aiSongstarter.ts
- constructor
- dbToLinear
- Project
- TransportBar.tsx
- ExternalAssetStoragePort
- autoPitchWorker.ts
- security.ts
- RightDrawer.tsx
- PianoRollPanel
- createAutoPitchLruCache
- Alternatives Considered
- MicRecorderPort
- RightDrawer
- wavCodec.ts
- createStemSplitterClient
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- requestSongstarter
- WebMidiAdapter
- WaveformCanvas.tsx

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 83 edges
2. `Project` - 56 edges
3. `TimelineGrid()` - 47 edges
4. `Tick` - 43 edges
5. `sanitizeProject()` - 42 edges
6. `buildTrackFxChain()` - 41 edges
7. `handleApiRequest()` - 41 edges
8. `react` - 40 edges
9. `useProjects()` - 40 edges
10. `jsonResponse()` - 40 edges

## Surprising Connections (you probably didn't know these)
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Goals vs. Non-Goals` --references--> `splitWindowSegments()`  [INFERRED]
  docs/designs/milestone2_concepts_brief.md → src/audio/scheduler.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (116 total, 15 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.10
Nodes (58): Verification Plan, AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer() (+50 more)

### Community 1 - "Project"
Cohesion: 0.05
Nodes (53): ARCHIVE_HEADER_FIXED_BYTES, ARCHIVE_MAGIC, ARCHIVE_VERSION, ArchiveAssetInput, ArchiveAssetManifestEntry, isRecord(), MAGIC_BYTES, packProjectArchive() (+45 more)

### Community 2 - "createWebAudioEngine"
Cohesion: 0.13
Nodes (49): decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), createZeroLatencySoftClipCurve(), scheduleMetronomeClick(), createWebAudioEngine() (+41 more)

### Community 3 - "studio.ts"
Cohesion: 0.05
Nodes (53): FxPreset, AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, clamp(), COMP_ATTACK_MS, COMP_ATTACK_SEC (+45 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.05
Nodes (47): dependencies, @breezystack/lamejs@^1.2.7, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, devDependencies (+39 more)

### Community 5 - "worklet.js"
Cohesion: 0.04
Nodes (50): convertI32PairToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _fd_read(), _fd_seek(), _fd_write() (+42 more)

### Community 6 - "synthPrimitives.ts"
Cohesion: 0.13
Nodes (16): renderRecipe(), ActiveVoiceEntry, createPolyVoicePool(), evictOldestIfNeeded(), getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleDrumRow() (+8 more)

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
Cohesion: 0.09
Nodes (9): AiToolsPanel, BottomDock(), DockPanelFallback(), FxAutoPitchPanel, buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec (+1 more)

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
Cohesion: 0.12
Nodes (39): generateSessionToken(), verifyCsrf(), handleCreateBandInvite(), getProjectAccess(), handleCloudForkPublicProject(), handleCreateInvite(), handleDeleteComment(), handleGetProjectCollab() (+31 more)

### Community 21 - "FxAutoPitchPanel.tsx"
Cohesion: 0.23
Nodes (27): clampOrDefault(), finiteOrDefault(), isRecord(), mergeTrackFxPatch(), resolveTrackAmpParams(), resolveTrackCompressorParams(), round1(), sanitizeTrackAmpParams() (+19 more)

### Community 22 - "HomePage.tsx"
Cohesion: 0.09
Nodes (25): createBand(), createBandInvite(), deleteBand(), removeBandMember(), updateBand(), BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated (+17 more)

### Community 23 - "bands.ts"
Cohesion: 0.20
Nodes (18): isValidBandInviteToken(), validateBandDescription(), validateBandName(), handleCreateSubmit(), BandAuthedUser, BandMemberRow, BandRow, buildBandSummary() (+10 more)

### Community 24 - "domain/collab.ts"
Cohesion: 0.15
Nodes (23): clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, detectVersionConflict(), INVITE_TTL_MS, isValidInviteToken(), MAX_COMMENT_BODY_CHARS (+15 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.15
Nodes (23): buildDrumGridForGenre(), ChordDegree, chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), extractBpmFromPrompt(), formatChordName() (+15 more)

### Community 26 - "fxAssetStore.ts"
Cohesion: 0.10
Nodes (29): handleDeleteSelectedIr(), handleDeleteSelectedNam(), handleIrFileChange(), handleNamFileChange(), updateFxWithResume(), formatMiB(), MAX_CUSTOM_ASSET_NAME_LENGTH, MAX_IR_DURATION_SEC (+21 more)

### Community 27 - "webAudioEngine.ts"
Cohesion: 0.09
Nodes (35): Goals vs. Non-Goals, BuildTrackFxChainOptions, FxChainHandle, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL (+27 more)

### Community 28 - "m2.test.ts"
Cohesion: 0.09
Nodes (24): getOrComputeAutoPitchBuffer(), AUTOMATION_LOOP_RAMP_SEC, analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ (+16 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.06
Nodes (52): CloudStorageShardUsage, CLOUD_GC_GRACE_MS, computeUserStorageLimitBytes(), D1_SHARD_BACKENDS, D1_SHARD_SET, D1ShardBackend, isD1ShardBackend(), MAX_SINGLE_DB_BYTES (+44 more)

### Community 30 - "Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）"
Cohesion: 0.18
Nodes (14): 1. 4 ポート分離アーキテクチャとデータフロー, 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, Technical Plan (Architecture) (+6 more)

### Community 31 - "StudioPage.tsx"
Cohesion: 0.12
Nodes (25): shouldPollCollabProject(), ExportShareModal, isEditableElement(), StudioPage(), StudioWorkspace(), clampDockHeightPx(), clampDrawerWidthPx(), clampMobileSheetHeightDvh() (+17 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.22
Nodes (8): wrapLoopTick(), createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

### Community 33 - "Tick"
Cohesion: 0.16
Nodes (8): DrumScheduledEvent, DragState, AutomationWindowSegment, MagneticDragResult, ActiveRecordedNote, MidiRecordingFinalResult, MidiRecordingSession, Tick

### Community 35 - "cloudClient.ts"
Cohesion: 0.12
Nodes (28): acceptBandInvite(), acceptProjectInvite(), apiJson(), CloudApiError, CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage (+20 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.18
Nodes (13): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+5 more)

### Community 38 - "m7_recording_amp.test.ts"
Cohesion: 0.12
Nodes (25): clampManualLatencyOffsetMs(), MAX_MANUAL_LATENCY_OFFSET_MS, MIN_MANUAL_LATENCY_OFFSET_MS, AudioInputOption, INPUT_CHANNEL_OPTIONS, LATENCY_PRESETS, LatencyCalibrationModal(), commitDraft() (+17 more)

### Community 40 - "m7_editing_export.test.ts"
Cohesion: 0.12
Nodes (29): deleteAutomationPointInLane(), upsertAutomationPointInLane(), sanitizeProjectTitle(), cloneClipForPaste(), cloneStepPattern(), computeMagneticDragTick(), getAudioClipWaveformRange(), getSafeSourceOffsetSec() (+21 more)

### Community 41 - "createAutoPitchClient"
Cohesion: 0.21
Nodes (7): createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), buildAutoPitchCacheKey()

### Community 42 - "cloudClient.ts"
Cohesion: 0.15
Nodes (27): CloudUser, deleteCloudProject(), fetchMe(), listBands(), listCloudProjects(), loginAccount(), logoutAccount(), putCloudProject() (+19 more)

### Community 43 - "BottomDock.tsx"
Cohesion: 0.16
Nodes (15): lucide-react, react, BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockTabDefinition, PianoRollPanel, AutomationMobileEditor() (+7 more)

### Community 44 - "ProjectsPage"
Cohesion: 0.11
Nodes (15): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, downloadRecordingAsset() (+7 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.17
Nodes (12): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Goals, Non-Functional Requirements, Non-Goals (+4 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 49 - "audioFileImport.ts"
Cohesion: 0.13
Nodes (23): 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, AudioFileImportError, AudioImportErrorCode, AudioImportValidationResult, BuildImportedAudioClipParams, decodeAudioFileForImport(), DecodedAudioImportResult, encodeMonoFloat32ToWavBlob() (+15 more)

### Community 50 - "AppShell.tsx"
Cohesion: 0.16
Nodes (11): AppShell(), AuthModal, syncStatusLabel(), applyPwaUpdate(), getPwaSnapshot(), initPwa(), listeners, PwaSnapshot (+3 more)

### Community 51 - "midiExport.ts"
Cohesion: 0.25
Nodes (15): buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), encodeEventsToTrackData(), encoder, encodeVlq(), exportProjectToMidi(), ExportProjectToMidiOptions (+7 more)

### Community 52 - "TimelineGrid.tsx"
Cohesion: 0.10
Nodes (34): applyAutomationOps(), buildTrackChain(), applyAutomationOps(), scheduleTrackAutomationForWindow(), AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), buildPolylinePoints() (+26 more)

### Community 53 - "timebase.ts"
Cohesion: 0.12
Nodes (26): Verification Plan, buildImportedAudioClipMeta(), CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes() (+18 more)

### Community 54 - "fork.ts"
Cohesion: 0.33
Nodes (11): 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Key Decisions & Staging for Next Steps, handleAddLoop(), cloneAutomation(), cloneAutomationLane(), cloneClip(), cloneNotes(), clonePattern() (+3 more)

### Community 55 - "seedProjects.ts"
Cohesion: 0.25
Nodes (9): handleCreatePattern(), BUILTIN_AUDIO_RECIPES, BuiltinAudioRecipe, BuiltinDrumHit, cloneMidiNotes(), createDefaultStepPattern(), createSeedProjects(), makeSteps() (+1 more)

### Community 56 - "projectStore.ts"
Cohesion: 0.14
Nodes (19): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, DEFAULT_SEED_MIDI_NOTES, sanitizeTimeSignature(), backupCorruptRaw(), classifyStorageError(), CORRUPT_BACKUP_KEY, createLocalProjectStore(), getStorage() (+11 more)

### Community 57 - "TimelineGrid.tsx"
Cohesion: 0.09
Nodes (25): TimelineGrid(), abortRulerScrub(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback(), finishClipDrag(), finishRulerScrub(), getTickFromClientX() (+17 more)

### Community 58 - "StudioSessionProvider.tsx"
Cohesion: 0.16
Nodes (23): MicRecorderError, countProjectMidiNotes(), CopiedClipState, LiveMidiTarget, StudioSessionContext, StudioSessionContextValue, DEFAULT_PX_PER_BEAT, formatFlushErrorNotice() (+15 more)

### Community 59 - "m7_home_folders.test.ts"
Cohesion: 0.20
Nodes (17): sanitizeBandId(), collectBandFolders(), getCanonicalSeedFingerprints(), groupProjectsByBandFolder(), isSeedDemoModified(), MAX_FOLDER_NAME_LENGTH, MAX_PROJECT_TITLE_LENGTH, projectContentFingerprint() (+9 more)

### Community 60 - "stemSplitterWorker.ts"
Cohesion: 0.13
Nodes (17): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress (+9 more)

### Community 61 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.15
Nodes (13): Critical User Journeys (CUJs), CUJ 1: 再生中にクリック音なしでトラック FX（EQ・コンプ・ギターアンプ）を作り込む, CUJ 2: ボーカル録音やオーディオクリップへオフライン AutoPitch を適用する, CUJ 3: PC とモバイルで Volume / Pan オートメーションを編集・再生追従させる, CUJ 4: 外部 MIDI または画面鍵盤で非破壊 MIDI 録音し、最小ピアノロールで仕上げる, Detailed Implementation Plan, Goals, Non-Functional Requirements (+5 more)

### Community 63 - "autoPitchWorker.ts"
Cohesion: 0.09
Nodes (9): AutoPitchClient, AutoPitchClientOptions, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchQueueController, AutoPitchWorkerPort, AutoPitchWorkerResponse, AutoPitchTrackStatus (+1 more)

### Community 65 - "StorageManagerModal.tsx"
Cohesion: 0.12
Nodes (26): fetchCloudStorageUsage(), runCloudStorageGc(), clampRatioPct(), formatBytes(), formatLimitMb(), formatShardLabel(), ProjectRowEntry, QUALITY_OPTIONS (+18 more)

### Community 66 - "AiToolsPanel.tsx"
Cohesion: 0.13
Nodes (12): StemSplitCancelledError, SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleAnalyzeMastering(), handleRunSplitter(), formatSignedDb() (+4 more)

### Community 67 - "Alternatives Considered"
Cohesion: 0.20
Nodes (10): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+2 more)

### Community 68 - "CollabForkTab.tsx"
Cohesion: 0.15
Nodes (13): createProjectComment(), createProjectInvite(), deleteProjectComment(), fetchProjectCollab(), removeProjectCollaborator(), CollabForkTab(), handleCreateInvite(), handleDeleteComment() (+5 more)

### Community 69 - "cloudSync.ts"
Cohesion: 0.18
Nodes (13): AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, AuthValidationResult, ChunkByteRange, CloudProjectRecord, DEFAULT_CLOUD_CHUNK_BYTES (+5 more)

### Community 70 - "m8_storage_opt.test.ts"
Cohesion: 0.15
Nodes (3): SEED_DEMO_IDS, createMemoryStorage(), makeMemoryStorage()

### Community 71 - "aiMastering.ts"
Cohesion: 0.23
Nodes (15): analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MASTERING_PRESET_LIST, MASTERING_PRESETS (+7 more)

### Community 72 - "App.tsx"
Cohesion: 0.17
Nodes (11): App(), BandInvitePage, HomePage, InvitePage, NotFoundPage(), ProjectsPage, RouteLoadingFallback(), StudioPage (+3 more)

### Community 73 - "auth.ts"
Cohesion: 0.15
Nodes (23): buildClearSessionCookie(), buildSessionCookie(), bytesToHex(), hashPassword(), hexToBytes(), isSecureRequest(), parseSessionCookie(), PBKDF2_ITERATIONS (+15 more)

### Community 74 - "createMicRecorder"
Cohesion: 0.13
Nodes (14): classifyMicError(), CreateMicRecorderOptions, formatMicErrorNotice(), MicRecorderErrorCode, buildAudioCaptureConstraints(), ChannelModeGains, createMonoInputMixer(), getChannelModeGains() (+6 more)

### Community 75 - "bandFolderStore.ts"
Cohesion: 0.37
Nodes (13): useBandFolders(), addBandFolder(), BAND_FOLDERS_STORE_KEY, emitChange(), getBandFoldersSnapshot(), listeners, loadBandFolders(), normalizeFolderList() (+5 more)

### Community 76 - "exportCodec.ts"
Cohesion: 0.16
Nodes (17): buildExportFilename(), copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav16(), isLikelyMp3Bytes(), padInt16ToLength() (+9 more)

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
Cohesion: 0.15
Nodes (13): MixdownPhase, ExportFormat, ExportScope, ExportShareModal(), ExportShareModalContent(), handleSubmit(), ExportShareModalProps, FORMAT_OPTIONS (+5 more)

### Community 82 - "fxExtended.ts"
Cohesion: 0.11
Nodes (23): applyBiquadInPlace(), BiquadCoeffs, CABINET_SPECS, CabinetSpec, computeHighpassCoeffs(), computeLowpassCoeffs(), computePeakingCoeffs(), createMulberry32() (+15 more)

### Community 83 - "midi.ts"
Cohesion: 0.12
Nodes (17): clampMidiPitch(), compareMidiNotes(), COUNT_IN_PREROLL_MS, createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote(), DEFAULT_MIDI_NOTE_VELOCITY, formatMidiPitch() (+9 more)

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "stemSplitterDsp.ts"
Cohesion: 0.18
Nodes (14): applyMaskAndSynthesize(), buildBandWeights(), ensureFftTables(), fftRadix2(), getHannWindow(), median11(), splitAudioStems(), analyzeFrameIntoSlot() (+6 more)

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "NewTrackModal.tsx"
Cohesion: 0.14
Nodes (12): AUDIO_FILE_INPUT_ACCEPT, SongstarterResult, ModalFrame(), ModalFrameProps, NewTrackModal(), NewTrackModalProps, NewTrackModalTab, TRACK_KIND_OPTIONS (+4 more)

### Community 88 - "Analysis"
Cohesion: 0.12
Nodes (13): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, Alternatives Weighed, Analysis, Ideal Final Result (IFR), Overview, StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画 (+5 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "FxAutoPitchPanel.tsx"
Cohesion: 0.12
Nodes (32): ParamControlProps, ALL_OFF_PATCH, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS, CABINET_MODEL_OPTIONS, FX_PRESETS, PHASER_STAGE_OPTIONS, REVERB_MODE_OPTIONS (+24 more)

### Community 91 - "createMicRecorder"
Cohesion: 0.28
Nodes (8): createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), stopMediaStream(), computeMaxRecordingSamples()

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 94 - "assertAlive"
Cohesion: 0.33
Nodes (6): assertAlive(), dispose(), expectedSampleRate(), freeScratch(), prewarm(), reset()

### Community 95 - "getEnvStrings"
Cohesion: 0.40
Nodes (5): _environ_get(), _environ_sizes_get(), getEnvStrings(), getExecutableName(), stringToAscii()

### Community 96 - "aiSongstarter.ts"
Cohesion: 0.21
Nodes (12): handleRunSongstarter(), buildTracksFromBlueprint(), createProjectFromBlueprint(), toMidiNotes(), SONGSTARTER_FOUR_BARS_TICKS, SONGSTARTER_GENRES, SongstarterGenre, SongstarterMood (+4 more)

### Community 97 - "constructor"
Cohesion: 1.00
Nodes (3): constructor(), onControl(), relay()

### Community 98 - "dbToLinear"
Cohesion: 0.67
Nodes (3): dbToLinear(), setInputGainDb(), setOutputGainDb()

### Community 99 - "Project"
Cohesion: 0.15
Nodes (23): RenderProjectMixdownOptions, AutomationOverlayProps, BandFolderGroup, GroupedBandProjects, ProjectsState, ProjectUndoEntry, UndoHistoryMap, ProjectsContext (+15 more)

### Community 100 - "TransportBar.tsx"
Cohesion: 0.10
Nodes (13): CATEGORIES, CategoryFilter, LoopsTab(), TransportBar(), commitBpm(), transportSyncLabel(), MOCK_LOOPS, MockLoopItem (+5 more)

### Community 102 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 103 - "security.ts"
Cohesion: 0.24
Nodes (9): ALLOWED_AUDIO_MIME_SET, ALLOWED_AUDIO_MIME_TYPES, AllowedAudioMimeType, evaluateRateLimitWindow(), normalizeAllowedAudioMimeType(), RateLimitWindowDecision, RateLimitWindowState, extractReferencedRecAssetIdsFromPayloadJson() (+1 more)

### Community 104 - "RightDrawer.tsx"
Cohesion: 0.20
Nodes (8): DRAWER_TABS, DrawerTabDefinition, RightDrawerProps, DEFAULT_MOBILE_SHEET_HEIGHT_DVH, DRAWER_WIDTH_MAX, DRAWER_WIDTH_MIN, MOBILE_SHEET_HEIGHT_MAX_DVH, MOBILE_SHEET_HEIGHT_MIN_DVH

### Community 105 - "PianoRollPanel"
Cohesion: 0.24
Nodes (7): inferInitialBaseOctave(), PianoRollPanel(), auditionPitch(), handleCellClick(), handleCreateClip(), handleShiftPitch(), createDefaultMidiClip()

### Community 107 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 108 - "MicRecorderPort"
Cohesion: 0.15
Nodes (7): Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, Target Files to Create/Modify, 1. 全体アーキテクチャと M1 からの拡張境界, MicRecorderInstance, MicRecorderPort

### Community 110 - "wavCodec.ts"
Cohesion: 0.14
Nodes (14): encodeStemToWav(), createWavHeader(), DEFAULT_SILENCE_MIN_KEEP_SEC, DEFAULT_SILENCE_PAD_SEC, DEFAULT_SILENCE_THRESHOLD_DB, LatencyCompensationResult, MAX_LATENCY_COMPENSATION_SEC, MAX_TOTAL_LATENCY_COMPENSATION_SEC (+6 more)

### Community 111 - "createStemSplitterClient"
Cohesion: 0.57
Nodes (4): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker()

### Community 112 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.12
Nodes (24): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Analysis, Ideal Final Result (IFR), 2. トラック Audio Graph とピンポン型シャドウ枝 FX チェーン, 3. オフライン AutoPitch パイプライン（90 秒上限・48 MB 保護 LRU・F0 分離・ホットスワップ） (+16 more)

### Community 113 - "requestSongstarter"
Cohesion: 0.40
Nodes (4): requestSongstarter(), NewTrackModalContent(), handleAiSubmit(), runSongstarter()

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 713 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `createWebAudioEngine()` connect `createWebAudioEngine` to `fxGraphBuilder.ts`, `synthPrimitives.ts`, `FxAutoPitchPanel.tsx`, `fxAssetStore.ts`, `webAudioEngine.ts`, `createMockTransportClock`, `createAutoPitchClient`, `TimelineGrid.tsx`, `timebase.ts`, `StudioSessionProvider.tsx`, `createMicRecorder`, `Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09701928696668614 - nodes in this community are weakly interconnected._
- **Why does `react` connect `BottomDock.tsx` to `Package Dependencies & Scripts`, `BottomDock.tsx`, `HomePage.tsx`, `StudioPage.tsx`, `cloudClient.ts`, `m7_recording_amp.test.ts`, `cloudClient.ts`, `ProjectsPage`, `AppShell.tsx`, `TimelineGrid.tsx`, `StudioSessionProvider.tsx`, `StorageManagerModal.tsx`, `AiToolsPanel.tsx`, `CollabForkTab.tsx`, `cloudSync.ts`, `App.tsx`, `bandFolderStore.ts`, `ExportShareModal.tsx`, `NewTrackModal.tsx`, `FxAutoPitchPanel.tsx`, `Project`, `TransportBar.tsx`, `RightDrawer.tsx`, `WaveformCanvas.tsx`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `sanitizeProject()` (e.g. with `Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）` and `Verification Plan`) actually correct?**
  _`sanitizeProject()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **Should `Project` be split into smaller, more focused modules?**
  _Cohesion score 0.051759834368530024 - nodes in this community are weakly interconnected._