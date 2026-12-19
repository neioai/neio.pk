// Resend email. RESEND_API_KEY Worker secret hai, kabhi code/chat mein nahi.
// From contact@neio.pk (owner order). Domain Resend mein verified hona lazmi,
// warna Resend 403 deta hai aur email nahi jati. Key na ho to skipped:true —
// pehle ye chup-chaap hota tha, ab caller/admin ko wajah nazar aati hai.
//
// Branded templates (19 Dec 2026): Neio logo, navy #0B2A4A + emerald #059669,
// Pakistan green accent, footer mein contact@neio.pk. Email clients ke liye
// table layout + inline styles (external CSS email mein kaam nahi karti).
export function emailHealth(env) {
  return {
    resendKeySet: Boolean(env.RESEND_API_KEY),
    from: env.EMAIL_FROM || 'Neio.pk <contact@neio.pk>',
    siteUrl: env.SITE_URL || 'https://neio.pk',
    adminEmail: env.ADMIN_EMAIL || '',
  };
}
export async function sendEmail(env, { to, subject, text, html, replyTo }, fetchFn = fetch) {
  if (!env.RESEND_API_KEY) {
    console.error('email skipped: RESEND_API_KEY secret is not set');
    return { ok: false, skipped: true, error: 'RESEND_API_KEY secret is not set in Cloudflare' };
  }
  try {
    const res = await fetchFn('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: env.EMAIL_FROM || 'Neio.pk <contact@neio.pk>',
        to, subject, text, ...(html ? { html } : {}), ...(replyTo ? { reply_to: replyTo } : {}),
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      const error = String(data?.message || data?.name || `Resend HTTP ${res.status}`).slice(0, 200);
      console.error('email failed', res.status, error);
      return { ok: false, status: res.status, error };
    }
    const data = await res.json().catch(() => null);
    return { ok: true, status: res.status, id: data?.id || '' };
  } catch (e) {
    console.error('email network error', String(e?.message || e));
    return { ok: false, error: 'Network error while contacting Resend' };
  }
}
const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const site = env => String(env?.SITE_URL || 'https://neio.pk').replace(/\/+$/, '');

// Branded shell: navy header band + logo, emerald accent line, white card,
// navy footer (contact@neio.pk). preheader inbox preview text hai.
function shell(env, { title, preheader = '', bodyHtml }) {
  const base = site(env);
  const logo = `${base}/images-webp/neio-logo-transparent-300x107.webp`;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} — Neio.pk</title></head>
<body style="margin:0;padding:0;background:#eef4f0;font-family:Inter,Arial,Helvetica,sans-serif;color:#12212e">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef4f0;padding:28px 12px">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #dce8df;box-shadow:0 10px 30px rgba(11,42,74,.10)">
<tr><td style="background:linear-gradient(135deg,#0B2A4A 0%,#0d3a5c 55%,#01411C 130%);padding:26px 32px 22px">
<a href="${base}/" style="text-decoration:none"><img src="${logo}" alt="Neio.pk" width="150" style="display:block;border:0;max-width:150px;height:auto;background:#ffffff;border-radius:10px;padding:6px 10px"></a>
<div style="color:#c8d6e2;font-size:13px;margin-top:12px;font-weight:600">Free visa &amp; jobs guides for Pakistanis — official sources, no agents</div>
</td></tr>
<tr><td style="height:5px;background:linear-gradient(90deg,#059669,#10b981,#C9A227);font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:30px 32px 8px">
<h1 style="margin:0 0 14px;font-size:23px;line-height:1.25;color:#0B2A4A">${esc(title)}</h1>
${bodyHtml}
</td></tr>
<tr><td style="padding:18px 32px 28px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f8f6;border:1px solid #dce8df;border-radius:12px">
<tr><td style="padding:14px 16px;font-size:13.5px;line-height:1.6;color:#33475b">
<b style="color:#0B2A4A">Quick links:</b>
<a href="${base}/blog/" style="color:#047857;font-weight:700;text-decoration:none">Visa Guides</a> ·
<a href="${base}/cv-maker/" style="color:#047857;font-weight:700;text-decoration:none">Free CV Maker</a> ·
<a href="${base}/tools/" style="color:#047857;font-weight:700;text-decoration:none">Free Tools</a> ·
<a href="${base}/categories/" style="color:#047857;font-weight:700;text-decoration:none">Categories</a>
</td></tr></table>
</td></tr>
<tr><td style="background:#0B2A4A;padding:22px 32px;color:#c8d6e2;font-size:13px;line-height:1.7">
<b style="color:#ffffff">Neio.pk</b> — free visa guides, jobs routes and tools for Pakistanis.<br>
Email us: <a href="mailto:contact@neio.pk" style="color:#6ee7b7;font-weight:700;text-decoration:none">contact@neio.pk</a>
&nbsp;·&nbsp; <a href="${base}/" style="color:#e8f1f8;text-decoration:none">neio.pk</a><br>
<span style="color:#9db4c8">Neio is not a visa agent and never promises a visa or a job. Always confirm fees and rules on the official source before you pay anyone.</span>
</td></tr>
</table>
<div style="color:#7a8b99;font-size:12px;margin-top:14px">You received this email because you used Neio.pk.</div>
</td></tr></table>
</body></html>`;
}
const btn = (href, label) =>
  `<p style="margin:22px 0"><a href="${esc(href)}" style="display:inline-block;background:linear-gradient(135deg,#059669,#047857);color:#ffffff;text-decoration:none;font-weight:800;font-size:15.5px;padding:14px 28px;border-radius:12px">${esc(label)}</a></p>`;
const p = html => `<p style="margin:0 0 13px;font-size:15.5px;line-height:1.65;color:#24384c">${html}</p>`;
const small = html => `<p style="margin:0 0 13px;font-size:13px;line-height:1.6;color:#5b6b78">${html}</p>`;
const infoBox = html =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;background:#eef7f1;border-left:4px solid #059669;border-radius:10px"><tr><td style="padding:14px 16px;font-size:14.5px;line-height:1.65;color:#24384c">${html}</td></tr></table>`;

// ---- Pure template builders (test bina Resend key ke bhi ho sakta hai) ----
export const emailTemplates = {
  welcome(env, name) {
    const base = site(env);
    const first = String(name || '').trim().split(/\s+/)[0] || 'there';
    return {
      subject: 'Welcome to Neio.pk — your free account is ready',
      text: `Assalam-o-Alaikum ${first},\n\nWelcome to Neio.pk. Your free account is ready.\n\nNow unlocked for you:\n- All 22 CV templates in the CV Maker\n- Advanced options in every free tool\n- Save your CVs and tool work in your account\n\nOpen your dashboard: ${base}/dashboard\nMake your CV free: ${base}/cv-maker/\n\nNeio.pk — free visa guides and tools for Pakistanis.\nQuestions? Email contact@neio.pk`,
      html: shell(env, {
        title: `Welcome to Neio.pk, ${first}`,
        preheader: 'Your free account is ready — all 22 CV templates and advanced tools are unlocked.',
        bodyHtml:
          p('Assalam-o-Alaikum, and welcome to <b>Neio.pk</b>. Your free account is ready.') +
          infoBox('<b style="color:#0B2A4A">Now unlocked for you:</b><br>✅ All 22 CV templates in the CV Maker<br>✅ Advanced options in every free tool<br>✅ Save your CVs and tool work safely in your account') +
          btn(`${base}/dashboard`, 'Open my dashboard') +
          p(`Want a professional CV first? <a href="${base}/cv-maker/" style="color:#047857;font-weight:700">Make your CV free</a> — guest gets 2 templates, your account unlocks all 22.`) +
          small('Questions about your account? Reply to this email or write to <a href="mailto:contact@neio.pk" style="color:#047857;font-weight:700">contact@neio.pk</a>.'),
      }),
    };
  },
  passwordReset(env, token) {
    const base = site(env);
    const link = `${base}/reset-password?token=${encodeURIComponent(token)}`;
    return {
      subject: 'Reset your Neio.pk password',
      text: `Hello,\n\nWe received a request to reset your Neio.pk password.\n\nReset link (valid for 1 hour):\n${link}\n\nIf you did not request this, ignore this email — your password will not change.\n\nNeio.pk team\ncontact@neio.pk`,
      html: shell(env, {
        title: 'Reset your password',
        preheader: 'Your Neio.pk password reset link — valid for 1 hour.',
        bodyHtml:
          p('We received a request to reset the password for your Neio.pk account.') +
          p('Click the button below to set a new password. This link is valid for <b>1 hour</b> and can be used once.') +
          btn(link, 'Reset my password') +
          small(`Button not working? Copy this link into your browser:<br><a href="${esc(link)}" style="color:#047857;word-break:break-all">${esc(link)}</a>`) +
          infoBox('🛡️ <b style="color:#0B2A4A">Did not request this?</b> Ignore this email — your password will not change. Neio.pk will never ask for your password by email.'),
      }),
    };
  },
  contactAdmin(env, { name, email, message }) {
    return {
      subject: `Neio.pk contact form — message from ${name}`,
      text: `New message from the Neio.pk contact form.\n\nName: ${name}\nEmail: ${email}\n\n${message}\n\nReply directly to this email to answer ${name}.`,
      html: shell(env, {
        title: 'New contact form message',
        preheader: `${name} sent a message from the Neio.pk contact form.`,
        bodyHtml:
          infoBox(`<b style="color:#0B2A4A">Name:</b> ${esc(name)}<br><b style="color:#0B2A4A">Email:</b> <a href="mailto:${esc(email)}" style="color:#047857;font-weight:700">${esc(email)}</a>`) +
          p(esc(message).replace(/\n/g, '<br>')) +
          small('Reply directly to this email — it goes to the sender.'),
      }),
    };
  },
  contactReply(env, { name }) {
    const base = site(env);
    const first = String(name || '').trim().split(/\s+/)[0] || 'there';
    return {
      subject: 'We received your message — Neio.pk',
      text: `Assalam-o-Alaikum ${first},\n\nThank you for contacting Neio.pk. We have received your message and will reply by email as soon as we can.\n\nWhile you wait, you can read our free guides: ${base}/blog/\nOr make your CV free: ${base}/cv-maker/\n\nNeio.pk team\ncontact@neio.pk`,
      html: shell(env, {
        title: 'We received your message',
        preheader: 'Thank you for contacting Neio.pk — we will reply by email.',
        bodyHtml:
          p(`Assalam-o-Alaikum ${esc(first)}, thank you for contacting <b>Neio.pk</b>.`) +
          p('We have received your message and will reply by email as soon as we can. Please do not send your passport, bank details or money to anyone claiming to be Neio — we never ask for documents or payment for guides.') +
          btn(`${base}/blog/`, 'Read free visa guides') +
          small(`Need us urgently? Email <a href="mailto:contact@neio.pk" style="color:#047857;font-weight:700">contact@neio.pk</a>.`),
      }),
    };
  },
  adminNewUser(env, { email, name }) {
    const base = site(env);
    return {
      subject: `Neio.pk new user signup — ${name || email}`,
      text: `New user signup on Neio.pk:\n\nName: ${name || ''}\nEmail: ${email}\n\nView users: ${base}/admin/users`,
      html: shell(env, {
        title: 'New user signup',
        preheader: `${name || email} just created a free Neio.pk account.`,
        bodyHtml:
          infoBox(`<b style="color:#0B2A4A">Name:</b> ${esc(name || '—')}<br><b style="color:#0B2A4A">Email:</b> ${esc(email)}<br><b style="color:#0B2A4A">Plan:</b> Free`) +
          btn(`${base}/admin/users`, 'View users in admin panel'),
      }),
    };
  },
  test(env) {
    return {
      subject: 'Neio.pk email test — working',
      text: 'This is a test email from the Neio.pk admin panel. If you received it, Resend sending from contact@neio.pk is working, so welcome and password reset emails will also go out.\n\nNeio.pk team\ncontact@neio.pk',
      html: shell(env, {
        title: 'Email is working',
        preheader: 'Resend sending from contact@neio.pk is working.',
        bodyHtml:
          p('This is a test email from the Neio.pk admin panel.') +
          infoBox('✅ If you received it, Resend sending from <b>contact@neio.pk</b> is working — so welcome, password reset and contact emails will also go out.'),
      }),
    };
  },
};

export function passwordResetEmail(env, email, token) {
  const t = emailTemplates.passwordReset(env, token);
  return sendEmail(env, { to: email, replyTo: 'contact@neio.pk', ...t });
}
export function welcomeEmail(env, email, name) {
  const t = emailTemplates.welcome(env, name);
  return sendEmail(env, { to: email, replyTo: 'contact@neio.pk', ...t });
}
export function adminNewUserEmail(env, email, name) {
  if (!env.ADMIN_EMAIL) return Promise.resolve({ ok: false, skipped: true, error: 'ADMIN_EMAIL not set' });
  const t = emailTemplates.adminNewUser(env, { email, name });
  return sendEmail(env, { to: env.ADMIN_EMAIL, replyTo: 'contact@neio.pk', ...t });
}
export function contactFormEmail(env, { name, email, message }) {
  const t = emailTemplates.contactAdmin(env, { name, email, message });
  return sendEmail(env, { to: env.ADMIN_EMAIL || 'contact@neio.pk', replyTo: email, ...t });
}
// User ko auto-reply: message mil gaya hai (contact form ke baad).
export function contactReplyEmail(env, { name, email }) {
  const t = emailTemplates.contactReply(env, { name });
  return sendEmail(env, { to: email, replyTo: 'contact@neio.pk', ...t });
}
export function testEmail(env, to) {
  const t = emailTemplates.test(env);
  return sendEmail(env, { to, replyTo: 'contact@neio.pk', ...t });
}
