import { config } from './config.js';
import { registerFields } from './fields.js';

try {
  if (!window.CMS) throw new Error('Impossibile caricare Sveltia CMS 5.1.0. Verificare la connessione al CDN.');
  // Sveltia usa questo modulo per i campi e gli hook. Se manca, non aprire un editor
  // che potrebbe saltare i controlli preSave in caso di un errore di rete.
  await import('https://unpkg.com/immutable@5.2.1/dist/immutable.es.js');
  registerFields(window.CMS);
  await window.CMS.init({ config });
} catch (error) {
  const message = document.createElement('p');
  message.setAttribute('role', 'alert');
  message.textContent = `Impossibile avviare l’amministrazione: ${error.message}`;
  document.getElementById('nc-root').replaceChildren(message);
}
