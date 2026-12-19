import {createDb} from './supabase.js';
// User Panel (dashboard + profile + account delete) — Neio.pk
// Parent wiring: /dashboard* par handleDashboard(req,env,url,user,helpers) call karen;
// null return ho to baaki routing chale. user = currentUser() ka result (ya null).
// helpers = {html, redirect, layout, esc, csrfToken, checkCsrf, hashPassword,
//            randHex, toolsList, clearCookie, sha256}
// Note: currentUser sirf id/name/email/role deta hai, is liye full row yahan
// dobara parha jata hai (plan, photo_url, google_id, pass_hash, salt).

const CSS = `<style>
.nd{display:grid;grid-template-columns:250px 1fr;gap:26px;align-items:start;padding:34px 0 60px}
.nd-side{background:linear-gradient(160deg,#0B2A4A,#103a63);border-radius:20px;padding:24px 18px;color:#dbe7f3;position:sticky;top:22px;box-shadow:0 14px 34px rgba(11,42,74,.22)}
.nd-me{text-align:center;padding:4px 4px 18px;border-bottom:1px solid rgba(255,255,255,.14);margin-bottom:16px}
.nd-ava{width:78px;height:78px;border-radius:50%;margin:0 auto 12px;display:flex;align-items:center;justify-content:center;font:800 28px Inter,system-ui,sans-serif;color:#fff;background:linear-gradient(140deg,#059669,#0B2A4A);border:3px solid rgba(255,255,255,.35);overflow:hidden}
.nd-ava img{width:100%;height:100%;object-fit:cover}
.nd-me b{display:block;color:#fff;font-size:17.5px;line-height:1.3;word-break:break-word}
.nd-me span{display:block;font-size:13px;color:#a9c2da;margin:3px 0 10px;word-break:break-all}
.nd-badge{display:inline-block;padding:4px 14px;border-radius:99px;font:800 12px Inter,system-ui,sans-serif;letter-spacing:.6px;text-transform:uppercase}
.nd-badge.free{background:rgba(255,255,255,.14);color:#dbe7f3;border:1px solid rgba(255,255,255,.3)}
.nd-badge.pro{background:linear-gradient(120deg,#059669,#10b981);color:#fff;box-shadow:0 4px 14px rgba(5,150,105,.45)}
.nd-badge.admin{background:linear-gradient(120deg,#d97706,#f59e0b);color:#fff}
.nd-nav a{display:flex;align-items:center;gap:11px;padding:11px 14px;border-radius:12px;color:#dbe7f3;text-decoration:none;font-weight:600;font-size:15px;margin-bottom:4px}
.nd-nav a:hover{background:rgba(255,255,255,.09);color:#fff}
.nd-nav a.on{background:#059669;color:#fff;box-shadow:0 6px 16px rgba(5,150,105,.4)}
.nd-main{min-width:0}
.nd-h{font:800 27px/1.25 Inter,system-ui,sans-serif;color:#0B2A4A;margin:2px 0 6px}
.nd-sub{color:#5b7186;margin:0 0 22px;font-size:15px}
.nd-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:16px;margin-bottom:26px}
.nd-stat{background:#fff;border:1px solid #e2e9f1;border-radius:18px;padding:20px;box-shadow:0 6px 20px rgba(11,42,74,.06)}
.nd-stat b{display:block;font:900 32px Inter,system-ui,sans-serif;color:#0B2A4A}
.nd-stat span{color:#5b7186;font-size:13.5px;font-weight:600}
.nd-stat .dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:#059669;margin-right:7px}
.nd-card{background:#fff;border:1px solid #e2e9f1;border-radius:20px;padding:24px;margin-bottom:22px;box-shadow:0 6px 20px rgba(11,42,74,.06)}
.nd-card h3{font:800 19px Inter,system-ui,sans-serif;color:#0B2A4A;margin:0 0 4px}
.nd-card .hint{color:#5b7186;font-size:14px;margin:0 0 16px}
.nd-tools{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:16px}
.nd-tool{border:1px solid #e2e9f1;border-radius:16px;padding:18px;background:linear-gradient(180deg,#fff,#f6faf8)}
.nd-tool .ic{font-size:28px;margin-bottom:8px}
.nd-tool b{display:block;color:#0B2A4A;font-size:15.5px;margin-bottom:3px}
.nd-tool p{color:#5b7186;font-size:13.5px;margin:0 0 13px;line-height:1.5}
.nd-open{display:inline-block;background:#059669;color:#fff!important;padding:8px 18px;border-radius:10px;font-weight:700;font-size:14px;text-decoration:none}
.nd-open:hover{background:#047857}
.nd-saved{margin:0;padding:0;list-style:none}
.nd-saved li{display:flex;align-items:center;gap:12px;padding:12px 4px;border-bottom:1px solid #edf2f7;flex-wrap:wrap}
.nd-saved li:last-child{border-bottom:0}
.nd-saved .nm{flex:1;min-width:160px;color:#0B2A4A;font-weight:600;word-break:break-word}
.nd-saved .dt{color:#7d8ea3;font-size:13px}
.nd-del{background:#fff;border:1.5px solid #fecaca;color:#b91c1c;padding:7px 14px;border-radius:10px;font-weight:700;font-size:13.5px;cursor:pointer}
.nd-del:hover{background:#fef2f2}
.nd-empty{color:#5b7186;background:#f6faf8;border:1.5px dashed #c9d8e6;border-radius:14px;padding:20px;text-align:center;font-size:14.5px}
.nd-g{display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:15px;color:#0B2A4A}
.nd-g .ok{color:#059669;font-weight:800}
.nd-g .no{color:#b45309;font-weight:800}
.nd-danger{border-color:#fecaca;background:linear-gradient(180deg,#fff,#fff7f7)}
.nd-danger h3{color:#b91c1c}
.nd-btn-danger{background:#b91c1c;color:#fff;border:0;padding:12px 24px;border-radius:12px;font:800 15px Inter,system-ui,sans-serif;cursor:pointer}
.nd-btn-danger:hover{background:#991b1b}
@media(max-width:860px){.nd{grid-template-columns:1fr}.nd-side{position:static}.nd-nav{display:flex;flex-wrap:wrap;gap:6px}.nd-nav a{margin:0}}
</style>`;

export async function handleDashboard(req, env, url, user, helpers) {
  const { html, redirect, layout, esc, csrfToken, checkCsrf, hashPassword, randHex, toolsList, clearCookie } = helpers;
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const ROUTES = ['/dashboard', '/dashboard/profile', '/dashboard/delete-save', '/dashboard/delete-account'];
  if (!ROUTES.includes(path)) return null;
  if (!user) return redirect('/login');

  const db = createDb(env);
  // Full row (plan/photo/google/password) — currentUser sirf basic fields deta hai
  const me = (await db.prepare('SELECT * FROM users WHERE id=?').bind(user.id).first().catch(() => null)) || user;
  const plan = String(me.plan || 'free').toLowerCase();
  const isPro = plan === 'pro';
  const isAdmin = me.role === 'admin';
  const googleLinked = Boolean(me.google_id);
  const csrf = await csrfToken(req);
  const msg = url.searchParams.get('msg') || '';
  const err = url.searchParams.get('err') || '';
  const clear = typeof clearCookie === 'function' ? clearCookie() : clearCookie;

  const initials = String(me.name || 'N').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'N';
  const avatar = me.photo_url
    ? `<div class="nd-ava"><img src="${esc(me.photo_url)}" alt="${esc(me.name)}" referrerpolicy="no-referrer"></div>`
    : `<div class="nd-ava">${esc(initials)}</div>`;
  const badge = isAdmin
    ? '<span class="nd-badge admin">Admin</span>'
    : isPro ? '<span class="nd-badge pro">Pro Plan</span>' : '<span class="nd-badge free">Free Plan</span>';

  const shell = (active, title, inner) => html(layout({
    title, user: me,
    body: `${CSS}<div class="wrap"><div class="nd">
      <aside class="nd-side">
        <div class="nd-me">${avatar}<b>${esc(me.name)}</b><span>${esc(me.email)}</span>${badge}</div>
        <nav class="nd-nav">
          <a href="/dashboard" class="${active === 'dash' ? 'on' : ''}">🏠 My Dashboard</a>
          <a href="/dashboard/profile" class="${active === 'profile' ? 'on' : ''}">👤 Profile Settings</a>
          <a href="/tools/">🧰 Free Tools</a>
          <a href="/blog/">📚 Visa Guides</a>
          ${isAdmin ? '<a href="/admin">🛡️ Admin Panel</a>' : ''}
          <a href="/logout">🚪 Logout</a>
        </nav>
      </aside>
      <main class="nd-main">
        ${err ? `<div class="err">${esc(err)}</div>` : ''}${msg ? `<div class="ok">${esc(msg)}</div>` : ''}
        ${inner}
      </main>
    </div></div>`,
  }));

  // ---------- POST: saved item delete ----------
  if (path === '/dashboard/delete-save') {
    if (req.method !== 'POST') return redirect('/dashboard');
    const form = await req.formData();
    if (!await checkCsrf(req, form)) return redirect('/dashboard?err=' + encodeURIComponent('Security check fail, dobara try karen.'));
    const id = parseInt(form.get('id'), 10);
    if (id > 0) await db.prepare('DELETE FROM tool_data WHERE id=? AND user_id=?').bind(id, me.id).run();
    return redirect('/dashboard?msg=' + encodeURIComponent('Saved item delete ho gaya.'));
  }

  // ---------- POST: account delete ----------
  if (path === '/dashboard/delete-account') {
    if (req.method !== 'POST') return redirect('/dashboard/profile');
    const form = await req.formData();
    if (!await checkCsrf(req, form)) return redirect('/dashboard/profile?err=' + encodeURIComponent('Security check fail, dobara try karen.'));
    const pw = String(form.get('password') || '');
    const typed = String(form.get('confirm_text') || '').trim();
    const pwOk = pw !== '' && me.pass_hash && me.salt && (await hashPassword(pw, me.salt)) === me.pass_hash;
    const googleOk = googleLinked && typed === 'DELETE';
    if (!pwOk && !googleOk)
      return redirect('/dashboard/profile?err=' + encodeURIComponent(
        googleLinked ? 'Confirm karne ke liye password likhen ya DELETE type karen.' : 'Account delete karne ke liye apna password likhen.'));
    // Cascade par bharosa karne ke bajaye har table se khud delete (FK pragma har jagah on nahi hota)
    await db.batch([
      db.prepare('DELETE FROM sessions WHERE user_id=?').bind(me.id),
      db.prepare('DELETE FROM password_resets WHERE user_id=?').bind(me.id),
      db.prepare('DELETE FROM tool_data WHERE user_id=?').bind(me.id),
      db.prepare('DELETE FROM cv_data WHERE user_id=?').bind(me.id),
      db.prepare('DELETE FROM tools_usage WHERE user_id=?').bind(me.id),
      db.prepare('DELETE FROM users WHERE id=?').bind(me.id),
    ]);
    return redirect('/?msg=' + encodeURIComponent('Aapka account delete ho gaya hai. Allah Hafiz!'), { 'set-cookie': clear });
  }

  // ---------- Profile ----------
  if (path === '/dashboard/profile') {
    if (req.method === 'POST') {
      const form = await req.formData();
      if (!await checkCsrf(req, form)) return redirect('/dashboard/profile?err=' + encodeURIComponent('Security check fail, dobara try karen.'));
      const action = String(form.get('action') || '');

      if (action === 'profile') {
        const name = String(form.get('name') || '').trim().slice(0, 60);
        const photo = String(form.get('photo_url') || '').trim().slice(0, 500);
        if (name.length < 2)
          return redirect('/dashboard/profile?err=' + encodeURIComponent('Name kam az kam 2 characters ka hona chahiye.'));
        if (photo && !/^https:\/\/[^\s]+$/.test(photo))
          return redirect('/dashboard/profile?err=' + encodeURIComponent('Photo link https:// se shuru hona chahiye, ya khali chhor den.'));
        await db.prepare('UPDATE users SET name=?, photo_url=? WHERE id=?').bind(name, photo, me.id).run()
          .catch(async () => { await db.prepare('UPDATE users SET name=? WHERE id=?').bind(name, me.id).run(); });
        return redirect('/dashboard/profile?msg=' + encodeURIComponent('Profile update ho gaya.'));
      }

      if (action === 'password') {
        const current = String(form.get('current_password') || '');
        const next = String(form.get('new_password') || '');
        const confirm = String(form.get('confirm_password') || '');
        if (next.length < 8)
          return redirect('/dashboard/profile?err=' + encodeURIComponent('Naya password minimum 8 characters ka hona chahiye.'));
        if (next !== confirm)
          return redirect('/dashboard/profile?err=' + encodeURIComponent('Naya password dono jagah ek jaisa likhen.'));
        // Google linked account: current password optional (Google login hi pehchan hai,
        // aur Google se bane account ka password user ko maloom hi nahi hota).
        // Lekin agar current likha hai to sahi hona lazmi hai.
        // Bina Google wale account par current password lazmi + verify.
        if (!googleLinked || current !== '') {
          if (!me.pass_hash || !me.salt || (await hashPassword(current, me.salt)) !== me.pass_hash)
            return redirect('/dashboard/profile?err=' + encodeURIComponent('Current password ghalat hai.'));
        }
        const salt = randHex(16);
        await db.prepare('UPDATE users SET pass_hash=?, salt=? WHERE id=?')
          .bind(await hashPassword(next, salt), salt, me.id).run();
        return redirect('/dashboard/profile?msg=' + encodeURIComponent('Password change ho gaya. Ab email + naye password se bhi login kar sakte hain.'));
      }
      return redirect('/dashboard/profile');
    }

    return shell('profile', 'Profile Settings | Neio', `
      <h1 class="nd-h">Profile Settings</h1>
      <p class="nd-sub">${esc(me.email)} · ${isAdmin ? 'Admin' : isPro ? 'Pro Plan' : 'Free Plan'}${me.created_at ? ' · Member since ' + esc(String(me.created_at).slice(0, 10)) : ''}</p>

      <div class="nd-card">
        <h3>Apni Maloomat</h3><p class="hint">Name aur photo dashboard aur tools mein nazar aata hai.</p>
        <form method="post" action="/dashboard/profile">
          <input type="hidden" name="_csrf" value="${csrf}"><input type="hidden" name="action" value="profile">
          <label class="fl">Full name</label>
          <input type="text" name="name" value="${esc(me.name)}" required maxlength="60">
          <label class="fl">Photo link (https://...)</label>
          <input type="url" name="photo_url" value="${esc(me.photo_url || '')}" maxlength="500" placeholder="https://example.com/meri-photo.jpg">
          <p style="margin-top:18px"><button class="btn">Save Profile</button></p>
        </form>
      </div>

      <div class="nd-card">
        <h3>Google Account</h3>
        <p class="hint">Google connect ho to ek click mein login ho jata hai, password yaad rakhne ki tension nahi.</p>
        <div class="nd-g">${googleLinked
          ? '<span class="ok">✓ Connected</span><span>Is account ke sath Google linked hai (' + esc(me.email) + ').</span>'
          : '<span class="no">Not connected</span><a class="nd-open" href="/auth/google">Connect Google</a>'}</div>
      </div>

      <div class="nd-card">
        <h3>Password Change Karna</h3>
        <p class="hint">${googleLinked
          ? 'Google linked hai, is liye current password khali chhor sakte hain. Naya password set karne ke baad email se bhi login ho jayega.'
          : 'Pehle current password likhen, phir naya password (minimum 8 characters).'}</p>
        <form method="post" action="/dashboard/profile">
          <input type="hidden" name="_csrf" value="${csrf}"><input type="hidden" name="action" value="password">
          <label class="fl">Current password${googleLinked ? ' (optional)' : ''}</label>
          <input type="password" name="current_password" autocomplete="current-password">
          <label class="fl">Naya password</label>
          <input type="password" name="new_password" required minlength="8" autocomplete="new-password" placeholder="Minimum 8 characters">
          <label class="fl">Naya password dobara</label>
          <input type="password" name="confirm_password" required minlength="8" autocomplete="new-password">
          <p style="margin-top:18px"><button class="btn">Change Password</button></p>
        </form>
      </div>

      <div class="nd-card nd-danger">
        <h3>Account Delete Karna</h3>
        <p class="hint">Ye action wapas nahi hoga. Aapke saved CV, checklists aur saara tool data hamesha ke liye delete ho jayega.
        Confirm karne ke liye ${googleLinked ? 'apna password likhen <b>ya</b> neeche DELETE type karen' : 'apna password likhen'}.</p>
        <form method="post" action="/dashboard/delete-account"
              onsubmit="return confirm('Pakka account delete karna hai? Saved data wapas nahi ayega.')">
          <input type="hidden" name="_csrf" value="${csrf}">
          <label class="fl">Password</label>
          <input type="password" name="password" autocomplete="current-password">
          ${googleLinked ? '<label class="fl">Ya DELETE type karen</label><input type="text" name="confirm_text" placeholder="DELETE" autocomplete="off">' : ''}
          <p style="margin-top:18px"><button class="nd-btn-danger">Mera Account Delete Karen</button></p>
        </form>
      </div>`);
  }

  // ---------- Dashboard home ----------
  const saved = (await db.prepare(
    'SELECT id,tool,name,updated_at FROM tool_data WHERE user_id=? ORDER BY updated_at DESC LIMIT 200')
    .bind(me.id).all()).results;
  const byTool = {};
  for (const s of saved) (byTool[s.tool] ??= []).push(s);
  const toolsUsed = Object.keys(byTool).length;
  const toolName = slug => (toolsList.find(t => t.slug === slug) || {}).name || slug;
  const orderedSlugs = [
    ...toolsList.map(t => t.slug).filter(s => byTool[s]),
    ...Object.keys(byTool).filter(s => !toolsList.some(t => t.slug === s)),
  ];

  const savedSections = orderedSlugs.length ? orderedSlugs.map(slug => `
    <div class="nd-card">
      <h3>${esc(toolName(slug))}</h3>
      <p class="hint">${byTool[slug].length} saved item${byTool[slug].length === 1 ? '' : 's'} · <a href="/${esc(slug)}/">Tool kholen</a></p>
      <ul class="nd-saved">${byTool[slug].map(s => `<li>
        <span class="nm">${esc(s.name)}</span>
        <span class="dt">${esc(String(s.updated_at || '').slice(0, 16))}</span>
        <a class="nd-open" href="/${esc(slug)}/">Open</a>
        <form method="post" action="/dashboard/delete-save" style="margin:0"
              onsubmit="return confirm('Ye saved item delete kar den?')">
          <input type="hidden" name="_csrf" value="${csrf}">
          <input type="hidden" name="id" value="${s.id}">
          <button class="nd-del">Delete</button>
        </form></li>`).join('')}
      </ul>
    </div>`).join('')
    : `<div class="nd-card"><div class="nd-empty">Abhi kuch save nahi hua. Neeche koi tool kholen, apna kaam banayen aur save karen — yahan nazar ayega.</div></div>`;

  return shell('dash', 'My Dashboard | Neio', `
    <h1 class="nd-h">Assalam-o-Alaikum, ${esc(String(me.name).split(' ')[0])}</h1>
    <p class="nd-sub">Aapka saved kaam, tools aur account — sab ek jagah.</p>

    <div class="nd-stats">
      <div class="nd-stat"><b>${saved.length}</b><span><i class="dot"></i>Total saved items</span></div>
      <div class="nd-stat"><b>${toolsUsed}</b><span><i class="dot"></i>Tools used</span></div>
      <div class="nd-stat"><b style="font-size:23px;padding-top:6px">${isAdmin ? 'Admin' : isPro ? 'Pro' : 'Free'}</b><span><i class="dot"></i>Current plan</span></div>
      <div class="nd-stat"><b style="font-size:23px;padding-top:6px">${googleLinked ? 'Connected ✓' : 'Not connected'}</b><span><i class="dot"></i>Google account</span></div>
    </div>

    ${googleLinked ? '' : `<div class="nd-card"><div class="nd-g">
      <span><b>Google connect karen</b> — agli dafa ek click mein login.</span>
      <a class="nd-open" href="/auth/google">Connect Google</a></div></div>`}

    <h2 class="nd-h" style="font-size:22px;margin:8px 0 16px">Mera Saved Kaam</h2>
    ${savedSections}

    <h2 class="nd-h" style="font-size:22px;margin:26px 0 16px">Tools — Jaldi Shuru Karen</h2>
    <div class="nd-tools">${toolsList.map(t => `
      <div class="nd-tool"><div class="ic">${t.icon}</div><b>${esc(t.name)}</b>
      <p>${esc(t.desc)}${(byTool[t.slug] || []).length ? `<br><b style="color:#059669">${byTool[t.slug].length} saved</b>` : ''}</p>
      <a class="nd-open" href="/${esc(t.slug)}/">Open Tool</a></div>`).join('')}
    </div>`);
}
