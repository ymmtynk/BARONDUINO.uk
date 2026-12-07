const supportForm = document.getElementById('support-form');
const statusLine = document.getElementById('support-status');
const submitButton = supportForm.querySelector('button[type="submit"]');
const api = 'https://support-api.baronduino.uk';
let widget;
let verified = false;
let pending = false;
const en = document.documentElement.lang === 'en';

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
      callback: () => { verified = true; },
      'expired-callback': () => { verified = false; },
      'error-callback': (code) => {
        verified = false;
        statusLine.textContent = (en ? 'Verification error: ' : '認証エラー：') + code;
      },
    });
  } catch {
    show('failed');
  }
}

supportForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (pending) return;
  if (!verified) {
    if (!statusLine.textContent.includes('エラー') && !statusLine.textContent.includes('error')) {
      statusLine.textContent = en ? 'Wait for verification to finish, then try again.' : '認証が終わってから送信してください。';
    }
    return;
  }
  pending = true;
  submitButton.disabled = true;
  show('sending');
  try {
    const response = await fetch(api + '/submit', {
      method: 'POST',
      body: new URLSearchParams(new FormData(supportForm)),
    });
    const result = await response.json();
    if (response.status === 429) {
      show('limited');
    } else if (response.ok && result.ok) {
      supportForm.reset();
      show('sent');
    } else if (result.error === 'verification') {
      statusLine.textContent = en ? 'Verification failed. Reload the page.' : '認証を確認できませんでした。ページを再読み込みしてください。';
    } else if (result.error === 'delivery') {
      statusLine.textContent = en ? 'Email delivery failed.' : 'メール配送に失敗しました。';
    } else {
      show('failed');
    }
  } catch {
    show('failed');
  } finally {
    verified = false;
    pending = false;
    submitButton.disabled = false;
    window.turnstile.reset(widget);
  }
});

if (window.turnstile) {
  window.turnstile.ready(initialize);
} else {
  show('failed');
}
