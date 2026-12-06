import './arena/arena.css';
import { lienInvitation } from '@piascwal/lan-kit';
import { useState } from 'preact/hooks';
import type { MonPick } from '../game/arena/netArena';
import { lengthLabel, type DuelSettings } from '../game/arena/settings';
import { multimonById, type MultimonInfo } from '../game/multimon/roster';
import { handicapLabel, stepHandicap } from '../game/netDuel';
import { DuelRulesPicker, modeRule } from './arena/DuelRulesPicker';
import { MultimonPickRow } from './arena/MultimonPickRow';
import { Icon } from './Icon';
import { MultimonAvatar } from './multimon/MultimonAvatar';

interface NetRoomProps {
  names: string[];
  handicaps: number[];
  me: number;
  /** Code du salon, chez l'hôte d'une partie par Internet. */
  code: string | null;
  /** Chez l'hôte : règle le handicap d'un joueur et lance la partie. */
  onSetHandicap?: (player: number, ms: number) => void;
  onStart?: () => void;
  onLeave: () => void;
  /** Mode et longueur : réglés par l'hôte (`onRulesChange`), affichés chez les invités. */
  rules: DuelSettings;
  onRulesChange?: (rules: DuelSettings) => void;
  /** Multimon de chaque joueur, et le nôtre à choisir pour le combat. */
  mons: (MonPick | null)[];
  myMultimon: MultimonInfo;
  onMyMultimonChange: (multimon: MultimonInfo) => void;
}

const MODE_NAMES = { race: 'Course', timeattack: 'Time Attack', combat: 'Combat' } as const;

/** Salon d'attente : les joueurs arrivent, l'hôte règle les handicaps puis lance. */
export function NetRoom(props: NetRoomProps) {
  const { names, handicaps, me, code, onSetHandicap, onStart, onLeave, rules, mons } = props;
  /** Multimon visible en course (sur la piste) et en combat. */
  const withMon = rules.mode !== 'timeattack';
  const [copied, setCopied] = useState(false);
  const isHost = onStart !== undefined;

  async function share(c: string): Promise<void> {
    const url = lienInvitation(location.href, c);
    if (navigator.share) {
      await navigator.share({ title: 'Multi Fusion', text: `Rejoins ma partie avec le code ${c}`, url }).catch(() => {});
      return;
    }
    await navigator.clipboard?.writeText(url).then(() => setCopied(true), () => {});
  }

  return (
    <section class="screen active net-room">
      <h1 class="neon-title net-title">
        <Icon name="users-three" /> SALON
      </h1>

      {code && (
        <div class="panel net-code-panel">
          <div class="net-code">{code}</div>
          <button type="button" class="btn-secondary btn-icon-text" onClick={() => void share(code)}>
            <Icon name={copied ? 'check-circle' : 'link'} /> {copied ? 'Lien copié' : 'Inviter'}
          </button>
        </div>
      )}

      <ul class="panel net-players">
        {names.map((name, i) => (
          <li key={i} class={i === me ? 'net-player--me' : ''}>
            <span class="net-player-name">
              {withMon && <MonBadge pick={mons[i] ?? null} />}
              {i === 0 && <Icon name="crown" />} {name}
            </span>
            {onSetHandicap ? (
              <span class="net-stepper" aria-label={`Handicap de ${name}`}>
                <button type="button" onClick={() => onSetHandicap(i, stepHandicap(handicaps[i] ?? 0, -1))} disabled={!handicaps[i]}>
                  <Icon name="minus" />
                </button>
                <span class="net-stepper-value">{handicaps[i] ? `+${handicapLabel(handicaps[i]!)}` : 'Aucun'}</span>
                <button type="button" onClick={() => onSetHandicap(i, stepHandicap(handicaps[i] ?? 0, 1))}>
                  <Icon name="plus" />
                </button>
              </span>
            ) : (
              (handicaps[i] ?? 0) > 0 && <span class="net-handicap">+{handicapLabel(handicaps[i]!)}</span>
            )}
          </li>
        ))}
        {names.length < 2 && (
          <li class="net-players-empty">
            <Icon name="magnifying-glass" /> En attente de joueurs…
          </li>
        )}
      </ul>
      {isHost && names.length >= 2 && <div class="net-hint">Handicap : temps ajouté à chaque réponse du joueur.</div>}

      <div class="panel net-rules">
        {props.onRulesChange ? (
          <DuelRulesPicker settings={rules} onChange={props.onRulesChange} />
        ) : (
          <>
            <div class="net-rules-title">
              {MODE_NAMES[rules.mode]} · {lengthLabel(rules.mode, rules.length)}
            </div>
            <p class="rules-hint">{modeRule(rules)}</p>
          </>
        )}
        {withMon && <MultimonPickRow label="Ton multimon" selected={props.myMultimon} onChange={props.onMyMultimonChange} />}
      </div>

      <div class="net-footer">
        <button type="button" class="btn-secondary" onClick={onLeave}>
          <Icon name="x" /> Quitter
        </button>
        {isHost ? (
          <button type="button" class="btn-start" disabled={names.length < 2} onClick={onStart}>
            <Icon name="play" /> Lancer ({names.length})
          </button>
        ) : (
          <div class="net-waiting">
            <Icon name="hourglass" /> {names[0]} va lancer…
          </div>
        )}
      </div>
    </section>
  );
}

/** Petit avatar du multimon d'un joueur dans la liste du salon. */
function MonBadge({ pick }: { pick: MonPick | null }) {
  const m = pick ? multimonById(pick.id) : undefined;
  if (!m || !pick) return <span class="net-mon net-mon--none" />;
  return (
    <span class="net-mon" style={{ '--mm-color': m.color }}>
      <MultimonAvatar multimon={m} stage={pick.stage} />
    </span>
  );
}
