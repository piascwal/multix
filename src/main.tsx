import { render } from 'preact';
import '@fontsource/titan-one/latin-400.css';
import '@fontsource-variable/baloo-2/wght.css';
import './style.css';
import './setup.css';
import './play.css';
import { App } from './app';
import { demanderPleinEcran } from './fullscreen';
// après les composants : la direction artistique passe par-dessus leurs feuilles de style
import './theme.css';
import './theme-play.css';
import './theme-menus.css';
import './theme-duel.css';
import './theme-reveal.css';

const root = document.getElementById('root');
if (!root) throw new Error('#root introuvable');
render(<App />, root);

// Plein écran dès l'arrivée : le navigateur l'exige pendant un geste, donc au premier appui.
document.addEventListener('pointerup', demanderPleinEcran, { once: true });
