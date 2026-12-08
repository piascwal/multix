/**
 * Taille des multimon par rapport au dresseur : plus ils évoluent, plus ils grandissent. Les paliers suivent
 * leurs images, avec un vrai coup de croissance aux formes où ils changent d'allure (bébé → jeune → adulte…).
 */

/** Hauteur de chaque palier, la taille du dresseur valant 1. */
const TIER_HEIGHT = [0.36, 0.48, 0.62, 0.85, 1.08, 1.3] as const;

/** Palier de chaque évolution (0 = forme bébé), choisi d'après les images de la banque. */
const TIERS: Record<string, readonly number[]> = {
  // pousse, petit chat fleuri, lion (5e), sylvain debout (7e), géant de bois (9e), roi doré (11e)
  germillon: [0, 0, 0, 1, 2, 2, 3, 3, 4, 4, 5, 5],
  // bébé, axolotl, axolotl des vagues (7e), dragon des marées (9e), forme royale
  plouffy: [0, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5],
  // renardeau, renard, lynx debout (7e), bête de lave, bête ailée (10e)
  braizou: [0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 5, 5],
  // boule, abeille, guêpe en armure (7e), titan d'orage
  voltik: [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5],
  // chouette, grand-duc, golem de glace (7e), colosse
  givrou: [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5],
  // petit nuage, bête étoilée (6e), guerrier cosmique debout (10e)
  nebulo: [0, 0, 1, 1, 1, 2, 3, 3, 3, 4, 5, 5],
};

/** Taille d'une évolution par rapport au dresseur (1 = aussi grand que lui). */
export function growthScale(multimonId: string, stage: number): number {
  const tiers = TIERS[multimonId];
  const tier = tiers?.[Math.max(0, Math.min(stage, tiers.length - 1))] ?? 0;
  return TIER_HEIGHT[tier]!;
}
