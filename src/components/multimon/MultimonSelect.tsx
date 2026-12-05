import { useState } from 'preact/hooks';
import { bestStage, loadCollection } from '../../game/multimon/collection';
import { scoreForStage } from '../../game/multimon/evolution';
import { MULTIMONS, multimonById, type MultimonInfo } from '../../game/multimon/roster';
import { MultimonAvatar } from './MultimonAvatar';

interface MultimonSelectProps {
  onConfirm: (multimon: MultimonInfo) => void;
  onBack: () => void;
}

/** Choix du multimon qui accompagne la partie, avec les évolutions déjà découvertes. */
export function MultimonSelect({ onConfirm, onBack }: MultimonSelectProps) {
  const collection = loadCollection();
  const [selected, setSelected] = useState<MultimonInfo>(multimonById(collection.chosen) ?? MULTIMONS[0]!);
  const best = bestStage(collection, selected.id);
  const discovered = Math.max(0, best + 1);

  return (
    <section class="screen active mm-select">
      <h2 class="mm-title">Choisis ton multimon</h2>
      <p class="mm-subtitle">Il évolue tous les {scoreForStage(1)} points. Jusqu'où iras-tu ?</p>

      <div class="mm-grid">
        {MULTIMONS.map((m) => {
          const seen = Math.max(0, bestStage(collection, m.id) + 1);
          return (
            <button
              key={m.id}
              type="button"
              class={`mm-card${m.id === selected.id ? ' selected' : ''}`}
              style={{ '--mm-color': m.color, '--mm-accent': m.accent }}
              onClick={() => setSelected(m)}
            >
              <MultimonAvatar multimon={m} stage={0} />
              <span class="mm-card-name">{m.name}</span>
              <span class="mm-type">
                {m.emoji} {m.typeLabel}
              </span>
              <span class="mm-count">
                {seen} / {m.stages.length}
              </span>
            </button>
          );
        })}
      </div>

      <div class="panel mm-dex" style={{ '--mm-color': selected.color, '--mm-accent': selected.accent }}>
        <div class="section-label">
          <span class="dot" />
          Évolutions découvertes : {discovered} / {selected.stages.length}
        </div>
        <div class="mm-dex-row">
          {selected.stages.map((name, i) => (
            <div key={name} class={`mm-dex-cell${i < discovered ? '' : ' locked'}`} title={i < discovered ? name : '???'}>
              <MultimonAvatar multimon={selected} stage={i} hidden={i >= discovered} />
              <span>{i < discovered ? name : '???'}</span>
            </div>
          ))}
        </div>
      </div>

      <button type="button" class="btn-start mm-go" onClick={() => onConfirm(selected)}>
        🚀 C'est parti avec {selected.name} !
      </button>
      <button type="button" class="btn-secondary mm-back" onClick={onBack}>
        ← Retour
      </button>
    </section>
  );
}
