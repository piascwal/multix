import { useRef, useState } from 'preact/hooks';
import { playCorrectSound, playWrongSound } from '../../game/audio';
import { FEEDBACK_MS, PacedQuestions, type PacedQuestion } from '../../game/arena/selfPaced';

export interface PacedView {
  question: PacedQuestion;
  /** Choix faux qui vient d'être touché (affiché en rouge), sinon null. */
  wrong: number | null;
  /** Vrai pendant l'affichage de la correction : boutons figés. */
  revealed: boolean;
}

/**
 * Questions d'un joueur qui avance à son rythme : il répond, voit la correction un instant,
 * puis passe à la suivante. `onAnswer` reçoit le résultat et le temps de réponse ; s'il
 * renvoie faux (joueur éliminé, partie finie), on ne tire plus de question.
 */
export function usePacedPlayer(tables: readonly number[], onAnswer: (correct: boolean, reactionMs: number) => boolean) {
  const engine = useRef<{ supplier: PacedQuestions; shownAt: number; busy: boolean } | null>(null);
  if (!engine.current) engine.current = { supplier: new PacedQuestions(tables), shownAt: performance.now(), busy: false };
  const e = engine.current;
  const [view, setView] = useState<PacedView>(() => ({ question: e.supplier.next(), wrong: null, revealed: false }));

  function answer(value: number): void {
    if (e.busy) return;
    e.busy = true;
    const correct = value === view.question.table * view.question.multiplier;
    if (correct) playCorrectSound(1);
    else playWrongSound();
    setView((v) => ({ ...v, wrong: correct ? null : value, revealed: true }));
    const goOn = onAnswer(correct, performance.now() - e.shownAt);
    if (!goOn) return;
    setTimeout(() => {
      e.busy = false;
      e.shownAt = performance.now();
      setView({ question: e.supplier.next(), wrong: null, revealed: false });
    }, FEEDBACK_MS);
  }

  /** Fige le joueur (KO, temps écoulé, fin de partie). */
  function stop(): void {
    e.busy = true;
  }

  return { view, answer, stop };
}
