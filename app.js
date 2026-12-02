/**
 * 薪安導航 SafePath ESG — 主控制器（雙入口狀態管理、C/B 端即時雙向連動與事件處理）
 */
(function (global) {
  'use strict';

  const SafePath = (global.SafePath = global.SafePath || {});
  const STORAGE_KEY = 'safepath_esg_state_v2';

  const state = {
    view: 'seeker', // 'seeker' | 'employer'
    page: 0,        // 0..9 | '10A' | '10B' | '10C' | 'explore'
    pageHistory: [],
    input: SafePath.Engine.createDefaultInput(),
    sliderSalary: SafePath.META.minMonthlyWage,
    hourlyRate: SafePath.META.minHourlyWage,
    jobFilterCounty: 'all',
    jobFilterShift: 'all',
    exploreFilter: {
      countyId: 'all',
      minSalary: 0,
      shiftType: 'all',
      category: 'all',
      esgOnly: false,
      sortBy: 'promo'
    },
    edgeTag: '全部資源',
    retention: {
      monthlyPayday: true,
      septReview: true,
      programDeadlines: true,
      beforeRaise: true,
      assetLimitWarn: true
    },
    memberProfile: {
      name: '林小姐（範例）',
      contact: '0912-345-678',
      preferredShift: '早班／日班'
    },
    jobs: JSON.parse(JSON.stringify(SafePath.INITIAL_JOBS)),
    applications: JSON.parse(JSON.stringify(SafePath.INITIAL_APPLICATIONS)),
    appliedJobIds: [],
    employerDraft: SafePath.Employer.createDefaultDraft('chiayi-county')
  };

  function loadPersisted() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.jobs && Array.isArray(saved.jobs)) state.jobs = saved.jobs;
      if (saved.applications && Array.isArray(saved.applications)) state.applications = saved.applications;
      if (saved.appliedJobIds && Array.isArray(saved.appliedJobIds)) state.appliedJobIds = saved.appliedJobIds;
      if (saved.input) state.input = Object.assign(SafePath.Engine.createDefaultInput(), saved.input);
      if (typeof saved.sliderSalary === 'number') state.sliderSalary = saved.sliderSalary;
      if (typeof saved.hourlyRate === 'number') state.hourlyRate = saved.hourlyRate;
    } catch (e) {
      // ignore localStorage issues
    }
  }

  function persist() {
    try {
      global.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          input: state.input,
          sliderSalary: state.sliderSalary,
          hourlyRate: state.hourlyRate,
          jobs: state.jobs,
          applications: state.applications,
          appliedJobIds: state.appliedJobIds
        })
      );
    } catch (e) {
      // ignore
    }
  }

  function showToast(msg, type) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast toast--' + (type || 'teal');
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.classList.add('toast--fade');
      setTimeout(() => el.remove(), 300);
    }, 3400);
  }

  function openModal(html) {
    const backdrop = document.getElementById('modalBackdrop');
    const content = document.getElementById('modalContent');
    if (!backdrop || !content) return;
    content.innerHTML = html;
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
  }

  function closeModal() {
    const backdrop = document.getElementById('modalBackdrop');
    if (!backdrop) return;
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
  }

  function navigateToPage(targetPage) {
    const special = ['10A', '10B', '10C', 'explore'];
    const normalized = special.includes(String(targetPage))
      ? String(targetPage)
      : Number(targetPage);

    if (state.page !== normalized) {
      state.pageHistory.push(state.page);
    }
    state.page = normalized;

    if (normalized === '10B' || normalized === 'explore') {
      state.jobs.forEach((j) => {
        if (normalized === 'explore' || j.countyId === state.input.countyId) {
          j.views = (j.views || 0) + 1;
        }
      });
    }

    persist();
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goBack() {
    if (state.pageHistory.length > 0) {
      state.page = state.pageHistory.pop();
    } else if (typeof state.page === 'number' && state.page > 0) {
      state.page -= 1;
    } else {
      state.page = 0;
    }
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderHeaderTabs() {
    const activeTabKey =
      state.view === 'employer'
        ? 'employer'
        : state.page === 'explore'
        ? 'explore'
        : 'seeker';

    document.querySelectorAll('[data-top-tab]').forEach((btn) => {
      const isAct = btn.getAttribute('data-top-tab') === activeTabKey;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
    });
    const badge = document.getElementById('empAppCountBadge');
    if (badge) {
      badge.textContent = String(state.applications.length);
    }
  }

  function renderApp() {
    const root = document.getElementById('appRoot');
    if (!root) return;
    renderHeaderTabs();

    if (state.view === 'seeker') {
      root.innerHTML = SafePath.Seeker.render(state);
    } else {
      root.innerHTML = SafePath.Employer.render(state);
    }
  }

  function bindEvents() {
    document.addEventListener('click', (e) => {
      // 白話解釋氣泡
      const glBtn = e.target.closest('[data-glossary]');
      if (glBtn) {
        e.preventDefault();
        e.stopPropagation();
        const key = glBtn.getAttribute('data-glossary');
        const info = SafePath.GLOSSARY[key];
        if (info) {
          openModal(`
            <div class="modal-header">
              <div>
                <span class="q-badge q-badge--teal">${info.law}</span>
                <h3>${info.title}</h3>
              </div>
              <button type="button" class="modal-close" data-action="close-modal" aria-label="關閉">✕</button>
            </div>
            <div class="modal-body">
              <p class="glossary-body-text">${info.body}</p>
              <button type="button" class="btn-primary btn-md btn-full" data-action="close-modal" style="margin-top:16px;">我知道了</button>
            </div>
          `);
        }
        return;
      }

      // 關閉彈窗
      if (e.target.closest('[data-action="close-modal"]') || e.target.id === 'modalBackdrop') {
        closeModal();
        return;
      }

      // 頂部三頁籤切換（入口一精算 / 入口二全站職缺 / 企業後台）
      const topTab = e.target.closest('[data-top-tab]');
      if (topTab) {
        const target = topTab.getAttribute('data-top-tab');
        if (target === 'employer') {
          state.view = 'employer';
        } else if (target === 'explore') {
          state.view = 'seeker';
          state.page = 'explore';
        } else {
          state.view = 'seeker';
          if (state.page === 'explore') state.page = 0;
        }
        renderApp();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // 點擊品牌 Logo 回雙入口首頁
      if (e.target.closest('[data-action="go-home"]')) {
        state.view = 'seeker';
        state.page = 0;
        renderApp();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // 重置示範資料
      if (e.target.closest('[data-action="reset-all"]')) {
        state.view = 'seeker';
        state.page = 0;
        state.pageHistory = [];
        state.input = SafePath.Engine.createDefaultInput();
        state.sliderSalary = SafePath.META.minMonthlyWage;
        state.hourlyRate = SafePath.META.minHourlyWage;
        state.exploreFilter = {
          countyId: 'all',
          minSalary: 0,
          shiftType: 'all',
          category: 'all',
          esgOnly: false,
          sortBy: 'promo'
        };
        state.jobs = JSON.parse(JSON.stringify(SafePath.INITIAL_JOBS));
        state.applications = JSON.parse(JSON.stringify(SafePath.INITIAL_APPLICATIONS));
        state.appliedJobIds = [];
        state.employerDraft = SafePath.Employer.createDefaultDraft('chiayi-county');
        try {
          global.localStorage.removeItem(STORAGE_KEY);
        } catch (err) {}
        renderApp();
        showToast('已重置為 SafePath ESG 初始示範狀態', 'teal');
        return;
      }

      const actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;

      const action = actionEl.getAttribute('data-action');

      if (action === 'switch-view') {
        state.view = actionEl.getAttribute('data-view') || 'seeker';
        const targetPg = actionEl.getAttribute('data-page');
        if (targetPg) {
          const special = ['10A', '10B', '10C', 'explore'];
          state.page = special.includes(targetPg) ? targetPg : Number(targetPg);
        }
        closeModal();
        renderApp();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (action === 'goto') {
        navigateToPage(actionEl.getAttribute('data-page'));
        return;
      }

      if (action === 'go-back') {
        goBack();
        return;
      }

      if (action === 'select-status') {
        e.stopPropagation();
        const st = actionEl.getAttribute('data-status');
        state.input.currentStatus = st;
        if (st.startsWith('low_') && state.input.assetBracket === 'between_low_mid') {
          state.input.assetBracket = 'under_low';
        }
        persist();
        renderApp();
        return;
      }

      if (action === 'set-field') {
        const field = actionEl.getAttribute('data-field');
        const value = actionEl.getAttribute('data-value');
        state.input[field] = value;
        persist();
        renderApp();
        return;
      }

      if (action === 'step-counter') {
        const field = actionEl.getAttribute('data-field');
        const delta = Number(actionEl.getAttribute('data-delta'));
        const min = Number(actionEl.getAttribute('data-min'));
        const max = Number(actionEl.getAttribute('data-max'));
        const nextVal = Math.min(max, Math.max(min, (Number(state.input[field]) || 0) + delta));
        state.input[field] = nextVal;
        if (field === 'adults16to64' && state.input.adults16to64Working > nextVal) {
          state.input.adults16to64Working = nextVal;
          if (nextVal === 0) state.input.adults16to64TotalWage = 0;
        }
        persist();
        renderApp();
        return;
      }

      if (action === 'add-nonwage') {
        const amt = Number(actionEl.getAttribute('data-amount')) || 0;
        state.input.nonWageIncome = (Number(state.input.nonWageIncome) || 0) + amt;
        persist();
        renderApp();
        return;
      }

      if (action === 'set-estranged') {
        e.stopPropagation();
        state.input.excludedEstrangedCount = Number(actionEl.getAttribute('data-count')) || 0;
        persist();
        renderApp();
        return;
      }

      if (action === 'next-from-q5') {
        const res = SafePath.Engine.evaluate(state.input, state.sliderSalary);
        navigateToPage(res.needsQ6 ? 6 : 7);
        return;
      }

      if (action === 'clear-exemptions') {
        state.input.exemptPregnant = 0;
        state.input.exemptSevereDisability = 0;
        state.input.exemptMildDisability = 0;
        state.input.exemptCaregiver = false;
        persist();
        renderApp();
        return;
      }

      if (action === 'set-slider') {
        state.sliderSalary = Number(actionEl.getAttribute('data-salary')) || 0;
        persist();
        renderApp();
        return;
      }

      if (action === 'save-retention') {
        persist();
        showToast('✓ 已儲存 5 項免個資回訪提醒！重要節點前將主動提醒試算。', 'green');
        return;
      }

      if (action === 'download-checklist-png') {
        const res = SafePath.Engine.evaluate(state.input, state.sliderSalary);
        SafePath.Chart.downloadChecklistPng(res);
        showToast('📥 已生成並下載高解析度公所備件清單 PNG 圖卡！', 'green');
        return;
      }

      if (action === 'copy-checklist-text') {
        const res = SafePath.Engine.evaluate(state.input, state.sliderSalary);
        const lines = [
          `【薪安導航 SafePath ESG｜公所專屬備件清單】`,
          `戶籍縣市：${res.county.name}｜目標資格：${res.targetTierLabel}｜計算人口：${res.hh.totalPeople}人`,
          `社福諮詢：${res.county.socialBureau} (${res.county.socialPhone})`,
          '---'
        ];
        res.checklistItems.forEach((it, idx) => {
          lines.push(`${idx + 1}. [${it.group}] ${it.title}\n   說明：${it.note}`);
        });
        const text = lines.join('\n');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(
            () => showToast('📋 已複製純文字備件清單，可直接貼到 LINE 記事本！', 'green'),
            () => showToast('📋 請手動選取畫面清單複製', 'amber')
          );
        } else {
          showToast('📋 已整理完成，可直接下載上方 PNG 圖卡保存！', 'teal');
        }
        return;
      }

      if (action === 'set-job-filter') {
        const fType = actionEl.getAttribute('data-filter');
        const val = actionEl.getAttribute('data-value');
        if (fType === 'county') state.jobFilterCounty = val;
        if (fType === 'shift') state.jobFilterShift = val;
        renderApp();
        return;
      }

      if (action === 'set-explore-sort') {
        state.exploreFilter.sortBy = actionEl.getAttribute('data-sort') || 'promo';
        renderApp();
        return;
      }

      if (action === 'set-edge-tag') {
        state.edgeTag = actionEl.getAttribute('data-tag');
        renderApp();
        return;
      }

      // 入口一應徵彈窗
      if (action === 'open-apply') {
        const jobId = actionEl.getAttribute('data-job-id');
        const job = state.jobs.find((j) => j.id === jobId);
        if (!job) return;
        const res = SafePath.Engine.evaluate(state.input, state.sliderSalary);
        openModal(SafePath.Seeker.renderEntry1ApplyModal(job, res, state.memberProfile));
        return;
      }

      // 送出入口一應徵（含自主揭露開關）
      if (action === 'submit-entry1-apply') {
        const jobId = actionEl.getAttribute('data-job-id');
        const job = state.jobs.find((j) => j.id === jobId);
        if (!job) return;
        const nameEl = document.getElementById('applyName');
        const contactEl = document.getElementById('applyContact');
        const discloseEl = document.querySelector('input[name="discloseChoice"]:checked');
        const disclosedStatus = discloseEl ? discloseEl.value : 'private';

        if (nameEl && nameEl.value.trim()) state.memberProfile.name = nameEl.value.trim();
        if (contactEl && contactEl.value.trim()) state.memberProfile.contact = contactEl.value.trim();

        const res = SafePath.Engine.evaluate(state.input, state.sliderSalary);
        const codeNum = Math.floor(2200 + Math.random() * 700);
        const isSafe = res.safeMonthlySalary > 0 && job.salaryMax <= res.safeMonthlySalary;

        const newApp = {
          id: 'app-' + Date.now(),
          jobId: job.id,
          jobTitle: job.title,
          company: job.company,
          sourceEntry: '入口一（福利精算通道）',
          applicantLabel:
            disclosedStatus === 'disclosed'
              ? `${state.memberProfile.name} #SP-${codeNum}（${res.county.name}）`
              : `${state.memberProfile.name} #SP-${codeNum}（未揭露弱勢身分）`,
          disclosedStatus,
          govCardStatus:
            disclosedStatus === 'disclosed'
              ? `已提醒至${res.county.employmentCenter}辦理求職登記`
              : '求職者選擇暫不揭露社福身分',
          stage: 'submitted',
          appliedAt: new Date().toISOString().slice(0, 10),
          daysEmployed: 0,
          safeStatusLabel: isSafe
            ? `綠色安全職缺（${res.targetTierLabel}）`
            : `高於上限（已提示第 15 條免計）`,
          isNew: true
        };

        state.applications.unshift(newApp);
        if (!state.appliedJobIds.includes(job.id)) state.appliedJobIds.push(job.id);
        persist();
        closeModal();
        renderApp();
        showToast(
          disclosedStatus === 'disclosed'
            ? '✓ 應徵已傳遞予企業人資！建議同步赴公立就服中心登記，由雙方自行約定面試。'
            : '✓ 應徵已送出（未揭露社福身分）！企業端僅見一般履歷，由雙方自行聯繫面試。',
          'green'
        );
        return;
      }

      // 入口二一般求職投遞彈窗
      if (action === 'open-explore-apply') {
        const jobId = actionEl.getAttribute('data-job-id');
        const job = state.jobs.find((j) => j.id === jobId);
        if (!job) return;
        openModal(SafePath.Seeker.renderExploreApplyModal(job));
        return;
      }

      if (action === 'submit-explore-apply') {
        const jobId = actionEl.getAttribute('data-job-id');
        const job = state.jobs.find((j) => j.id === jobId);
        if (!job) return;
        const nameEl = document.getElementById('expApplyName');
        const name = nameEl && nameEl.value.trim() ? nameEl.value.trim() : '一般求職者';
        const codeNum = Math.floor(3100 + Math.random() * 800);

        const newApp = {
          id: 'app-' + Date.now(),
          jobId: job.id,
          jobTitle: job.title,
          company: job.company,
          sourceEntry: '入口二（全站職缺探索）',
          applicantLabel: `${name} #SP-${codeNum}`,
          disclosedStatus: 'general',
          govCardStatus: job.govRegistered ? '一般求職投遞（已附就服登記指引）' : '一般求職通道投遞',
          stage: 'submitted',
          appliedAt: new Date().toISOString().slice(0, 10),
          daysEmployed: 0,
          safeStatusLabel: '入口二自主投遞',
          isNew: true
        };

        state.applications.unshift(newApp);
        if (!state.appliedJobIds.includes(job.id)) state.appliedJobIds.push(job.id);
        persist();
        closeModal();
        renderApp();
        showToast('✓ 履歷已投遞並即時同步至企業端後台！', 'green');
        return;
      }

      // B 端：預覽 ESG 影響力憑證
      if (action === 'open-esg-cert') {
        openModal(SafePath.Employer.renderEsgCertificateModal(state));
        return;
      }

      // B 端：推進應徵與第 30/90 天／13 個月留任追蹤階段
      if (action === 'advance-app') {
        const appId = actionEl.getAttribute('data-app-id');
        const app = state.applications.find((a) => a.id === appId);
        if (!app) return;
        const order = ['submitted', 'contacting', 'hired_30', 'hired_90', 'retained_13m'];
        const idx = order.indexOf(app.stage);
        if (idx >= 0 && idx < order.length - 1) {
          app.stage = order[idx + 1];
          if (app.stage === 'hired_30') app.daysEmployed = 30;
          if (app.stage === 'hired_90') app.daysEmployed = 90;
          if (app.stage === 'retained_13m') app.daysEmployed = 390;
          persist();
          renderApp();
          showToast('✓ 已更新留任關懷進度並同步反映於 ESG 影響力統計！', 'teal');
        }
        return;
      }

      // B 端：切換公立就業中心求才登記狀態
      if (action === 'toggle-gov-reg') {
        const jobId = actionEl.getAttribute('data-job-id');
        const job = state.jobs.find((j) => j.id === jobId);
        if (!job) return;
        job.govRegistered = !job.govRegistered;
        job.grantEligible = job.govRegistered;
        persist();
        renderApp();
        showToast(
          job.govRegistered
            ? '✓ 已標記於公立就業中心完成求才登記（雙入口同步顯示僱用獎助標章）'
            : '已取消求才登記標記',
          'teal'
        );
        return;
      }
    });

    // 點擊福利斷崖圖表直接設定滑桿薪資
    document.addEventListener('click', (e) => {
      const svg = e.target.closest('.cliff-chart-svg');
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const maxX = Number(svg.getAttribute('data-max-x')) || 65000;
      const padLeft = Number(svg.getAttribute('data-pad-left')) || 66;
      const plotW = Number(svg.getAttribute('data-plot-w')) || 528;
      const viewBoxW = 620;
      const clickXInSvg = ((e.clientX - rect.left) / rect.width) * viewBoxW;
      const ratio = Math.min(1, Math.max(0, (clickXInSvg - padLeft) / plotW));
      state.sliderSalary = Math.round((ratio * maxX) / 100) * 100;
      persist();
      renderApp();
    });

    document.addEventListener('change', (e) => {
      const el = e.target;

      // 彈窗內自主揭露 radio 高亮
      if (el.name === 'discloseChoice') {
        document.querySelectorAll('input[name="discloseChoice"]').forEach((r) => {
          const card = r.closest('.radio-card');
          if (card) card.classList.toggle('is-selected', r.checked);
        });
        return;
      }

      // 入口二篩選下拉與勾選
      if (el.hasAttribute('data-explore-filter')) {
        const key = el.getAttribute('data-explore-filter');
        state.exploreFilter[key] = key === 'minSalary' ? Number(el.value) || 0 : el.value;
        renderApp();
        return;
      }
      if (el.hasAttribute('data-explore-checkbox')) {
        const key = el.getAttribute('data-explore-checkbox');
        state.exploreFilter[key] = el.checked;
        renderApp();
        return;
      }

      if (el.hasAttribute('data-field')) {
        state.input[el.getAttribute('data-field')] = el.value;
        persist();
        renderApp();
        return;
      }

      if (el.hasAttribute('data-checkbox')) {
        state.input[el.getAttribute('data-checkbox')] = el.checked;
        persist();
        renderApp();
        return;
      }

      if (el.hasAttribute('data-program')) {
        const prog = el.getAttribute('data-program');
        if (prog === 'none') {
          state.input.povertyPrograms = [];
        } else {
          const list = new Set(state.input.povertyPrograms || []);
          if (el.checked) list.add(prog);
          else list.delete(prog);
          state.input.povertyPrograms = Array.from(list);
        }
        persist();
        renderApp();
        return;
      }

      if (el.hasAttribute('data-retention')) {
        state.retention[el.getAttribute('data-retention')] = el.checked;
        return;
      }

      if (el.hasAttribute('data-emp-field') && el.tagName === 'SELECT') {
        const f = el.getAttribute('data-emp-field');
        state.employerDraft[f] = el.value;
        if (f === 'countyId') {
          const c = SafePath.getCountyById(el.value);
          state.employerDraft.district = c.name + '市區';
        }
        if (f === 'shiftType') {
          const map = { day: '日班（08:00–17:00）', evening: '晚班（14:00–22:30）', flex: '彈性排班（可議）' };
          state.employerDraft.shift = map[el.value] || state.employerDraft.shift;
        }
        renderApp();
        return;
      }
      if (el.hasAttribute('data-emp-checkbox')) {
        state.employerDraft[el.getAttribute('data-emp-checkbox')] = el.checked;
        renderApp();
        return;
      }
    });

    document.addEventListener('input', (e) => {
      const el = e.target;

      if (el.id === 'salarySlider') {
        state.sliderSalary = Number(el.value) || 0;
        renderApp();
        const sl = document.getElementById('salarySlider');
        if (sl) sl.focus();
        return;
      }

      if (el.id === 'hourlyRateInput') {
        const val = Number(el.value);
        if (val >= SafePath.META.minHourlyWage) {
          state.hourlyRate = val;
          renderApp();
          const inp = document.getElementById('hourlyRateInput');
          if (inp) inp.focus();
        }
        return;
      }

      if (el.hasAttribute('data-number')) {
        const field = el.getAttribute('data-number');
        state.input[field] = Math.max(0, Number(el.value) || 0);
        persist();
        const res = SafePath.Engine.evaluate(state.input, state.sliderSalary);
        const bar = document.querySelector('.live-preview-bar');
        if (bar) {
          const vals = bar.querySelectorAll('.live-val');
          if (vals[0]) vals[0].textContent = `${res.hh.totalPeople} 人`;
          if (vals[1]) vals[1].textContent = 'NT$' + Math.round(res.hh.baselineTotalIncome).toLocaleString('zh-TW');
        }
        return;
      }

      if (el.hasAttribute('data-emp-field') && el.tagName === 'INPUT') {
        const f = el.getAttribute('data-emp-field');
        const pos = el.selectionStart;
        state.employerDraft[f] = el.value;
        renderApp();
        const nextEl = document.querySelector(`[data-emp-field="${f}"]`);
        if (nextEl) {
          nextEl.focus();
          try {
            if (nextEl.type !== 'number') nextEl.setSelectionRange(pos, pos);
          } catch (err) {}
        }
        return;
      }

      if (el.hasAttribute('data-emp-number')) {
        const f = el.getAttribute('data-emp-number');
        state.employerDraft[f] = Math.max(0, Number(el.value) || 0);
        renderApp();
        const nextEl = document.querySelector(`[data-emp-number="${f}"]`);
        if (nextEl) nextEl.focus();
        return;
      }
    });

    // B 端新增職缺送出（同時即時連動入口一與入口二！）
    document.addEventListener('submit', (e) => {
      if (e.target.id !== 'employerJobForm') return;
      e.preventDefault();

      const draft = state.employerDraft;
      const audit = SafePath.Employer.auditJobDraft(draft);
      if (!audit.passed) {
        showToast('請先修正自動合規審核標示的項目', 'red');
        return;
      }

      const isMonthly = draft.salaryType === 'monthly';
      const estMin = isMonthly
        ? Number(draft.salaryMin)
        : Math.round(Number(draft.hourlyRate) * Math.max(8, Number(draft.hoursPerWeek) - 4) * 4.33);
      const estMax = isMonthly
        ? Number(draft.salaryMax)
        : Math.round(Number(draft.hourlyRate) * Number(draft.hoursPerWeek) * 4.33);

      const highlights = (draft.highlightsText || '')
        .split(/[、,，\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const promoWeight =
        (draft.spotlight ? 95 : 25) + (draft.urgent ? 25 : 0) + (draft.esgPartner ? 15 : 0);

      const newJob = {
        id: 'job-' + Date.now(),
        title: draft.title.trim(),
        company: draft.company.trim(),
        countyId: draft.countyId,
        district: (draft.district || SafePath.getCountyById(draft.countyId).name).trim(),
        category: draft.category,
        salaryType: draft.salaryType,
        salaryMin: estMin,
        salaryMax: estMax,
        hourlyRate: isMonthly ? null : Number(draft.hourlyRate),
        hoursPerWeek: isMonthly ? 40 : Number(draft.hoursPerWeek),
        shift: draft.shift.trim() || '日班',
        shiftType: draft.shiftType || 'day',
        commute: draft.commute.trim() || '交通便利',
        commuteMinutes: 12,
        fullInsurance: true,
        govRegistered: Boolean(draft.govRegistered),
        grantEligible: Boolean(draft.govRegistered),
        esgPartner: Boolean(draft.esgPartner),
        spotlight: Boolean(draft.spotlight),
        urgent: Boolean(draft.urgent),
        promoWeight,
        highlights: highlights.length > 0 ? highlights : ['通過 116 年最低工資與足額投保審核'],
        views: 1,
        matchedUsersCount: Math.floor(18 + Math.random() * 20),
        postedAt: new Date().toISOString().slice(0, 10),
        auditStatus: 'approved',
        isNewlyPosted: true
      };

      state.jobs.unshift(newJob);
      state.employerDraft = SafePath.Employer.createDefaultDraft(state.input.countyId);
      persist();
      renderApp();

      openModal(`
        <div class="modal-header">
          <div>
            <span class="q-badge q-badge--green">✓ 合規審核通過・雙入口已即時同步</span>
            <h3>新職缺已同步上架至入口一與入口二！</h3>
          </div>
          <button type="button" class="modal-close" data-action="close-modal" aria-label="關閉">✕</button>
        </div>
        <div class="modal-body">
          <p class="modal-lead">
            <strong>${newJob.title}</strong>（${newJob.company}）已通過 116 年最低工資與反歧視審核！您可以立即切換檢視兩個入口的呈現差異：
          </p>
          <div class="cta-stack" style="margin-top:16px;">
            <button type="button" class="btn-primary btn-md" data-action="switch-view" data-view="seeker" data-page="10B">
              🟢 前往「入口一」檢視安全上限標綠結果 →
            </button>
            <button type="button" class="btn-outline btn-md" data-action="switch-view" data-view="seeker" data-page="explore">
              📌 前往「入口二」檢視推廣置頂／ESG 呈現 →
            </button>
            <button type="button" class="btn-ghost btn-md" data-action="close-modal">
              留在企業後台繼續管理
            </button>
          </div>
        </div>
      `);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    loadPersisted();
    bindEvents();
    renderApp();
  });

  SafePath.App = {
    state,
    renderApp,
    navigateToPage
  };
})(window);
