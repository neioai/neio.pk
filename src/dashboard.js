import {createDb} from './supabase.js';
import {webpImage} from './lib/images.js';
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
.nd-quick{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px;margin-bottom:26px}
.nd-qa{display:block;background:linear-gradient(150deg,#0B2A4A,#103a63);color:#fff!important;border-radius:18px;padding:18px;text-decoration:none;box-shadow:0 10px 24px rgba(11,42,74,.18)}
.nd-qa:hover{text-decoration:none;transform:translateY(-2px)}
.nd-qa .ic{font-size:26px;display:block;margin-bottom:8px}
.nd-qa b{display:block;font-size:15.5px}.nd-qa span{color:#a9c2da;font-size:13px}
.nd-qa.green{background:linear-gradient(150deg,#059669,#047857)}
.nd-bar{height:10px;background:#e2e9f1;border-radius:99px;overflow:hidden;margin:10px 0 6px}
.nd-bar i{display:block;height:100%;background:linear-gradient(90deg,#059669,#10b981);border-radius:99px}
.nd-guides{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:16px}
.nd-guide{border:1px solid #e2e9f1;border-radius:16px;overflow:hidden;background:#fff;text-decoration:none;color:#0B2A4A}
.nd-guide:hover{text-decoration:none;box-shadow:0 10px 24px rgba(11,42,74,.12)}
.nd-guide img{width:100%;height:118px;object-fit:cover;display:block;background:#e8f1ec}
.nd-guide .pad{padding:14px}.nd-guide b{display:block;font-size:15px;line-height:1.4}
.nd-guide span{color:#5b7186;font-size:12.5px;font-weight:700}
.nd-photo-row{display:flex;align-items:center;gap:18px;flex-wrap:wrap}
.nd-photo-prev{width:92px;height:92px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font:800 32px Inter,system-ui,sans-serif;color:#fff;background:linear-gradient(140deg,#059669,#0B2A4A);border:3px solid #d7e8dd;overflow:hidden}
.nd-photo-prev img{width:100%;height:100%;object-fit:cover}
.nd-photo-actions{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:12px}
.nd-file{font-size:14px;color:#0B2A4A;max-width:100%}
@media(max-width:860px){.nd{grid-template-columns:1fr}.nd-side{position:static}.nd-nav{display:flex;flex-wrap:wrap;gap:6px}.nd-nav a{margin:0}}
</style>`;

export async function handleDashboard(req, env, url, user, helpers) {
  const { html, redirect, layout, esc, csrfToken, checkCsrf, hashPassword, verifyPassword, randHex, toolsList, clearCookie, sha256 } = helpers;
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const ROUTES = ['/dashboard', '/dashboard/profile', '/dashboard/photo', '/dashboard/delete-save', '/dashboard/delete-account'];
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
    title, user: me, noindex: true,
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
    if (!await checkCsrf(req, form)) return redirect('/dashboard?err=' + encodeURIComponent('Security check failed. Please try again.'));
    const id = parseInt(form.get('id'), 10);
    if (id > 0) await db.prepare('DELETE FROM tool_data WHERE id=? AND user_id=?').bind(id, me.id).run();
    return redirect('/dashboard?msg=' + encodeURIComponent('Saved item deleted.'));
  }

  // ---------- POST: account delete ----------
  if (path === '/dashboard/delete-account') {
    if (req.method !== 'POST') return redirect('/dashboard/profile');
    const form = await req.formData();
    if (!await checkCsrf(req, form)) return redirect('/dashboard/profile?err=' + encodeURIComponent('Security check failed. Please try again.'));
    const pw = String(form.get('password') || '');
    const typed = String(form.get('confirm_text') || '').trim();
    const pwOk = pw !== '' && me.pass_hash && me.salt && verifyPassword && (await verifyPassword(pw, me.salt, me.pass_hash)).ok;
    const googleOk = googleLinked && typed === 'DELETE';
    if (!pwOk && !googleOk)
      return redirect('/dashboard/profile?err=' + encodeURIComponent(
        googleLinked ? 'Enter your password or type DELETE to confirm.' : 'Enter your password to delete your account.'));
    // Cascade par bharosa karne ke bajaye har table se khud delete.
    // (Pehle db.batch() tha jo Supabase adapter mein exist hi nahi karta tha — delete crash hota tha.)
    for (const sql of ['DELETE FROM sessions WHERE user_id=?', 'DELETE FROM password_resets WHERE user_id=?',
      'DELETE FROM tool_data WHERE user_id=?', 'DELETE FROM cv_data WHERE user_id=?',
      'DELETE FROM tools_usage WHERE user_id=?']) {
      await db.prepare(sql).bind(me.id).run().catch(() => {});
    }
    await db.prepare('DELETE FROM users WHERE id=?').bind(me.id).run();
    return redirect('/?msg=' + encodeURIComponent('Your account has been deleted.'), { 'set-cookie': clear });
  }

  // ---------- POST: profile photo upload / delete ----------
  // Store: photo browser mein 256x256 JPEG compress ho kar choti data URL
  // (base64) ki surat mein Supabase Postgres users.photo_url mein save hoti
  // hai. Alag storage bucket setup nahi chahiye, sirf apna account badal
  // sakta hai (session user id), type + size + magic bytes server par check.
  if (path === '/dashboard/photo') {
    if (req.method !== 'POST') return redirect('/dashboard/profile');
    const form = await req.formData();
    if (!await checkCsrf(req, form)) return redirect('/dashboard/profile?err=' + encodeURIComponent('Security check failed. Please try again.'));
    const action = String(form.get('action') || '');
    if (action === 'photo-delete') {
      await db.prepare("UPDATE users SET photo_url='' WHERE id=?").bind(me.id).run();
      return redirect('/dashboard/profile?msg=' + encodeURIComponent('Profile photo deleted.'));
    }
    if (action !== 'photo-upload') return redirect('/dashboard/profile');
    const data = String(form.get('photo_data') || '').trim();
    const m = data.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/);
    // 256px JPEG aam tor par 15-40KB hota hai; 150KB data URL hard cap hai.
    if (!m || data.length > 150000)
      return redirect('/dashboard/profile?err=' + encodeURIComponent('Photo could not be saved. Choose a JPG, PNG or WebP photo under 5 MB.'));
    let head = '';
    try { head = atob(m[2].slice(0, 24)); } catch { head = ''; }
    const magicOk =
      (m[1] === 'jpeg' && head.charCodeAt(0) === 0xff && head.charCodeAt(1) === 0xd8) ||
      (m[1] === 'png' && head.charCodeAt(0) === 0x89 && head.slice(1, 4) === 'PNG') ||
      (m[1] === 'webp' && head.slice(0, 4) === 'RIFF' && head.slice(8, 12) === 'WEBP');
    if (!magicOk)
      return redirect('/dashboard/profile?err=' + encodeURIComponent('That file is not a valid JPG, PNG or WebP photo.'));
    await db.prepare('UPDATE users SET photo_url=? WHERE id=?').bind(data, me.id).run();
    return redirect('/dashboard/profile?msg=' + encodeURIComponent('Profile photo updated.'));
  }

  // ---------- Profile ----------
  if (path === '/dashboard/profile') {
    if (req.method === 'POST') {
      const form = await req.formData();
      if (!await checkCsrf(req, form)) return redirect('/dashboard/profile?err=' + encodeURIComponent('Security check failed. Please try again.'));
      const action = String(form.get('action') || '');

      if (action === 'profile') {
        const name = String(form.get('name') || '').trim().slice(0, 60);
        if (name.length < 2)
          return redirect('/dashboard/profile?err=' + encodeURIComponent('Name must be at least 2 characters.'));
        // Photo yahan touch nahi hoti — upload/delete alag /dashboard/photo se hai.
        await db.prepare('UPDATE users SET name=? WHERE id=?').bind(name, me.id).run();
        return redirect('/dashboard/profile?msg=' + encodeURIComponent('Profile updated.'));
      }

      if (action === 'password') {
        const current = String(form.get('current_password') || '');
        const next = String(form.get('new_password') || '');
        const confirm = String(form.get('confirm_password') || '');
        if (next.length < 8)
          return redirect('/dashboard/profile?err=' + encodeURIComponent('New password must be at least 8 characters.'));
        if (next !== confirm)
          return redirect('/dashboard/profile?err=' + encodeURIComponent('Enter the same new password in both fields.'));
        // Google linked account: current password optional (Google login hi pehchan hai,
        // aur Google se bane account ka password user ko maloom hi nahi hota).
        // Lekin agar current likha hai to sahi hona lazmi hai.
        // Bina Google wale account par current password lazmi + verify.
        if (!googleLinked || current !== '') {
          if (!me.pass_hash || !me.salt || !verifyPassword || !(await verifyPassword(current, me.salt, me.pass_hash)).ok)
            return redirect('/dashboard/profile?err=' + encodeURIComponent('Current password is incorrect.'));
        }
        const salt = randHex(16);
        await db.prepare('UPDATE users SET pass_hash=?, salt=? WHERE id=?')
          .bind(await hashPassword(next, salt), salt, me.id).run();
        // Baaki devices ke sessions band (current session chalta rahe)
        const m = (req.headers.get('cookie') || '').match(/neio_session=([a-f0-9]{64})/);
        if (m && sha256) await db.prepare('DELETE FROM sessions WHERE user_id=? AND token_hash<>?')
          .bind(me.id, await sha256(m[1])).run().catch(() => {});
        return redirect('/dashboard/profile?msg=' + encodeURIComponent('Password changed. You can now also log in with your email and new password.'));
      }
      return redirect('/dashboard/profile');
    }

    return shell('profile', 'Profile Settings | Neio', `
      <h1 class="nd-h">Profile Settings</h1>
      <p class="nd-sub">${esc(me.email)} · ${isAdmin ? 'Admin' : isPro ? 'Pro Plan' : 'Free Plan'}${me.created_at ? ' · Member since ' + esc(String(me.created_at).slice(0, 10)) : ''}</p>

      <div class="nd-card">
        <h3>Profile Photo</h3>
        <p class="hint">Upload a JPG, PNG or WebP photo (maximum 5 MB). It is resized automatically and shown in the header and dashboard.</p>
        <div class="nd-photo-row">
          <div class="nd-photo-prev" id="ndPhotoPrev">${me.photo_url
            ? `<img src="${esc(me.photo_url)}" alt="${esc(me.name)}" referrerpolicy="no-referrer">`
            : esc(initials)}</div>
          <div>
            <form method="post" action="/dashboard/photo" id="ndPhotoForm">
              <input type="hidden" name="_csrf" value="${csrf}">
              <input type="hidden" name="action" value="photo-upload">
              <input type="hidden" name="photo_data" id="ndPhotoData">
              <label class="fl" for="ndPhotoFile">Choose photo</label>
              <input class="nd-file" type="file" id="ndPhotoFile" accept="image/jpeg,image/png,image/webp">
              <div class="nd-photo-actions">
                <button class="btn" type="submit" id="ndPhotoBtn">Upload Photo</button>
                <span class="hint" id="ndPhotoStatus" style="margin:0"></span>
              </div>
            </form>
            ${me.photo_url ? `<form method="post" action="/dashboard/photo" style="margin-top:12px"
                  onsubmit="return confirm('Delete your profile photo?')">
              <input type="hidden" name="_csrf" value="${csrf}">
              <input type="hidden" name="action" value="photo-delete">
              <button class="nd-del" type="submit">Delete Photo</button>
            </form>` : ''}
          </div>
        </div>
      </div>
      <script>
      (function(){
        var form=document.getElementById('ndPhotoForm'),file=document.getElementById('ndPhotoFile'),
            data=document.getElementById('ndPhotoData'),prev=document.getElementById('ndPhotoPrev'),
            status=document.getElementById('ndPhotoStatus'),btn=document.getElementById('ndPhotoBtn'),ready=false;
        function fail(msg){status.textContent=msg;ready=false;data.value='';btn.disabled=false;}
        file.addEventListener('change',function(){
          var f=file.files&&file.files[0];ready=false;data.value='';status.textContent='';
          if(!f)return;
          if(['image/jpeg','image/png','image/webp'].indexOf(f.type)<0){fail('Choose a JPG, PNG or WebP photo.');return;}
          if(f.size>5*1024*1024){fail('Photo is too large. Maximum size is 5 MB.');return;}
          status.textContent='Preparing photo...';btn.disabled=true;
          var url=URL.createObjectURL(f),img=new Image();
          img.onload=function(){
            try{
              var side=Math.min(img.naturalWidth,img.naturalHeight);
              if(!side)throw new Error('bad image');
              var c=document.createElement('canvas');c.width=256;c.height=256;
              c.getContext('2d').drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,256,256);
              data.value=c.toDataURL('image/jpeg',0.82);
              if(data.value.length>150000)data.value=c.toDataURL('image/jpeg',0.65);
              prev.innerHTML='';var p=document.createElement('img');p.src=data.value;p.alt='';prev.appendChild(p);
              ready=true;status.textContent='Ready. Press Upload Photo.';btn.disabled=false;
            }catch(e){fail('This photo could not be read. Try another photo.');}
            URL.revokeObjectURL(url);
          };
          img.onerror=function(){URL.revokeObjectURL(url);fail('This photo could not be read. Try another photo.');};
          img.src=url;
        });
        form.addEventListener('submit',function(e){
          if(!ready||!data.value){e.preventDefault();status.textContent='Choose a photo first and wait for Ready.';}
        });
      })();
      </script>

      <div class="nd-card">
        <h3>Your Information</h3><p class="hint">Your name appears on the dashboard and in tools.</p>
        <form method="post" action="/dashboard/profile">
          <input type="hidden" name="_csrf" value="${csrf}"><input type="hidden" name="action" value="profile">
          <label class="fl">Full name</label>
          <input type="text" name="name" value="${esc(me.name)}" required maxlength="60">
          <p style="margin-top:18px"><button class="btn">Save Profile</button></p>
        </form>
      </div>

      <div class="nd-card">
        <h3>Google Account</h3>
        <p class="hint">Connect Google to log in with one click — no password to remember.</p>
        <div class="nd-g">${googleLinked
          ? '<span class="ok">✓ Connected</span><span>Google is linked to this account (' + esc(me.email) + ').</span>'
          : '<span class="no">Not connected</span><a class="nd-open" href="/auth/google">Connect Google</a>'}</div>
      </div>

      <div class="nd-card">
        <h3>Change Password</h3>
        <p class="hint">${googleLinked
          ? 'Google is linked, so you can leave the current password empty. After setting a new password, you can also log in with email.'
          : 'Enter your current password first, then a new password (minimum 8 characters).'}</p>
        <form method="post" action="/dashboard/profile">
          <input type="hidden" name="_csrf" value="${csrf}"><input type="hidden" name="action" value="password">
          <label class="fl">Current password${googleLinked ? ' (optional)' : ''}</label>
          <input type="password" name="current_password" autocomplete="current-password">
          <label class="fl">New password</label>
          <input type="password" name="new_password" required minlength="8" autocomplete="new-password" placeholder="Minimum 8 characters">
          <label class="fl">Repeat new password</label>
          <input type="password" name="confirm_password" required minlength="8" autocomplete="new-password">
          <p style="margin-top:18px"><button class="btn">Change Password</button></p>
        </form>
      </div>

      <div class="nd-card nd-danger">
        <h3>Delete Account</h3>
        <p class="hint">This action cannot be undone. Your saved CVs, checklists and all tool data will be deleted permanently.
        To confirm, ${googleLinked ? 'enter your password <b>or</b> type DELETE below' : 'enter your password'}.</p>
        <form method="post" action="/dashboard/delete-account"
              onsubmit="return confirm('Are you sure you want to delete your account? Saved data cannot be recovered.')">
          <input type="hidden" name="_csrf" value="${csrf}">
          <label class="fl">Password</label>
          <input type="password" name="password" autocomplete="current-password">
          ${googleLinked ? '<label class="fl">Or type DELETE</label><input type="text" name="confirm_text" placeholder="DELETE" autocomplete="off">' : ''}
          <p style="margin-top:18px"><button class="nd-btn-danger">Delete My Account</button></p>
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
      <p class="hint">${byTool[slug].length} saved item${byTool[slug].length === 1 ? '' : 's'} · <a href="/${esc(slug)}/">Open tool</a></p>
      <ul class="nd-saved">${byTool[slug].map(s => `<li>
        <span class="nm">${esc(s.name)}</span>
        <span class="dt">${esc(String(s.updated_at || '').slice(0, 16))}</span>
        <a class="nd-open" href="/${esc(slug)}/">Open</a>
        <form method="post" action="/dashboard/delete-save" style="margin:0"
              onsubmit="return confirm('Delete this saved item?')">
          <input type="hidden" name="_csrf" value="${csrf}">
          <input type="hidden" name="id" value="${s.id}">
          <button class="nd-del">Delete</button>
        </form></li>`).join('')}
      </ul>
    </div>`).join('')
    : `<div class="nd-card"><div class="nd-empty">Nothing saved yet. Open a tool below, create your work and save it — it will appear here.</div></div>`;

  const latestGuides = (await db.prepare(
    "SELECT slug,title,featured_image,published_at FROM posts WHERE status='publish' ORDER BY published_at DESC LIMIT 6")
    .all().catch(() => ({ results: [] }))).results || [];
  const cvCount = (byTool['cv-maker'] || []).length;
  const profilePct = Math.round(([me.name, me.email, me.photo_url, googleLinked ? 'g' : ''].filter(Boolean).length / 4) * 100);

  return shell('dash', 'My Dashboard | Neio', `
    <h1 class="nd-h">Hello, ${esc(String(me.name).split(' ')[0])}</h1>
    <p class="nd-sub">Your saved work, tools and account — all in one place.</p>

    <div class="nd-stats">
      <div class="nd-stat"><b>${saved.length}</b><span><i class="dot"></i>Total saved items</span></div>
      <div class="nd-stat"><b>${toolsUsed}</b><span><i class="dot"></i>Tools used</span></div>
      <div class="nd-stat"><b style="font-size:23px;padding-top:6px">${isAdmin ? 'Admin' : isPro ? 'Pro' : 'Free'}</b><span><i class="dot"></i>Current plan</span></div>
      <div class="nd-stat"><b style="font-size:23px;padding-top:6px">${googleLinked ? 'Connected ✓' : 'Not connected'}</b><span><i class="dot"></i>Google account</span></div>
    </div>

    <div class="nd-quick">
      <a class="nd-qa green" href="/cv-maker/"><span class="ic">📄</span><b>${cvCount ? 'My CV (' + cvCount + ' saved)' : 'Make My CV'}</b><span>22 templates, PDF download</span></a>
      <a class="nd-qa" href="/visa-fee-calculator/"><span class="ic">🧮</span><b>Visa Fee</b><span>Check your visa fee</span></a>
      <a class="nd-qa" href="/visa-document-checklist-builder/"><span class="ic">✅</span><b>Documents</b><span>Build your checklist</span></a>
      <a class="nd-qa" href="/blog/"><span class="ic">📚</span><b>Visa Guides</b><span>Latest guides for Pakistanis</span></a>
    </div>

    <div class="nd-card">
      <h3>Profile ${profilePct}% complete</h3>
      <div class="nd-bar"><i style="width:${profilePct}%"></i></div>
      <p class="hint">${profilePct >= 100 ? 'Your profile is complete. ' : 'Add a photo and connect Google to complete your profile. '}
      Plan: <b>${isAdmin ? 'Admin' : isPro ? 'Pro' : 'Free'}</b>${isPro || isAdmin ? ' — all templates and advanced options are unlocked.' : ' — free account unlocks all CV templates and advanced options.'}
      <a href="/dashboard/profile">Profile settings →</a></p>
    </div>

    ${googleLinked ? '' : `<div class="nd-card"><div class="nd-g">
      <span><b>Connect Google</b> — log in with one click next time.</span>
      <a class="nd-open" href="/auth/google">Connect Google</a></div></div>`}

    <h2 class="nd-h" style="font-size:22px;margin:8px 0 16px">My Saved Work</h2>
    ${savedSections}

    <h2 class="nd-h" style="font-size:22px;margin:26px 0 16px">Tools — Get Started Quickly</h2>
    <div class="nd-tools">${toolsList.map(t => `
      <div class="nd-tool"><div class="ic">${t.icon}</div><b>${esc(t.name)}</b>
      <p>${esc(t.desc)}${(byTool[t.slug] || []).length ? `<br><b style="color:#059669">${byTool[t.slug].length} saved</b>` : ''}</p>
      <a class="nd-open" href="/${esc(t.slug)}/">Open Tool</a></div>`).join('')}
    </div>

    ${latestGuides.length ? `<h2 class="nd-h" style="font-size:22px;margin:30px 0 16px">Latest Guides</h2>
    <div class="nd-guides">${latestGuides.map(g => `<a class="nd-guide" href="/${esc(g.slug)}/">${g.featured_image ? `<img src="${esc(webpImage(g.featured_image))}" alt="" loading="lazy">` : ''}<span class="pad" style="display:block"><span>${esc(String(g.published_at || '').slice(0, 10))}</span><b>${esc(g.title)}</b></span></a>`).join('')}</div>
    <p style="margin-top:16px"><a href="/blog/">All guides →</a></p>` : ''}`);
}
