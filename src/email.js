// Resend email (owner order 19 Dec 2026). RESEND_API_KEY is a Worker secret,
// never in code/chat. From domain neio.pk was verified in Resend during the
// Neki period (noreply@neio.pk) — re-check domain status in Resend before launch.
// Graceful: no key -> no-op {ok:false, skipped:true}, site keeps working.
export async function sendEmail(env, { to, subject, text, html }, fetchFn = fetch) {
  if (!env.RESEND_API_KEY) return { ok: false, skipped: true };
  try {
    const res = await fetchFn('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: env.EMAIL_FROM || 'Neio.pk <noreply@neio.pk>',
        to, subject, text, ...(html ? { html } : {}),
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
    text: `Assalam o Alaikum,\n\nPassword reset link (1 ghanta valid hai):\n${link}\n\nAgar aap ne ye request nahi ki to is email ko ignore karen.\n\nNeio.pk team`,
  });
}

export function welcomeEmail(env, email, name) {
  return sendEmail(env, {
    to: email,
    subject: 'Welcome to Neio.pk — account ready hai',
    text: `Assalam o Alaikum ${name || ''},\n\nAap ka Neio.pk free account ban gaya hai. Ab saare 22 CV templates, advanced tools aur database save unlock hain:\n${env.SITE_URL || 'https://neio.pk'}/dashboard\n\nNeio.pk team`,
  });
}

export function adminNewUserEmail(env, email, name) {
  if (!env.ADMIN_EMAIL) return Promise.resolve({ ok: false, skipped: true });
  return sendEmail(env, {
    to: env.ADMIN_EMAIL,
    subject: 'Neio.pk new user signup',
    text: `Naya user signup: ${name || ''} <${email}>`,
  });
}
