import { render } from 'preact';
import './style.css';
import './setup.css';
import './play.css';
import { App } from './app';

const root = document.getElementById('root');
if (!root) throw new Error('#root introuvable');
render(<App />, root);
