import { render } from 'preact';
import './style.css';
import './setup.css';
import './play.css';
import { App } from './app';
import { demanderPleinEcran } from './fullscreen';

const root = document.getElementById('root');
if (!root) throw new Error('#root introuvable');
render(<App />, root);

// Plein écran dès l'arrivée : le navigateur l'exige pendant un geste, donc au premier appui.
document.addEventListener('pointerup', demanderPleinEcran, { once: true });
