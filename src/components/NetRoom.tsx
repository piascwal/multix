import { lienInvitation } from '@piascwal/lan-kit';
import { useState } from 'preact/hooks';
import { handicapLabel, stepHandicap } from '../game/netDuel';
import { Icon } from './Icon';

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
}

/** Salon d'attente : les joueurs arrivent, l'hôte règle les handicaps puis lance. */
export function NetRoom({ names, handicaps, me, code, onSetHandicap, onStart, onLeave }: NetRoomProps) {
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
