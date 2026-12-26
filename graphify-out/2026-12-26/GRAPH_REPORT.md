# Graph Report - studiofork-pwa  (2026-12-26)

## Corpus Check
- 166 files · ~198,973 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .wasm 1, .jsonc 1)

## Summary
- 2190 nodes · 6051 edges · 115 communities (99 shown, 16 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 266 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f8b20a9a`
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
- domain/collab.ts
- aiSongstarterCore.ts
- fxAssetStore.ts
- auth.ts
- autoPitchDsp.ts
- audioObjectStorage.ts
- timebase.ts
- m7_editing_export.test.ts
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
- m8_storage_opt.test.ts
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
- Analysis
- createAutoPitchClient
- projectStore.ts
- TimelineGrid.tsx
- ProjectStorePort
- createWebAudioEngine
- stemSplitterDsp.ts
- StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音
- TransportPort
- autoPitchWorker.ts
- AudioTransportPort
- cloudStoragePrefsStore.ts
- AiToolsPanel.tsx
- exportCodec.ts
- CollabForkTab.tsx
- AppShell.tsx
- useHomePreviewPlayer.ts
- aiMastering.ts
- App.tsx
- StudioPage.tsx
- createMicRecorder
- putAssetChunk
- stemSplitterWorker.ts
- m7_recording_amp.test.ts
- _strftime
- asyncLoad
- ExceptionInfo
- ExportShareModal.tsx
- audio.test.ts
- requestSongstarter
- abort
- InstrumentPanel.tsx
- fx-dynamics-processor.js
- RightDrawer.tsx
- Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）
- intArrayFromString
- FxAutoPitchPanel.tsx
- InvitePage.tsx
- callRuntimeCallbacks
- m3_export.test.ts
- assertAlive
- getEnvStrings
- copy-nam-assets.mjs
- constructor
- dbToLinear
- Key Decisions & Staging for Next Steps
- TransportBar.tsx
- createStemSplitterClient
- autoPitchWorker.ts
- BandInvitePage.tsx
- ExternalAssetStoragePort
- createMidiRecordingSession
- createAutoPitchLruCache
- Alternatives Considered
- MicRecorderPort
- namRuntime.ts
- wavCodec.ts
- RightDrawer
- createPolyVoicePool
- AutoPitchWorkerPort
- makeMemoryStorage

## God Nodes (most connected - your core abstractions)
1. `createWebAudioEngine()` - 79 edges
2. `Project` - 47 edges
3. `buildTrackFxChain()` - 41 edges
4. `TimelineGrid()` - 41 edges
5. `Tick` - 41 edges
6. `react` - 39 edges
7. `sanitizeProject()` - 39 edges
8. `getWasmTableEntry()` - 38 edges
9. `useProjects()` - 38 edges
10. `handleApiRequest()` - 38 edges

## Surprising Connections (you probably didn't know these)
- `Goals` --references--> `isTrackAudible()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/domain/audible.ts
- `3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界` --references--> `projectReducer()`  [INFERRED]
  docs/designs/milestone1_concepts_brief.md → src/domain/projectReducer.ts
- `Non-Functional Requirements` --references--> `Clip`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ` --references--> `StudioUiState`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/types/studio.ts
- `Verification Plan` --references--> `computePeaksFromSamples()`  [INFERRED]
  docs/designs/milestone1_audio_engine.md → src/audio/peaks.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]

## Communities (115 total, 16 thin omitted)

### Community 0 - "fxGraphBuilder.ts"
Cohesion: 0.12
Nodes (47): Verification Plan, AUTOWAH_PROCESSOR_NAME, buildTrackFxChain(), cacheIrBuffer(), FX_DYNAMICS_WORKLET_URL, getCabinetIrBuffer(), getContextIrCache(), getReverbIrBuffer() (+39 more)

### Community 1 - "AssetStorePort"
Cohesion: 0.18
Nodes (3): RenderProjectMixdownOptions, CreateWebAudioEngineOptions, AssetStorePort

### Community 2 - "runSchedulerTick"
Cohesion: 0.22
Nodes (29): getOrComputeAutoPitchBuffer(), scheduleMetronomeClick(), createWebAudioEngine(), cancelActiveSources(), clearStallProbe(), computeAudioLiveTick(), disconnectNodes(), emitFrame() (+21 more)

### Community 3 - "studio.ts"
Cohesion: 0.05
Nodes (56): FxPreset, AMP_CURVE_SAMPLES, ampCurveCache, AUTOPITCH_MAX_MANUAL_SHIFT_SEMITONES, AUTOPITCH_MIN_MANUAL_SHIFT_SEMITONES, clamp(), COMP_ATTACK_MS, COMP_ATTACK_SEC (+48 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.06
Nodes (45): dependencies, @happysoftware/nam-web@^0.2.0, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, devDependencies, @cloudflare/workers-types@^5.20261217.1 (+37 more)

### Community 5 - "worklet.js"
Cohesion: 0.04
Nodes (50): convertI32PairToI53Checked(), doCallback(), done(), doReadv(), doWritev(), _fd_read(), _fd_seek(), _fd_write() (+42 more)

### Community 6 - "synthPrimitives.ts"
Cohesion: 0.18
Nodes (14): renderRecipe(), ActiveVoiceEntry, getNoiseBuffer(), noiseBufferCache, scheduleDrumPad(), scheduleDrumRow(), scheduleHatCymbal(), scheduleKick() (+6 more)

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
Cohesion: 0.11
Nodes (11): AiToolsPanel, BottomDock(), BottomDockProps, ContextAdaptiveEditor(), DOCK_TABS, DockPanelFallback(), DockTabDefinition, FxAutoPitchPanel (+3 more)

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
Cohesion: 0.14
Nodes (38): extractReferencedRecAssetIdsFromPayloadJson(), buildClearSessionCookie(), buildSessionCookie(), isSecureRequest(), parseSessionCookie(), sha256Hex(), validatePassword(), validateUsername() (+30 more)

### Community 21 - "FxAutoPitchPanel.tsx"
Cohesion: 0.09
Nodes (33): AMP_MODEL_PROFILES, applyBiquadInPlace(), BiquadCoeffs, CABINET_SPECS, CabinetSpec, computeHighpassCoeffs(), computeLowpassCoeffs(), computePeakingCoeffs() (+25 more)

### Community 22 - "HomePage.tsx"
Cohesion: 0.14
Nodes (16): createBand(), createBandInvite(), deleteBand(), removeBandMember(), updateBand(), collectBandFolders(), BandListItem, formatDate() (+8 more)

### Community 23 - "bands.ts"
Cohesion: 0.13
Nodes (29): BAND_ID_PATTERN, BAND_INVITE_TTL_MS, BandInviteCreated, BandMember, BandRole, BandValidationResult, buildBandInviteUrl(), isValidBandInviteToken() (+21 more)

### Community 24 - "domain/collab.ts"
Cohesion: 0.12
Nodes (32): clampBpmValue(), clampTickValue(), COLLAB_POLL_INTERVAL_MS, CommentValidationResult, detectVersionConflict(), INVITE_TTL_MS, isValidInviteToken(), MAX_COMMENT_BODY_CHARS (+24 more)

### Community 25 - "aiSongstarterCore.ts"
Cohesion: 0.11
Nodes (31): buildDrumGridForGenre(), ChordDegree, chordIntervals(), clampSafeBpm(), createRng(), defaultBpmFor(), extractBpmFromPrompt(), formatChordName() (+23 more)

### Community 26 - "fxAssetStore.ts"
Cohesion: 0.10
Nodes (28): handleDeleteSelectedIr(), handleDeleteSelectedNam(), handleIrFileChange(), handleNamFileChange(), updateFxWithResume(), formatMiB(), MAX_CUSTOM_ASSET_NAME_LENGTH, MAX_IR_DURATION_SEC (+20 more)

### Community 27 - "auth.ts"
Cohesion: 0.19
Nodes (14): bytesToHex(), generateSessionToken(), hashPassword(), hexToBytes(), PBKDF2_ITERATIONS, SESSION_COOKIE_NAME, SESSION_TTL_MS, SESSION_TTL_SECONDS (+6 more)

### Community 28 - "autoPitchDsp.ts"
Cohesion: 0.09
Nodes (24): AUTOMATION_LOOP_RAMP_SEC, analyzeMonophonicPitch(), AUTOPITCH_CACHE_MAX_BYTES, AUTOPITCH_CLARITY_THRESHOLD, AUTOPITCH_CROSSFADE_SEC, AUTOPITCH_F0_MAX_HZ, AUTOPITCH_F0_MIN_HZ, AUTOPITCH_HOP_SEC (+16 more)

### Community 29 - "audioObjectStorage.ts"
Cohesion: 0.10
Nodes (19): CloudStorageShardUsage, D1ShardBackend, StorageBackend, AudioAssetRow, BoundD1Shard, CloudStorageGcReport, CloudStorageUsageReport, CompleteAssetParams (+11 more)

### Community 30 - "timebase.ts"
Cohesion: 0.18
Nodes (16): Verification Plan, computeLatencyCompensation(), trimInt16Chunks(), clampTick(), DEFAULT_TIME_SIGNATURE, formatTimecode(), MAX_BPM, MIN_BPM (+8 more)

### Community 31 - "m7_editing_export.test.ts"
Cohesion: 0.16
Nodes (18): clampDockHeightPx(), clampDrawerWidthPx(), clampMobileSheetHeightDvh(), clampTrackHeaderWidthPx(), clampTrackRowHeightPx(), DEFAULT_STUDIO_LAYOUT, DOCK_HEIGHT_VIEWPORT_RATIO, loadStudioLayout() (+10 more)

### Community 32 - "createMockTransportClock"
Cohesion: 0.13
Nodes (17): 1. 4 ポート分離アーキテクチャとデータフロー, 2. トランスポート／録音単一ステートマシン（FSM）とオーディオ状態, 3. Web Audio グラフ・単一内蔵音源・`OfflineAudioContext` キャッシュ, 4. `AudioWorklet` 録音・レイテンシ補正・時間契約の統一, 5. 型契約の拡張（`STORAGE_SCHEMA_VERSION = 1` 後方互換維持）, 6. 2 ストア整合性・Mark-and-Sweep GC・削除 UI・構造化ログ, Technical Plan (Architecture), wrapLoopTick() (+9 more)

### Community 33 - "Tick"
Cohesion: 0.08
Nodes (21): RawMidiEvent, DrumScheduledEvent, MetronomeEvent, MidiScheduledEvent, WindowSegment, AutomationWindowSegment, MagneticDragOptions, MagneticDragResult (+13 more)

### Community 35 - "StudioSessionProvider.tsx"
Cohesion: 0.29
Nodes (15): CopiedClipState, LiveMidiTarget, StudioSessionContext, StudioSessionContextValue, DEFAULT_PX_PER_BEAT, ActiveModal, AssetPeaksResult, Clip (+7 more)

### Community 36 - "createAutoPitchQueueController"
Cohesion: 0.26
Nodes (4): createAutoPitchQueueController(), emitStatuses(), pump(), setStatus()

### Community 37 - "webMidiAdapter.ts"
Cohesion: 0.13
Nodes (15): createInitialWebMidiStatus(), createWebMidiAdapter(), detachAccess(), emitStatus(), syncInputs(), unbindAllInputs(), isWebMidiSupported(), MinimalMIDIAccess (+7 more)

### Community 38 - "seedProjects.ts"
Cohesion: 0.16
Nodes (18): CATEGORIES, CategoryFilter, handleAddLoop(), cloneAutomation(), cloneAutomationLane(), cloneClip(), cloneNotes(), clonePattern() (+10 more)

### Community 39 - "projectReducer.ts"
Cohesion: 0.09
Nodes (51): deleteAutomationPointInLane(), upsertAutomationPointInLane(), sanitizeBandId(), BandFolderGroup, getCanonicalSeedFingerprints(), GroupedBandProjects, groupProjectsByBandFolder(), isSeedDemoModified() (+43 more)

### Community 40 - "Tick"
Cohesion: 0.11
Nodes (28): lucide-react, react, AutomationMobileEditor(), formatValue(), MixerPanel(), BLACK_PITCH_CLASSES, inferInitialBaseOctave(), LENGTH_PRESETS (+20 more)

### Community 41 - "midiExport.ts"
Cohesion: 0.26
Nodes (15): buildTrackChunk(), collectDrumTrackEvents(), collectMidiTrackEvents(), encodeEventsToTrackData(), encoder, encodeVlq(), exportProjectToMidi(), ExportProjectToMidiOptions (+7 more)

### Community 42 - "cloudClient.ts"
Cohesion: 0.12
Nodes (37): apiJson(), CloudAssetMeta, CloudExternalProviderInfo, cloudForkPublicProject(), CloudProjectStorageUsage, CloudStorageGcResult, CloudStorageUsage, CloudUser (+29 more)

### Community 43 - "m8_storage_opt.test.ts"
Cohesion: 0.16
Nodes (14): CLOUD_GC_GRACE_MS, D1_SHARD_BACKENDS, D1_SHARD_SET, MAX_SINGLE_DB_BYTES, MAX_USER_STORAGE_CAP_BYTES, R2_STORAGE_LIMIT_HINT_BYTES, selectBestD1Shard(), SelectShardResult (+6 more)

### Community 44 - "ProjectsPage.tsx"
Cohesion: 0.11
Nodes (13): SongstarterResult, ModalFrame(), ModalFrameProps, NewTrackModal(), NewTrackModalProps, NewTrackModalTab, SongstarterApplyMode, TRACK_KIND_OPTIONS (+5 more)

### Community 45 - "StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画"
Cohesion: 0.17
Nodes (12): Critical User Journeys (CUJs), CUJ 1: 初期デモ曲を開いて即座に全体演奏・ミキサー操作・実波形を確認する, CUJ 2: Audio トラックへ 1 小節カウントイン付きでマイク多重録音しリロード復元・Fork 共有する, CUJ 3: カウントインキャンセル・クリップ削除・GC 保護を安全に行う, CUJ 4: Safari 割り込み・マイク拒否・容量超過／データ欠損・ヘッドレス環境でクラッシュせず継続する, Goals, Non-Functional Requirements, Non-Goals (+4 more)

### Community 48 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 50 - "webAudioEngine.ts"
Cohesion: 0.12
Nodes (33): FxChainHandle, applyAutomationOps(), buildTrackChain(), computeProjectEndTick(), MIXDOWN_RELEASE_TAIL_SEC, MIXDOWN_SAMPLE_RATE, MixdownResult, AudioScheduledEvent (+25 more)

### Community 51 - "bandFolderStore.ts"
Cohesion: 0.37
Nodes (14): sanitizeFolderName(), useBandFolders(), addBandFolder(), BAND_FOLDERS_STORE_KEY, emitChange(), getBandFoldersSnapshot(), listeners, loadBandFolders() (+6 more)

### Community 52 - "AutomationOverlay.tsx"
Cohesion: 0.16
Nodes (22): AutomationOverlay(), handlePointPointerMove(), handleSvgClick(), AutomationOverlayProps, buildPolylinePoints(), clientYToValue(), DragState, valueToY() (+14 more)

### Community 53 - "resolveTrackAmpParams"
Cohesion: 0.28
Nodes (23): clampOrDefault(), finiteOrDefault(), isRecord(), mergeTrackFxPatch(), round1(), sanitizeTrackAmpParams(), sanitizeTrackAutoPitchParams(), sanitizeTrackCompressorParams() (+15 more)

### Community 54 - "Analysis"
Cohesion: 0.29
Nodes (7): 1. アーキテクチャ責務分離と単一非同期ステートマシン, 2. AudioWorklet 録音・カウントイン・入力フィードバック vs. PWA 配信・RAM 経済性, 3. 2 ストア（`localStorage` + IndexedDB）整合性と Mark-and-Sweep GC の安全境界, 4. 単一内蔵音源によるオンデマンド合成キャッシュと実ピーク波形, 5. 時間契約統一・M0 後方互換・選択クリップ削除 UI・観測性, Analysis, Ideal Final Result (IFR)

### Community 55 - "createAutoPitchClient"
Cohesion: 0.18
Nodes (9): AutoPitchClientOptions, createAutoPitchClient(), clearAllDebounces(), clearDebounceForTrack(), pruneAudioBufferCache(), dispatchJob(), wrapOutputBuffer(), buildAutoPitchCacheKey() (+1 more)

### Community 56 - "projectStore.ts"
Cohesion: 0.12
Nodes (27): 6. データ契約・後方互換・観測性・`node --test` 純粋検証境界, Non-Functional Requirements, Phase 2: オートメーション・Web MIDI・最小ピアノロール・MIDI 録音（新規対象 20 ファイル: 新規 9 / 変更 11、＋Phase 1 継続拡張 13 ファイル / 10 項目）, handleCreatePattern(), midiPitchToHz(), cloneMidiNotes(), createDefaultStepPattern(), createSeedProjects() (+19 more)

### Community 57 - "TimelineGrid.tsx"
Cohesion: 0.07
Nodes (37): Phase 1: コア Web Audio マルチトラック再生・内蔵音源・合成キャッシュ・実ピーク波形（20 ファイル: 新規 6 / 変更 14）, ClipDragSession, ClipVisual(), TimelineGrid(), applyClipDragAtClientX(), cleanupClipDragSession(), clearSnapFeedback(), finishClipDrag() (+29 more)

### Community 59 - "createWebAudioEngine"
Cohesion: 0.19
Nodes (22): decodeAndCacheCustomIr(), disposeFxChain(), ensureFxDynamicsWorklet(), getCachedCustomIrBuffer(), isFxDynamicsWorkletReady(), createAbortError(), renderProjectMixdown(), throwIfAborted() (+14 more)

### Community 60 - "stemSplitterDsp.ts"
Cohesion: 0.17
Nodes (14): applyMaskAndSynthesize(), buildBandWeights(), ensureFftTables(), fftRadix2(), getHannWindow(), median11(), splitAudioStems(), analyzeFrameIntoSlot() (+6 more)

### Community 61 - "StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音"
Cohesion: 0.07
Nodes (24): Alternative A: `AudioWorklet` によるリアルタイム AutoPitch, Alternative B: 純 JS Phase Vocoder（STFT/ISTFT）による AutoPitch, Alternative C: 180 秒録音へのチャンク分割 AutoPitch 処理, Alternative D: `Midnight Groove` への個別 `C Minor` バックフィルと `sourceBpm` クリップの BPM 変更時再合成, Alternative E: `StereoPannerNode` の 2 段直列接続による Pan オートメーション, Alternative F: 常設直列 FX チェーン＋Amp 単独 `setTimeout(30)` 非同期破棄, Alternative G: AutoPitch・ギターアンプ・Pan オートメーションの M2.5 分離, Alternative H: `BottomDock` 7 タブ化および `TrackDetailSheet` へのモバイルオートメーション編集二重配置 (+16 more)

### Community 63 - "autoPitchWorker.ts"
Cohesion: 0.12
Nodes (6): AutoPitchClient, WorkerProcessMessage, AutoPitchJobRequest, AutoPitchQueueController, AutoPitchTrackStatus, TrackAutoPitchParams

### Community 65 - "cloudStoragePrefsStore.ts"
Cohesion: 0.22
Nodes (13): CLOUD_STORAGE_PREFS_KEY, CloudStoragePrefs, DEFAULT_CLOUD_STORAGE_PREFS, emitChange(), getCloudStoragePrefsSnapshot(), listeners, loadCloudStoragePrefs(), normalizePrefs() (+5 more)

### Community 66 - "AiToolsPanel.tsx"
Cohesion: 0.13
Nodes (15): SongstarterSource, AI_TOOL_LABELS, AiToolKind, AiToolsPanel(), handleRunSongstarter(), formatSignedDb(), ProjectAudioClipOption, SplitterSourceMode (+7 more)

### Community 67 - "exportCodec.ts"
Cohesion: 0.25
Nodes (12): @breezystack/lamejs@^1.2.7, @breezystack/lamejs, copyToOwnedUint8Array(), createAbortError(), encodeMonoMp3FromWavBlob(), encodeStereoMp3(), encodeStereoWav16(), isLikelyMp3Bytes() (+4 more)

### Community 68 - "CollabForkTab.tsx"
Cohesion: 0.15
Nodes (12): createProjectComment(), createProjectInvite(), deleteProjectComment(), CollabForkTab(), handleCreateInvite(), handleDeleteComment(), handleRemoveCollaborator(), handleSubmitComment() (+4 more)

### Community 69 - "AppShell.tsx"
Cohesion: 0.10
Nodes (24): AppShell(), syncStatusLabel(), AuthModal(), AuthModalContent(), handleSubmit(), AuthMode, AuthValidationResult, ChunkByteRange (+16 more)

### Community 70 - "useHomePreviewPlayer.ts"
Cohesion: 0.18
Nodes (16): computePreviewTotalTicks(), HomePreviewPlayer, preloadPreviewEngine(), PreviewSeekTarget, resolvePreviewLoop(), useHomePreviewPlayer(), WebAudioEngineModule, CloudApiError (+8 more)

### Community 71 - "aiMastering.ts"
Cohesion: 0.22
Nodes (15): handleAnalyzeMastering(), analyzeMixdownAudio(), clamp(), computeAiMasteringSettings(), finiteOr(), isMasteringPreset(), isRecord(), MASTERING_PRESETS (+7 more)

### Community 72 - "App.tsx"
Cohesion: 0.16
Nodes (9): App(), BandInvitePage, InvitePage, NotFoundPage(), RouteLoadingFallback(), StudioPage, ErrorBoundary, ErrorBoundaryProps (+1 more)

### Community 73 - "StudioPage.tsx"
Cohesion: 0.23
Nodes (6): fetchProjectCollab(), ExportShareModal, isEditableElement(), StudioPage(), StudioWorkspace(), StudioLayoutState

### Community 74 - "createMicRecorder"
Cohesion: 0.12
Nodes (18): classifyMicError(), createMicRecorder(), disconnectNodesSync(), emitLevel(), handleWorkletMessage(), releaseHardwareSync(), resetBuffers(), CreateMicRecorderOptions (+10 more)

### Community 75 - "putAssetChunk"
Cohesion: 0.30
Nodes (12): computeUserStorageLimitBytes(), isD1ShardBackend(), checkQuotaForAddition(), completeAssetUpload(), deleteAssetAndChunks(), getBoundD1Shards(), getCloudStorageUsage(), getEffectiveUserLimitBytes() (+4 more)

### Community 76 - "stemSplitterWorker.ts"
Cohesion: 0.13
Nodes (17): PendingJob, SplitAudioResult, SplitStemOutput, StemSplitterClient, scope, StemSplitterWorkerEncodedStem, StemSplitterWorkerError, StemSplitterWorkerProgress (+9 more)

### Community 77 - "m7_recording_amp.test.ts"
Cohesion: 0.23
Nodes (11): clampManualLatencyOffsetMs(), LatencyCalibrationModal(), commitDraft(), AUDIO_CALIBRATION_STORAGE_KEY, AudioCalibrationData, computeTapCalibrationOffsetMs(), loadManualLatencyOffsetMs(), resolveDefaultStorage() (+3 more)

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
Nodes (15): buildExportFilename(), sanitizeFilenameSegment(), MixdownPhase, ExportFormat, ExportScope, ExportShareModal(), ExportShareModalContent(), handleSubmit() (+7 more)

### Community 82 - "audio.test.ts"
Cohesion: 0.06
Nodes (39): CachedBufferEntry, createBuiltinSynthCache(), evictIfOverBudget(), synthesizeSerial(), touchBuffer(), estimateBufferBytes(), getBuiltinSynthCache(), computePeaksFromSamples() (+31 more)

### Community 83 - "requestSongstarter"
Cohesion: 0.50
Nodes (4): requestSongstarter(), NewTrackModalContent(), handleAiSubmit(), runSongstarter()

### Community 84 - "abort"
Cohesion: 0.17
Nodes (13): abort(), _abort(), ___cxa_rethrow(), getBinary(), getBinaryPromise(), getValue(), initRandomFill(), instantiateArrayBuffer() (+5 more)

### Community 85 - "InstrumentPanel.tsx"
Cohesion: 0.20
Nodes (5): buildOctaveKeys(), InstrumentPanel(), InstrumentView, KeySpec, PAD_LABELS

### Community 86 - "fx-dynamics-processor.js"
Cohesion: 0.24
Nodes (4): dbToGain(), readParam(), StudioForkAutoWahProcessor, StudioForkNoiseGateProcessor

### Community 87 - "RightDrawer.tsx"
Cohesion: 0.20
Nodes (8): DRAWER_TABS, DrawerTabDefinition, RightDrawerProps, DEFAULT_MOBILE_SHEET_HEIGHT_DVH, DRAWER_WIDTH_MAX, DRAWER_WIDTH_MIN, MOBILE_SHEET_HEIGHT_MAX_DVH, MOBILE_SHEET_HEIGHT_MIN_DVH

### Community 88 - "Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）"
Cohesion: 0.11
Nodes (24): 1. トラック FX チェーンの遅延構築・無クリック切替と既存シード互換, 2. オフライン AutoPitch の対象尺上限・F0/合成の分離と既存デモ曲整合, 3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング, 5. PC（1440×900）・モバイル（390×844）のレイアウト統合と操作競合回避, Alternatives Weighed, Analysis, Goals vs. Non-Goals, Ideal Final Result (IFR) (+16 more)

### Community 89 - "intArrayFromString"
Cohesion: 0.25
Nodes (6): intArrayFromString(), LazyUint8Array(), lengthBytesUTF8(), stringToUTF8(), stringToUTF8Array(), stringToUTF8OnStack()

### Community 90 - "FxAutoPitchPanel.tsx"
Cohesion: 0.12
Nodes (28): formatAutoPitchStatus(), formatNamStatus(), ParamControl(), ParamControlProps, ALL_OFF_PATCH, AMP_MODE_OPTIONS, AMP_MODEL_OPTIONS, CABINET_MODEL_OPTIONS (+20 more)

### Community 91 - "InvitePage.tsx"
Cohesion: 0.36
Nodes (6): acceptProjectInvite(), fetchInvitePreview(), ProjectInvitePreview, formatExpiry(), InvitePage(), handleAccept()

### Community 92 - "callRuntimeCallbacks"
Cohesion: 0.32
Nodes (8): addOnPostRun(), addOnPreRun(), callRuntimeCallbacks(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 93 - "m3_export.test.ts"
Cohesion: 0.32
Nodes (5): parseChannelEvents(), ParsedTrackEvent, parseMtrkChunks(), readAscii(), readVlq()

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

### Community 99 - "Key Decisions & Staging for Next Steps"
Cohesion: 0.29
Nodes (5): Alternatives Weighed, Goals vs. Non-Goals, Key Decisions & Staging for Next Steps, Overview, StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画

### Community 100 - "TransportBar.tsx"
Cohesion: 0.15
Nodes (3): TransportBar(), commitBpm(), transportSyncLabel()

### Community 101 - "createStemSplitterClient"
Cohesion: 0.27
Nodes (7): createStemSplitterClient(), cancelActiveJob(), ensureWorker(), terminateWorker(), StemSplitCancelledError, handleRunSplitter(), stripFileExtension()

### Community 102 - "autoPitchWorker.ts"
Cohesion: 0.20
Nodes (8): CachedAssetAnalysis, f0Cache, scope, WorkerClearMessage, WorkerIncoming, WorkerPingMessage, WorkerScope, PitchAnalysis

### Community 103 - "BandInvitePage.tsx"
Cohesion: 0.43
Nodes (6): acceptBandInvite(), fetchBandInvitePreview(), BandInvitePreview, BandInvitePage(), handleAccept(), formatExpiry()

### Community 105 - "createMidiRecordingSession"
Cohesion: 0.31
Nodes (3): createMidiRecordingSession(), canAcceptMoreNotes(), closeActiveNote()

### Community 107 - "Alternatives Considered"
Cohesion: 0.22
Nodes (9): Alternative A: `MediaRecorder`（WebM/Opus・MP4/AAC）によるマイク録音, Alternative B: 手動参照カウントによる Fork 共有アセット管理, Alternative C: `performance.now()` + `AudioContext.currentTime` ハイブリッド継続（100ms クランプ維持）, Alternative D: 録音クリップの BPM 追従（`playbackRate` 変更）, Alternative E: デモ 4 種＋ループ 7 種の個別プロシージャル DSP レシピ開発, Alternative F: 録音カウントイン（1 小節）の M2 先送り, Alternative G: `AudioWorklet` の `?raw` Blob URL 配信を第 1 優先とする方式, Alternative H: 鍵盤／16 パッド試聴音の選択トラックバス経由ルーティング (+1 more)

### Community 108 - "MicRecorderPort"
Cohesion: 0.18
Nodes (6): Detailed Implementation Plan, Gate 0: PWA `AudioWorklet` オフライン配信＆ヘッドレス停滞検知スパイク（2 ファイル: 新規 1 / 変更 1）, Phase 2: マイク多重録音・カウントイン・IndexedDB アセットストア・選択クリップ削除・GC（新規対象 14 ファイル: 新規 5 / 変更 9、＋Phase 1 拡張 6 ファイル）, Target Files to Create/Modify, 1. 全体アーキテクチャと M1 からの拡張境界, MicRecorderPort

### Community 109 - "namRuntime.ts"
Cohesion: 0.15
Nodes (9): BuildTrackFxChainOptions, createNamAudioNode(), ensureNamWorkletRegistered(), fetchNamWasmBinary(), NAM_WASM_URL, NAM_WORKLET_URL, NamNodeHandle, namWorkletContexts (+1 more)

### Community 110 - "wavCodec.ts"
Cohesion: 0.10
Nodes (20): encodeStemToWav(), computePeaksFromInt16Chunks(), createWavHeader(), DEFAULT_SILENCE_MIN_KEEP_SEC, DEFAULT_SILENCE_PAD_SEC, DEFAULT_SILENCE_THRESHOLD_DB, LatencyCompensationResult, MAX_LATENCY_COMPENSATION_SEC (+12 more)

## Knowledge Gaps
- **14 isolated node(s):** `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `HTML Entry Point (index.html)` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 672 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `AudioEnginePort` connect `Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）` to `studio.ts`, `StudioFork Milestone 1: コア Web Audio マルチトラックエンジン・実音再生・マイク多重録音・実波形描画`, `webAudioEngine.ts`, `Analysis`, `TimelineGrid.tsx`, `StudioFork Milestone 2: トラック FX・オフライン AutoPitch・オートメーション・Web MIDI・ピアノロール・MIDI 録音`, `AudioTransportPort`, `Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）`, `Key Decisions & Staging for Next Steps`, `MicRecorderPort`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Project` (e.g. with `1. アーキテクチャ責務分離と単一非同期ステートマシン` and `3. Volume / Pan オートメーションのノード所有権分離と Safari 互換スケジューリング`) actually correct?**
  _`Project` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract`, `Graphify Skill Trigger (.claude/CLAUDE.md)` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fxGraphBuilder.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11879432624113476 - nodes in this community are weakly interconnected._
- **Why does `createWebAudioEngine()` connect `runSchedulerTick` to `fxGraphBuilder.ts`, `synthPrimitives.ts`, `timebase.ts`, `createMockTransportClock`, `StudioSessionProvider.tsx`, `webAudioEngine.ts`, `createAutoPitchClient`, `TimelineGrid.tsx`, `createWebAudioEngine`, `Gate 0 + Phase 1: Worker PWA スパイク・トラック FX チェーン・オフライン AutoPitch・FX/AutoPitch 本実装 UI（21 ファイル: 新規 7 / 変更 14）`, `namRuntime.ts`, `createPolyVoicePool`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Should `studio.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.050816696914700546 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Tick` to `Package Dependencies & Scripts`, `BottomDock.tsx`, `HomePage.tsx`, `timebase.ts`, `StudioSessionProvider.tsx`, `seedProjects.ts`, `projectReducer.ts`, `cloudClient.ts`, `ProjectsPage.tsx`, `bandFolderStore.ts`, `AutomationOverlay.tsx`, `TimelineGrid.tsx`, `AiToolsPanel.tsx`, `CollabForkTab.tsx`, `AppShell.tsx`, `useHomePreviewPlayer.ts`, `App.tsx`, `StudioPage.tsx`, `ExportShareModal.tsx`, `InstrumentPanel.tsx`, `RightDrawer.tsx`, `FxAutoPitchPanel.tsx`, `InvitePage.tsx`, `BandInvitePage.tsx`, `wavCodec.ts`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._