const revealButton = document.getElementById('reveal-contact');
const contactAddress = document.getElementById('contact-address');

revealButton.hidden = false;
revealButton.addEventListener('click', () => {
  const address = ['support', ['BARONDUINO', 'uk'].join('.')].join('@');
  const link = document.createElement('a');
  link.href = 'mail' + 'to:' + address;
  link.textContent = address;
  contactAddress.append(link);
  revealButton.hidden = true;
  link.focus();
}, { once: true });
