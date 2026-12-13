/* ROXY PWA install helper — Android install prompt + iOS Add to Home Screen guide. */
(() => {
  let installPrompt = null;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const controls = document.querySelector('.topbar-controls');
  if (!controls || isStandalone) return;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'roxy-install-btn';
  button.textContent = '＋ تثبيت ROXY';
  button.setAttribute('aria-label', 'تثبيت ROXY كتطبيق');
  controls.appendChild(button);

  const sheet = document.createElement('div');
  sheet.className = 'roxy-pwa-sheet';
  sheet.innerHTML = `<section class="roxy-pwa-panel" role="dialog" aria-modal="true" aria-labelledby="roxyInstallTitle"><h3 id="roxyInstallTitle">تثبيت ROXY على جهازك</h3><p class="roxy-pwa-message">حوّل ROXY إلى تطبيق ويب يمكن فتحه من الشاشة الرئيسية.</p><ol class="roxy-pwa-steps"></ol><div class="roxy-pwa-actions"><button type="button" data-close>إغلاق</button><button type="button" data-install hidden>تثبيت الآن</button></div></section>`;
  document.body.appendChild(sheet);
  const steps = sheet.querySelector('.roxy-pwa-steps');
  const message = sheet.querySelector('.roxy-pwa-message');
  const installAction = sheet.querySelector('[data-install]');
  const close = () => sheet.classList.remove('is-open');
  sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('[data-close]')) close(); });
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; installAction.hidden = false; });
  window.addEventListener('appinstalled', () => { button.remove(); close(); installPrompt = null; });
  installAction.addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice.catch(() => null);
    installPrompt = null;
    close();
  });
  button.addEventListener('click', () => {
    steps.innerHTML = '';
    if (installPrompt) {
      message.textContent = 'ثبّت ROXY كتطبيق مستقل على جهازك.';
      installAction.hidden = false;
    } else if (isIOS) {
      message.textContent = 'على iPhone أو iPad افتح ROXY في Safari ثم أضفه للشاشة الرئيسية:';
      ['اضغط زر المشاركة Share أسفل الشاشة.','اختر Add to Home Screen / إضافة إلى الشاشة الرئيسية.','اضغط Add / إضافة.'].forEach(t => { const li=document.createElement('li'); li.textContent=t; steps.appendChild(li); });
      installAction.hidden = true;
    } else {
      message.textContent = 'لو خيار التثبيت غير ظاهر، افتح قائمة المتصفح وابحث عن Install app أو Add to Home screen.';
      installAction.hidden = true;
    }
    sheet.classList.add('is-open');
  });
})();
