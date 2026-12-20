# Graph Report - studiofork-pwa  (2026-12-20)

## Corpus Check
- Corpus is ~32,047 words - fits in a single context window. You may not need a graph.

## Summary
- 427 nodes · 931 edges · 20 communities (18 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 14 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- DAW Studio Workspace UI
- Project Reducer & Domain Tests
- App Shell, Routing & PWA
- Pages, Modals & Error Boundary
- Package Dependencies & Scripts
- Studio Session & Transport Bar
- Sequencer, Loops & Fork Logic
- Milestone 0 Architecture & Specs
- TypeScript App Configuration
- TypeScript Test Configuration
- Mock Transport rAF Clock
- TypeScript Node Configuration
- Oxlint Linter Configuration
- SVG Favicon Brand Icon
- Apple Touch PWA Icon
- PWA 192px App Icon
- PWA 512px App Icon
- PWA Maskable 512px Icon
- Root TypeScript Project References
- Graphify Agent Instructions

## God Nodes (most connected - your core abstractions)
1. `useProjects()` - 28 edges
2. `useStudioSession()` - 24 edges
3. `react` - 23 edges
4. `createMockTransportClock()` - 23 edges
5. `lucide-react` - 18 edges
6. `compilerOptions` - 18 edges
7. `TransportPort` - 17 edges
8. `compilerOptions` - 17 edges
9. `clampBpm()` - 15 edges
10. `compilerOptions` - 15 edges

## Surprising Connections (you probably didn't know these)
- `Zero-Dependency Domain Tests (node --test)` --references--> `Non-Destructive Fork & Lineage`  [INFERRED]
  docs/designs/milestone0_base_ui.md → PRODUCT.md
- `5-Zone DAW Studio Layout & Mobile Projection` --conceptually_related_to--> `Integrated AI-Assisted Production`  [INFERRED]
  docs/designs/milestone0_base_ui.md → PRODUCT.md
- `5-Zone DAW Studio Layout & Mobile Projection` --implements--> `Honest Status Disclosure Principle`  [INFERRED]
  docs/designs/milestone0_base_ui.md → PRODUCT.md
- `3-Layer State Topology & Clock Isolation` --conceptually_related_to--> `Oxlint Configuration Guidelines`  [INFERRED]
  docs/designs/milestone0_base_ui.md → README.md
- `Graphify Skill Trigger (.claude/CLAUDE.md)` --conceptually_related_to--> `Graphify Knowledge Graph Rules (CLAUDE.md)`  [INFERRED]
  .claude/CLAUDE.md → CLAUDE.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **M0 Studio Runtime & Persistence Architecture** — docs_designs_milestone0_base_ui_three_layer_state, docs_designs_milestone0_base_ui_timebase_480ppq, docs_designs_milestone0_base_ui_transport_arm_rec, docs_designs_milestone0_base_ui_project_store_port [EXTRACTED 1.00]
- **M0 PWA Offline Shell & Entrypoint** — docs_designs_milestone0_base_ui_three_route_shell, docs_designs_milestone0_base_ui_pwa_foundation, index_html_entry [EXTRACTED 1.00]

## Communities (20 total, 2 thin omitted)

### Community 0 - "DAW Studio Workspace UI"
Cohesion: 0.07
Nodes (38): lucide-react, react-router-dom, ExportShareModal(), BottomDock(), DOCK_TABS, DockTabDefinition, formatPan(), TrackDetailSheet() (+30 more)

### Community 1 - "Project Reducer & Domain Tests"
Cohesion: 0.08
Nodes (45): handleRulerClick(), initialProjectsState, ProjectAction, projectReducer(), ProjectsState, updateProject(), updateTrack(), assertValidTick() (+37 more)

### Community 2 - "App Shell, Routing & PWA"
Cohesion: 0.09
Nodes (21): App(), NotFoundPage(), AppShell(), ErrorBoundary, createBlankProject(), createEmptyTrack(), createSeedProjects(), applyPwaUpdate() (+13 more)

### Community 3 - "Pages, Modals & Error Boundary"
Cohesion: 0.07
Nodes (20): react, ErrorBoundaryProps, ErrorBoundaryState, ExportFormat, ExportShareModalContent(), ExportShareModalProps, FORMAT_OPTIONS, ModalFrame() (+12 more)

### Community 4 - "Package Dependencies & Scripts"
Cohesion: 0.07
Nodes (34): dependencies, lucide-react@^1.94.0, react@^19.3.1, react-dom@^19.3.1, react-router-dom@^7.18.8, devDependencies, oxlint@^1.97.0, @types/node@^26.6.12 (+26 more)

### Community 5 - "Studio Session & Transport Bar"
Cohesion: 0.10
Nodes (16): DrawerTabDefinition, MIN_BPM, StudioSessionContext, StudioSessionContextValue, DEFAULT_PX_PER_BEAT, MAX_PX_PER_BEAT, MIN_PX_PER_BEAT, StudioSessionProviderProps (+8 more)

### Community 6 - "Sequencer, Loops & Fork Logic"
Cohesion: 0.12
Nodes (20): handleCreatePattern(), STEP_INDICES, CATEGORIES, CategoryFilter, handleAddLoop(), cloneClip(), clonePattern(), cloneTrack() (+12 more)

### Community 7 - "Milestone 0 Architecture & Specs"
Cohesion: 0.15
Nodes (16): Additive Solo-Priority Audibility (isTrackAudible), 5-Zone DAW Studio Layout & Mobile Projection, M1-M5 Incremental Roadmap, ProjectStorePort & Safe Local Persistence, PWA Offline Shell & Verification Gate, Native Dialog Shared Modals (NewTrack & ExportShare), Milestone 0 Base UI & PWA Design Spec, 3-Route AppShell & Responsive Navigation (+8 more)

### Community 8 - "TypeScript App Configuration"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 9 - "TypeScript Test Configuration"
Cohesion: 0.11
Nodes (18): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+10 more)

### Community 10 - "Mock Transport rAF Clock"
Cohesion: 0.24
Nodes (7): createMockTransportClock(), cancelFrame(), computeLiveTick(), emitFrame(), onFrame(), scheduleNextFrame(), updateSnapshot()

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

## Knowledge Gaps
- **14 isolated node(s):** `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `React + TypeScript + Vite Template`, `3-Route AppShell & Responsive Navigation`, `Unified Transport & Silent Arm+Rec Contract` (+9 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 180 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Pages, Modals & Error Boundary` to `DAW Studio Workspace UI`, `Project Reducer & Domain Tests`, `App Shell, Routing & PWA`, `Package Dependencies & Scripts`, `Studio Session & Transport Bar`, `Sequencer, Loops & Fork Logic`?**
  _High betweenness centrality (0.110) - this node is a cross-community bridge._
- **What connects `Graphify Skill Trigger (.claude/CLAUDE.md)`, `Graphify Knowledge Graph Rules (CLAUDE.md)`, `React + TypeScript + Vite Template` to the rest of the system?**
  _14 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `DAW Studio Workspace UI` be split into smaller, more focused modules?**
  _Cohesion score 0.06713286713286713 - nodes in this community are weakly interconnected._
- **Why does `createMockTransportClock()` connect `Mock Transport rAF Clock` to `DAW Studio Workspace UI`, `Project Reducer & Domain Tests`, `Studio Session & Transport Bar`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Should `Project Reducer & Domain Tests` be split into smaller, more focused modules?**
  _Cohesion score 0.07885304659498207 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `DAW Studio Workspace UI` to `App Shell, Routing & PWA`, `Pages, Modals & Error Boundary`, `Package Dependencies & Scripts`, `Studio Session & Transport Bar`, `Sequencer, Loops & Fork Logic`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Should `App Shell, Routing & PWA` be split into smaller, more focused modules?**
  _Cohesion score 0.08534850640113797 - nodes in this community are weakly interconnected._