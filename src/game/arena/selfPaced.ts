import { generateDistractors, QuestionSupplier } from '../questions';
import { shuffle } from '../random';

/** Une question QCM tirée pour un seul joueur (modes où chacun joue à son rythme). */
export interface PacedQuestion {
  /** Numéro croissant, sert de clé d'animation. */
  n: number;
  table: number;
  multiplier: number;
  options: number[];
}

/** Distribue à un joueur ses propres questions, chacune avec ses quatre choix. */
export class PacedQuestions {
  private readonly supplier: QuestionSupplier;
  private n = 0;

  constructor(tables: readonly number[]) {
    this.supplier = new QuestionSupplier(tables);
  }

  next(): PacedQuestion {
    const { table, multiplier } = this.supplier.next();
    const correct = table * multiplier;
    this.n++;
    return { n: this.n, table, multiplier, options: shuffle([correct, ...generateDistractors(table, multiplier, correct)]) };
  }
}

/** Délai d'affichage de la correction avant la question suivante. */
export const FEEDBACK_MS = 450;
