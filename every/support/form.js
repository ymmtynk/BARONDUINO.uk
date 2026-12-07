const supportForm = document.getElementById('support-form');
const statusLine = document.getElementById('support-status');
const submitButton = supportForm.querySelector('button[type="submit"]');
const api = 'https://support-api.baronduino.uk';
let verified = '';
let preserveResult = false;
let pending = false;
const en = document.documentElement.lang === 'en';

function show(message) {
  statusLine.textContent = supportForm.dataset[message];
}

window.supportVerified = (value) => {
  verified = value;
  if (!pending && !preserveResult) statusLine.textContent = en ? 'Verification complete. You can send the form.' : '認証が完了しました。送信できます。';
};
window.supportVerificationExpired = () => { verified = ''; };
window.supportVerificationError = (code) => {
  verified = '';
  statusLine.textContent = (en ? 'Verification error: ' : '認証エラー：') + code;
};
window.setTimeout(() => {
  if (!document.querySelector('#support-verification iframe')) {
    statusLine.textContent = en ? 'Verification did not load. Reload this page or try another browser.' : '認証欄を読み込めませんでした。再読み込みするか、別のブラウザでお試しください。';
  }
}, 12000);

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
  preserveResult = true;
  submitButton.disabled = true;
  show('sending');
  try {
    const payload = new URLSearchParams(new FormData(supportForm));
    payload.set('cf-turnstile-response', verified);
    const response = await fetch(api + '/submit', {
      method: 'POST',
      body: payload,
      signal: AbortSignal.timeout(15000),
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
    verified = '';
    pending = false;
    submitButton.disabled = false;
    window.turnstile.reset('#support-verification');
  }
});

