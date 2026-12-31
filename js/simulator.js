/**
 * AI 方案选型对比器（实战决策模拟器）— 独立视图逻辑模块
 * 依赖：data/scenarios.js（window.AI_SOLUTIONS / window.AI_SCENARIOS）
 *      data/concepts.js（window.AI_CONCEPTS，用于渲染关联词条名称与状态）
 *      js/storage.js（window.LearningStorage）
 */

(function () {
  const SOLUTIONS = window.AI_SOLUTIONS || [];
  const SCENARIOS = window.AI_SCENARIOS || [];
  const CONCEPTS = window.AI_CONCEPTS || [];
  const Storage = window.LearningStorage;

  const conceptMap = new Map(CONCEPTS.map((c) => [c.id, c]));
  const LETTERS = ['A', 'B', 'C', 'D'];

  const STATUS_DOT_MAP = {
    unlearned: 'dot-unlearned',
    fuzzy: 'dot-fuzzy',
    mastered: 'dot-mastered'
  };

  let currentIndex = 0;
  let callbacks = {
    getState: () => Storage.loadState(),
    setState: () => {},
    onJumpToConcept: () => {},
    showToast: () => {}
  };

  const els = {};

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function levelBadgeClass(level) {
    if (level === '低' || level === '小白' || level === '极强') return 'badge-good';
    if (level === '高' || level === '硬核' || level === '弱') return 'badge-warn';
    return 'badge-mid';
  }

  function cacheElements() {
    els.completedCount = document.getElementById('advisorCompletedCount');
    els.correctCount = document.getElementById('advisorCorrectCount');
    els.progressBar = document.getElementById('advisorProgressBar');
    els.resetScenarioBtn = document.getElementById('resetScenarioBtn');
    els.jumpMatrixBtn = document.getElementById('jumpToMatrixBtn');
    els.jumpChallengeBtn = document.getElementById('jumpToChallengeBtn');

    els.scenarioStepper = document.getElementById('scenarioStepper');
    els.scenarioCardContainer = document.getElementById('scenarioCardContainer');
    els.matrixDesktopContainer = document.getElementById('matrixDesktopContainer');
    els.matrixMobileContainer = document.getElementById('matrixMobileContainer');
    els.challengeSection = document.getElementById('advisorChallengeSection');
    els.matrixSection = document.getElementById('advisorMatrixSection');
  }

  function renderHeaderStats() {
    const state = callbacks.getState();
    const records = state.scenarioRecords || {};
    const total = SCENARIOS.length;
    let completed = 0;
    let correct = 0;

    SCENARIOS.forEach((sc) => {
      const rec = records[sc.id];
      if (rec && rec.selectedOptionId) {
        completed += 1;
        if (rec.isCorrect) correct += 1;
      }
    });

    els.completedCount.textContent = `${completed} / ${total}`;
    els.correctCount.textContent = `${correct} 题`;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    els.progressBar.style.width = `${pct}%`;
  }

  function renderStepper() {
    const state = callbacks.getState();
    const records = state.scenarioRecords || {};

    els.scenarioStepper.innerHTML = SCENARIOS.map((sc, idx) => {
      const rec = records[sc.id];
      let stateClass = '';
      let mark = '';
      if (rec && rec.selectedOptionId) {
        stateClass = rec.isCorrect ? 'is-pass' : 'is-fail';
        mark = rec.isCorrect ? '✓' : '×';
      }
      const isActive = idx === currentIndex ? 'is-active' : '';
      return `
        <button
          type="button"
          class="stepper-pill ${stateClass} ${isActive}"
          data-scenario-index="${idx}"
          title="第 ${idx + 1} 关：${escapeHtml(sc.title)}"
        >
          <span class="stepper-num">${idx + 1}</span>
          ${mark ? `<span class="stepper-mark">${mark}</span>` : ''}
        </button>
      `;
    }).join('');
  }

  function renderActiveScenario() {
    const sc = SCENARIOS[currentIndex];
    if (!sc) return;

    const state = callbacks.getState();
    const record = (state.scenarioRecords || {})[sc.id];
    const hasAnswered = Boolean(record && record.selectedOptionId);
    const bestOpt = sc.options.find((o) => o.id === sc.bestOptionId);

    const optionsHtml = sc.options
      .map((opt, idx) => {
        let cls = '';
        if (hasAnswered) {
          if (opt.id === sc.bestOptionId) {
            cls = 'is-correct';
          } else if (opt.id === record.selectedOptionId && !record.isCorrect) {
            cls = 'is-wrong';
          }
        }
        return `
          <button
            type="button"
            class="scenario-option-btn ${cls}"
            data-choose-option="${escapeHtml(opt.id)}"
            ${hasAnswered ? 'disabled' : ''}
          >
            <span class="scenario-opt-letter">${LETTERS[idx] || idx + 1}</span>
            <span class="scenario-opt-content">
              <span class="scenario-opt-tag">${escapeHtml(opt.solutionTag)}</span>
              <span class="scenario-opt-label">${escapeHtml(opt.label)}</span>
            </span>
          </button>
        `;
      })
      .join('');

    let reviewHtml = '';
    if (hasAnswered) {
      const otherOptions = sc.options.filter((o) => o.id !== sc.bestOptionId);
      const pitfallsHtml = otherOptions
        .map((opt) => {
          const wasPicked = opt.id === record.selectedOptionId;
          return `
            <li class="pitfall-item ${wasPicked ? 'is-user-picked' : ''}">
              <div class="pitfall-head">
                <span class="pitfall-tag">${escapeHtml(opt.solutionTag)}</span>
                ${wasPicked ? '<span class="picked-badge">你刚才选了这个</span>' : ''}
              </div>
              <p class="pitfall-text">${escapeHtml(opt.whyNot)}</p>
            </li>
          `;
        })
        .join('');

      const relatedHtml = (sc.relatedConceptIds || [])
        .map((cid) => conceptMap.get(cid))
        .filter(Boolean)
        .map((concept) => {
          const status = Storage.getStatus(state, concept.id);
          const dotClass = STATUS_DOT_MAP[status] || 'dot-unlearned';
          return `
            <button type="button" class="related-tag-btn" data-simulator-jump="${escapeHtml(concept.id)}">
              <i class="dot ${dotClass}"></i>
              <span>${escapeHtml(concept.term)}</span>
              <span class="related-tag-sub">· ${escapeHtml(concept.oneLiner)}</span>
            </button>
          `;
        })
        .join('');

      reviewHtml = `
        <div class="review-panel ${record.isCorrect ? 'review-correct' : 'review-wrong'}">
          <div class="review-banner">
            <div class="review-verdict-title">
              ${
                record.isCorrect
                  ? `✅ 选对了！架构师直觉在线 — 最优解：${escapeHtml(bestOpt ? bestOpt.solutionTag : '')}`
                  : `❌ 差点踩坑！本题最优解是：${escapeHtml(bestOpt ? bestOpt.solutionTag : '')}`
              }
            </div>
            <p class="review-summary">${escapeHtml(sc.verdictSummary)}</p>
          </div>

          <div class="review-cost-box">
            <span class="review-cost-icon" aria-hidden="true">💰</span>
            <p>${escapeHtml(sc.costTip)}</p>
          </div>

          <div class="review-pitfalls">
            <h4>🚫 为什么不选其他几个？（踩坑拆解）</h4>
            <ul class="pitfall-list">${pitfallsHtml}</ul>
          </div>

          <div class="review-related">
            <h4>🔗 关联词条直达（点击切回词条学习并打开详情）</h4>
            <div class="related-tags">${relatedHtml}</div>
          </div>
        </div>
      `;
    }

    const isFirst = currentIndex === 0;
    const isLast = currentIndex === SCENARIOS.length - 1;

    els.scenarioCardContainer.innerHTML = `
      <div class="scenario-card">
        <div class="scenario-meta">
          <div class="scenario-meta-left">
            <span class="scenario-index-badge">场景 ${currentIndex + 1} / ${SCENARIOS.length}</span>
            <span class="scenario-tag-pill">${escapeHtml(sc.tag)}</span>
          </div>
          <span class="scenario-budget-hint">${escapeHtml(sc.budgetHint)}</span>
        </div>

        <h3 class="scenario-title">${escapeHtml(sc.title)}</h3>
        <p class="scenario-desc">${escapeHtml(sc.description)}</p>

        <div class="scenario-options-grid">
          ${optionsHtml}
        </div>

        ${reviewHtml}

        <div class="scenario-nav-footer">
          <button type="button" class="btn-ghost-sm" data-scenario-nav="prev" ${isFirst ? 'disabled' : ''}>
            ← 上一关
          </button>
          <div class="scenario-nav-right">
            ${
              hasAnswered
                ? '<button type="button" class="btn-ghost-sm" data-scenario-retry="1">重做本题</button>'
                : ''
            }
            <button type="button" class="btn-primary btn-sm" data-scenario-nav="next" ${isLast ? 'disabled' : ''}>
              ${isLast ? '已是最后一关' : '下一关 →'}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderComparisonMatrix() {
    // 1. 桌面 / 平板横向对比表
    const headerCols = SOLUTIONS.map(
      (sol) => `
        <th>
          <button type="button" class="matrix-col-head" data-simulator-jump="${escapeHtml(sol.conceptId)}">
            <span class="category-pill accent-${escapeHtml(sol.accent)}">${escapeHtml(sol.name)}</span>
            <span class="matrix-col-en">${escapeHtml(sol.english)}</span>
            <span class="matrix-col-link">查看词条 →</span>
          </button>
        </th>
      `
    ).join('');

    const rows = [
      {
        label: '一句话大白话定位',
        render: (s) => `<strong>${escapeHtml(s.positioning)}</strong>`
      },
      {
        label: '钱和时间成本',
        render: (s) => `
          <span class="matrix-level-badge ${levelBadgeClass(s.costLevel)}">${escapeHtml(s.costLevel)}</span>
          <div class="matrix-subtext">${escapeHtml(s.costDetail)}</div>
        `
      },
      {
        label: '上手难度',
        render: (s) =>
          `<span class="matrix-level-badge ${levelBadgeClass(s.difficulty)}">${escapeHtml(s.difficulty)}</span>`
      },
      {
        label: '解决“幻觉”能力',
        render: (s) => `
          <span class="matrix-level-badge ${levelBadgeClass(s.hallucinationLevel)}">${escapeHtml(s.hallucinationLevel)}</span>
          <div class="matrix-subtext">${escapeHtml(s.hallucinationDetail)}</div>
        `
      },
      {
        label: '知识更新方不方便',
        render: (s) => escapeHtml(s.knowledgeUpdate)
      },
      {
        label: '最适合干什么活',
        render: (s) => escapeHtml(s.bestFor)
      },
      {
        label: '最容易踩的坑',
        render: (s) => `<span class="matrix-pitfall-text">${escapeHtml(s.biggestPitfall)}</span>`
      }
    ];

    const bodyHtml = rows
      .map(
        (row) => `
          <tr>
            <th scope="row" class="matrix-row-label">${escapeHtml(row.label)}</th>
            ${SOLUTIONS.map((sol) => `<td>${row.render(sol)}</td>`).join('')}
          </tr>
        `
      )
      .join('');

    els.matrixDesktopContainer.innerHTML = `
      <div class="matrix-scroll-wrap">
        <table class="matrix-table">
          <thead>
            <tr>
              <th class="matrix-corner-head">对比维度</th>
              ${headerCols}
            </tr>
          </thead>
          <tbody>
            ${bodyHtml}
          </tbody>
        </table>
      </div>
    `;

    // 2. 手机竖屏卡片版对比（免横向捏合缩放）
    els.matrixMobileContainer.innerHTML = SOLUTIONS.map(
      (sol) => `
        <div class="matrix-mobile-card">
          <div class="matrix-mobile-head">
            <div>
              <span class="category-pill accent-${escapeHtml(sol.accent)}">${escapeHtml(sol.name)}</span>
              <span class="matrix-col-en">${escapeHtml(sol.english)}</span>
            </div>
            <button type="button" class="btn-ghost-sm" data-simulator-jump="${escapeHtml(sol.conceptId)}">
              看词条 →
            </button>
          </div>
          <p class="matrix-mobile-pos">“${escapeHtml(sol.positioning)}”</p>
          <div class="matrix-mobile-badges">
            <span>成本：<strong class="matrix-level-badge ${levelBadgeClass(sol.costLevel)}">${escapeHtml(sol.costLevel)}</strong></span>
            <span>难度：<strong class="matrix-level-badge ${levelBadgeClass(sol.difficulty)}">${escapeHtml(sol.difficulty)}</strong></span>
            <span>防幻觉：<strong class="matrix-level-badge ${levelBadgeClass(sol.hallucinationLevel)}">${escapeHtml(sol.hallucinationLevel)}</strong></span>
          </div>
          <dl class="matrix-mobile-dl">
            <div><dt>💰 成本拆解</dt><dd>${escapeHtml(sol.costDetail)}</dd></div>
            <div><dt>🛡️ 幻觉控制</dt><dd>${escapeHtml(sol.hallucinationDetail)}</dd></div>
            <div><dt>🔄 知识更新</dt><dd>${escapeHtml(sol.knowledgeUpdate)}</dd></div>
            <div><dt>🎯 最适合干啥</dt><dd>${escapeHtml(sol.bestFor)}</dd></div>
            <div><dt>⚠️ 最大避坑点</dt><dd class="matrix-pitfall-text">${escapeHtml(sol.biggestPitfall)}</dd></div>
          </dl>
        </div>
      `
    ).join('');
  }

  function render() {
    if (!els.scenarioCardContainer) return;
    renderHeaderStats();
    renderStepper();
    renderActiveScenario();
    renderComparisonMatrix();
  }

  function bindEvents() {
    // 关卡数字条跳转
    els.scenarioStepper.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-scenario-index]');
      if (!btn) return;
      currentIndex = Number(btn.getAttribute('data-scenario-index'));
      renderHeaderStats();
      renderStepper();
      renderActiveScenario();
    });

    // 场景卡片内事件委托（作答、重做、上下关、关联词条跳转）
    els.scenarioCardContainer.addEventListener('click', (e) => {
      const optBtn = e.target.closest('[data-choose-option]');
      if (optBtn && !optBtn.disabled) {
        const sc = SCENARIOS[currentIndex];
        if (!sc) return;
        const chosenId = optBtn.getAttribute('data-choose-option');
        const isCorrect = chosenId === sc.bestOptionId;
        const nextState = Storage.recordScenarioAnswer(
          callbacks.getState(),
          sc.id,
          chosenId,
          isCorrect
        );
        callbacks.setState(nextState);
        renderHeaderStats();
        renderStepper();
        renderActiveScenario();
        return;
      }

      const retryBtn = e.target.closest('[data-scenario-retry]');
      if (retryBtn) {
        const sc = SCENARIOS[currentIndex];
        if (!sc) return;
        const nextState = Storage.clearScenarioAnswer(callbacks.getState(), sc.id);
        callbacks.setState(nextState);
        renderHeaderStats();
        renderStepper();
        renderActiveScenario();
        return;
      }

      const navBtn = e.target.closest('[data-scenario-nav]');
      if (navBtn && !navBtn.disabled) {
        const dir = navBtn.getAttribute('data-scenario-nav');
        if (dir === 'prev' && currentIndex > 0) currentIndex -= 1;
        if (dir === 'next' && currentIndex < SCENARIOS.length - 1) currentIndex += 1;
        renderStepper();
        renderActiveScenario();
        els.challengeSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      const jumpBtn = e.target.closest('[data-simulator-jump]');
      if (jumpBtn) {
        const cid = jumpBtn.getAttribute('data-simulator-jump');
        callbacks.onJumpToConcept(cid);
      }
    });

    // 全景对比矩阵点击词条跳转
    [els.matrixDesktopContainer, els.matrixMobileContainer].forEach((container) => {
      container.addEventListener('click', (e) => {
        const jumpBtn = e.target.closest('[data-simulator-jump]');
        if (!jumpBtn) return;
        const cid = jumpBtn.getAttribute('data-simulator-jump');
        callbacks.onJumpToConcept(cid);
      });
    });

    // 重置闯关战绩
    els.resetScenarioBtn.addEventListener('click', () => {
      const ok = window.confirm('确定要清空「方案选型」的全部闯关记录吗？（不影响词条学习进度）');
      if (!ok) return;
      const nextState = Storage.resetScenarioProgress(callbacks.getState());
      callbacks.setState(nextState);
      currentIndex = 0;
      renderHeaderStats();
      renderStepper();
      renderActiveScenario();
      callbacks.showToast('已重置全部选型闯关记录');
    });

    // 快捷锚点滚动
    els.jumpMatrixBtn.addEventListener('click', () => {
      els.matrixSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    els.jumpChallengeBtn.addEventListener('click', () => {
      els.challengeSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function init(opts) {
    callbacks = { ...callbacks, ...opts };
    cacheElements();
    bindEvents();
    render();
  }

  window.ScenarioSimulator = {
    init,
    render
  };
})();
