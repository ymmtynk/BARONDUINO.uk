const origin = 'https://baronduino.uk';
const fields = [
  ['email', '返信先 / Reply address', 254],
  ['product', '製品・基板リビジョン / Product and board revisions', 160],
  ['purchase', '購入先・購入時期 / Retailer and purchase date', 200],
  ['environment', '使用環境 / Environment', 300],
  ['body_fw', 'BODYファームウェア版 / BODY firmware version', 80],
  ['details', '症状・試したこと / Issue and steps tried', 4000],
];

const json = (data, status = 200) => Response.json(data, {
  status,
  headers: { 'Access-Control-Allow-Origin': origin, 'Cache-Control': 'no-store' },
});

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (request.headers.get('Origin') !== origin) return json({ error: 'origin' }, 403);
    if (path === '/config' && request.method === 'GET') {
      return json({ siteKey: env.TURNSTILE_SITE_KEY, bodyFirmware: true });
    }
    if (path !== '/submit' || request.method !== 'POST') return json({ error: 'route' }, 404);
    const ip = request.headers.get('CF-Connecting-IP');
    if (!ip || !(await env.SUPPORT_RATE.limit({ key: ip })).success) {
      return json({ error: 'rate' }, 429);
    }

    const reader = request.body?.getReader();
    if (!reader) return json({ error: 'input' }, 400);
    const decoder = new TextDecoder();
    let size = 0;
    let body = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 24576) {
        await reader.cancel();
        return json({ error: 'input' }, 413);
      }
      body += decoder.decode(value, { stream: true });
    }

    const form = new URLSearchParams(body + decoder.decode());
    const entries = fields.map(([name, label, max]) => ({
      name, label, max, value: (form.get(name) ?? '').trim(),
    }));
    const email = entries[0].value;
    const details = entries.at(-1).value;
    const token = form.get('cf-turnstile-response') ?? '';
    if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email) || !details ||
        entries.some(({ value, max }) => value.length > max) || !token || token.length > 2048) {
      return json({ error: 'input' }, 400);
    }

    try {
      const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: ip }),
      });
      const check = await result.json();
      if (!check.success || check.hostname !== 'baronduino.uk' || check.action !== 'support') {
        return json({ error: 'verification' }, 400);
      }
      await env.SUPPORT_MAIL.send({
        from: env.SUPPORT_FROM,
        to: env.SUPPORT_TO,
        replyTo: email,
        subject: '[BARONDUINO] Web support request',
        text: entries.map(({ label, value }) => label + '\n' + (value || '—')).join('\n\n'),
      });
      return json({ ok: true });
    } catch {
      return json({ error: 'delivery' }, 503);
    }
  },
};
