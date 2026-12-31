/**
 * AI 全景认知与黑话破译学习系统 — 核心交互逻辑
 * 依赖：data/concepts.js（window.AI_CATEGORIES / window.AI_CONCEPTS）
 *      js/storage.js（window.LearningStorage）
 */

(function () {
  const CATEGORIES = window.AI_CATEGORIES || [];
  const CONCEPTS = window.AI_CONCEPTS || [];
  const Storage = window.LearningStorage;

  // 建立快速索引 Map
  const conceptMap = new Map(CONCEPTS.map((c) => [c.id, c]));
  const categoryMap = new Map(CATEGORIES.map((cat) => [cat.id, cat]));

  const STATUS_META = {
    unlearned: { label: '待学习', pillClass: 'status-pill-unlearned', dotClass: 'dot-unlearned' },
    fuzzy: { label: '有点模糊', pillClass: 'status-pill-fuzzy', dotClass: 'dot-fuzzy' },
    mastered: { label: '已掌握', pillClass: 'status-pill-mastered', dotClass: 'dot-mastered' }
  };

  const LETTERS = ['A', 'B', 'C', 'D'];

  // 运行时 UI 状态
  let persisted = Storage.loadState();
  const uiState = {
    activeView: 'learn', // 'learn' | 'advisor' | 'quiz'
    searchQuery: '',
    activeCategory: 'all', // 'all' | category.id
    activeStatus: 'all', // 'all' | 'unlearned' | 'fuzzy' | 'mastered' | 'wrong'
    openConceptId: null,
    activeQuizIdx: 0,
    drawerHistory: [] // 关联跳转历史栈
  };

  let drawerCloseTimer = null;
  let toastTimer = null;

  // DOM 引用
  const els = {
    navLearnBtn: document.getElementById('navLearnBtn'),
    navAdvisorBtn: document.getElementById('navAdvisorBtn'),
    navQuizBtn: document.getElementById('navQuizBtn'),
    navWrongBadge: document.getElementById('navWrongBadge'),
    learnView: document.getElementById('learnView'),
    advisorView: document.getElementById('advisorView'),
    quizView: document.getElementById('quizView'),

    themeToggleBtn: document.getElementById('themeToggleBtn'),
    themeIcon: document.getElementById('themeIcon'),
    themeLabel: document.getElementById('themeLabel'),
    resetProgressBtn: document.getElementById('resetProgressBtn'),

    masteredFraction: document.getElementById('masteredFraction'),
    progressPercent: document.getElementById('progressPercent'),
    progressBarTrack: document.getElementById('progressBarTrack'),
    progressBarMastered: document.getElementById('progressBarMastered'),
    progressBarFuzzy: document.getElementById('progressBarFuzzy'),

    statMastered: document.getElementById('statMastered'),
    statFuzzy: document.getElementById('statFuzzy'),
    statUnlearned: document.getElementById('statUnlearned'),
    statWrong: document.getElementById('statWrong'),
    statCards: document.querySelectorAll('[data-quick-status]'),

    searchInput: document.getElementById('searchInput'),
    searchKbd: document.getElementById('searchKbd'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    resultSummary: document.getElementById('resultSummary'),
    categoryFilterList: document.getElementById('categoryFilterList'),
    statusFilterList: document.getElementById('statusFilterList'),

    conceptSections: document.getElementById('conceptSections'),
    emptyState: document.getElementById('emptyState'),
    emptyStateDesc: document.getElementById('emptyStateDesc'),
    clearAllFiltersBtn: document.getElementById('clearAllFiltersBtn'),

    drawerBackdrop: document.getElementById('drawerBackdrop'),
    conceptDrawer: document.getElementById('conceptDrawer'),
    drawerBackBtn: document.getElementById('drawerBackBtn'),
    drawerBackLabel: document.getElementById('drawerBackLabel'),
    drawerCategoryBadge: document.getElementById('drawerCategoryBadge'),
    drawerCloseBtn: document.getElementById('drawerCloseBtn'),
    drawerTermTitle: document.getElementById('drawerTermTitle'),
    drawerEnglish: document.getElementById('drawerEnglish'),
    drawerOneLiner: document.getElementById('drawerOneLiner'),
    drawerBody: document.getElementById('drawerBody'),

    modePlainBtn: document.getElementById('modePlainBtn'),
    modeDeepBtn: document.getElementById('modeDeepBtn'),
    primaryExplainIcon: document.getElementById('primaryExplainIcon'),
    primaryExplainTitle: document.getElementById('primaryExplainTitle'),
    primaryExplainBody: document.getElementById('primaryExplainBody'),
    drawerExampleCard: document.getElementById('drawerExampleCard'),
    drawerExample: document.getElementById('drawerExample'),
    drawerPractical: document.getElementById('drawerPractical'),
    drawerMyth: document.getElementById('drawerMyth'),
    drawerRelatedList: document.getElementById('drawerRelatedList'),

    quizBadgeLabel: document.getElementById('quizBadgeLabel'),
    drawerQuizTabs: document.getElementById('drawerQuizTabs'),
    quizStatusPill: document.getElementById('quizStatusPill'),
    quizQuestion: document.getElementById('quizQuestion'),
    quizOptions: document.getElementById('quizOptions'),
    quizFeedback: document.getElementById('quizFeedback'),
    quizFeedbackTitle: document.getElementById('quizFeedbackTitle'),
    quizExplanation: document.getElementById('quizExplanation'),
    quizRetryBtn: document.getElementById('quizRetryBtn'),
    quizQuickMasterBtn: document.getElementById('quizQuickMasterBtn'),

    statusActionBtns: document.querySelectorAll('[data-set-status]'),
    toast: document.getElementById('toast')
  };

  // =========================================================================
  // 工具函数
  // =========================================================================
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function highlightText(text, query) {
    const safe = escapeHtml(text);
    const trimmed = query.trim();
    if (!trimmed) return safe;
    const regex = new RegExp(`(${escapeRegExp(escapeHtml(trimmed))})`, 'gi');
    return safe.replace(regex, '<mark>$1</mark>');
  }

  function showToast(message) {
    clearTimeout(toastTimer);
    els.toast.textContent = message;
    els.toast.classList.remove('hidden');
    toastTimer = setTimeout(() => {
      els.toast.classList.add('hidden');
    }, 2200);
  }

  function getConceptStatus(conceptId) {
    return Storage.getStatus(persisted, conceptId);
  }

  function isConceptWrong(conceptId) {
    const concept = conceptMap.get(conceptId);
    const quizzes = Storage.getConceptQuizzes(concept);
    return quizzes.some((q) => {
      const rec = persisted.questionRecords[q.id];
      return Boolean(rec && rec.inWrongBook);
    });
  }

  function getTotalWrongQuestionCount() {
    let count = 0;
    CONCEPTS.forEach((concept) => {
      Storage.getConceptQuizzes(concept).forEach((q) => {
        const rec = persisted.questionRecords[q.id];
        if (rec && rec.inWrongBook) count += 1;
      });
    });
    return count;
  }

  // =========================================================================
  // 主题管理（护眼浅色 / 深色模式）
  // =========================================================================
  const SUN_SVG = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="4"></circle>
      <path d="M12 2v2"></path><path d="M12 20v2"></path>
      <path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path>
      <path d="M2 12h2"></path><path d="M20 12h2"></path>
      <path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path>
    </svg>`;

  const MOON_SVG = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path>
    </svg>`;

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      els.themeIcon.innerHTML = SUN_SVG;
      els.themeLabel.textContent = '浅色模式';
    } else {
      els.themeIcon.innerHTML = MOON_SVG;
      els.themeLabel.textContent = '深色模式';
    }
  }

  function initTheme() {
    let initial = persisted.theme;
    if (!initial) {
      const prefersDark =
        window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      initial = prefersDark ? 'dark' : 'light';
    }
    applyTheme(initial);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    persisted = Storage.setTheme(persisted, next);
    applyTheme(next);
    showToast(next === 'dark' ? '已切换至护眼深色模式' : '已切换至柔和浅色模式');
  }

  // =========================================================================
  // 数据计算与筛选
  // =========================================================================
  function computeStats() {
    const total = CONCEPTS.length;
    let mastered = 0;
    let fuzzy = 0;
    let unlearned = 0;
    let wrong = 0;

    CONCEPTS.forEach((c) => {
      const s = getConceptStatus(c.id);
      if (s === 'mastered') mastered += 1;
      else if (s === 'fuzzy') fuzzy += 1;
      else unlearned += 1;

      if (isConceptWrong(c.id)) wrong += 1;
    });

    const masteredPct = total > 0 ? Math.round((mastered / total) * 100) : 0;
    const masteredWidth = total > 0 ? (mastered / total) * 100 : 0;
    const fuzzyWidth = total > 0 ? (fuzzy / total) * 100 : 0;

    return { total, mastered, fuzzy, unlearned, wrong, masteredPct, masteredWidth, fuzzyWidth };
  }

  function matchesSearch(concept, rawQuery) {
    const q = rawQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      concept.term.toLowerCase().includes(q) ||
      concept.english.toLowerCase().includes(q) ||
      concept.oneLiner.toLowerCase().includes(q) ||
      concept.analogy.toLowerCase().includes(q) ||
      concept.category.toLowerCase().includes(q)
    );
  }

  function matchesStatus(concept, activeStatus) {
    if (activeStatus === 'all') return true;
    if (activeStatus === 'wrong') return isConceptWrong(concept.id);
    return getConceptStatus(concept.id) === activeStatus;
  }

  function getFilteredConcepts() {
    return CONCEPTS.filter((concept) => {
      if (uiState.activeCategory !== 'all' && concept.category !== uiState.activeCategory) {
        return false;
      }
      if (!matchesStatus(concept, uiState.activeStatus)) {
        return false;
      }
      if (!matchesSearch(concept, uiState.searchQuery)) {
        return false;
      }
      return true;
    });
  }

  // =========================================================================
  // 渲染：顶部仪表盘
  // =========================================================================
  function renderDashboard() {
    const stats = computeStats();

    els.masteredFraction.textContent = `${stats.mastered} / ${stats.total}`;
    els.progressPercent.textContent = `${stats.masteredPct}%`;
    els.progressBarTrack.setAttribute('aria-valuenow', String(stats.masteredPct));
    els.progressBarMastered.style.width = `${stats.masteredWidth}%`;
    els.progressBarFuzzy.style.width = `${stats.fuzzyWidth}%`;

    els.statMastered.textContent = String(stats.mastered);
    els.statFuzzy.textContent = String(stats.fuzzy);
    els.statUnlearned.textContent = String(stats.unlearned);
    els.statWrong.textContent = String(stats.wrong);

    els.statCards.forEach((card) => {
      const target = card.getAttribute('data-quick-status');
      card.classList.toggle('active-filter', uiState.activeStatus === target);
    });

    // 同步顶部「🎯 综合刷题」错题数量角标
    const totalWrongQuestions = getTotalWrongQuestionCount();
    els.navWrongBadge.textContent = String(totalWrongQuestions);
    els.navWrongBadge.classList.toggle('hidden', totalWrongQuestions === 0);
  }

  // =========================================================================
  // 渲染：筛选标签
  // =========================================================================
  function renderFilters() {
    const stats = computeStats();

    // 1. 模块筛选
    const catItems = [
      { id: 'all', label: '全部模块', count: CONCEPTS.length },
      ...CATEGORIES.map((cat) => ({
        id: cat.id,
        label: cat.name,
        count: CONCEPTS.filter((c) => c.category === cat.id).length
      }))
    ];

    els.categoryFilterList.innerHTML = catItems
      .map(
        (item) => `
        <button
          type="button"
          class="filter-chip ${uiState.activeCategory === item.id ? 'active' : ''}"
          data-filter-category="${escapeHtml(item.id)}"
          role="tab"
          aria-selected="${uiState.activeCategory === item.id}"
        >
          <span>${escapeHtml(item.label)}</span>
          <span class="chip-count">${item.count}</span>
        </button>`
      )
      .join('');

    // 2. 状态筛选
    const statusItems = [
      { id: 'all', label: '全部状态', dot: '', count: stats.total },
      { id: 'unlearned', label: '待学习', dot: 'dot-unlearned', count: stats.unlearned },
      { id: 'fuzzy', label: '有点模糊', dot: 'dot-fuzzy', count: stats.fuzzy },
      { id: 'mastered', label: '已掌握', dot: 'dot-mastered', count: stats.mastered },
      { id: 'wrong', label: '错题本', dot: 'dot-wrong', count: stats.wrong }
    ];

    els.statusFilterList.innerHTML = statusItems
      .map(
        (item) => `
        <button
          type="button"
          class="filter-chip ${uiState.activeStatus === item.id ? 'active' : ''}"
          data-filter-status="${escapeHtml(item.id)}"
          role="tab"
          aria-selected="${uiState.activeStatus === item.id}"
        >
          ${item.dot ? `<i class="dot ${item.dot}"></i>` : ''}
          <span>${escapeHtml(item.label)}</span>
          <span class="chip-count">${item.count}</span>
        </button>`
      )
      .join('');
  }

  // =========================================================================
  // 渲染：学习路径分区与词条卡片
  // =========================================================================
  function renderConceptCard(concept) {
    const status = getConceptStatus(concept.id);
    const meta = STATUS_META[status];
    const hasWrong = isConceptWrong(concept.id);
    const relatedCount = (concept.relatedIds || []).filter((id) => conceptMap.has(id)).length;
    const quizCount = Storage.getConceptQuizzes(concept).length;
    const isUpgraded = Boolean(concept.example && quizCount >= 3);
    const q = uiState.searchQuery;

    return `
      <button type="button" class="concept-card" data-open-concept="${escapeHtml(concept.id)}">
        <div class="card-top">
          <div class="card-badges">
            <span class="status-pill ${meta.pillClass}">
              <i class="dot ${meta.dotClass}"></i>
              ${meta.label}
            </span>
            ${isUpgraded ? '<span class="upgraded-badge">深度精讲</span>' : ''}
            ${hasWrong ? '<span class="wrong-badge">小测曾错</span>' : ''}
          </div>
        </div>

        <div class="card-title-block">
          <h4 class="card-term">${highlightText(concept.term, q)}</h4>
          <p class="card-english">${highlightText(concept.english, q)}</p>
        </div>

        <p class="card-oneliner">“${highlightText(concept.oneLiner, q)}”</p>
        <p class="card-analogy-preview">${highlightText(concept.analogy, q)}</p>

        <div class="card-footer">
          <span>关联 ${relatedCount} 个概念 · 含 ${quizCount} 题</span>
          <span class="card-cta">点击破译 →</span>
        </div>
      </button>
    `;
  }

  function renderConceptSections() {
    const filtered = getFilteredConcepts();
    els.resultSummary.textContent = `显示 ${filtered.length} / ${CONCEPTS.length} 个词条`;

    if (filtered.length === 0) {
      els.conceptSections.innerHTML = '';
      els.emptyState.classList.remove('hidden');
      els.emptyStateDesc.textContent =
        uiState.activeStatus === 'wrong' && !uiState.searchQuery.trim()
          ? '太棒了！当前错题本为空，还没有答错的题目。'
          : '换个大白话关键词，或重置当前的模块与状态筛选试试看。';
      return;
    }

    els.emptyState.classList.add('hidden');

    const sectionsHtml = CATEGORIES.map((cat) => {
      const items = filtered.filter((c) => c.category === cat.id);
      if (items.length === 0) return '';

      const catAll = CONCEPTS.filter((c) => c.category === cat.id);
      const catMastered = catAll.filter((c) => getConceptStatus(c.id) === 'mastered').length;

      return `
        <div class="module-section">
          <div class="module-header">
            <div>
              <div class="module-title-row">
                <span class="module-stage-badge accent-${escapeHtml(cat.accent)}">${escapeHtml(cat.badge)}</span>
                <h3 class="module-title">${escapeHtml(cat.name)}</h3>
              </div>
              <p class="module-subtitle">${escapeHtml(cat.subtitle)}</p>
            </div>
            <span class="module-progress-pill">本模块已掌握 ${catMastered} / ${catAll.length}</span>
          </div>
          <div class="cards-grid">
            ${items.map(renderConceptCard).join('')}
          </div>
        </div>
      `;
    }).join('');

    els.conceptSections.innerHTML = sectionsHtml;
  }

  function renderAll() {
    renderDashboard();
    renderFilters();
    renderConceptSections();
    if (uiState.openConceptId) {
      renderDrawerContent(uiState.openConceptId);
    }
    if (window.ScenarioSimulator) {
      window.ScenarioSimulator.render();
    }
    if (window.QuizBank) {
      window.QuizBank.render();
    }
  }

  // =========================================================================
  // 顶部视图切换（📚 词条学习 <-> 🧭 方案选型 <-> 🎯 综合刷题）
  // =========================================================================
  function switchView(viewName) {
    if (!['learn', 'advisor', 'quiz'].includes(viewName)) return;
    uiState.activeView = viewName;

    const isLearn = viewName === 'learn';
    const isAdvisor = viewName === 'advisor';
    const isQuiz = viewName === 'quiz';

    els.learnView.classList.toggle('hidden', !isLearn);
    els.advisorView.classList.toggle('hidden', !isAdvisor);
    els.quizView.classList.toggle('hidden', !isQuiz);

    els.navLearnBtn.classList.toggle('active', isLearn);
    els.navLearnBtn.setAttribute('aria-selected', String(isLearn));
    els.navAdvisorBtn.classList.toggle('active', isAdvisor);
    els.navAdvisorBtn.setAttribute('aria-selected', String(isAdvisor));
    els.navQuizBtn.classList.toggle('active', isQuiz);
    els.navQuizBtn.setAttribute('aria-selected', String(isQuiz));

    if (isAdvisor && window.ScenarioSimulator) {
      window.ScenarioSimulator.render();
    }
    if (isQuiz && window.QuizBank) {
      window.QuizBank.render();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function jumpToConceptFromExternal(conceptId) {
    if (!conceptMap.has(conceptId)) return;
    switchView('learn');
    openDrawer(conceptId, { pushHistory: false });
  }

  // =========================================================================
  // 词条详情抽屉
  // =========================================================================
  function openDrawer(conceptId, options = { pushHistory: false }) {
    if (!conceptMap.has(conceptId)) return;

    if (options.pushHistory && uiState.openConceptId && uiState.openConceptId !== conceptId) {
      uiState.drawerHistory.push(uiState.openConceptId);
    } else if (!options.pushHistory) {
      uiState.drawerHistory = [];
    }

    uiState.openConceptId = conceptId;
    uiState.activeQuizIdx = 0;
    renderDrawerContent(conceptId);

    clearTimeout(drawerCloseTimer);
    els.drawerBackdrop.classList.remove('hidden');
    els.conceptDrawer.classList.remove('hidden');
    document.body.classList.add('drawer-open');

    requestAnimationFrame(() => {
      els.drawerBackdrop.classList.add('open');
      els.conceptDrawer.classList.add('open');
    });

    els.drawerBody.scrollTop = 0;
  }

  function closeDrawer() {
    if (!uiState.openConceptId) return;

    els.drawerBackdrop.classList.remove('open');
    els.conceptDrawer.classList.remove('open');
    document.body.classList.remove('drawer-open');
    uiState.openConceptId = null;
    uiState.drawerHistory = [];

    clearTimeout(drawerCloseTimer);
    drawerCloseTimer = setTimeout(() => {
      els.drawerBackdrop.classList.add('hidden');
      els.conceptDrawer.classList.add('hidden');
    }, 240);
  }

  function renderDrawerContent(conceptId) {
    const concept = conceptMap.get(conceptId);
    if (!concept) return;

    const cat = categoryMap.get(concept.category);
    const mode = persisted.readingMode;

    // 关联跳转返回按钮
    if (uiState.drawerHistory.length > 0) {
      const prevId = uiState.drawerHistory[uiState.drawerHistory.length - 1];
      const prevConcept = conceptMap.get(prevId);
      els.drawerBackLabel.textContent = prevConcept ? `返回：${prevConcept.term}` : '返回上一词条';
      els.drawerBackBtn.classList.remove('hidden');
    } else {
      els.drawerBackBtn.classList.add('hidden');
    }

    // 头部基础信息
    els.drawerCategoryBadge.textContent = concept.category;
    els.drawerCategoryBadge.className = `category-pill accent-${cat ? cat.accent : 'indigo'}`;
    els.drawerTermTitle.textContent = concept.term;
    els.drawerEnglish.textContent = concept.english;
    els.drawerOneLiner.textContent = concept.oneLiner;

    // 模式切换状态（大白话入门版 vs 硬核进阶版）
    const isPlain = mode === 'plain';
    els.modePlainBtn.classList.toggle('active', isPlain);
    els.modePlainBtn.setAttribute('aria-selected', String(isPlain));
    els.modeDeepBtn.classList.toggle('active', !isPlain);
    els.modeDeepBtn.setAttribute('aria-selected', String(!isPlain));

    if (isPlain) {
      els.primaryExplainIcon.textContent = '🍳';
      els.primaryExplainTitle.textContent = '生活化类比（大白话入门版）';
      els.primaryExplainBody.textContent = concept.analogy;
    } else {
      els.primaryExplainIcon.textContent = '⚙️';
      els.primaryExplainTitle.textContent = '底层拆解 1-2-3（硬核进阶版）';
      els.primaryExplainBody.textContent = concept.deepDive;
    }

    // 真实案例演示卡片（如已深度加厚则展示）
    if (concept.example) {
      els.drawerExample.textContent = concept.example;
      els.drawerExampleCard.classList.remove('hidden');
    } else {
      els.drawerExampleCard.classList.add('hidden');
    }

    els.drawerPractical.textContent = concept.practicalValue;
    els.drawerMyth.textContent = concept.commonMyth;

    // 关联概念标签
    const validRelated = (concept.relatedIds || [])
      .map((id) => conceptMap.get(id))
      .filter(Boolean);

    if (validRelated.length === 0) {
      els.drawerRelatedList.innerHTML = '<span class="related-tag-sub">暂无关联概念</span>';
    } else {
      els.drawerRelatedList.innerHTML = validRelated
        .map((rel) => {
          const st = getConceptStatus(rel.id);
          const dotClass = STATUS_META[st].dotClass;
          return `
            <button type="button" class="related-tag-btn" data-jump-concept="${escapeHtml(rel.id)}">
              <i class="dot ${dotClass}"></i>
              <span>${escapeHtml(rel.term)}</span>
              <span class="related-tag-sub">· ${escapeHtml(rel.oneLiner)}</span>
            </button>
          `;
        })
        .join('');
    }

    // 随堂小测
    renderQuiz(concept);

    // 底部掌握状态按钮
    const currentStatus = getConceptStatus(concept.id);
    els.statusActionBtns.forEach((btn) => {
      const target = btn.getAttribute('data-set-status');
      btn.classList.toggle('active', target === currentStatus);
    });
  }

  function renderQuiz(concept) {
    const quizzes = Storage.getConceptQuizzes(concept);
    if (quizzes.length === 0) return;
    if (uiState.activeQuizIdx >= quizzes.length) uiState.activeQuizIdx = 0;

    const quiz = quizzes[uiState.activeQuizIdx];
    const record = persisted.questionRecords[quiz.id];
    const hasAnswered =
      record && typeof record.selectedIndex === 'number' && record.selectedIndex >= 0;

    els.quizBadgeLabel.textContent =
      quizzes.length > 1
        ? `随堂小测 · 第 ${uiState.activeQuizIdx + 1}/${quizzes.length} 题（${quiz.type}）`
        : '随堂小测';

    // 多题切换标签
    if (quizzes.length > 1) {
      els.drawerQuizTabs.classList.remove('hidden');
      els.drawerQuizTabs.innerHTML = quizzes
        .map((qItem, idx) => {
          const qRec = persisted.questionRecords[qItem.id];
          let stateDot = 'dot-unlearned';
          if (qRec && qRec.isCorrect === true) stateDot = 'dot-mastered';
          else if (qRec && qRec.inWrongBook) stateDot = 'dot-wrong';
          return `
            <button
              type="button"
              class="drawer-quiz-tab ${idx === uiState.activeQuizIdx ? 'active' : ''}"
              data-switch-drawer-quiz="${idx}"
              role="tab"
              aria-selected="${idx === uiState.activeQuizIdx}"
            >
              <i class="dot ${stateDot}"></i>
              <span>${idx + 1}. ${escapeHtml(qItem.type)}</span>
            </button>
          `;
        })
        .join('');
    } else {
      els.drawerQuizTabs.classList.add('hidden');
      els.drawerQuizTabs.innerHTML = '';
    }

    els.quizQuestion.textContent = quiz.question;

    // 状态徽章
    if (hasAnswered) {
      els.quizStatusPill.classList.remove('hidden');
      if (record.isCorrect) {
        els.quizStatusPill.textContent = '已答对';
        els.quizStatusPill.className = 'quiz-status-pill quiz-status-correct';
      } else {
        els.quizStatusPill.textContent = '已记入错题本';
        els.quizStatusPill.className = 'quiz-status-pill quiz-status-wrong';
      }
    } else {
      els.quizStatusPill.classList.add('hidden');
    }

    // 选项按钮
    els.quizOptions.innerHTML = quiz.options
      .map((optText, idx) => {
        let extraClass = '';
        if (hasAnswered) {
          if (idx === quiz.correctIndex) {
            extraClass = 'is-correct';
          } else if (idx === record.selectedIndex && !record.isCorrect) {
            extraClass = 'is-wrong';
          }
        }
        return `
          <button
            type="button"
            class="quiz-option ${extraClass}"
            data-quiz-option="${idx}"
            ${hasAnswered ? 'disabled' : ''}
          >
            <span class="quiz-opt-letter">${LETTERS[idx] || idx + 1}</span>
            <span>${escapeHtml(optText)}</span>
          </button>
        `;
      })
      .join('');

    // 解析反馈区
    if (hasAnswered) {
      els.quizFeedback.classList.remove('hidden', 'feedback-correct', 'feedback-wrong');
      els.quizFeedback.classList.add(record.isCorrect ? 'feedback-correct' : 'feedback-wrong');
      els.quizFeedbackTitle.textContent = record.isCorrect
        ? '✅ 回答正确！你已经抓住精髓了'
        : `❌ 选错了，正确答案是 ${LETTERS[quiz.correctIndex]}（已自动记入错题本）`;
      els.quizExplanation.textContent = quiz.explanation;

      const currentStatus = getConceptStatus(concept.id);
      if (record.isCorrect && currentStatus !== 'mastered') {
        els.quizQuickMasterBtn.classList.remove('hidden');
      } else {
        els.quizQuickMasterBtn.classList.add('hidden');
      }
    } else {
      els.quizFeedback.classList.add('hidden');
    }
  }

  // =========================================================================
  // 事件绑定
  // =========================================================================
  function bindEvents() {
    // 顶部视图切换
    [els.navLearnBtn, els.navAdvisorBtn, els.navQuizBtn].forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-switch-view');
        switchView(target);
      });
    });

    // 主题切换
    els.themeToggleBtn.addEventListener('click', toggleTheme);

    // 重置进度
    els.resetProgressBtn.addEventListener('click', () => {
      const ok = window.confirm('确定要清空所有本地学习进度、错题和选型闯关记录吗？此操作无法撤销。');
      if (!ok) return;
      persisted = Storage.resetProgress(persisted);
      uiState.activeStatus = 'all';
      renderAll();
      showToast('已重置全部本地学习与闯关记录');
    });

    // 仪表盘快捷状态点击
    els.statCards.forEach((card) => {
      card.addEventListener('click', () => {
        const target = card.getAttribute('data-quick-status');
        uiState.activeStatus = uiState.activeStatus === target ? 'all' : target;
        renderAll();
      });
    });

    // 全局实时搜索
    els.searchInput.addEventListener('input', (e) => {
      uiState.searchQuery = e.target.value;
      const hasVal = uiState.searchQuery.length > 0;
      els.clearSearchBtn.classList.toggle('hidden', !hasVal);
      els.searchKbd.classList.toggle('hidden', hasVal);
      renderConceptSections();
    });

    els.clearSearchBtn.addEventListener('click', () => {
      uiState.searchQuery = '';
      els.searchInput.value = '';
      els.clearSearchBtn.classList.add('hidden');
      els.searchKbd.classList.remove('hidden');
      els.searchInput.focus();
      renderConceptSections();
    });

    // 模块筛选委托
    els.categoryFilterList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter-category]');
      if (!btn) return;
      uiState.activeCategory = btn.getAttribute('data-filter-category');
      renderAll();
    });

    // 状态筛选委托
    els.statusFilterList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-filter-status]');
      if (!btn) return;
      uiState.activeStatus = btn.getAttribute('data-filter-status');
      renderAll();
    });

    // 空状态重置按钮
    els.clearAllFiltersBtn.addEventListener('click', () => {
      uiState.searchQuery = '';
      uiState.activeCategory = 'all';
      uiState.activeStatus = 'all';
      els.searchInput.value = '';
      els.clearSearchBtn.classList.add('hidden');
      els.searchKbd.classList.remove('hidden');
      renderAll();
    });

    // 点击卡片打开详情抽屉
    els.conceptSections.addEventListener('click', (e) => {
      const card = e.target.closest('[data-open-concept]');
      if (!card) return;
      const id = card.getAttribute('data-open-concept');
      openDrawer(id, { pushHistory: false });
    });

    // 抽屉关闭与返回
    els.drawerCloseBtn.addEventListener('click', closeDrawer);
    els.drawerBackdrop.addEventListener('click', closeDrawer);

    els.drawerBackBtn.addEventListener('click', () => {
      if (uiState.drawerHistory.length === 0) return;
      const prevId = uiState.drawerHistory.pop();
      uiState.openConceptId = prevId;
      uiState.activeQuizIdx = 0;
      renderDrawerContent(prevId);
      els.drawerBody.scrollTop = 0;
    });

    // 大白话入门版 vs 硬核进阶版 切换
    [els.modePlainBtn, els.modeDeepBtn].forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-mode');
        if (persisted.readingMode === mode) return;
        persisted = Storage.setReadingMode(persisted, mode);
        if (uiState.openConceptId) {
          renderDrawerContent(uiState.openConceptId);
        }
      });
    });

    // 关联概念跳转
    els.drawerRelatedList.addEventListener('click', (e) => {
      const tag = e.target.closest('[data-jump-concept]');
      if (!tag) return;
      const targetId = tag.getAttribute('data-jump-concept');
      openDrawer(targetId, { pushHistory: true });
    });

    // 抽屉内多题切换
    els.drawerQuizTabs.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-switch-drawer-quiz]');
      if (!tab || !uiState.openConceptId) return;
      uiState.activeQuizIdx = Number(tab.getAttribute('data-switch-drawer-quiz'));
      const concept = conceptMap.get(uiState.openConceptId);
      if (concept) renderQuiz(concept);
    });

    // 随堂小测作答
    els.quizOptions.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-quiz-option]');
      if (!btn || btn.disabled || !uiState.openConceptId) return;
      const concept = conceptMap.get(uiState.openConceptId);
      if (!concept) return;

      const quizzes = Storage.getConceptQuizzes(concept);
      const quiz = quizzes[uiState.activeQuizIdx];
      if (!quiz) return;

      const selectedIndex = Number(btn.getAttribute('data-quiz-option'));
      const isCorrect = selectedIndex === quiz.correctIndex;
      persisted = Storage.recordQuestionAnswer(persisted, quiz.id, selectedIndex, isCorrect);
      renderAll();
    });

    // 再测一次
    els.quizRetryBtn.addEventListener('click', () => {
      if (!uiState.openConceptId) return;
      const concept = conceptMap.get(uiState.openConceptId);
      const quizzes = Storage.getConceptQuizzes(concept);
      const quiz = quizzes[uiState.activeQuizIdx];
      if (!quiz) return;
      persisted = Storage.clearQuestionAttempt(persisted, quiz.id);
      renderDrawerContent(uiState.openConceptId);
    });

    // 答对后顺手标记为已掌握
    els.quizQuickMasterBtn.addEventListener('click', () => {
      if (!uiState.openConceptId) return;
      persisted = Storage.setStatus(persisted, uiState.openConceptId, 'mastered');
      renderAll();
      showToast('已标记为「已掌握」🎉');
    });

    // 底部三态按钮
    els.statusActionBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!uiState.openConceptId) return;
        const nextStatus = btn.getAttribute('data-set-status');
        persisted = Storage.setStatus(persisted, uiState.openConceptId, nextStatus);
        renderAll();
        showToast(`状态已更新为「${STATUS_META[nextStatus].label}」`);
      });
    });

    // 键盘快捷键：/ 聚焦搜索，Esc 关闭抽屉或清空搜索
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (uiState.openConceptId) {
          closeDrawer();
        } else if (document.activeElement === els.searchInput && uiState.searchQuery) {
          els.clearSearchBtn.click();
        }
        return;
      }

      if (
        e.key === '/' &&
        uiState.activeView === 'learn' &&
        !uiState.openConceptId &&
        document.activeElement !== els.searchInput &&
        !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)
      ) {
        e.preventDefault();
        els.searchInput.focus();
      }
    });
  }

  // 启动应用
  initTheme();
  bindEvents();
  if (window.ScenarioSimulator) {
    window.ScenarioSimulator.init({
      getState: () => persisted,
      setState: (next) => {
        persisted = next;
      },
      onJumpToConcept: jumpToConceptFromExternal,
      showToast
    });
  }
  if (window.QuizBank) {
    window.QuizBank.init({
      getState: () => persisted,
      setState: (next) => {
        persisted = next;
      },
      onJumpToConcept: jumpToConceptFromExternal,
      onDataChanged: () => {
        renderDashboard();
        renderFilters();
        renderConceptSections();
      },
      showToast
    });
  }
  renderAll();
})();
