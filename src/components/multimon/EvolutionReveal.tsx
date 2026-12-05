import { useEffect, useState } from 'preact/hooks';
import { playChargeSound, playEvolveSound, playRecordFanfare } from '../../game/audio';
import { pointsToNext } from '../../game/multimon/evolution';
import type { MultimonInfo } from '../../game/multimon/roster';
import { MultimonAvatar } from './MultimonAvatar';

export interface EvolutionRevealProps {
  multimon: MultimonInfo;
  score: number;
  /** Évolution atteinte pendant la partie. */
  reached: number;
  /** Plus haute évolution découverte avant cette partie (-1 : jamais joué). */
  previousBest: number;
  onFinalForm?: () => void;
}

/** Temps de présentation de la forme de départ, puis de chaque évolution (ms). */
const INTRO_MS = 1100;
const CHARGE_MS = 650;
const SHOW_MS = 750;

type Phase = 'show' | 'charge' | 'done';

/**
 * Fin de partie : le multimon repart de sa forme bébé et évolue une forme après l'autre, avec une montée
 * de tension avant chacune, jusqu'à l'évolution atteinte. Le joueur ne sait pas où ça va s'arrêter.
 */
export function EvolutionReveal({ multimon, score, reached, previousBest, onFinalForm }: EvolutionRevealProps) {
  const [stage, setStage] = useState(0);
  const [phase, setPhase] = useState<Phase>(reached > 0 ? 'show' : 'done');
  const last = multimon.stages.length - 1;

  useEffect(() => {
    if (phase === 'done') return;
    if (phase === 'show') {
      const timer = setTimeout(
        () => {
          if (stage >= reached) return setPhase('done');
          playChargeSound();
          setPhase('charge');
        },
        stage === 0 ? INTRO_MS : SHOW_MS,
      );
      return () => clearTimeout(timer);
    }
    // charge : la créature tremble et s'illumine, puis évolue
    const timer = setTimeout(() => {
      playEvolveSound(stage + 1);
      setStage(stage + 1);
      setPhase('show');
    }, CHARGE_MS);
    return () => clearTimeout(timer);
  }, [phase, stage, reached]);

  useEffect(() => {
    if (phase !== 'done') return;
    if (reached >= last) {
      playRecordFanfare();
      onFinalForm?.();
    }
  }, [phase]);

  function skip(): void {
    setStage(reached);
    setPhase('done');
  }

  const isNew = stage > previousBest && stage > 0;
  const left = pointsToNext(score, multimon.stages.length);

  return (
    <div class={`panel mm-reveal phase-${phase}`} style={{ '--mm-color': multimon.color, '--mm-accent': multimon.accent }}>
      <div class="mm-reveal-stage">
        <div class="mm-rays" />
        {phase === 'charge' && <div class="mm-charge-glow" />}
        <MultimonAvatar key={stage} multimon={multimon} stage={stage} class={phase === 'charge' ? 'mm-shake' : 'mm-pop'} />
        {stage > 0 && <div key={`f${stage}`} class="mm-flash" />}
      </div>

      <div key={`n${stage}`} class="mm-reveal-name">
        {stage === 0 ? `Ton ${multimon.name}…` : `Évolution ${stage + 1} : ${multimon.stages[stage]} !`}
        {isNew && <span class="mm-new">NOUVEAU</span>}
      </div>

      <div class="mm-pips" aria-label={`Évolution ${stage + 1} sur ${multimon.stages.length}`}>
        {multimon.stages.map((name, i) => (
          <span key={name} class={`mm-pip${i <= stage ? ' on' : ''}${i === stage ? ' current' : ''}${i > previousBest && i <= stage && i > 0 ? ' new' : ''}`} />
        ))}
      </div>

      {phase === 'done' ? (
        <div class="mm-reveal-end">
          {left === null ? (
            <b>👑 Forme ultime atteinte ! Tu es une légende !</b>
          ) : (
            <div class="mm-next">
              <MultimonAvatar multimon={multimon} stage={reached + 1} hidden />
              <span>
                Prochaine évolution dans <b>{left} pts</b>
                <br />
                {reached + 1 > previousBest ? 'Personne ne l’a encore vue…' : `Tu l’as déjà rencontrée : ${multimon.stages[reached + 1]}`}
              </span>
            </div>
          )}
        </div>
      ) : (
        <button type="button" class="mm-skip" onClick={skip}>
          Passer ⏭
        </button>
      )}
    </div>
  );
}
