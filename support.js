import { readDiagnostics, formatDiagnostics } from './support-diagnostics.js';

const projectId = 'cmxq8yj2a0fp60kpdvr5e62gp'; // Public UserJot widget ID.
const sdkUrl = 'https://cdn.userjot.com/sdk/v3/uj.js';
const options = new URLSearchParams(location.search);
const compose = options.get('compose');
const fromApp = compose === '1' || compose === 'manual';
const embedded = fromApp && options.get('view') === 'window';
const diagnostics = fromApp ? formatDiagnostics(readDiagnostics(location.hash)) : '';

// Clean the address before loading the SDK or forwarding any allowed values to the composer.
if (location.hash) history.replaceState(null, '', location.pathname + location.search);

const translations = {
  en: {
    title: 'Contact Support',
    introduction: 'Report a problem in a private message to the ChatDock team. Avoid sharing Google Chat messages, sign-in details, or other sensitive information.',
    launch: 'Start a private message',
    browser: 'Open in browser',
    email: 'Contact by email',
    privacy: 'Privacy',
    copy: 'Copy technical details',
    copied: 'Technical details copied.',
    copyError: 'Could not copy. Select the technical details and copy them.',
    loading: 'Opening private support…',
    unavailable: 'Private messaging is unavailable. Try again or contact us by email.',
    details: 'Technical details',
  },
  fr: {
    title: 'Contacter l’assistance',
    introduction: 'Signalez un problème en privé à l’équipe ChatDock. Évitez de partager des messages Google Chat, des identifiants de connexion ou des informations sensibles.',
    launch: 'Ouvrir un message privé',
    browser: 'Ouvrir dans le navigateur',
    email: 'Contacter par e-mail',
    privacy: 'Confidentialité',
    copy: 'Copier les informations techniques',
    copied: 'Les informations techniques ont été copiées.',
    copyError: 'La copie a échoué. Sélectionnez les informations techniques pour les copier.',
    loading: 'Ouverture de l’assistance privée…',
    unavailable: 'La messagerie privée est indisponible. Réessayez ou contactez-nous par e-mail.',
    details: 'Informations techniques',
  },
  es: {
    title: 'Contactar con el soporte',
    introduction: 'Informa del problema en privado al equipo de ChatDock. Evita compartir mensajes de Google Chat, credenciales u otros datos sensibles.',
    launch: 'Abrir un mensaje privado',
    browser: 'Abrir en el navegador',
    email: 'Contactar por correo',
    privacy: 'Privacidad',
    copy: 'Copiar los datos técnicos',
    copied: 'Se han copiado los datos técnicos.',
    copyError: 'No se pudo copiar. Selecciona los datos técnicos para copiarlos.',
    loading: 'Abriendo el soporte privado…',
    unavailable: 'La mensajería privada no está disponible. Inténtalo de nuevo o escríbenos por correo.',
    details: 'Datos técnicos',
  },
  it: {
    title: 'Contatta l’assistenza',
    introduction: 'Segnala il problema in privato al team di ChatDock. Evita di condividere messaggi di Google Chat, credenziali o altre informazioni sensibili.',
    launch: 'Apri un messaggio privato',
    browser: 'Apri nel browser',
    email: 'Contatta via e-mail',
    privacy: 'Privacy',
    copy: 'Copia i dettagli tecnici',
    copied: 'I dettagli tecnici sono stati copiati.',
    copyError: 'Copia non riuscita. Seleziona i dettagli tecnici per copiarli.',
    loading: 'Apertura dell’assistenza privata…',
    unavailable: 'La messaggistica privata non è disponibile. Riprova o contattaci via e-mail.',
    details: 'Dettagli tecnici',
  },
};

const requestedLanguage = options.get('lang') ?? navigator.language.split('-')[0];
const language = Object.hasOwn(translations, requestedLanguage) ? requestedLanguage : 'en';
const labels = translations[language];
const panel = document.getElementById('private-support');
const status = document.getElementById('support-status');
const launch = document.getElementById('support-launch');
const diagnosticsFallback = document.getElementById('support-diagnostics');
const draft = diagnostics ? '— ' + diagnostics + '\n' : '';
let sdk;
let loading = false;
let attempted = false;
let failed = false;

panel.lang = language;
if (embedded) {
  document.body.dataset.presentation = 'window';
  document.getElementById('support-browser').hidden = false;
  document.getElementById('support-email').target = '_blank';
  document.getElementById('support-privacy').target = '_blank';
}
for (const element of panel.querySelectorAll('[data-text]')) {
  element.textContent = labels[element.dataset.text];
}

function withTimeout(operation) {
  let timer;
  return Promise.race([
    operation,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Support timed out')), 12_000);
    }),
  ]).finally(() => clearTimeout(timer));
}

function supportUnavailable() {
  failed = true;
  status.textContent = labels.unavailable;
  diagnosticsFallback.hidden = !diagnostics;
  sdk?.close();
}

async function loadSdk() {
  if (sdk) return sdk;
  if (!projectId) throw new Error('Support is disabled');
  const script = document.createElement('script');
  script.type = 'module';
  script.src = sdkUrl;
  try {
    await withTimeout(new Promise((resolve, reject) => {
      script.addEventListener('load', resolve, { once: true });
      script.addEventListener('error', reject, { once: true });
      document.head.append(script);
    }));
    const client = window.uj;
    await withTimeout(client.init(projectId, {
      locale: language,
      pageContext: 'none',
      widget: { launcher: false, whispers: false, theme: 'auto' },
    }));
    client.on('error', ({ code }) => {
      if (code === 'CONVERSATIONS_DISABLED' || code === 'WIDGET_DISABLED' || code === 'SIDEBAR_LOAD_FAILED') {
        supportUnavailable();
      }
    });
    sdk = client;
    return sdk;
  } catch (error) {
    script.remove();
    throw error;
  }
}

async function openSupport() {
  if (loading) return;
  loading = true;
  failed = false;
  launch.disabled = true;
  status.textContent = labels.loading;
  try {
    const client = await loadSdk();
    // Only seed the first opening. Let UserJot preserve anything the visitor types after that.
    await withTimeout(client.open(attempted ? { to: 'messages' } : { to: 'messages', compose: { text: draft } }));
    if (!failed) {
      if (!client.getState().widget.open) throw new Error('Support did not open');
      attempted = true;
      status.textContent = '';
      diagnosticsFallback.hidden = true;
    }
  } catch {
    supportUnavailable();
  } finally {
    launch.disabled = false;
    loading = false;
  }
}

document.getElementById('support-diagnostics-text').textContent = diagnostics;
document.getElementById('support-copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(diagnostics);
    status.textContent = labels.copied;
  } catch {
    status.textContent = labels.copyError;
  }
});

launch.addEventListener('click', openSupport);
launch.hidden = false;
if (compose === '1') openSupport();
