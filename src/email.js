// Resend email (owner order 19 Dec 2026). RESEND_API_KEY is a Worker secret,
// never in code/chat. From domain neio.pk was verified in Resend during the
// Neki period (noreply@neio.pk) — re-check domain status in Resend before launch.
// Graceful: no key -> no-op {ok:false, skipped:true}, site keeps working.
export async function sendEmail(env, { to, subject, text, html, replyTo }, fetchFn = fetch) {
  if (!env.RESEND_API_KEY) return { ok: false, skipped: true };
  try {
    const res = await fetchFn('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: env.EMAIL_FROM || 'Neio.pk <contact@neio.pk>',
        to, subject, text, ...(html ? { html } : {}), ...(replyTo ? { reply_to: replyTo } : {}),
      }),
    });
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false };
  }
}

export function passwordResetEmail(env, email, token) {
  const link = `${env.SITE_URL || 'https://neio.pk'}/reset-password?token=${token}`;
  return sendEmail(env, {
    to: email,
    subject: 'Neio.pk password reset',
    text: `Hello,\n\nHere is your password reset link (valid for 1 hour):\n${link}\n\nIf you did not request this, please ignore this email.\n\nNeio.pk team`,
  });
}

export function welcomeEmail(env, email, name) {
  return sendEmail(env, {
    to: email,
    subject: 'Welcome to Neio.pk — your account is ready',
    text: `Hello ${name || ''},\n\nYour free Neio.pk account is ready. All 22 CV templates, advanced tools and database saving are now unlocked:\n${env.SITE_URL || 'https://neio.pk'}/dashboard\n\nNeio.pk team`,
  });
}

export function adminNewUserEmail(env, email, name) {
  if (!env.ADMIN_EMAIL) return Promise.resolve({ ok: false, skipped: true });
  return sendEmail(env, {
    to: env.ADMIN_EMAIL,
    subject: 'Neio.pk new user signup',
    text: `New user signup: ${name || ''} <${email}>`,
  });
}

export function contactFormEmail(env, { name, email, message }) {
  return sendEmail(env, {
    to: env.ADMIN_EMAIL || 'contact@neio.pk',
    replyTo: email,
    subject: 'Neio.pk contact form message',
    text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
  });
}
