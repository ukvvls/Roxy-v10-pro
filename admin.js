/* ROXY V9 local admin console. This is a local convenience lock, not server-side security. */
(function () {
  'use strict';
  const CREDENTIAL_KEY = 'roxy_v9_admin_credential';
  const SESSION_KEY = 'roxy_v9_admin_session';
  const encoder = new TextEncoder();
  const byId = (id) => document.getElementById(id);

  function bytesToHex(bytes) { return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join(''); }
  function randomSalt() {
    const salt = new Uint8Array(16);
    crypto.getRandomValues(salt);
    return salt;
  }
  async function derive(password, saltHex) {
    const salt = new Uint8Array(saltHex.match(/.{2}/g).map(x => parseInt(x, 16)));
    const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    return bytesToHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 180000, hash: 'SHA-256' }, key, 256));
  }
  function makeButton(label, action, cls = '') {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.className = cls;
    b.addEventListener('click', action); return b;
  }
  function addAdminEntry() {
    const controls = document.querySelector('.topbar-controls');
    if (!controls || byId('roxyAdminOpen')) return;
    const b = makeButton('⚙️ الإدارة', openAdmin, 'btn-ghost btn-sm'); b.id = 'roxyAdminOpen';
    controls.appendChild(b);
  }
  function createOverlay() {
    if (byId('roxyAdminOverlay')) return;
    const overlay = document.createElement('div'); overlay.className = 'roxy-admin-overlay'; overlay.id = 'roxyAdminOverlay';
    overlay.innerHTML = `<section class="roxy-admin-panel" role="dialog" aria-modal="true" aria-labelledby="roxyAdminTitle">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><div><h2 id="roxyAdminTitle">لوحة إدارة ROXY V9</h2><div class="roxy-admin-note">إدارة محلية لإعدادات المنصة ومراجعة حالة المحتوى.</div></div><button id="roxyAdminClose" class="btn-ghost btn-sm" type="button">إغلاق ✕</button></div>
      <div id="roxyAdminAuth"></div><div id="roxyAdminContent" hidden></div>
    </section>`;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', e => { if (e.target === overlay) closeAdmin(); });
    byId('roxyAdminClose').addEventListener('click', closeAdmin);
  }
  function showAuth() {
    const host = byId('roxyAdminAuth'); const content = byId('roxyAdminContent');
    content.hidden = true; host.hidden = false;
    const hasCredential = !!localStorage.getItem(CREDENTIAL_KEY);
    host.innerHTML = `<div class="roxy-admin-section"><h3>${hasCredential ? 'تسجيل دخول المسؤول' : 'إنشاء كلمة مرور الإدارة'}</h3>
      <p>${hasCredential ? 'أدخل كلمة مرور الإدارة للمتابعة.' : 'أنشئ كلمة مرور من 8 أحرف على الأقل. ستُحفظ بصيغة مشتقة محلياً على هذا الجهاز.'}</p>
      <form id="roxyAdminAuthForm"><label for="roxyAdminPassword">كلمة المرور</label><input id="roxyAdminPassword" type="password" minlength="8" autocomplete="${hasCredential ? 'current-password' : 'new-password'}" required placeholder="اكتب كلمة المرور هنا">
      <div id="roxyAdminAuthError" class="roxy-admin-error" role="alert"></div><div class="roxy-admin-actions"><button type="submit">${hasCredential ? 'دخول لوحة الإدارة' : 'حفظ كلمة المرور وفتح الإدارة'}</button></div></form>
      <p class="roxy-admin-note">تنبيه أمني: لأن ROXY يعمل كملفات ثابتة على GitHub Pages، يمكن لمن لديه وصول لملفات الموقع أو أدوات المطور تجاوز هذا القفل. لا تستخدمه لحماية أسرار أو بيانات حساسة.</p></div>`;
    byId('roxyAdminAuthForm').addEventListener('submit', authenticate);
    setTimeout(() => byId('roxyAdminPassword')?.focus(), 30);
  }
  async function authenticate(event) {
    event.preventDefault();
    const password = byId('roxyAdminPassword').value;
    const error = byId('roxyAdminAuthError');
    if (password.length < 8) { error.textContent = 'استخدم 8 أحرف على الأقل.'; return; }
    if (!crypto?.subtle) { error.textContent = 'التشفير الآمن غير متاح في هذا المتصفح. افتح الموقع عبر HTTPS.'; return; }
    try {
      const existing = localStorage.getItem(CREDENTIAL_KEY);
      if (!existing) {
        const salt = bytesToHex(randomSalt());
        const hash = await derive(password, salt);
        localStorage.setItem(CREDENTIAL_KEY, JSON.stringify({ salt, hash, version: 1 }));
      } else {
        const credential = JSON.parse(existing);
        const candidate = await derive(password, credential.salt);
        if (candidate !== credential.hash) { error.textContent = 'كلمة المرور غير صحيحة.'; return; }
      }
      sessionStorage.setItem(SESSION_KEY, '1');
      renderDashboard();
    } catch (_) { error.textContent = 'تعذر إكمال العملية. حاول مرة أخرى.'; }
  }
  function renderDashboard() {
    const E = window.ROXY_ENGINE;
    const state = E.getState();
    const science = window.SUBJECTS_SCIENCE || [];
    const arts = window.SUBJECTS_ARTS || [];
    const math = window.SUBJECTS_MATH || [];
    const countLessons = list => list.reduce((n, sub) => n + (sub.units || []).reduce((m, unit) => m + (unit.lessons || []).length, 0), 0);
    const library = window.ROXY_STUDY_LIBRARY || [];
    const maps = window.MIND_MAPS || [];
    const auth = byId('roxyAdminAuth'); const content = byId('roxyAdminContent');
    auth.hidden = true; content.hidden = false;
    content.innerHTML = `<div class="roxy-admin-grid">
      <div class="roxy-admin-stat"><strong>${countLessons(science)}</strong><span>درس علمي علوم</span></div>
      <div class="roxy-admin-stat"><strong>${countLessons(math)}</strong><span>درس علمي رياضة</span></div>
      <div class="roxy-admin-stat"><strong>${countLessons(arts)}</strong><span>درس أدبي</span></div>
      <div class="roxy-admin-stat"><strong>${library.length}</strong><span>ملف/ملخص في المكتبة</span></div>
      <div class="roxy-admin-stat"><strong>${maps.length}</strong><span>خريطة ذهنية</span></div>
      <div class="roxy-admin-stat"><strong>${Object.keys(state.completedLessons || {}).length}</strong><span>درس تم تسجيل إنجازه</span></div>
      <div class="roxy-admin-stat"><strong>${(state.errors || []).length}</strong><span>عنصر في سجل الأخطاء</span></div>
      </div>
      <div class="roxy-admin-section"><h3>إعدادات خطة الدراسة</h3><label for="roxyDailyGoal">الهدف اليومي (من 1 إلى 12 درس/مهمة)</label><input id="roxyDailyGoal" type="number" min="1" max="12" value="${state.dailyGoal || 3}"><div class="roxy-admin-actions"><button id="roxySaveGoal">حفظ الهدف</button><button id="roxyAdminBackup" class="secondary">تصدير نسخة احتياطية</button></div><div id="roxyAdminFeedback" class="roxy-admin-note" aria-live="polite"></div></div>
      <div class="roxy-admin-section"><h3>المصادر الرسمية للتحقق من المنهج</h3><p class="roxy-admin-note">المحتوى الحالي داخل التطبيق تجميعي/مساعد للمذاكرة، ولا يُصنّف تلقائياً كمنهج رسمي كامل. راجع الكتب والخطط المنشورة من الوزارة قبل اعتماد أي درس أو ترتيب.</p><div class="roxy-source-links"><a href="https://studentbooks.moe.gov.eg/Books" target="_blank" rel="noopener">مكتبة الكتب المدرسية الرسمية ↗</a><a href="https://ellibrary.moe.gov.eg/EgyptianBaccalaureate/" target="_blank" rel="noopener">مكتبة البكالوريا المصرية ↗</a><a href="https://moe.gov.eg/" target="_blank" rel="noopener">وزارة التربية والتعليم ↗</a></div></div>
      <div class="roxy-admin-section"><h3>حالة النظام</h3><p>التخزين: محلي على هذا الجهاز. العمل دون اتصال: بعد تحميل ملفات الموقع وتثبيت Service Worker.</p><p>نسخة النظام: ROXY V10.1 • آخر تحديث للواجهة: ${new Date().toLocaleString('ar-EG')}</p><div class="roxy-admin-actions"><button id="roxyAdminLock" class="secondary">قفل لوحة الإدارة</button><button id="roxyAdminChangePass" class="secondary">تغيير كلمة المرور</button></div></div>`;
    byId('roxySaveGoal').addEventListener('click', () => {
      const value = E.setDailyGoal(byId('roxyDailyGoal').value);
      byId('roxyDailyGoal').value = value;
      byId('roxyAdminFeedback').textContent = `تم حفظ الهدف اليومي: ${value}.`;
      if (window.ROXY_UI) window.ROXY_UI.render();
    });
    byId('roxyAdminBackup').addEventListener('click', () => E.exportBackup());
    byId('roxyAdminLock').addEventListener('click', () => { sessionStorage.removeItem(SESSION_KEY); showAuth(); });
    byId('roxyAdminChangePass').addEventListener('click', changePassword);
  }
  async function changePassword() {
    const first = prompt('اكتب كلمة المرور الجديدة (8 أحرف على الأقل):');
    if (first === null) return;
    if (first.length < 8) { alert('كلمة المرور يجب أن تكون 8 أحرف على الأقل.'); return; }
    const second = prompt('أعد كتابة كلمة المرور للتأكيد:');
    if (second !== first) { alert('كلمتا المرور غير متطابقتين.'); return; }
    const salt = bytesToHex(randomSalt());
    const hash = await derive(first, salt);
    localStorage.setItem(CREDENTIAL_KEY, JSON.stringify({ salt, hash, version: 1 }));
    alert('تم تحديث كلمة مرور الإدارة على هذا الجهاز.');
  }
  function openAdmin() {
    createOverlay();
    byId('roxyAdminOverlay').classList.add('is-open');
    if (sessionStorage.getItem(SESSION_KEY) === '1') renderDashboard(); else showAuth();
  }
  function closeAdmin() { byId('roxyAdminOverlay')?.classList.remove('is-open'); }
  document.addEventListener('DOMContentLoaded', addAdminEntry);
  window.ROXY_ADMIN = { open: openAdmin, close: closeAdmin };
})();
