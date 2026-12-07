const supportForm = document.getElementById('support-form');
const statusLine = document.getElementById('support-status');
const submitButton = supportForm.querySelector('button[type="submit"]');
const api = 'https://support-api.baronduino.uk';
let widget;

function show(message) {
  statusLine.textContent = supportForm.dataset[message];
}

async function initialize() {
  try {
    const response = await fetch(api + '/config');
    if (!response.ok) throw Error();
    const { siteKey } = await response.json();
    if (!siteKey) throw Error();
    widget = window.turnstile.render('#support-verification', {
      sitekey: siteKey,
      action: 'support',
      callback: () => { submitButton.disabled = false; },
      'expired-callback': () => { submitButton.disabled = true; },
      'error-callback': () => {
        submitButton.disabled = true;
        show('failed');
      },
    });
  } catch {
    show('failed');
  }
}

supportForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitButton.disabled) return;
  submitButton.disabled = true;
  show('sending');
  try {
    const response = await fetch(api + '/submit', {
      method: 'POST',
      body: new URLSearchParams(new FormData(supportForm)),
    });
    if (response.status === 429) {
      show('limited');
    } else if (response.ok && (await response.json()).ok) {
      supportForm.reset();
      show('sent');
    } else {
      show('failed');
    }
  } catch {
    show('failed');
  } finally {
    window.turnstile.reset(widget);
  }
});

if (window.turnstile) {
  window.turnstile.ready(initialize);
} else {
  show('failed');
}
