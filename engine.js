/* ROXY V8 Pro — Smart Study Engine (Spaced Repetition, Track Switcher, Baccalaureate & Offline AI Search) */
(function () {
  const STORAGE_KEY = 'roxy_v8_pro_state_2027';
  const SR_INTERVALS = [1, 3, 7, 21, 45]; // days

  function todayStr(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function markStudyDay() {
    const today = todayStr();
    if (state.streak.lastDate !== today) {
      state.streak.count = state.streak.lastDate === todayStr(-1)
        ? Math.max(1, state.streak.count || 0) + 1
        : 1;
      state.streak.lastDate = today;
    }
  }

  function defaultState() {
    return {
      track: 'science', // science | math | arts
      bacPath: 'medicine', // medicine | engineering | business | arts
      theme: 'dark',
      activeTab: 'today',
      selectedSub: 'ar',
      foundSub: 'ar',
      completedLessons: {}, // { lessonId: { completedAt, srStage, nextReview, reviewsCount } }
      foundationsDone: {},  // { 'ar-0': true }
      errors: [],           // [{ id, subject, topic, note, date, resolved }]
      streak: { count: 0, lastDate: '' },
      dailyGoal: 3,
      todayDoneCount: 0,
      todayDate: todayStr()
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const st = Object.assign(defaultState(), parsed);
      if (st.todayDate !== todayStr()) {
        st.todayDate = todayStr();
        st.todayDoneCount = 0;
      }
      if (!st.streak || typeof st.streak !== 'object') st.streak = { count: 0, lastDate: '' };
      if (!['science', 'math', 'arts'].includes(st.track)) st.track = 'science';
      if (!Number.isFinite(st.dailyGoal)) st.dailyGoal = 3;
      st.dailyGoal = Math.min(12, Math.max(1, Math.round(st.dailyGoal)));
      return st;
    } catch (e) {
      return defaultState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function syncTrackGlobals() {
    window.SUBJECTS = window.getActiveSubjects(state.track);
    document.documentElement.setAttribute('data-track', state.track);
    document.documentElement.setAttribute('data-theme', state.theme || 'light');
    const validIds = window.SUBJECTS.map(s => s.id);
    if (!validIds.includes(state.selectedSub)) state.selectedSub = validIds[0];
    if (!validIds.includes(state.foundSub)) state.foundSub = validIds[0];
  }

  syncTrackGlobals();

  function allLessonsForCurrentTrack() {
    const subs = window.getActiveSubjects(state.track);
    const list = [];
    subs.forEach(sub => {
      sub.units.forEach(unit => {
        unit.lessons.forEach(lesson => {
          list.push({
            ...lesson,
            subjectId: sub.id,
            subjectName: sub.name,
            subjectColor: sub.color,
            unitId: unit.id,
            unitTitle: unit.title
          });
        });
      });
    });
    return list;
  }

  function completeLesson(lessonId) {
    const existing = state.completedLessons[lessonId];
    if (!existing) {
      state.completedLessons[lessonId] = {
        completedAt: todayStr(),
        srStage: 0,
        nextReview: todayStr(SR_INTERVALS[0]),
        reviewsCount: 0
      };
      state.todayDoneCount = (state.todayDoneCount || 0) + 1;
      markStudyDay();
    } else {
      delete state.completedLessons[lessonId];
    }
    saveState();
  }

  function reviewLesson(lessonId) {
    const rec = state.completedLessons[lessonId];
    if (!rec) return;
    const nextStage = Math.min((rec.srStage || 0) + 1, SR_INTERVALS.length - 1);
    rec.srStage = nextStage;
    rec.reviewsCount = (rec.reviewsCount || 0) + 1;
    rec.nextReview = todayStr(SR_INTERVALS[nextStage]);
    state.todayDoneCount = (state.todayDoneCount || 0) + 1;
    markStudyDay();
    saveState();
  }

  function getDueReviews() {
    const today = todayStr();
    return allLessonsForCurrentTrack().filter(l => {
      const rec = state.completedLessons[l.id];
      return rec && rec.nextReview <= today;
    });
  }

  function getNextRecommendedLessons(limit = 3) {
    const all = allLessonsForCurrentTrack();
    const uncompleted = all.filter(l => !state.completedLessons[l.id]);
    // Pick 1 from different subjects for balanced daily study
    const picked = [];
    const seenSubs = new Set();
    for (const l of uncompleted) {
      if (!seenSubs.has(l.subjectId)) {
        picked.push(l);
        seenSubs.add(l.subjectId);
        if (picked.length >= limit) break;
      }
    }
    if (picked.length < limit) {
      for (const l of uncompleted) {
        if (!picked.find(p => p.id === l.id)) {
          picked.push(l);
          if (picked.length >= limit) break;
        }
      }
    }
    return picked;
  }

  function toggleFoundation(key) {
    if (state.foundationsDone[key]) delete state.foundationsDone[key];
    else state.foundationsDone[key] = true;
    saveState();
  }

  function addError(subject, topic, note) {
    state.errors.unshift({
      id: 'err-' + Date.now(),
      subject,
      topic,
      note,
      date: todayStr(),
      resolved: false
    });
    saveState();
  }

  function toggleErrorResolved(id) {
    const item = state.errors.find(e => e.id === id);
    if (item) {
      item.resolved = !item.resolved;
      saveState();
    }
  }

  function deleteError(id) {
    state.errors = state.errors.filter(e => e.id !== id);
    saveState();
  }

  function searchLocalLibrary(query) {
    const q = (query || '').trim();
    if (!q) return [];
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const results = [];

    // 1. Search in ROXY_STUDY_LIBRARY
    (window.ROXY_STUDY_LIBRARY || []).forEach(doc => {
      const lines = (doc.text || '').split(/\n+/).map(s => s.trim()).filter(s => s.length > 8);
      lines.forEach(line => {
        const low = line.toLowerCase();
        let score = 0;
        terms.forEach(t => { if (low.includes(t)) score += 2; });
        if (score > 0) {
          results.push({ source: doc.title, text: line, score });
        }
      });
    });

    // 2. Search in Foundations & Curriculum
    Object.keys(window.FOUNDATIONS || {}).forEach(subId => {
      (window.FOUNDATIONS[subId] || []).forEach(f => {
        const combo = (f.symbol + ' ' + f.meaning).toLowerCase();
        let score = 0;
        terms.forEach(t => { if (combo.includes(t)) score += 3; });
        if (score > 0) {
          results.push({ source: 'بطاقات التأسيس والقوانين', text: `${f.symbol}: ${f.meaning}`, score });
        }
      });
    });

    results.sort((a, b) => b.score - a.score);
    return results.slice(0, 6);
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ROXY-V9-Backup-${todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importBackup(jsonText) {
    const parsed = JSON.parse(jsonText);
    state = Object.assign(defaultState(), parsed);
    syncTrackGlobals();
    saveState();
  }

  window.ROXY_ENGINE = {
    getState: () => state,
    setTrack: (track) => {
      state.track = ['science', 'math', 'arts'].includes(track) ? track : 'science';
      syncTrackGlobals();
      saveState();
    },
    setBacPath: (path) => {
      const validPaths = ['medicine', 'engineering', 'business', 'arts'];
      state.bacPath = validPaths.includes(path) ? path : 'medicine';
      saveState();
    },
    setTheme: (theme) => {
      state.theme = theme;
      syncTrackGlobals();
      saveState();
    },
    setTab: (tab) => {
      state.activeTab = tab;
      saveState();
    },
    setSelectedSub: (subId) => {
      state.selectedSub = subId;
      saveState();
    },
    setFoundSub: (subId) => {
      state.foundSub = subId;
      saveState();
    },
    setDailyGoal: (goal) => {
      const value = Number(goal);
      if (Number.isFinite(value)) state.dailyGoal = Math.min(12, Math.max(1, Math.round(value)));
      saveState();
      return state.dailyGoal;
    },
    allLessonsForCurrentTrack,
    completeLesson,
    reviewLesson,
    getDueReviews,
    getNextRecommendedLessons,
    toggleFoundation,
    addError,
    toggleErrorResolved,
    deleteError,
    searchLocalLibrary,
    exportBackup,
    importBackup,
    todayStr
  };
})();
