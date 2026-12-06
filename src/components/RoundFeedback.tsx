import './RoundFeedback.css';
import { useEffect, useState } from 'preact/hooks';
import { handicapLabel } from '../game/netDuel';
import { Icon } from './Icon';

/**
 * Retours visuels d'une manche en multi, lisibles sans lire : la barre du
 * handicap (on ne peut pas répondre tant qu'elle n'est pas vide) et l'issue de
 * la manche (vert « gagné » pour soi, rouge pour un adversaire).
 */

/** Vrai une fois le handicap écoulé pour la question `questionKey`. */
export function useHandicapGate(questionKey: number, handicapMs: number): boolean {
  const [open, setOpen] = useState(handicapMs <= 0);
  useEffect(() => {
    if (handicapMs <= 0) {
      setOpen(true);
      return;
    }
    setOpen(false);
    const t = setTimeout(() => setOpen(true), handicapMs);
    return () => clearTimeout(t);
  }, [questionKey, handicapMs]);
  return open;
}

/** Barre qui se vide pendant le handicap ; disparaît quand on peut répondre. */
export function HandicapBar({ questionKey, handicapMs, open }: { questionKey: number; handicapMs: number; open: boolean }) {
  if (handicapMs <= 0) return null;
  return (
    <div class={`handicap-bar${open ? ' handicap-bar--open' : ''}`}>
      <span class="handicap-bar-label">
        <Icon name={open ? 'check' : 'hourglass'} /> {open ? 'À toi !' : `Handicap ${handicapLabel(handicapMs)}`}
      </span>
      <div class="handicap-bar-track">
        <div key={questionKey} class="handicap-bar-fill" style={{ animationDuration: `${handicapMs}ms` }} />
      </div>
    </div>
  );
}

/** Classe du panneau d'un joueur selon l'issue de la manche. */
export function outcomeClass(roundWinner: number | null, me: number): string {
  if (roundWinner === null) return '';
  return roundWinner === me ? ' round-won' : ' round-lost';
}

/** Grand badge sur notre panneau : coupe verte si on a gagné, croix rouge et nom du gagnant sinon. */
export function RoundBadge({ roundWinner, me, names, won, lost }: { roundWinner: number | null; me: number; names: string[]; won: string; lost: string }) {
  if (roundWinner === null) return null;
  const mine = roundWinner === me;
  return (
    <div class={`round-badge ${mine ? 'round-badge--won' : 'round-badge--lost'}`}>
      <Icon name={mine ? 'trophy' : 'x'} />
      <span>{mine ? won : `${names[roundWinner] ?? ''} ${lost}`}</span>
    </div>
  );
}
