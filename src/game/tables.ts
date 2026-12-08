/** Tables proposées dans tout le jeu : de 2 à 10 (les tables de 11 et 12 ont été retirées). */
export const MIN_TABLE = 2;
export const MAX_TABLE = 10;
export const ALL_TABLES: readonly number[] = Array.from({ length: MAX_TABLE - MIN_TABLE + 1 }, (_, i) => i + MIN_TABLE);
export const isPlayableTable = (t: number) => Number.isInteger(t) && t >= MIN_TABLE && t <= MAX_TABLE;
