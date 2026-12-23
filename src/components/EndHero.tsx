import { Trainer } from './adventure/WorldArt';

/** Le dresseur qui fête la victoire (ou encaisse la défaite, en multi), au milieu des écrans de fin de duel et de multi. */
export const EndHero = ({ lost = false }: { lost?: boolean }) => (
  <div class="end-hero" aria-hidden="true">
    <Trainer mood={lost ? 'sad' : 'joy'} />
  </div>
);
