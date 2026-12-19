// Resend email. RESEND_API_KEY Worker secret hai, kabhi code/chat mein nahi.
// From contact@neio.pk (owner order). Domain Resend mein verified hona lazmi,
// warna Resend 403 deta hai aur email nahi jati. Key na ho to skipped:true —
// pehle ye chup-chaap hota tha, ab caller/admin ko wajah nazar aati hai.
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
function shell(title, bodyHtml) {
  return `<!DOCTYPE html><html><body style="margin:0;background:#f3f7f4;font-family:Arial,sans-serif;color:#12212e"><div style="max-width:560px;margin:24px auto;background:#fff;border-radius:16px;padding:28px;border:1px solid #dce8df"><div style="font-size:22px;font-weight:800;color:#0B2A4A">Neio<span style="color:#059669">.pk</span></div><h1 style="font-size:20px;color:#0B2A4A">${esc(title)}</h1>${bodyHtml}<p style="color:#5b6b78;font-size:13px;margin-top:24px">Neio.pk — free visa guides and tools for Pakistanis.</p></div></body></html>`;
}
export function passwordResetEmail(env, email, token) {
  const link = `${env.SITE_URL || 'https://neio.pk'}/reset-password?token=${encodeURIComponent(token)}`;
  return sendEmail(env, {
    to: email, replyTo: 'contact@neio.pk',
    subject: 'Neio.pk password reset',
    text: `Hello,\n\nHere is your password reset link (valid for 1 hour):\n${link}\n\nIf you did not request this, please ignore this email.\n\nNeio.pk team`,
    html: shell('Password reset', `<p>Click the button below to set a new password. This link is valid for <b>1 hour</b>.</p><p><a href="${esc(link)}" style="display:inline-block;background:#059669;color:#fff;text-decoration:none;font-weight:700;padding:13px 24px;border-radius:12px">Reset my password</a></p><p style="color:#5b6b78;font-size:13px">If the button does not work, copy this link:<br>${esc(link)}</p><p>If you did not request this, please ignore this email.</p>`),
  });
}
export function welcomeEmail(env, email, name) {
  const link = `${env.SITE_URL || 'https://neio.pk'}/dashboard`;
  return sendEmail(env, {
    to: email, replyTo: 'contact@neio.pk',
    subject: 'Welcome to Neio.pk — your account is ready',
    text: `Hello ${name || ''},\n\nYour free Neio.pk account is ready. All 22 CV templates, advanced tools and database saving are now unlocked:\n${link}\n\nNeio.pk team`,
    html: shell('Welcome to Neio.pk', `<p>Hello ${esc(name || '')}, your free account is ready.</p><p>All 22 CV templates, advanced tools and database saving are now unlocked.</p><p><a href="${esc(link)}" style="display:inline-block;background:#059669;color:#fff;text-decoration:none;font-weight:700;padding:13px 24px;border-radius:12px">Open my dashboard</a></p>`),
  });
}
export function adminNewUserEmail(env, email, name) {
  if (!env.ADMIN_EMAIL) return Promise.resolve({ ok: false, skipped: true, error: 'ADMIN_EMAIL not set' });
  return sendEmail(env, { to: env.ADMIN_EMAIL, subject: 'Neio.pk new user signup', text: `New user signup: ${name || ''} <${email}>` });
}
export function contactFormEmail(env, { name, email, message }) {
  return sendEmail(env, {
    to: env.ADMIN_EMAIL || 'contact@neio.pk', replyTo: email,
    subject: 'Neio.pk contact form message',
    text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
  });
}
export function testEmail(env, to) {
  return sendEmail(env, {
    to, replyTo: 'contact@neio.pk', subject: 'Neio.pk email test — working',
    text: 'This is a test email from the Neio.pk admin panel. If you received it, Resend sending from contact@neio.pk is working.',
    html: shell('Email is working', '<p>This is a test email from the Neio.pk admin panel. If you received it, Resend sending from <b>contact@neio.pk</b> is working, so password reset emails will also go out.</p>'),
  });
}
