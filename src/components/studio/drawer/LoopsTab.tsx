import { AudioWaveform, Plus } from 'lucide-react'
import { useState, useSyncExternalStore } from 'react'
import {
  createEmptyTrack,
  MOCK_LOOPS,
  type MockLoopItem,
} from '../../../domain/seedProjects.ts'
import { getTicksPerBar, getTicksPerBeat, snapTicks } from '../../../domain/timebase.ts'
import { createId } from '../../../domain/uuid.ts'
import { useProjects } from '../../../state/projectsContext.ts'
import { useStudioSession } from '../../../state/studioSessionContext.ts'
import type { Clip } from '../../../types/studio.ts'
import styles from './LoopsTab.module.css'

type CategoryFilter = 'All' | MockLoopItem['category']

const CATEGORIES: readonly { readonly id: CategoryFilter; readonly label: string }[] = [
  { id: 'All', label: 'すべて' },
  { id: 'Drums', label: 'Drums' },
  { id: 'Bass', label: 'Bass' },
  { id: 'Synth', label: 'Synth' },
  { id: 'Guitar', label: 'Guitar' },
]

export function LoopsTab() {
  const { addClip, isReadOnly } = useProjects()
  const { project, transport, ui, selectTrack } = useStudioSession()

  const snapshot = useSyncExternalStore(
    transport.subscribe,
    transport.getSnapshot,
    transport.getSnapshot,
  )
  const isInputLocked = snapshot.isInputLocked
  const addDisabled = isReadOnly || isInputLocked

  const [category, setCategory] = useState<CategoryFilter>('All')
  const [lastAdded, setLastAdded] = useState<string | null>(null)

  const selectedTrack = project.tracks.find((track) => track.id === ui.selectedTrackId)
  const filteredLoops =
    category === 'All'
      ? MOCK_LOOPS
      : MOCK_LOOPS.filter((loop) => loop.category === category)

  const ticksPerBar = getTicksPerBar(project.timeSignature)
  const ticksPerBeat = getTicksPerBeat(project.timeSignature)

  const handleAddLoop = (loop: MockLoopItem) => {
    if (addDisabled) {
      return
    }
    const startTick = snapTicks(transport.getCurrentTick(), ticksPerBeat)
    const clip: Clip = {
      id: createId(),
      kind: 'audio',
      name: loop.name,
      startTick,
      durationTicks: loop.durationTicks,
      assetId: loop.assetId,
      sourceBpm: loop.bpm,
    }

    if (selectedTrack && selectedTrack.kind === 'audio') {
      addClip(project.id, selectedTrack.id, clip)
      setLastAdded(`「${loop.name}」を ${selectedTrack.name} へ追加しました`)
      return
    }

    const newTrackId = createId()
    const newTrack = createEmptyTrack(
      newTrackId,
      'audio',
      `Audio ${project.tracks.length + 1}`,
    )
    addClip(project.id, newTrackId, clip, newTrack)
    selectTrack(newTrackId)
    setLastAdded(`「${loop.name}」を新規トラック ${newTrack.name} へ追加しました`)
  }

  return (
    <div className={styles.panel}>
      <div className={styles.filterBar} role="tablist" aria-label="ループカテゴリ絞り込み">
        {CATEGORIES.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`loop-tab-${item.id}`}
            aria-controls="loop-results"
            aria-selected={category === item.id}
            className={`${styles.filterBtn} ${
              category === item.id ? styles.filterBtnActive : ''
            }`}
            onClick={() => setCategory(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <p className={styles.helperText}>
        {selectedTrack?.kind === 'audio'
          ? `「${selectedTrack.name}」の現在位置に、拍に合わせて追加します。`
          : '新しいオーディオトラックを作り、現在位置の最寄りの拍に追加します。'}
      </p>

      {lastAdded && (
        <p className={styles.feedback} role="status" aria-live="polite">
          {lastAdded}
        </p>
      )}

      <div id="loop-results" role="tabpanel" aria-labelledby={`loop-tab-${category}`}>
        <ul className={styles.loopList}>
          {filteredLoops.map((loop) => {
            const bars = Math.max(1, Math.round(loop.durationTicks / ticksPerBar))
            return (
              <li key={loop.id} className={styles.loopItem}>
                <div className={styles.loopMain}>
                  <div className={styles.loopTitleRow}>
                    <AudioWaveform size={14} aria-hidden="true" className={styles.loopIcon} />
                    <span className={styles.loopName}>{loop.name}</span>
                  </div>
                  <div className={`${styles.loopMeta} tabular-nums`}>
                    <span>{loop.category}</span>
                    <span>{loop.bpm} BPM</span>
                    <span>{bars} 小節</span>
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.addBtn}
                  onClick={() => handleAddLoop(loop)}
                  disabled={addDisabled}
                  aria-label={`${loop.name} をタイムラインに追加`}
                >
                  <Plus size={14} aria-hidden="true" />
                  <span>追加</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
