/**
 * Plein écran dès le premier appui (main.tsx) et à chaque lancement de partie, dans le navigateur d'un téléphone ou d'une tablette.
 * Une fois l'app installée (écran d'accueil), le manifeste l'ouvre déjà en plein écran : rien à faire.
 * À appeler pendant un geste de l'utilisateur (un appui), sinon le navigateur refuse.
 * Safari sur iPhone n'a pas de plein écran pour une page : l'installer sur l'écran d'accueil reste la voie.
 */
type ElementPleinEcran = HTMLElement & { webkitRequestFullscreen?: () => void };
type DocumentPleinEcran = Document & { webkitFullscreenElement?: Element | null };

function dejaPleinEcran(): boolean {
  const doc = document as DocumentPleinEcran;
  if (doc.fullscreenElement || doc.webkitFullscreenElement) return true;
  return window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
}

export function demanderPleinEcran(): void {
  if (typeof window === 'undefined' || !window.matchMedia) return;
  // Sur ordinateur, on ne s'impose pas en plein écran.
  if (!window.matchMedia('(pointer: coarse)').matches || dejaPleinEcran()) return;
  const racine = document.documentElement as ElementPleinEcran;
  try {
    if (racine.requestFullscreen) {
      racine.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined);
    } else {
      racine.webkitRequestFullscreen?.();
    }
  } catch {
    // Refusé ou non pris en charge : la partie se joue quand même, sans défilement.
  }
}
