/* ROXY V8 Pro — Liquid Glass UI & Controller (Science + Arts + Egyptian Baccalaureate 2026/2027) */
(function () {
  const E = window.ROXY_ENGINE;

  // Pomodoro Timer State
  let timerSec = 25 * 60;
  let timerRunning = false;
  let timerInterval = null;

  function formatTime(s) {
    const m = Math.floor(s / 60).toString().padStart(2, '0');
    const sec = (s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  }

  function toggleTimer() {
    if (timerRunning) {
      clearInterval(timerInterval);
      timerRunning = false;
    } else {
      timerRunning = true;
      timerInterval = setInterval(() => {
        if (timerSec > 0) {
          timerSec--;
          const el = document.getElementById('pomoDisplay');
          if (el) el.textContent = formatTime(timerSec);
        } else {
          clearInterval(timerInterval);
          timerRunning = false;
          alert('أحسنت! انتهت جلسة التركيز (25 دقيقة). خذ استراحة 5 دقائق.');
        }
      }, 1000);
    }
    renderTimerBtn();
  }

  function resetTimer() {
    clearInterval(timerInterval);
    timerRunning = false;
    timerSec = 25 * 60;
    const el = document.getElementById('pomoDisplay');
    if (el) el.textContent = formatTime(timerSec);
    renderTimerBtn();
  }

  function renderTimerBtn() {
    const btn = document.getElementById('pomoToggleBtn');
    if (btn) btn.textContent = timerRunning ? 'إيقاف مؤقت' : 'ابدأ التركيز';
  }

  function lessonWatchUrl(lesson, subjectName) {
    if (lesson && lesson.url) return lesson.url;
    const q = (lesson && lesson.ytQuery) || `شرح ${lesson.title} ${subjectName || ''} تالتة ثانوي 2027`;
    return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
  }

  function renderTopStats() {
    const st = E.getState();
    const all = E.allLessonsForCurrentTrack();
    const doneCount = all.filter(l => st.completedLessons[l.id]).length;
    const pct = all.length ? Math.round((doneCount / all.length) * 100) : 0;

    const trackBadge = document.getElementById('activeTrackLabel');
    if (trackBadge) {
      trackBadge.textContent = ({ science: 'الشعبة: علمي علوم (دفعة 2027)', math: 'الشعبة: علمي رياضة (دفعة 2027)', arts: 'الشعبة: أدبي (دفعة 2027)' })[st.track] || 'الشعبة: علمي علوم (دفعة 2027)';
    }

    const overallEl = document.getElementById('overallPct');
    if (overallEl) overallEl.textContent = `${pct}% (${doneCount}/${all.length})`;

    const streakEl = document.getElementById('streakCount');
    if (streakEl) {
      const activeStreak = st.streak && (st.streak.lastDate === E.todayStr() || st.streak.lastDate === E.todayStr(-1));
      streakEl.textContent = `${activeStreak ? st.streak.count : 0} يوم`;
    }

    const dueEl = document.getElementById('dueBadge');
    const dueCount = E.getDueReviews().length;
    if (dueEl) {
      dueEl.textContent = dueCount > 0 ? `${dueCount} مستحق` : 'ممتاز';
    }

    // Keep visual state, keyboard/screen-reader state, and engine state in sync.
    document.querySelectorAll('[data-track-btn]').forEach(btn => {
      const selected = btn.getAttribute('data-track-btn') === st.track;
      btn.classList.toggle('active', selected);
      btn.setAttribute('aria-pressed', String(selected));
    });

    document.querySelectorAll('[data-tab-btn]').forEach(btn => {
      const selected = btn.getAttribute('data-tab-btn') === st.activeTab;
      btn.classList.toggle('active', selected);
      if (selected) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    const moreWrap = document.querySelector('.roxy-more-wrap');
    const moreTrigger = moreWrap && moreWrap.querySelector('.roxy-more-trigger');
    const moreMenu = moreWrap && moreWrap.querySelector('.roxy-more-menu');
    const inMore = st.activeTab === 'foundations' || st.activeTab === 'baccalaureate';
    if (moreTrigger) {
      moreTrigger.classList.toggle('active', inMore);
      moreTrigger.setAttribute('aria-expanded', String(!!(moreMenu && moreMenu.classList.contains('is-open'))));
    }
  }

  function renderTodayTab(container) {
    const st = E.getState();
    const due = E.getDueReviews();
    const nextLessons = E.getNextRecommendedLessons(4);
    const goalPct = Math.min(100, Math.round(((st.todayDoneCount || 0) / (st.dailyGoal || 3)) * 100));

    let html = `
      <div class="grid-2">
        <div class="glass-card hero-card">
          <div class="card-header-row">
            <div>
              <span class="pill-tag">${({ science: '🔬 مسار علمي علوم', math: '📐 مسار علمي رياضة', arts: '📚 المسار الأدبي' })[st.track] || '🔬 مسار علمي علوم'}</span>
              <h2 class="card-title">خطة اليوم الذكية — دفعة 2027</h2>
              <p class="muted-text">التكرار المتباعد يضمن عدم نسيان أي درس، مع خطة متوازنة لكل مواد شعبتك.</p>
            </div>
            <div class="pomo-box">
              <div class="pomo-label">مؤقت البومودورو</div>
              <div id="pomoDisplay" class="pomo-time">${formatTime(timerSec)}</div>
              <div class="pomo-actions">
                <button id="pomoToggleBtn" class="btn-primary btn-sm" onclick="window.ROXY_UI.toggleTimer()">${timerRunning ? 'إيقاف مؤقت' : 'ابدأ التركيز'}</button>
                <button class="btn-ghost btn-sm" onclick="window.ROXY_UI.resetTimer()">إعادة</button>
              </div>
            </div>
          </div>
          <div class="progress-wrap">
            <div class="progress-meta">
              <span>إنجاز اليوم (${st.todayDoneCount || 0} من ${st.dailyGoal} مهام)</span>
              <span>${goalPct}%</span>
            </div>
            <div class="progress-bar"><div class="progress-fill" style="width:${goalPct}%"></div></div>
          </div>
        </div>

        <div class="glass-card">
          <h3 class="section-title">🔁 المراجعة الذكية المستحقة اليوم (${due.length})</h3>
          <p class="muted-text">دروس حان موعد مراجعتها حسب منحنى النسيان (1، 3، 7، 21، 45 يوماً):</p>
          ${due.length === 0 ? `
            <div class="empty-state">لا توجد مراجعات متأخرة اليوم. استمر في إنجاز الدروس الجديدة!</div>
          ` : `
            <div class="lesson-list">
              ${due.map(l => `
                <div class="lesson-row">
                  <div>
                    <span class="sub-dot" style="background:${l.subjectColor}"></span>
                    <strong>${l.title}</strong>
                    <div class="lesson-meta">${l.subjectName} • ${l.unitTitle}</div>
                  </div>
                  <button class="btn-primary btn-sm" onclick="window.ROXY_UI.reviewLesson('${l.id}')">تمت المراجعة ✓</button>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>

      <div class="glass-card" style="margin-top:16px;">
        <h3 class="section-title">🎯 الدروس المقترحة للمذاكرة الآن (موزعة على مواد ${({ science: 'علمي علوم', math: 'علمي رياضة', arts: 'الأدبي' })[st.track] || 'علمي علوم'})</h3>
        <div class="grid-2">
          ${nextLessons.map(l => `
            <div class="lesson-card-item">
              <div class="lesson-card-top">
                <span class="subject-pill" style="background:${l.subjectColor}18; color:${l.subjectColor}; border:1px solid ${l.subjectColor}44;">${l.subjectName}</span>
                <span class="unit-label">${l.unitTitle}</span>
              </div>
              <h4 class="lesson-name">${l.title}</h4>
              <p class="lesson-summary">${l.summary || l.prereq || 'راجع أهداف الدرس من الكتاب المدرسي الرسمي.'}</p>
              <div class="lesson-card-footer">
                <a class="btn-watch btn-sm" href="${lessonWatchUrl(l, l.subjectName)}" target="_blank" rel="noopener">▶ شاهد الحصة</a>
                <button class="btn-primary btn-sm" onclick="window.ROXY_UI.toggleLesson('${l.id}')">إتمام الدرس ✓</button>
                <button class="btn-ghost btn-sm" onclick="window.ROXY_UI.goToSubject('${l.subjectId}')">المادة ←</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    container.innerHTML = html;
  }

  function renderCurriculumTab(container) {
    const st = E.getState();
    const subs = window.SUBJECTS;
    const currentSub = subs.find(s => s.id === st.selectedSub) || subs[0];

    const subDone = currentSub.units.reduce((acc, u) => acc + u.lessons.filter(l => st.completedLessons[l.id]).length, 0);
    const subTotal = currentSub.units.reduce((acc, u) => acc + u.lessons.length, 0);
    const subPct = subTotal ? Math.round((subDone / subTotal) * 100) : 0;

    let html = `
      <div class="sub-pills-bar">
        ${subs.map(s => {
          const d = s.units.reduce((a, u) => a + u.lessons.filter(l => st.completedLessons[l.id]).length, 0);
          const t = s.units.reduce((a, u) => a + u.lessons.length, 0);
          return `
            <button class="sub-pill ${s.id === currentSub.id ? 'active' : ''}"
                    style="--sub-color:${s.color}"
                    onclick="window.ROXY_UI.selectSub('${s.id}')">
              <span>${s.name}</span>
              <small>${d}/${t}</small>
            </button>
          `;
        }).join('')}
      </div>

      <div class="glass-card" style="margin-top:14px;">
        <div class="card-header-row">
          <div>
            <h2 class="card-title" style="color:${currentSub.color}">${currentSub.name}</h2>
            <p class="muted-text">نسبة الإنجاز في المادة: <strong>${subPct}%</strong> (${subDone} من ${subTotal} درس)</p>
            <p class="roxy-curriculum-disclaimer">تنبيه: ترتيب الدروس والملخصات هنا مساعد للمذاكرة، ويجب مطابقته مع كتاب الوزارة الأحدث قبل اعتباره تغطية رسمية كاملة.</p>
          </div>
        </div>

        <div class="teachers-section">
          <div class="sub-heading">📺 روابط شرح مقترحة للمادة:</div>
          <div class="teachers-grid">
            ${(currentSub.platforms || []).map(p => `
              <a class="teacher-card" href="${p.url}" target="_blank" rel="noopener">
                <div class="teacher-top">
                  <strong>${p.teacher}</strong>
                  <span class="tag-badge">${p.tag}</span>
                </div>
                <p>${p.desc}</p>
                <span class="open-link">فتح قائمة التشغيل ↗</span>
              </a>
            `).join('')}
          </div>
        </div>

        <div class="units-list">
          ${currentSub.units.map(u => `
            <div class="unit-block">
              <h3 class="unit-title">${u.title}</h3>
              <div class="lesson-list">
                ${u.lessons.map(l => {
                  const rec = st.completedLessons[l.id];
                  const isDone = !!rec;
                  return `
                    <div class="lesson-row ${isDone ? 'done' : ''}">
                      <div class="lesson-info">
                        <label class="check-wrap">
                          <input type="checkbox" ${isDone ? 'checked' : ''} onchange="window.ROXY_UI.toggleLesson('${l.id}')">
                          <span class="lesson-title-text">${l.title}</span>
                        </label>
                        <p class="lesson-desc">${l.summary || l.prereq || 'راجع أهداف الدرس من الكتاب المدرسي الرسمي.'}</p>
                        ${isDone ? `<span class="sr-badge">المراجعة القادمة: ${rec.nextReview} (مرحلة ${rec.srStage + 1}/5)</span>` : ''}
                      </div>
                      <div class="lesson-actions-bar">
                        <a class="btn-watch btn-sm" href="${lessonWatchUrl(l, currentSub.name)}" target="_blank" rel="noopener">▶ مشاهدة الحصة</a>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `).join('')}
        </div>
        <div class="roxy-official-sources">
          <strong>المرجع الرسمي للتحقق من الدروس</strong>
          <p>راجع أحدث نسخة منشورة من كتاب المادة قبل اعتماد ترتيب الدروس أو اكتمال المنهج.</p>
          <a href="https://studentbooks.moe.gov.eg/Books" target="_blank" rel="noopener">مكتبة الكتب المدرسية بوزارة التربية والتعليم ↗</a>
          <a href="https://ellibrary.moe.gov.eg/EgyptianBaccalaureate/" target="_blank" rel="noopener">المكتبة الرسمية للبكالوريا المصرية ↗</a>
        </div>
      </div>
    `;
    container.innerHTML = html;
    if (currentSub && currentSub.curriculumStatus) { const note = document.createElement('div'); note.className = 'roxy-official-sources'; note.innerHTML = `<strong>حالة المحتوى</strong><p>${currentSub.curriculumStatus}</p>`; container.querySelector('.glass-card')?.prepend(note); }
  }

  function renderBaccalaureateTab(container) {
    const st = E.getState();
    const paths = window.BACCALAUREATE_PATHS || {};
    const activePath = paths[st.bacPath] || paths.medicine;

    let html = `
      <div class="glass-card">
        <div class="card-header-row">
          <div>
            <span class="pill-tag">🎓 نظام البكالوريا المصرية الجديد (2026 / 2027)</span>
            <h2 class="card-title">دليل مسارات البكالوريا والخرائط التخصصية</h2>
            <p class="muted-text">الهيكل الرسمي المعروض هنا خاص بالصف الثاني الثانوي بنظام البكالوريا 2026/2027. الخرائط الإثرائية لا تُعد بديلاً عن كتب الوزارة.</p>
          </div>
          <div class="segmented-control roxy-bac-path-switcher">
            <button class="seg-btn ${st.bacPath === 'medicine' ? 'active' : ''}" onclick="window.ROXY_UI.setBacPath('medicine')">🩺 مسار الطب وعلوم الحياة</button>
            <button class="seg-btn ${st.bacPath === 'engineering' ? 'active' : ''}" onclick="window.ROXY_UI.setBacPath('engineering')">⚙️ الهندسة والحاسب</button>
            <button class="seg-btn ${st.bacPath === 'business' ? 'active' : ''}" onclick="window.ROXY_UI.setBacPath('business')">💼 الأعمال</button>
            <button class="seg-btn ${st.bacPath === 'arts' ? 'active' : ''}" onclick="window.ROXY_UI.setBacPath('arts')">🎨 الآداب والفنون</button>
          </div>
        </div>

        <div class="bac-banner">
          <div class="bac-badge">${activePath.badge}</div>
          <h3>${activePath.title}</h3>
          <p>${activePath.summary}</p>
        </div>

        ${activePath.officialStructure ? `
        <section class="glass-card roxy-official-structure" aria-label="الهيكل الرسمي للمواد">
          <h3 class="section-title">الهيكل الدراسي المنشور</h3>
          <p><strong>مواد مشتركة:</strong> ${activePath.officialStructure.shared.join(' • ')}</p>
          <p><strong>اختيار مادة تخصصية واحدة من:</strong> ${activePath.officialStructure.choice.join(' أو ')}</p>
          <p><strong>مواد وأنشطة غير مضافة للمجموع:</strong> ${activePath.officialStructure.nonCounted.join(' • ')}</p>
          <a href="https://ellibrary.moe.gov.eg/EgyptianBaccalaureate/" target="_blank" rel="noopener">مكتبة البكالوريا الرسمية بوزارة التربية والتعليم ↗</a>
        </section>` : ''}

        <div class="pillars-grid">
          ${activePath.pillars.map(p => `
            <div class="pillar-card">
              <h4>${p.title}</h4>
              <p>${p.desc}</p>
            </div>
          `).join('')}
        </div>

        <h3 class="section-title" style="margin-top:18px;">🗺️ المحتوى الإثرائي المتاح</h3>
        <p class="muted-text">المحتوى التفصيلي أدناه للمساعدة والفهم فقط، ولا نعتبره تغطية رسمية كاملة حتى تتم مطابقته درساً بدرس مع كتاب الوزارة.</p>
        <div class="bac-subjects-list">
          ${(activePath.subjects || []).map(sub => `
            <div class="bac-sub-card" style="border-right:4px solid ${sub.accent}">
              <h4 style="color:${sub.accent}; margin-bottom:10px;">${sub.name}</h4>
              <div class="teachers-grid" style="margin-bottom:12px;">
                ${(sub.platforms || []).map(p => `
                  <a class="teacher-card" href="${p.url}" target="_blank" rel="noopener">
                    <div class="teacher-top">
                      <strong>${p.teacher}</strong>
                      <span class="tag-badge">${p.tag}</span>
                    </div>
                    <p>${p.desc}</p>
                    <span class="open-link">فتح الشرح ↗</span>
                  </a>
                `).join('')}
              </div>
              <div class="grid-2">
                ${sub.branches.map(b => `
                  <div class="mindmap-branch">
                    <div class="branch-title">${b.title}</div>
                    <ul>
                      ${b.leaves.map(leaf => `<li>${leaf}</li>`).join('')}
                    </ul>
                  </div>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
        ${!(activePath.subjects || []).length ? '<div class="empty-state">لم نضف دروساً تفصيلية لهذا المسار قبل مراجعة كتابه الرسمي؛ الهيكل الدراسي أعلاه هو المتاح للتحقق حالياً.</div>' : ''}
      </div>
    `;
    container.innerHTML = html;
  }

  function renderFoundationsTab(container) {
    const st = E.getState();
    const subs = window.SUBJECTS;
    const currentSub = subs.find(s => s.id === st.foundSub) || subs[0];
    const items = (window.FOUNDATIONS && window.FOUNDATIONS[currentSub.id]) || [];

    let html = `
      <div class="sub-pills-bar">
        ${subs.map(s => `
          <button class="sub-pill ${s.id === currentSub.id ? 'active' : ''}"
                  style="--sub-color:${s.color}"
                  onclick="window.ROXY_UI.selectFoundSub('${s.id}')">
            <span>${s.name}</span>
          </button>
        `).join('')}
      </div>

      <div class="glass-card" style="margin-top:14px;">
        <h2 class="card-title">🧱 بطاقات التأسيس والقوانين والمفاهيم — ${currentSub.name}</h2>
        <p class="muted-text">راجع القواعد التأسيسية والقوانين الجوهرية وضع علامة إتقان على كل بطاقة.</p>
        <div class="grid-2" style="margin-top:14px;">
          ${items.map((item, idx) => {
            const key = `${currentSub.id}-${idx}`;
            const done = !!st.foundationsDone[key];
            return `
              <div class="foundation-card ${done ? 'done' : ''}" onclick="window.ROXY_UI.toggleFoundation('${key}')">
                <div class="found-top">
                  <strong class="found-symbol">${item.symbol}</strong>
                  <span class="found-status">${done ? 'متقن ✓' : 'اضغط للإتقان'}</span>
                </div>
                <p class="found-meaning">${item.meaning}</p>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
    container.innerHTML = html;
  }

  function renderMindMapsTab(container) {
    const st = E.getState();
    const maps = (window.MIND_MAPS || []).filter(m => m.track === 'shared' || m.track === st.track);

    let html = `
      <div class="glass-card">
        <h2 class="card-title">🧠 الخرائط الذهنية البصرية الشاملة (${({ science: 'علمي علوم + المشترك', math: 'علمي رياضة + المشترك', arts: 'أدبي + المشترك' })[st.track] || 'علمي علوم + المشترك'})</h2>
        <p class="muted-text">ملخصات شجرية مركزة تربط القوانين والأفكار الرئيسية لكل مادة قبل الحل والمراجعة النهائية.</p>

        <div class="mindmaps-stack">
          ${maps.map(m => `
            <div class="mindmap-card" style="border-top:4px solid ${m.accent}">
              <h3 style="color:${m.accent}">${m.subject}</h3>
              <div class="grid-2" style="margin-top:10px;">
                ${m.branches.map(b => `
                  <div class="mindmap-branch">
                    <div class="branch-title">${b.title}</div>
                    <ul>
                      ${b.leaves.map(leaf => `<li>${leaf}</li>`).join('')}
                    </ul>
                  </div>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    container.innerHTML = html;
  }

  function renderErrorsTab(container) {
    const st = E.getState();
    const subs = window.SUBJECTS;

    let html = `
      <div class="grid-2">
        <div class="glass-card">
          <h2 class="card-title">📝 سجل الأخطاء والتركات الامتحانية</h2>
          <p class="muted-text">سجّل أي فكرة سؤال أخطأت فيها في الامتحانات الشاملة أو الكتب الخارجية لمراجعتها ليلة الامتحان.</p>
          <form class="error-form" onsubmit="window.ROXY_UI.submitError(event)">
            <label>المادة</label>
            <select id="errSubInput">
              ${subs.map(s => `<option value="${s.name}">${s.name}</option>`).join('')}
            </select>
            <label>عنوان الفكرة / الباب</label>
            <input id="errTopicInput" type="text" placeholder="مثال: قاعدة لوشتاتييه / التقديم والتأخير / الحملة الفرنسية" required>
            <label>القاعدة الصحيحة أو سبب الخطأ</label>
            <textarea id="errNoteInput" rows="3" placeholder="اكتب التركة أو القانون الصحيح هنا..." required></textarea>
            <button type="submit" class="btn-primary">إضافة للسجل +</button>
          </form>
        </div>

        <div class="glass-card">
          <h3 class="section-title">قائمة التركات المسجلة (${st.errors.length})</h3>
          ${st.errors.length === 0 ? `
            <div class="empty-state">سجل أخطائك فارغ حالياً. أضف أول فكرة أو تركّة من النموذج المقابل.</div>
          ` : `
            <div class="lesson-list">
              ${st.errors.map(err => `
                <div class="error-item ${err.resolved ? 'resolved' : ''}">
                  <div class="error-item-top">
                    <span class="tag-badge">${err.subject}</span>
                    <small class="muted-text">${err.date}</small>
                  </div>
                  <strong>${err.topic}</strong>
                  <p>${err.note}</p>
                  <div class="error-actions">
                    <button class="btn-ghost btn-sm" onclick="window.ROXY_UI.toggleError('${err.id}')">
                      ${err.resolved ? 'إعادة للمراجعة ↺' : 'تم الإتقان ✓'}
                    </button>
                    <button class="btn-danger btn-sm" onclick="window.ROXY_UI.deleteError('${err.id}')">حذف</button>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `;
    container.innerHTML = html;
  }

  function render() {
    renderTopStats();
    const st = E.getState();
    const main = document.getElementById('mainContent');
    if (!main) return;
    switch (st.activeTab) {
      case 'curriculum': renderCurriculumTab(main); break;
      case 'baccalaureate': renderBaccalaureateTab(main); break;
      case 'foundations': renderFoundationsTab(main); break;
      case 'mindmaps': renderMindMapsTab(main); break;
      case 'errors': renderErrorsTab(main); break;
      case 'today':
      default: renderTodayTab(main); break;
    }
  }

  function runOfflineSearch() {
    const input = document.getElementById('offlineSearchInput');
    const out = document.getElementById('offlineSearchResults');
    if (!input || !out) return;
    const results = E.searchLocalLibrary(input.value);
    if (!input.value.trim()) {
      out.innerHTML = '<div class="muted-text">اكتب مصطلحاً علمياً أو نحوياً أو تاريخياً للبحث الفوري في مكتبة ROXY بدون إنترنت...</div>';
      return;
    }
    if (results.length === 0) {
      out.innerHTML = '<div class="empty-state">لم يتم العثور على مطابقة مباشرة. جرب كلمة مفتاحية أبسط (مثل: DNA، المعايرة، أوم، 1919، كان).</div>';
      return;
    }
    out.innerHTML = results.map(r => `
      <div class="search-hit">
        <div class="search-source">${r.source}</div>
        <div class="search-text">${r.text}</div>
      </div>
    `).join('');
  }

  window.ROXY_UI = {
    render,
    setTrack: (t) => { E.setTrack(t); render(); },
    setBacPath: (p) => { E.setBacPath(p); render(); },
    setTab: (tab) => { E.setTab(tab); render(); },
    selectSub: (id) => { E.setSelectedSub(id); render(); },
    selectFoundSub: (id) => { E.setFoundSub(id); render(); },
    goToSubject: (id) => { E.setSelectedSub(id); E.setTab('curriculum'); render(); },
    toggleLesson: (id) => { E.completeLesson(id); render(); },
    reviewLesson: (id) => { E.reviewLesson(id); render(); },
    toggleFoundation: (k) => { E.toggleFoundation(k); render(); },
    submitError: (ev) => {
      ev.preventDefault();
      const sub = document.getElementById('errSubInput').value;
      const topic = document.getElementById('errTopicInput').value.trim();
      const note = document.getElementById('errNoteInput').value.trim();
      if (topic && note) {
        E.addError(sub, topic, note);
        render();
      }
    },
    toggleError: (id) => { E.toggleErrorResolved(id); render(); },
    deleteError: (id) => { E.deleteError(id); render(); },
    toggleTheme: () => {
      const cur = E.getState().theme;
      E.setTheme(cur === 'dark' ? 'light' : 'dark');
      render();
    },
    toggleTimer,
    resetTimer,
    openSearch: () => {
      const m = document.getElementById('searchModal');
      if (m) m.classList.add('open');
      const inp = document.getElementById('offlineSearchInput');
      if (inp) { inp.focus(); runOfflineSearch(); }
    },
    closeSearch: () => {
      const m = document.getElementById('searchModal');
      if (m) m.classList.remove('open');
    },
    runOfflineSearch,
    exportBackup: () => E.exportBackup(),
    triggerImport: () => {
      const inp = document.getElementById('importFileInput');
      if (inp) inp.click();
    },
    handleImportFile: (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          E.importBackup(reader.result);
          render();
          alert('تم استيراد النسخة الاحتياطية بنجاح!');
        } catch (err) {
          alert('ملف النسخة الاحتياطية غير صالح.');
        }
      };
      reader.readAsText(file);
    }
  };

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    document.querySelectorAll('.roxy-more-menu.is-open').forEach(menu => {
      menu.classList.remove('is-open');
      const trigger = menu.previousElementSibling;
      if (trigger) { trigger.setAttribute('aria-expanded', 'false'); trigger.focus(); }
    });
    const search = document.getElementById('searchModal');
    if (search && search.classList.contains('open')) window.ROXY_UI.closeSearch();
  });

  document.addEventListener('DOMContentLoaded', render);
})();
