/**
 * 薪安導航 SafePath ESG — C 端雙入口互動流程
 * 入口一：福利精算 × 安心適配職缺通道（Page 0 ～ Page 10C；綠色安全標章 vs. 超標不標色）
 * 入口二：全站職缺探索平台（免試算直接瀏覽、付費置頂標示「推廣」、ESG 共融專區與自主篩選）
 */
(function (global) {
  'use strict';

  const SafePath = (global.SafePath = global.SafePath || {});

  function fmt(n) {
    return 'NT$' + Math.round(n).toLocaleString('zh-TW');
  }

  function glossaryBtn(key, label) {
    return `<button type="button" class="glossary-pill" data-glossary="${key}">? ${label || '白話解釋'}</button>`;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getStepMeta(page) {
    const map = {
      0: { label: '雙入口首頁', pct: 0 },
      1: { label: '入口一｜基礎試算 1/4', pct: 18 },
      2: { label: '入口一｜基礎試算 2/4', pct: 34 },
      3: { label: '入口一｜基礎試算 3/4', pct: 50 },
      4: { label: '入口一｜基礎試算 4/4', pct: 64 },
      5: { label: '入口一｜家戶排雷 1/4', pct: 74 },
      6: { label: '入口一｜家戶排雷 2/4', pct: 82 },
      7: { label: '入口一｜家戶排雷 3/4', pct: 90 },
      8: { label: '入口一｜家戶排雷 4/4', pct: 96 },
      9: { label: '入口一｜試算結果儀表板', pct: 100 },
      '10A': { label: '入口一｜公所專屬備件清單', pct: 100 },
      '10B': { label: '入口一｜安心適配職缺通道', pct: 100 },
      '10C': { label: '入口一｜邊緣戶急難救助資源', pct: 100 },
      explore: { label: '入口二｜全站職缺探索平台', pct: 100 }
    };
    return map[page] || map[0];
  }

  function renderLivePreviewBar(result) {
    const lightClass =
      result.statusLight === 'green'
        ? 'pill-green'
        : result.statusLight === 'amber'
        ? 'pill-amber'
        : 'pill-red';
    const lightText =
      result.statusLight === 'green'
        ? '安全區間'
        : result.statusLight === 'amber'
        ? '接近上限'
        : '需排雷／注意';

    return `
      <div class="live-preview-bar" role="status" aria-live="polite">
        <div class="live-preview-inner">
          <div class="live-metric">
            <span class="live-label">計算人口</span>
            <strong class="live-val">${result.hh.totalPeople} 人</strong>
          </div>
          <div class="live-divider"></div>
          <div class="live-metric">
            <span class="live-label">預估全戶月收</span>
            <strong class="live-val">${fmt(result.hh.baselineTotalIncome)}</strong>
          </div>
          <div class="live-divider"></div>
          <div class="live-metric">
            <span class="live-label">目前狀態</span>
            <span class="status-mini-pill ${lightClass}">${lightText}</span>
          </div>
        </div>
      </div>
    `;
  }

  function renderSponsorStrip() {
    return `
      <section class="sponsor-strip" aria-label="白名單民生品牌贊助版位">
        <div class="sponsor-strip-head">
          <span>🛡️ 白名單民生友善贊助</span>
          <small>與職缺列表完全視覺隔離・不使用個資精準投放・不影響職缺排序</small>
        </div>
        <div class="sponsor-grid">
          ${SafePath.WHITELIST_SPONSORS.map(
            (sp) => `
            <div class="sponsor-item">
              <span class="sponsor-cat">${escapeHtml(sp.category)}</span>
              <strong>${escapeHtml(sp.brand)}</strong>
              <p>${escapeHtml(sp.desc)}</p>
            </div>
          `
          ).join('')}
        </div>
      </section>
    `;
  }

  function render(state) {
    const input = state.input;
    const page = state.page;
    const result = SafePath.Engine.evaluate(input, state.sliderSalary);
    const stepMeta = getStepMeta(page);

    const isWideSeekerPage = page === 0 || page === 'explore';

    const topNav =
      page !== 0
        ? `
          <div class="seeker-subnav">
            <div class="seeker-subnav-row">
              <button type="button" class="btn-back" data-action="go-back">← 返回</button>
              <span class="step-label">${stepMeta.label}</span>
              <span class="privacy-badge">
                ${page === 'explore' ? '🔍 公開職缺池・可自主篩選排序' : '🔒 匿名試算・不留個資'}
              </span>
            </div>
            ${
              page !== 'explore'
                ? `<div class="progress-track"><div class="progress-fill" style="width:${stepMeta.pct}%"></div></div>`
                : ''
            }
          </div>
        `
        : '';

    let bodyHtml = '';
    switch (page) {
      case 0:
        bodyHtml = renderPage0(state);
        break;
      case 1:
        bodyHtml = renderPage1(input);
        break;
      case 2:
        bodyHtml = renderPage2(input);
        break;
      case 3:
        bodyHtml = renderPage3(input, result);
        break;
      case 4:
        bodyHtml = renderPage4(input, result);
        break;
      case 5:
        bodyHtml = renderPage5(input, result);
        break;
      case 6:
        bodyHtml = renderPage6(input, result);
        break;
      case 7:
        bodyHtml = renderPage7(input);
        break;
      case 8:
        bodyHtml = renderPage8(input);
        break;
      case 9:
        bodyHtml = renderPage9(state, result);
        break;
      case '10A':
        bodyHtml = renderPage10A(result);
        break;
      case '10B':
        bodyHtml = renderPage10B(state, result);
        break;
      case '10C':
        bodyHtml = renderPage10C(state, result);
        break;
      case 'explore':
        bodyHtml = renderExplorePage(state);
        break;
      default:
        bodyHtml = renderPage0(state);
    }

    const showLiveBar = typeof page === 'number' && page >= 3 && page <= 8;

    return `
      <div class="seeker-shell ${isWideSeekerPage ? 'seeker-shell--wide' : ''} ${showLiveBar ? 'has-live-bar' : ''}">
        ${topNav}
        <div class="seeker-card-flow">
          ${bodyHtml}
        </div>
        ${showLiveBar ? renderLivePreviewBar(result) : ''}
      </div>
    `;
  }

  /* ==================== Page 0｜雙入口首頁架構（對齊分頁四） ==================== */
  function renderPage0(state) {
    const totalJobs = (state.jobs || []).filter((j) => j.auditStatus === 'approved').length;
    const esgJobs = (state.jobs || []).filter((j) => j.auditStatus === 'approved' && j.esgPartner).length;

    return `
      <div class="dashboard-stack">
        <section class="page-card hero-card">
          <div class="hero-top-row">
            <span class="hero-tag">薪安導航 SafePath ESG｜116 年度最新各縣市標準</span>
            <span class="privacy-badge">🔒 求職者全程免費・先算後註冊</span>
          </div>
          <h1 class="page-title hero-title">先算清楚福利底線，再安心跨出上班第一步——每一分加薪都算得明白</h1>
          <p class="page-subtitle">
            首頁提供<strong>「雙入口分流」</strong>：擔心補助被砍的家庭請走<strong>入口一</strong>，30 秒匿名算出安全月薪上限並鎖定綠色安全職缺；一般求職者或想直接找工作可走<strong>入口二</strong>立即探索全站合規職缺。
          </p>

          <!-- 雙核心入口並排大卡片 -->
          <div class="dual-entry-grid">
            <!-- 入口一 -->
            <div class="entry-card entry-card--primary">
              <div class="entry-badge">入口一｜經濟弱勢與近貧家庭推薦</div>
              <h2 class="entry-title">🧮 福利精算 × 安心適配職缺通道</h2>
              <p class="entry-desc">
                給領有低收／中低收補助、擔心接工作會掉資格、或想試算申請資格的家庭。
              </p>
              <ul class="entry-bullets">
                <li><strong>純匿名免註冊試算：</strong>30 秒算出「保級安全月薪上限」與「福利懸崖」</li>
                <li><strong>綠色安全標章排序：</strong>不超過上限標示<strong>綠色</strong>置頂、超標<strong>不標色</strong>並附第 15 條免計提示（付費絕不買排名）</li>
                <li><strong>自主決定身分揭露：</strong>應徵時才註冊，由你決定是否揭露弱勢身分</li>
              </ul>
              <button type="button" class="btn-primary btn-lg" data-action="goto" data-page="1">
                進入入口一：30 秒免費算安全月薪 →
              </button>
            </div>

            <!-- 入口二 -->
            <div class="entry-card entry-card--explore">
              <div class="entry-badge entry-badge--blue">入口二｜一般求職者與開放職缺池</div>
              <h2 class="entry-title">🔍 全站職缺探索平台</h2>
              <p class="entry-desc">
                給一般民眾、無補助顧慮之近貧邊緣戶、或想免經計算器直接瀏覽全站工作機會者。
              </p>
              <ul class="entry-bullets">
                <li><strong>免計算器立即找工作：</strong>全站共 <strong>${totalJobs} 筆</strong> 通過 116 最低工資與足額投保審核職缺</li>
                <li><strong>ESG 共融友善專區：</strong>內含 <strong>${esgJobs} 筆</strong> ESG 共融認證企業職缺與僱用獎助指引</li>
                <li><strong>全方位自主篩選：</strong>依縣市、薪資、早／晚／彈性班別自由切換排序</li>
              </ul>
              <button type="button" class="btn-outline btn-lg" data-action="goto" data-page="explore">
                進入入口二：直接瀏覽全站職缺 →
              </button>
            </div>
          </div>
        </section>

        <!-- 迷你福利懸崖示意＋國際與台灣實證亮點 -->
        <section class="page-card">
          <div class="mini-cliff-header">
            <span>為什麼大家怕轉全職？看看「福利斷崖（Benefits Cliff）」</span>
            ${glossaryBtn('benefits-cliff', '白話解釋')}
          </div>
          ${SafePath.Chart.renderMiniCliffSvg()}
          <p class="mini-cliff-caption">
            例：臺灣省單親帶 2 孩，領 116 年最低工資 <strong>$30,900</strong> 仍在第 2 款安全綠燈區；但月薪落在 <strong>$32,596～$38,954</strong> 反而失去 $6,358 補助！審計部報告指出高達 <strong>97.29%</strong> 弱勢戶未曾使用第 15 條「收入免計」保障——薪安導航幫你一次算清楚。
          </p>

          <div class="trust-grid">
            <div class="trust-item">
              <span class="trust-icon">🔒</span>
              <div>
                <strong>雙階段個資最小化</strong>
                <p>試算於本機即時運算不存資料庫，應徵才決定是否揭露身分</p>
              </div>
            </div>
            <div class="trust-item">
              <span class="trust-icon">🏛️</span>
              <div>
                <strong>雙向銜接公立就服中心</strong>
                <p>引導勞資雙方赴就服機構登記，合法對接每月 1.1 萬僱用獎助</p>
              </div>
            </div>
            <div class="trust-item">
              <span class="trust-icon">🌿</span>
              <div>
                <strong>雙軌倫理防火牆</strong>
                <p>入口一不賣排名、入口二推廣置頂透明標示，守護求職安全</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  /* ==================== 入口二｜全站職缺探索平台（對齊分頁四第三章三） ==================== */
  function renderExplorePage(state) {
    const f = state.exploreFilter || {
      countyId: 'all',
      minSalary: 0,
      shiftType: 'all',
      category: 'all',
      esgOnly: false,
      sortBy: 'promo' // promo | salary_desc | commute_asc
    };

    const allJobs = (state.jobs || []).filter((j) => j.auditStatus === 'approved');

    const filtered = allJobs.filter((j) => {
      if (f.countyId !== 'all' && j.countyId !== f.countyId) return false;
      if (f.minSalary > 0 && j.salaryMax < f.minSalary) return false;
      if (f.shiftType !== 'all' && j.shiftType !== f.shiftType) return false;
      if (f.category !== 'all' && j.category !== f.category) return false;
      if (f.esgOnly && !j.esgPartner) return false;
      return true;
    });

    // 入口二排序：預設依付費置頂／推廣權重排序，用戶亦可隨時改為薪資高到低或距離最近
    filtered.sort((a, b) => {
      if (f.sortBy === 'salary_desc') {
        return b.salaryMax - a.salaryMax;
      }
      if (f.sortBy === 'commute_asc') {
        return (a.commuteMinutes || 20) - (b.commuteMinutes || 20);
      }
      // 預設：付費置頂優先 -> 推廣權重 -> 最新刊登
      if (Boolean(a.spotlight) !== Boolean(b.spotlight)) return a.spotlight ? -1 : 1;
      if ((b.promoWeight || 0) !== (a.promoWeight || 0)) return (b.promoWeight || 0) - (a.promoWeight || 0);
      return b.postedAt.localeCompare(a.postedAt);
    });

    const countyOpts = SafePath.COUNTIES.map(
      (c) => `<option value="${c.id}" ${f.countyId === c.id ? 'selected' : ''}>${c.name}</option>`
    ).join('');

    return `
      <div class="dashboard-stack">
        <section class="page-card explore-hero-card">
          <div class="title-with-glossary">
            <span class="q-badge q-badge--blue">入口二｜全站職缺探索平台（不依福利資格強制變色）</span>
            ${glossaryBtn('esg-partner', '什麼是 ESG 共融認證企業？')}
          </div>
          <h1 class="page-title">直接探索全站合規職缺（共 ${filtered.length} 筆）</h1>
          <p class="page-subtitle">
            全站職缺皆已通過 <strong>116 年最低工資（$30,900／時薪 $205）與足額投保</strong> 審核。此入口開放所有求職者自主搜尋，付費置頂與急徵皆透明標示「推廣」，您可隨時切換為薪資或距離排序。
          </p>

          <!-- 貼心分流提示條 -->
          <div class="explore-cross-banner">
            <span>🛡️ 有低收或中低收補助資格、擔心薪水超標影響補助嗎？</span>
            <button type="button" class="mini-chip-btn" data-action="goto" data-page="1">
              改走入口一：30 秒算出綠色安全上限 →
            </button>
          </div>

          <!-- 全方位自主篩選列 -->
          <div class="explore-filters-grid">
            <div>
              <label class="form-label" for="expCounty">縣市區域</label>
              <select id="expCounty" class="form-select" data-explore-filter="countyId">
                <option value="all">全臺各縣市</option>
                ${countyOpts}
              </select>
            </div>
            <div>
              <label class="form-label" for="expSalary">期望月薪門檻</label>
              <select id="expSalary" class="form-select" data-explore-filter="minSalary">
                <option value="0" ${f.minSalary === 0 ? 'selected' : ''}>不限薪資</option>
                <option value="31000" ${f.minSalary === 31000 ? 'selected' : ''}>月薪 $31,000 以上</option>
                <option value="35000" ${f.minSalary === 35000 ? 'selected' : ''}>月薪 $35,000 以上</option>
                <option value="40000" ${f.minSalary === 40000 ? 'selected' : ''}>月薪 $40,000 以上</option>
              </select>
            </div>
            <div>
              <label class="form-label" for="expShift">班別篩選</label>
              <select id="expShift" class="form-select" data-explore-filter="shiftType">
                <option value="all" ${f.shiftType === 'all' ? 'selected' : ''}>全部班別</option>
                <option value="day" ${f.shiftType === 'day' ? 'selected' : ''}>早班／日班</option>
                <option value="evening" ${f.shiftType === 'evening' ? 'selected' : ''}>晚班／輪班</option>
                <option value="flex" ${f.shiftType === 'flex' ? 'selected' : ''}>彈性排班</option>
              </select>
            </div>
            <div>
              <label class="form-label" for="expCat">產業類別</label>
              <select id="expCat" class="form-select" data-explore-filter="category">
                <option value="all" ${f.category === 'all' ? 'selected' : ''}>全部產業</option>
                ${['連鎖餐飲', '清潔物業', '物流理貨', '零售超商', '餐飲製造']
                  .map((c) => `<option value="${c}" ${f.category === c ? 'selected' : ''}>${c}</option>`)
                  .join('')}
              </select>
            </div>
          </div>

          <div class="explore-toolbar">
            <label class="esg-toggle-pill ${f.esgOnly ? 'is-on' : ''}">
              <input type="checkbox" data-explore-checkbox="esgOnly" ${f.esgOnly ? 'checked' : ''} />
              <span>🌿 只看 ESG 共融認證企業</span>
            </label>

            <div class="sort-pills">
              <span>排序方式：</span>
              <button type="button" class="filter-pill ${f.sortBy === 'promo' ? 'active' : ''}" data-action="set-explore-sort" data-sort="promo">精選推廣優先</button>
              <button type="button" class="filter-pill ${f.sortBy === 'salary_desc' ? 'active' : ''}" data-action="set-explore-sort" data-sort="salary_desc">薪資由高到低</button>
              <button type="button" class="filter-pill ${f.sortBy === 'commute_asc' ? 'active' : ''}" data-action="set-explore-sort" data-sort="commute_asc">通勤距離最近</button>
            </div>
          </div>
        </section>

        <!-- 入口二職缺卡片清單（不套用個人安全上限變色） -->
        <section class="job-group-section">
          ${
            filtered.length > 0
              ? filtered.map((job) => renderExploreJobCard(job, state)).join('')
              : `<div class="page-card empty-state">目前篩選條件下尚無職缺，請放寬縣市、薪資或班別條件再試！</div>`
          }
        </section>

        <!-- 白名單民生贊助固定版位（與職缺列表完全隔離） -->
        ${renderSponsorStrip()}
      </div>
    `;
  }

  function renderExploreJobCard(job, state) {
    const alreadyApplied = (state.appliedJobIds || []).includes(job.id);
    const salaryText =
      job.salaryType === 'hourly'
        ? `時薪 $${job.hourlyRate}（預估月薪 $${job.salaryMin.toLocaleString()} ～ $${job.salaryMax.toLocaleString()}）`
        : `月薪 $${job.salaryMin.toLocaleString()} ～ $${job.salaryMax.toLocaleString()}`;

    return `
      <article class="job-card job-card--neutral ${job.spotlight ? 'job-card--spotlight' : ''}">
        <div class="job-card-top">
          <div class="job-badges">
            ${job.spotlight ? `<span class="badge-promo">📌 推廣置頂</span>` : ''}
            ${job.urgent ? `<span class="badge-urgent">🔥 急徵</span>` : ''}
            ${job.esgPartner ? `<span class="badge-esg">🌿 ESG 共融認證企業</span>` : ''}
            ${job.govRegistered ? `<span class="badge-gov">🏛️ 支援僱用獎助</span>` : ''}
            ${job.isNewlyPosted ? `<span class="badge-new">✨ 企業剛上架</span>` : ''}
          </div>
          <span class="job-cat">${escapeHtml(job.category)}</span>
        </div>

        <h3 class="job-title">${escapeHtml(job.title)}</h3>
        <div class="job-company">${escapeHtml(job.company)} ・ ${escapeHtml(job.district)}</div>

        <div class="job-salary salary-neutral">${salaryText}</div>

        <div class="job-meta-grid">
          <span>🕒 ${escapeHtml(job.shift)}</span>
          <span>🛵 ${escapeHtml(job.commute)}</span>
          <span>✅ 116 年足額勞健保核對通過</span>
        </div>

        <ul class="job-highlights">
          ${(job.highlights || []).map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
        </ul>

        ${
          job.govRegistered
            ? `<div class="job-neutral-note">🏛️ 此職缺已於公立就業服務中心辦理求才登記；若您符合失業滿 30 日之特定對象或中高齡條件，可先至就服中心登記領取推介卡。</div>`
            : ''
        }

        <div class="job-card-footer">
          <span class="job-posted">刊登日：${escapeHtml(job.postedAt)}</span>
          ${
            alreadyApplied
              ? `<button type="button" class="btn-applied" disabled>✓ 已投遞履歷（交由企業與您聯繫）</button>`
              : `<button type="button" class="btn-outline-apply" data-action="open-explore-apply" data-job-id="${job.id}">
                  立即投遞履歷 →
                </button>`
          }
        </div>
      </article>
    `;
  }

  /* ==================== Page 1（Q1）｜戶籍地與居住要件 ==================== */
  function renderPage1(input) {
    const groups = {};
    SafePath.COUNTIES.forEach((c) => {
      if (!groups[c.group]) groups[c.group] = [];
      groups[c.group].push(c);
    });

    const optionsHtml = Object.keys(groups)
      .map((grp) => {
        const opts = groups[grp]
          .map((c) => {
            const suffix = c.pilot
              ? `（116 年低收標準 $${c.minLiving.toLocaleString()}）`
              : `（標準 $${c.minLiving.toLocaleString()}・規則建置中可模擬試算）`;
            return `<option value="${c.id}" ${input.countyId === c.id ? 'selected' : ''}>${c.name}${suffix}</option>`;
          })
          .join('');
        return `<optgroup label="${grp}">${opts}</optgroup>`;
      })
      .join('');

    const county = SafePath.getCountyById(input.countyId);

    return `
      <section class="page-card">
        <span class="q-badge">入口一・基礎快篩第 1 題</span>
        <h2 class="page-title">請問你們家的「戶籍」設在哪一個縣市？</h2>
        <p class="page-subtitle">
          政府審查是看<strong>「戶籍地」</strong>的標準（即使現在在外地租屋工作或讀書也一樣）。
        </p>

        <div class="form-group">
          <label class="form-label" for="countySelect">選擇戶籍縣市</label>
          <select id="countySelect" class="form-select" data-field="countyId">
            ${optionsHtml}
          </select>
          <div class="county-quick-info">
            <span>📌 <strong>${county.name}</strong> 116 年最低生活費：<strong>$${county.minLiving.toLocaleString()}</strong>／人／月</span>
            <span>中低收標準（1.5倍）：<strong>$${Math.floor(county.minLiving * 1.5).toLocaleString()}</strong>／人／月</span>
          </div>
        </div>

        <label class="check-card ${input.resided183Days ? 'is-checked' : 'is-warn'}">
          <input type="checkbox" data-checkbox="resided183Days" ${input.resided183Days ? 'checked' : ''} />
          <div>
            <strong>最近一年在國內實際居住超過 183 天</strong>
            <p>政府規定須符合國內居住天數要件，才能申請或維持低收／中低收資格。</p>
          </div>
        </label>

        ${
          !input.resided183Days
            ? `
            <div class="alert-box alert-red">
              <strong>⚠️ 居住要件提醒：</strong>依《社會救助法》第 4 條，最近一年須在國內實際居住滿 183 天才符合申請資格。您仍可繼續試算，系統將在結果頁為您轉介不限此條件的民間急難資源。
            </div>
          `
            : ''
        }

        <div class="info-note-box">
          <strong>📌 規則更新提醒（116 年最新標準）：</strong>
          目前採用 116 年最新公告標準。立法院正審議《社會救助法》修法（如放寬虛擬所得與未同住親屬計算），新制三讀公告後本系統將於 30 天內同步更新並提供新舊制對照。
        </div>

        <div class="cta-row">
          <button type="button" class="btn-primary btn-lg" data-action="goto" data-page="2">
            下一步：選擇目前資格 →
          </button>
        </div>
      </section>
    `;
  }

  /* ==================== Page 2（Q2）｜社福身分與試算目的分流 ==================== */
  function renderPage2(input) {
    const isLow = ['low_1', 'low_2', 'low_3', 'low_unsure'].includes(input.currentStatus);
    const isMid = input.currentStatus === 'mid_low';
    const isNone = input.currentStatus === 'none';

    return `
      <section class="page-card">
        <span class="q-badge">入口一・基礎快篩第 2 題</span>
        <h2 class="page-title">你們家目前有政府核定的補助資格嗎？</h2>
        <p class="page-subtitle">
          選擇現況，系統會自動切換「保級試算」或「新申請評估」模式。
        </p>

        <div class="choice-stack">
          <div class="choice-card ${isLow ? 'is-selected' : ''}" data-action="select-status" data-status="${isLow ? input.currentStatus : 'low_2'}">
            <div class="choice-head">
              <span class="choice-icon">🛡️</span>
              <div>
                <strong>低收入戶（想保住補助不掉款）</strong>
                <p>試算保住家庭生活補助、兒童補助、健保與學費全額減免的安全薪資</p>
              </div>
            </div>
            ${
              isLow
                ? `
                <div class="sub-chip-group" data-stop-prop="true">
                  <div class="sub-chip-label">請點選你們家的低收款別：</div>
                  <div class="sub-chips">
                    <button type="button" class="sub-chip ${input.currentStatus === 'low_1' ? 'active' : ''}" data-action="select-status" data-status="low_1">第 1 款</button>
                    <button type="button" class="sub-chip ${input.currentStatus === 'low_2' ? 'active' : ''}" data-action="select-status" data-status="low_2">第 2 款</button>
                    <button type="button" class="sub-chip ${input.currentStatus === 'low_3' ? 'active' : ''}" data-action="select-status" data-status="low_3">第 3 款</button>
                    <button type="button" class="sub-chip ${input.currentStatus === 'low_unsure' ? 'active' : ''}" data-action="select-status" data-status="low_unsure">我不確定哪一款</button>
                  </div>
                  ${
                    input.currentStatus === 'low_unsure'
                      ? '<p class="sub-hint">💡 沒關係！結果頁會同時並列「第 2 款」與「第 3 款」兩條安全薪資門檻讓你對照。</p>'
                      : ''
                  }
                </div>
              `
                : ''
            }
          </div>

          <div class="choice-card ${isMid ? 'is-selected' : ''}" data-action="select-status" data-status="mid_low">
            <div class="choice-head">
              <span class="choice-icon">📘</span>
              <div>
                <strong>中低收入戶（保住健保 50% 與學雜費 60% 減免）</strong>
                <p>鎖定最低生活費 1.5 倍門檻，換算年度隱形福利價值</p>
              </div>
            </div>
          </div>

          <div class="choice-card ${isNone ? 'is-selected' : ''}" data-action="select-status" data-status="none">
            <div class="choice-head">
              <span class="choice-icon">🧭</span>
              <div>
                <strong>目前沒有資格（新申請評估／找其他救助資源）</strong>
                <p>幫家裡一次檢查能否申請第 1～3 款低收、中低收，或配對民間急難資源</p>
              </div>
            </div>
          </div>
        </div>

        <div class="cta-row">
          <button type="button" class="btn-primary btn-lg" data-action="goto" data-page="3">
            下一步：計算全家人口與收入 →
          </button>
        </div>
      </section>
    `;
  }

  /* ==================== Page 3（Q3）｜應計算人口與全戶收入 ==================== */
  function renderPage3(input) {
    const otherUnemp = Math.max(0, (Number(input.adults16to64) || 0) - (Number(input.adults16to64Working) || 0));

    return `
      <section class="page-card">
        <span class="q-badge">入口一・基礎快篩第 3 題</span>
        <div class="title-with-glossary">
          <h2 class="page-title">算算看全家總共有幾口人？</h2>
          ${glossaryBtn('counted-members', '誰會被算進來？')}
        </div>

        <div class="alert-box alert-amber">
          <strong>⚠️ 注意：</strong>審查會把「沒住在一起」的父母、配偶、小孩也算進來（如果失聯或沒給扶養費，下一階段排雷可以幫你排除）。
        </div>

        <div class="section-box">
          <div class="section-box-title">一、申請人本人（你自己）</div>
          <div class="form-label">你的年齡區間</div>
          <div class="segmented-row">
            <button type="button" class="seg-btn ${input.selfAge === '16_64' ? 'active' : ''}" data-action="set-field" data-field="selfAge" data-value="16_64">16～64 歲</button>
            <button type="button" class="seg-btn ${input.selfAge === '65_plus' ? 'active' : ''}" data-action="set-field" data-field="selfAge" data-value="65_plus">65 歲以上</button>
            <button type="button" class="seg-btn ${input.selfAge === 'under_15' ? 'active' : ''}" data-action="set-field" data-field="selfAge" data-value="under_15">15 歲以下</button>
          </div>

          ${
            input.selfAge === '16_64'
              ? `
              <div class="form-label" style="margin-top:14px;">你目前的就業或就學狀態 ${glossaryBtn('virtual-income', '什麼是虛擬所得？')}</div>
              <div class="radio-stack">
                <label class="radio-card ${input.selfWorkStatus === 'working' ? 'is-selected' : ''}">
                  <input type="radio" name="selfWorkStatus" value="working" data-field="selfWorkStatus" ${input.selfWorkStatus === 'working' ? 'checked' : ''} />
                  <div class="radio-body">
                    <strong>目前有工作（含正職、打工、兼職）</strong>
                    ${
                      input.selfWorkStatus === 'working'
                        ? `
                        <div class="inline-input-row">
                          <span>每月實際薪水大約</span>
                          <input type="number" min="0" step="500" class="num-input" data-number="selfMonthlySalary" value="${input.selfMonthlySalary}" />
                          <span>元</span>
                        </div>
                      `
                        : ''
                    }
                  </div>
                </label>

                <label class="radio-card ${input.selfWorkStatus === 'day_student' ? 'is-selected' : ''}">
                  <input type="radio" name="selfWorkStatus" value="day_student" data-field="selfWorkStatus" ${input.selfWorkStatus === 'day_student' ? 'checked' : ''} />
                  <div class="radio-body">
                    <strong>25 歲以下「日間部」在學學生</strong>
                    <p>依法標記無工作能力，免計虛擬所得（夜校／進修部請選下一項）。</p>
                  </div>
                </label>

                <label class="radio-card ${input.selfWorkStatus === 'unemployed' ? 'is-selected' : ''}">
                  <input type="radio" name="selfWorkStatus" value="unemployed" data-field="selfWorkStatus" ${input.selfWorkStatus === 'unemployed' ? 'checked' : ''} />
                  <div class="radio-body">
                    <strong>目前無工作（找工作中、在家照顧家人或讀夜校／進修部）</strong>
                    <p class="hint-amber">暫計 116 年虛擬所得 <strong>$30,900／月</strong>（若有照顧幼童、身障或懷孕，稍後排雷題可幫你減免）。</p>
                  </div>
                </label>
              </div>
            `
              : `<p class="hint-green" style="margin-top:10px;">✓ 15 歲以下或 65 歲以上依法無工作能力，免計虛擬所得。</p>`
          }
        </div>

        <div class="section-box">
          <div class="section-box-title">二、扣除你自己，其他應計算家人人數</div>

          ${renderCounterRow('kidsUnder15', '15 歲以下小孩', '無工作能力，不計收入（低收可領兒童補助）', input.kidsUnder15, 0, 10)}

          ${renderCounterRow(
            'dayStudents16to25',
            '16～25 歲「日間部」在學子女',
            '<span class="text-danger-bold">⚠️ 夜校、進修部、在職專班、空中大學請算在下一欄！</span>',
            input.dayStudents16to25,
            0,
            8
          )}

          ${renderCounterRow(
            'adults16to64',
            '16～64 歲「沒讀日間部」的家人',
            '含配偶、父母、成年子女（先算進去，失聯者於下一階段排除）',
            input.adults16to64,
            0,
            10
          )}

          ${
            input.adults16to64 > 0
              ? `
              <div class="sub-panel">
                ${renderCounterRow(
                  'adults16to64Working',
                  `這 ${input.adults16to64} 位當中，有幾位目前有實際工作？`,
                  otherUnemp > 0
                    ? `其餘 <strong>${otherUnemp} 位未就業</strong>暫按 116 年最低工資設算虛擬所得（$${(otherUnemp * SafePath.META.minMonthlyWage).toLocaleString()}／月）`
                    : '皆有實際工作，不計虛擬所得',
                  input.adults16to64Working,
                  0,
                  input.adults16to64
                )}
                ${
                  input.adults16to64Working > 0
                    ? `
                    <div class="inline-input-row" style="margin-top:10px;">
                      <span>有工作的家人，每月薪水加起來大約</span>
                      <input type="number" min="0" step="1000" class="num-input" data-number="adults16to64TotalWage" value="${input.adults16to64TotalWage}" />
                      <span>元</span>
                    </div>
                  `
                    : ''
                }
              </div>
            `
              : ''
          }

          ${renderCounterRow('elders65Plus', '65 歲以上長輩（父母、祖父母）', '無工作能力，免計虛擬所得', input.elders65Plus, 0, 6)}
        </div>

        <details class="collapsible-box" ${input.nonWageIncome > 0 ? 'open' : ''}>
          <summary>＋ 全家每月有沒有領其他固定津貼或退休金？（點此展開）</summary>
          <div class="collapsible-body">
            <p class="small-desc">
              包含：老農津貼（$8,110／人）、國民年金、勞保年金、退休俸、前配偶扶養費或房租收入。<br />
              <strong>※ 原本領的低收生活補助、育兒津貼、租屋補助「不用」算進去。</strong>
            </p>
            <div class="inline-input-row">
              <span>每月合計約</span>
              <input type="number" min="0" step="500" class="num-input" data-number="nonWageIncome" value="${input.nonWageIncome}" />
              <span>元</span>
            </div>
            <div class="quick-add-row">
              <button type="button" class="mini-chip-btn" data-action="add-nonwage" data-amount="8110">＋ 加 1 位老農津貼 ($8,110)</button>
              <button type="button" class="mini-chip-btn" data-action="add-nonwage" data-amount="4049">＋ 加國民年金參考 ($4,049)</button>
            </div>
          </div>
        </details>

        <div class="info-note-box">
          <strong>💡 審查落差提醒：</strong>
          公所審查是調閱「前一年國稅局報稅資料」加上「最新勞保投保薪資」。若你剛換工作、薪資波動或領有年終獎金，實際核定金額仍以公所調閱之最新財稅清單為準。
        </div>

        <div class="cta-row">
          <button type="button" class="btn-primary btn-lg" data-action="goto" data-page="4">
            下一步：檢查存款與房子 →
          </button>
        </div>
      </section>
    `;
  }

  function renderCounterRow(field, title, descHtml, val, min, max) {
    return `
      <div class="counter-row">
        <div class="counter-info">
          <div class="counter-title">${title}</div>
          <div class="counter-desc">${descHtml}</div>
        </div>
        <div class="counter-ctrl">
          <button type="button" class="cnt-btn" data-action="step-counter" data-field="${field}" data-delta="-1" data-min="${min}" data-max="${max}" ${val <= min ? 'disabled' : ''}>－</button>
          <span class="cnt-val">${val}</span>
          <button type="button" class="cnt-btn" data-action="step-counter" data-field="${field}" data-delta="1" data-min="${min}" data-max="${max}" ${val >= max ? 'disabled' : ''}>＋</button>
        </div>
      </div>
    `;
  }

  /* ==================== Page 4（Q4）｜動產雙軌與不動產快篩 ==================== */
  function renderPage4(input, result) {
    const people = result.hh.totalPeople;
    const lowWan = ((SafePath.META.lowIncomeAssetPerPerson * people) / 10000).toFixed(1).replace(/\.0$/, '');
    const midWan = ((SafePath.META.midLowAssetPerPerson * people) / 10000).toFixed(1).replace(/\.0$/, '');
    const showMidOption = input.currentStatus === 'mid_low' || input.currentStatus === 'none';

    return `
      <section class="page-card">
        <span class="q-badge">入口一・基礎快篩第 4 題</span>
        <div class="title-with-glossary">
          <h2 class="page-title">最後一題！家裡目前的存款跟房子狀況是？</h2>
          ${glossaryBtn('assessed-value', '什麼是公告現值？')}
        </div>

        <div class="section-box">
          <div class="section-box-title">一、全戶存款、股票、基金加總（依目前 ${people} 口人自動算出門檻）</div>
          <div class="asset-threshold-pills">
            <span class="pill-teal">低收上限：${lowWan} 萬元</span>
            <span class="pill-blue">中低收上限（1.5倍）：${midWan} 萬元</span>
          </div>

          <div class="radio-stack" style="margin-top:12px;">
            <label class="radio-card ${input.assetBracket === 'under_low' ? 'is-selected' : ''}">
              <input type="radio" name="assetBracket" value="under_low" data-field="assetBracket" ${input.assetBracket === 'under_low' ? 'checked' : ''} />
              <div class="radio-body">
                <strong>合計在 ${lowWan} 萬元以內</strong>
                ${
                  input.assetBracket === 'under_low'
                    ? `
                    <div class="inline-input-row">
                      <span>目前大約存了</span>
                      <input type="number" min="0" step="1" class="num-input" data-number="savingsWan" value="${input.savingsWan}" />
                      <span>萬元（用來算還能再存多少預備金）</span>
                    </div>
                  `
                    : ''
                }
              </div>
            </label>

            ${
              showMidOption
                ? `
                <label class="radio-card ${input.assetBracket === 'between_low_mid' ? 'is-selected' : ''}">
                  <input type="radio" name="assetBracket" value="between_low_mid" data-field="assetBracket" ${input.assetBracket === 'between_low_mid' ? 'checked' : ''} />
                  <div class="radio-body">
                    <strong>介於 ${lowWan} ～ ${midWan} 萬元之間（超過低收、但符合中低收）</strong>
                    ${
                      input.assetBracket === 'between_low_mid'
                        ? `
                        <div class="inline-input-row">
                          <span>目前大約存了</span>
                          <input type="number" min="0" step="1" class="num-input" data-number="savingsWan" value="${input.savingsWan}" />
                          <span>萬元</span>
                        </div>
                      `
                        : ''
                    }
                  </div>
                </label>
              `
                : ''
            }

            <label class="radio-card ${input.assetBracket === 'over_limit' ? 'is-selected' : ''}">
              <input type="radio" name="assetBracket" value="over_limit" data-field="assetBracket" ${input.assetBracket === 'over_limit' ? 'checked' : ''} />
              <div class="radio-body"><strong>已經超過上述上限</strong></div>
            </label>

            <label class="radio-card ${input.assetBracket === 'unsure' ? 'is-selected' : ''}">
              <input type="radio" name="assetBracket" value="unsure" data-field="assetBracket" ${input.assetBracket === 'unsure' ? 'checked' : ''} />
              <div class="radio-body">
                <strong>不清楚家人的存款</strong>
                <p>系統先暫以合格試算，並提醒送件前向國稅局或銀行確認。</p>
              </div>
            </label>
          </div>
        </div>

        <div class="section-box">
          <div class="section-box-title">二、全戶名下的房屋或土地</div>
          <div class="radio-stack">
            <label class="radio-card ${input.realEstate === 'none' ? 'is-selected' : ''}">
              <input type="radio" name="realEstate" value="none" data-field="realEstate" ${input.realEstate === 'none' ? 'checked' : ''} />
              <div class="radio-body"><strong>完全沒有（租屋或借住）</strong></div>
            </label>
            <label class="radio-card ${input.realEstate === 'one_home' ? 'is-selected' : ''}">
              <input type="radio" name="realEstate" value="one_home" data-field="realEstate" ${input.realEstate === 'one_home' ? 'checked' : ''} />
              <div class="radio-body"><strong>只有 1 間全家人自住的房子</strong></div>
            </label>
            <label class="radio-card ${input.realEstate === 'two_or_more' ? 'is-selected' : ''}">
              <input type="radio" name="realEstate" value="two_or_more" data-field="realEstate" ${input.realEstate === 'two_or_more' ? 'checked' : ''} />
              <div class="radio-body">
                <strong>有 2 筆以上房子或土地（含繼承持分）</strong>
                <p>即使只是鄉下賣不掉的共有祖產持分，也請選這項。</p>
              </div>
            </label>
          </div>
        </div>

        <div class="alert-box alert-amber">
          <strong>⚠️ 常見卡關提醒：</strong>
          ① <strong>存款以外的動產</strong>：儲蓄險保單價值準備金、股票基金、部分汽車也會計入動產；
          ② <strong>不動產估價</strong>：政府是看「土地公告現值＋房屋評定現值」（非市價），就算只是跟親戚共同繼承、賣不掉的鄉下土地持分，一樣會算進總額喔！
        </div>

        ${
          result.canSkipPhase2
            ? `
            <div class="logic-gate-banner">
              <strong>✨ 系統快篩通過：</strong>你們家目前無未就業成人且距離門檻空間充裕，可直接跳轉結果頁，或繼續檢查 4 題家戶排雷以防萬一！
            </div>
            <div class="cta-stack">
              <button type="button" class="btn-primary btn-lg" data-action="goto" data-page="9">
                直接看試算結果與福利斷崖圖 →
              </button>
              <button type="button" class="btn-outline btn-md" data-action="goto" data-page="5">
                仍要檢查「家戶地雷排除」（4 題）
              </button>
            </div>
          `
            : `
            <div class="cta-row">
              <button type="button" class="btn-primary btn-lg" data-action="goto" data-page="5">
                下一步：幫家裡排除隱藏地雷 →
              </button>
            </div>
          `
        }
      </section>
    `;
  }

  /* ==================== Page 5（排雷 Q5）｜失聯親屬排除 ==================== */
  function renderPage5(input, result) {
    const hasExcluded = input.excludedEstrangedCount > 0;
    const maxExcludable = Math.min(4, Math.max(0, result.hh.rawTotalPeople - 1));

    return `
      <section class="page-card">
        <span class="q-badge q-badge--amber">家戶排雷 1/4（社救法第 5 條第 3 項第 9 款）</span>
        <h2 class="page-title">剛剛算進去的父母、前配偶或親屬中，有沒有「失聯多年、完全沒給扶養費，或有家暴紀錄」的人？</h2>

        ${
          hasExcluded
            ? `
            <div class="recalc-badge-animate">
              ✓ 已模擬排除 <strong>${result.hh.actualExcluded} 人</strong> 計算！目前計算人口 <strong>${result.hh.totalPeople} 人</strong>，有工作能力比例重算為 <strong>${result.hh.workCapableCount}/${result.hh.totalPeople}</strong>（${result.hh.passesCat2WorkRatio ? '符合第 2 款 ≤ 1/3 條件！' : '超過 1/3，對標第 3 款'}），安全月薪上限已即時更新！
            </div>
          `
            : ''
        }

        <div class="choice-stack">
          <div class="choice-card ${hasExcluded ? 'is-selected' : ''}" data-action="set-estranged" data-count="${hasExcluded ? input.excludedEstrangedCount : (maxExcludable > 0 ? 1 : 0)}">
            <div class="choice-head">
              <span class="choice-icon">✂️</span>
              <div>
                <strong>有這樣的人（幫我模擬排除計算）</strong>
                <p>排除失聯或未扶養親屬後，可避免對方收入或虛擬所得拉高全家平均。</p>
              </div>
            </div>
            ${
              hasExcluded
                ? `
                <div class="sub-chip-group" data-stop-prop="true">
                  <div class="sub-chip-label">要排除幾位親屬？（最多可排除 ${maxExcludable} 位）</div>
                  <div class="sub-chips">
                    ${[1, 2, 3, 4]
                      .filter((n) => n <= Math.max(1, maxExcludable))
                      .map(
                        (n) =>
                          `<button type="button" class="sub-chip ${input.excludedEstrangedCount === n ? 'active' : ''}" data-action="set-estranged" data-count="${n}" ${n > maxExcludable ? 'disabled' : ''}>排除 ${n} 位</button>`
                      )
                      .join('')}
                  </div>
                </div>
              `
                : ''
            }
          </div>

          <div class="choice-card ${!hasExcluded ? 'is-selected' : ''}" data-action="set-estranged" data-count="0">
            <div class="choice-head">
              <span class="choice-icon">🤝</span>
              <div>
                <strong>沒有，都有正常往來</strong>
                <p>維持原家庭人口數計算。</p>
              </div>
            </div>
          </div>
        </div>

        <div class="info-note-box">
          <strong>⚖️ 排除條件說明：</strong>
          系統會幫你試算「排除後的理想上限」，但實務上必須經過<strong>社工實地訪視評估</strong>才能成立；部分縣市可能會要求提供警政失蹤協尋紀錄、保護令或法院裁定，並非填表就自動扣除。
        </div>

        <div class="cta-row">
          <button type="button" class="btn-primary btn-lg" data-action="next-from-q5">下一步 →</button>
        </div>
      </section>
    `;
  }

  /* ==================== Page 6（排雷 Q6）｜虛擬所得豁免精算 ==================== */
  function renderPage6(input, result) {
    const pool = result.hh.totalUnemployed16to64;
    const hasNone =
      Number(input.exemptPregnant) === 0 &&
      Number(input.exemptSevereDisability) === 0 &&
      Number(input.exemptMildDisability) === 0 &&
      !input.exemptCaregiver;

    return `
      <section class="page-card">
        <span class="q-badge q-badge--amber">家戶排雷 2/4（社救法第 5-1、5-3 條）</span>
        <h2 class="page-title">家裡 16～64 歲沒有工作的家人（共 ${pool} 位）中，有沒有人是因為「以下原因」才沒辦法上班？</h2>
        <p class="page-subtitle">
          符合法定條件可將「虛擬所得（$30,900）」降為 <strong>$0</strong> 或 <strong>70% 折算（$21,630）</strong>！
        </p>

        <div class="exempt-stack">
          <div class="exempt-card ${input.exemptPregnant > 0 ? 'is-selected' : ''}">
            <div class="exempt-top">
              <div>
                <strong>🤰 懷孕中（或產後兩個月內）</strong>
                <p>虛擬所得降為 <strong>$0</strong></p>
              </div>
              <div class="counter-ctrl">
                <button type="button" class="cnt-btn" data-action="step-counter" data-field="exemptPregnant" data-delta="-1" data-min="0" data-max="${pool}" ${input.exemptPregnant <= 0 ? 'disabled' : ''}>－</button>
                <span class="cnt-val">${input.exemptPregnant}</span>
                <button type="button" class="cnt-btn" data-action="step-counter" data-field="exemptPregnant" data-delta="1" data-min="0" data-max="${pool}" ${input.exemptPregnant >= pool ? 'disabled' : ''}>＋</button>
              </div>
            </div>
          </div>

          <div class="exempt-card ${input.exemptSevereDisability > 0 || input.exemptMildDisability > 0 ? 'is-selected' : ''}">
            <div class="exempt-title-bar"><strong>♿ 領有身心障礙證明或重大傷病卡</strong></div>
            <div class="exempt-sub-row">
              <div>
                <strong>重度／極重度身障，或重大傷病無法工作</strong>
                <p>虛擬所得降為 <strong>$0</strong></p>
              </div>
              <div class="counter-ctrl">
                <button type="button" class="cnt-btn" data-action="step-counter" data-field="exemptSevereDisability" data-delta="-1" data-min="0" data-max="${pool}" ${input.exemptSevereDisability <= 0 ? 'disabled' : ''}>－</button>
                <span class="cnt-val">${input.exemptSevereDisability}</span>
                <button type="button" class="cnt-btn" data-action="step-counter" data-field="exemptSevereDisability" data-delta="1" data-min="0" data-max="${pool}" ${input.exemptSevereDisability >= pool ? 'disabled' : ''}>＋</button>
              </div>
            </div>
            <div class="exempt-sub-row">
              <div>
                <strong>輕度／中度身心障礙</strong>
                <p>虛擬所得按最低工資 <strong>70% 折算為 $21,630／人</strong><br /><em>（若經醫師鑑定確實無法工作，可檢附證明向公所爭取全額免計）</em></p>
              </div>
              <div class="counter-ctrl">
                <button type="button" class="cnt-btn" data-action="step-counter" data-field="exemptMildDisability" data-delta="-1" data-min="0" data-max="${pool}" ${input.exemptMildDisability <= 0 ? 'disabled' : ''}>－</button>
                <span class="cnt-val">${input.exemptMildDisability}</span>
                <button type="button" class="cnt-btn" data-action="step-counter" data-field="exemptMildDisability" data-delta="1" data-min="0" data-max="${pool}" ${input.exemptMildDisability >= pool ? 'disabled' : ''}>＋</button>
              </div>
            </div>
          </div>

          <label class="check-card ${input.exemptCaregiver ? 'is-checked' : ''}">
            <input type="checkbox" data-checkbox="exemptCaregiver" ${input.exemptCaregiver ? 'checked' : ''} />
            <div>
              <strong>👶 必須一個人照顧 6 歲以下小孩，或重病／失能家人</strong>
              <p>虛擬所得降為 <strong>$0</strong>（依法規限制，<strong>每戶上限限 1 位</strong>主要照顧者可免計）。</p>
            </div>
          </label>

          <button type="button" class="btn-clear-exempt ${hasNone ? 'is-selected' : ''}" data-action="clear-exemptions">
            ${hasNone ? '✓ ' : ''}以上都沒有
          </button>
        </div>

        <div class="cta-row">
          <button type="button" class="btn-primary btn-lg" data-action="goto" data-page="7">下一步：檢查報稅扶養地雷 →</button>
        </div>
      </section>
    `;
  }

  /* ==================== Page 7（排雷 Q7）｜報稅扶養幽靈人口防呆 ==================== */
  function renderPage7(input) {
    const val = input.taxDependentByRelative;
    return `
      <section class="page-card">
        <span class="q-badge q-badge--amber">家戶排雷 3/4（社救法第 5 條第 1 項第 4 款）</span>
        <h2 class="page-title">去年 5 月報稅時，有沒有「其他親戚（如叔叔、姑姑、已出嫁姊妹）」把你、家中長輩或小孩報成扶養親屬來節稅？</h2>

        <div class="choice-stack">
          <div class="choice-card ${val === 'yes' ? 'is-selected' : ''}" data-action="set-field" data-field="taxDependentByRelative" data-value="yes">
            <div class="choice-head"><span class="choice-icon">⚠️</span><div><strong>有，親戚有報扶養</strong></div></div>
          </div>
          <div class="choice-card ${val === 'no' ? 'is-selected' : ''}" data-action="set-field" data-field="taxDependentByRelative" data-value="no">
            <div class="choice-head"><span class="choice-icon">✅</span><div><strong>沒有</strong></div></div>
          </div>
          <div class="choice-card ${val === 'unsure' ? 'is-selected' : ''}" data-action="set-field" data-field="taxDependentByRelative" data-value="unsure">
            <div class="choice-head"><span class="choice-icon">🤔</span><div><strong>不確定，我會去確認</strong></div></div>
          </div>
        </div>

        ${
          val === 'yes' || val === 'unsure'
            ? `
            <div class="alert-box alert-amber">
              <strong>⚠️ 隱形地雷提醒：</strong>
              只要親戚報稅時把你們家任何人列報扶養，公所審查就會把<strong>「該親戚全家的收入與財產」</strong>通通算進你們家！今年報稅務必請親戚取消列報，或先向國稅局免費申請所得清單確認。
            </div>
          `
            : ''
        }

        <div class="cta-row">
          <button type="button" class="btn-primary btn-lg" data-action="goto" data-page="8">最後一步：確認脫貧免計資格 →</button>
        </div>
      </section>
    `;
  }

  /* ==================== Page 8（排雷 Q8）｜脫貧自立與職訓免計 ==================== */
  function renderPage8(input) {
    const programs = input.povertyPrograms || [];
    const has = (k) => programs.includes(k);

    return `
      <section class="page-card">
        <span class="q-badge q-badge--amber">家戶排雷 4/4（社救法第 15、15-1 條）</span>
        <div class="title-with-glossary">
          <h2 class="page-title">你或家人目前有沒有參加政府的「脫貧自立方案」或「職業訓練」？</h2>
          ${glossaryBtn('track-b', '什麼是收入免計？')}
        </div>
        <p class="page-subtitle">
          審計部統計高達 <strong>97.29%</strong> 弱勢家庭不知道這項合法保障！參加以下方案，新增薪資或專戶存款最長可免計 <strong>3＋1 年</strong>。
        </p>

        <div class="check-stack">
          <label class="check-card ${has('child_account') ? 'is-checked' : ''}">
            <input type="checkbox" data-program="child_account" ${has('child_account') ? 'checked' : ''} />
            <div>
              <strong>🌱 兒童及少年未來教育與發展帳戶</strong>
              <p>存入專戶的金額與政府 1:1 提撥款，依法免計入動產上限！</p>
            </div>
          </label>

          <label class="check-card ${has('vocational_training') ? 'is-checked' : ''}">
            <input type="checkbox" data-program="vocational_training" ${has('vocational_training') ? 'checked' : ''} />
            <div>
              <strong>🛠️ 社會局轉介的職業訓練或以工代賑</strong>
              <p>依《社會救助法》第 15 條，就業增加之收入可申請一定額度免計。</p>
            </div>
          </label>

          <label class="check-card ${has('county_savings') ? 'is-checked' : ''}">
            <input type="checkbox" data-program="county_savings" ${has('county_savings') ? 'checked' : ''} />
            <div>
              <strong>🏦 縣市政府辦理的脫貧儲蓄／教育投資方案</strong>
              <p>依《社會救助法》第 15 條之 1，就業自立新增收入與儲蓄可免計。</p>
            </div>
          </label>

          <label class="check-card ${programs.length === 0 ? 'is-checked' : ''}">
            <input type="checkbox" data-program="none" ${programs.length === 0 ? 'checked' : ''} />
            <div>
              <strong>目前都沒有參加（但想在結果頁了解如何申請）</strong>
              <p>沒關係，結果頁會自動列出戶籍地社會局申請窗口給你。</p>
            </div>
          </label>
        </div>

        <div class="info-note-box">
          <strong>📋 核定權限說明：</strong>
          依《社會救助法》第 15 條與第 15 條之 1，參加脫貧或就業方案的新增收入與專戶存款，<strong>各縣市每年的名額、免計額度與年限（最長 3～4 年）皆不同</strong>，必須事前向戶籍地社會局申請核准才算數。
        </div>

        <div class="cta-row">
          <button type="button" class="btn-primary btn-lg" data-action="goto" data-page="9">
            查看我的專屬試算結果與斷崖圖 →
          </button>
        </div>
      </section>
    `;
  }

  /* ==================== Page 9｜試算結果儀表板（含 5 種回訪提醒＋工時換算器） ==================== */
  function renderPage9(state, result) {
    const META = SafePath.META;
    const hourlyRate = Math.max(META.minHourlyWage, Number(state.hourlyRate) || META.minHourlyWage);
    const weeksPerMonth = 4.33;
    const currentWeeklyHours = (result.simulatedSalary / hourlyRate / weeksPerMonth).toFixed(1);
    const maxSafeWeeklyHours =
      result.safeMonthlySalary > 0
        ? Math.floor((result.safeMonthlySalary / hourlyRate / weeksPerMonth) * 10) / 10
        : 0;
    const isHoursSafe = result.safeMonthlySalary > 0 && Number(currentWeeklyHours) <= maxSafeWeeklyHours;

    const jobs = state.jobs || [];
    const safeJobsCount = jobs.filter((j) => result.safeMonthlySalary > 0 && j.salaryMax <= result.safeMonthlySalary).length;
    const maxSlider =
      Math.ceil(Math.max(65000, result.safeMonthlySalary + 12000, result.cliff.cliff2Start + 10000) / 5000) * 5000;
    const lightEmoji = result.statusLight === 'green' ? '🟢' : result.statusLight === 'amber' ? '🟡' : '🔴';
    const retention = state.retention || {};

    return `
      <div class="dashboard-stack">
        <!-- 模塊 1：紅綠燈狀態卡 ＋ ±5% 黃燈緩衝 ＋ 免責聲明 -->
        <section class="page-card status-hero status-hero--${result.statusLight}">
          <div class="status-hero-top">
            <span class="status-light-badge">${lightEmoji} ${result.targetTierLabel}</span>
            <span class="status-county-tag">${result.county.name}｜${result.hh.totalPeople} 口人</span>
          </div>
          <h2 class="status-hero-title">${result.statusTitle}</h2>
          <p class="status-hero-msg">${result.statusMessage}</p>

          ${
            state.input.currentStatus === 'low_unsure' && !result.isEdgeCase
              ? `
              <div class="dual-compare-strip">
                <div><span>保住第 2 款安全月薪上限</span><strong>${result.safeSalaryCat2 > 0 ? fmt(result.safeSalaryCat2) : '工作能力比例超過 1/3'}</strong></div>
                <div><span>保住第 3 款安全月薪上限</span><strong>${fmt(result.safeSalaryCat3)}</strong></div>
              </div>
            `
              : ''
          }

          ${
            result.virtualToRealOpportunity
              ? `
              <div class="insight-banner">
                <strong>💡 關鍵脫貧發現（虛擬所得轉實領）：</strong>
                你目前未就業，但政府已經依法設算了 <strong>$30,900 虛擬所得</strong>！只要接一份月薪 <strong>$30,900 以內</strong> 的工作，不會增加政府計算的家庭收入，等於把原本「看得到吃不到」的虛擬所得直接變成真實現金！
              </div>
            `
              : ''
          }

          ${
            result.taxGhostWarning
              ? `
              <div class="alert-box alert-amber" style="margin-top:12px;">
                <strong>⚠️ 報稅幽靈人口提醒：</strong>你在排雷題提到親戚可能列報扶養，請務必於報稅前向國稅局確認並請親戚取消列報，以免親戚全家收入併計！
              </div>
            `
              : ''
          }

          ${
            result.statusLight === 'amber'
              ? `<div class="hotline-bar"><a href="tel:1957" class="btn-amber-call">📞 一鍵免費撥打 1957 福利諮詢專線（每日 08:00–22:00）</a></div>`
              : ''
          }

          <div class="disclaimer-line">
            🔍 <strong>免責聲明：</strong>本試算結果為 116 年參數模擬參考值（現金補助以 112 年臺灣省標準示意，六大社福津貼調增後實際斷崖更深），最終資格仍以戶籍地鄉鎮市區公所及社會局正式審核公文為準。
          </div>
        </section>

        <!-- 模塊 2：互動式福利斷崖圖表 ＋ 滑桿 ＋ 時薪工時換算器 -->
        ${
          !result.isEdgeCase
            ? `
          <section class="page-card">
            <div class="section-head-row">
              <div>
                <span class="q-badge">軌道 A｜福利斷崖模擬</span>
                <h3 class="section-title">
                  ${result.isMidLowMode ? '中低收入戶「年度隱形福利價值」階梯圖' : '你的「福利斷崖」薪資與補助實領圖'}
                </h3>
              </div>
              ${glossaryBtn('benefits-cliff', '看懂圖表')}
            </div>

            <div class="chart-wrapper" id="cliffChartContainer">
              ${SafePath.Chart.renderBenefitsCliffSvg(result)}
            </div>

            <div class="chart-legend">
              <span><i class="lg-solid"></i>一般就業實領</span>
              <span><i class="lg-dashed"></i>軌道 B 收入免計（示意）</span>
              <span><i class="lg-red"></i>越賺越窮虧損區</span>
              <span><i class="lg-green"></i>116 最低工資 $30,900</span>
            </div>

            <div class="slider-panel ${result.cliff.inCliff1LossZone || result.statusLight === 'red' ? 'is-danger' : ''}">
              <div class="slider-header">
                <label for="salarySlider"><strong>拖曳試算你的預期月薪：</strong></label>
                <span class="slider-big-num">${fmt(result.simulatedSalary)}</span>
              </div>
              <input
                type="range"
                id="salarySlider"
                class="salary-slider ${result.cliff.inCliff1LossZone || result.statusLight === 'red' ? 'slider-red' : result.statusLight === 'amber' ? 'slider-amber' : 'slider-green'}"
                min="0"
                max="${maxSlider}"
                step="100"
                value="${result.simulatedSalary}"
              />
              <div class="slider-quick-marks">
                <button type="button" class="mini-chip-btn" data-action="set-slider" data-salary="30900">116 最低工資 $30,900</button>
                ${result.safeMonthlySalary > 0 ? `<button type="button" class="mini-chip-btn" data-action="set-slider" data-salary="${result.safeMonthlySalary}">剛好壓線上限 ${fmt(result.safeMonthlySalary)}</button>` : ''}
                ${result.cliff.cliff1Start > 0 ? `<button type="button" class="mini-chip-btn mini-chip-danger" data-action="set-slider" data-salary="${result.cliff.cliff1Start + 400}">體驗懸崖虧損區</button>` : ''}
              </div>

              ${
                result.isMidLowMode
                  ? `
                  <div class="triple-kpi-grid">
                    <div class="kpi-box"><span>你的預期月薪</span><strong>${fmt(result.simulatedSalary)}</strong></div>
                    <div class="kpi-box"><span>保住年度隱形福利</span><strong class="${result.simAnnualHiddenBenefit > 0 ? 'text-green' : 'text-red'}">${fmt(result.simAnnualHiddenBenefit)}／年</strong></div>
                    <div class="kpi-box kpi-box--highlight"><span>全戶月均收入</span><strong>${fmt(Math.round(result.simTotalHouseholdIncome / result.hh.totalPeople))}</strong></div>
                  </div>
                  <p class="kpi-footnote">※ 隱形福利包含全戶健保 50% 補助與高中職以上學雜費 60% 減免（年省約 $35,000～$55,000）。</p>
                `
                  : `
                  <div class="triple-kpi-grid">
                    <div class="kpi-box"><span>你的預期月薪</span><strong>${fmt(result.simulatedSalary)}</strong></div>
                    <div class="kpi-box"><span>保住的現金補助</span><strong class="${result.simSubsidy > 0 ? 'text-green' : 'text-red'}">${fmt(result.simSubsidy)}</strong></div>
                    <div class="kpi-box kpi-box--highlight"><span>全家實領總現金</span><strong>${fmt(result.simTotalCash)}</strong></div>
                  </div>
                  <p class="kpi-footnote">※ 另有其他家人收入 ${fmt(result.hh.otherTotalIncome)}，且維持低收期間另保有健保全額補助與學雜費減免。</p>
                `
              }

              ${
                result.cliff.inCliff1LossZone
                  ? `
                  <div class="alert-box alert-red" style="margin-top:12px;">
                    <strong>⚠️ 注意！薪水多賺了，但補助被砍更多！</strong>
                    目前落在紅色虧損區（${fmt(result.cliff.cliff1Start)} ～ ${fmt(result.cliff.cliff1BreakEven)}），全家實領反而比領安全上限時更少！建議將薪資控制在 ${fmt(result.cliff.cliff1Start)} 內，或申請社會局「軌道 B 收入免計」。
                  </div>
                `
                  : ''
              }
            </div>

            <!-- 時薪 205 元 ↔ 每週安全工時換算器 -->
            <div class="hours-converter-card">
              <div class="hours-head">
                <div>
                  <span class="q-badge q-badge--teal">加值工具｜排班打工族必看</span>
                  <h4>時薪 ↔ 每週安全工時換算器</h4>
                </div>
                <div class="hourly-input-wrap">
                  <label for="hourlyRateInput">設定時薪</label>
                  <input type="number" id="hourlyRateInput" min="205" max="500" step="5" value="${hourlyRate}" class="num-input num-input--sm" />
                  <span>元/時</span>
                </div>
              </div>

              <div class="hours-grid">
                <div class="hours-stat ${isHoursSafe ? 'is-safe' : 'is-over'}">
                  <span>以目前滑桿月薪換算</span>
                  <strong>每週約 ${currentWeeklyHours} 小時</strong>
                  <small>${isHoursSafe ? '🟢 落在安全排班工時內' : '超過不掉補助的安全工時（可搭配免計）'}</small>
                </div>
                <div class="hours-stat is-highlight">
                  <span>不掉補助每週最多可排班</span>
                  <strong>${maxSafeWeeklyHours} 小時／週</strong>
                  <small>（以時薪 $${hourlyRate} × 4.33 週估算）</small>
                </div>
              </div>

              <div class="quick-hours-row">
                <span>快速套用排班時數：</span>
                ${[20, 28, 32, 36, 40]
                  .map((h) => {
                    const sal = Math.round(h * hourlyRate * weeksPerMonth);
                    const safe = result.safeMonthlySalary > 0 && sal <= result.safeMonthlySalary;
                    return `<button type="button" class="mini-chip-btn ${safe ? '' : 'mini-chip-danger'}" data-action="set-slider" data-salary="${sal}">每週 ${h}h (${safe ? '🟢' : '高於上限'} $${sal.toLocaleString()})</button>`;
                  })
                  .join('')}
              </div>
            </div>
          </section>
        `
            : ''
        }

        <!-- 模塊 3：軌道 C 存款水位 ＋ 軌道 B 社會局免計窗口 -->
        <section class="page-card">
          <div class="track-grid">
            <div class="track-box">
              <span class="q-badge q-badge--teal">軌道 C｜存款與動產安全水位</span>
              <h4>目前存款 vs 全戶動產上限</h4>
              <div class="savings-nums">
                <span>目前填報：<strong>${(result.trackC.savingsNtd / 10000).toFixed(1).replace(/\.0$/, '')} 萬元</strong></span>
                <span>全戶上限：<strong>${(result.trackC.activeAssetLimit / 10000).toFixed(1).replace(/\.0$/, '')} 萬元</strong></span>
              </div>
              <div class="meter-track">
                <div class="meter-fill ${result.trackC.savingsUsagePercent >= 95 ? 'fill-red' : result.trackC.savingsUsagePercent >= 80 ? 'fill-amber' : 'fill-green'}" style="width:${result.trackC.savingsUsagePercent}%"></div>
              </div>
              <p class="track-desc">
                開始上班後，全家存款最多還能再增加 <strong>${(result.trackC.remainingSavingsAllowance / 10000).toFixed(1).replace(/\.0$/, '')} 萬元</strong>。
                若存入<strong>「兒童及少年未來教育與發展帳戶」</strong>則依法免計入動產上限！
              </p>
            </div>

            <div class="track-box">
              <div class="title-with-glossary">
                <span class="q-badge q-badge--blue">軌道 B｜收入免計管道</span>
                ${glossaryBtn('track-b', '法源說明')}
              </div>
              <h4>${result.county.socialBureau}</h4>
              <p class="track-desc">
                若想爭取高薪脫貧，可事前申請 <strong>${result.county.povertyProgram}</strong>，依《社會救助法》第 15、15-1 條，新增收入與專戶存款最長可免計 <strong>3＋1 年</strong>（實際額度與名額依縣市核定）。
              </p>
              <div class="contact-pill">📞 諮詢電話：${result.county.socialPhone}</div>
            </div>
          </div>
        </section>

        <!-- 模塊 4：三大下游行動閉環入口 -->
        <section class="page-card">
          <h3 class="section-title">下一步，你可以馬上這樣做</h3>
          <div class="action-portal-grid">
            <button type="button" class="portal-btn portal-btn--teal" data-action="goto" data-page="10A">
              <span class="portal-icon">📥</span>
              <div>
                <strong>生成我的公所備件清單圖卡</strong>
                <p>已依你的排雷結果自動整理（共 ${result.checklistItems.length} 項），可下載 PNG 存手機</p>
              </div>
            </button>

            ${
              result.isEdgeCase
                ? `
                <button type="button" class="portal-btn portal-btn--amber" data-action="goto" data-page="10C">
                  <span class="portal-icon">🤝</span>
                  <div>
                    <strong>查看我家可申請的急難救助資源</strong>
                    <p>配對馬上關懷、特殊境遇家庭、弱勢兒少與當地實物銀行</p>
                  </div>
                </button>
                <button type="button" class="portal-btn portal-btn--green" data-action="goto" data-page="explore">
                  <span class="portal-icon">🔍</span>
                  <div>
                    <strong>進入入口二瀏覽全站友善職缺（共 ${jobs.length} 筆）</strong>
                    <p>可搭配公立就業中心求職登記與中高齡／特定對象僱用獎助</p>
                  </div>
                </button>
              `
                : `
                <button type="button" class="portal-btn portal-btn--green" data-action="goto" data-page="10B">
                  <span class="portal-icon">🟢</span>
                  <div>
                    <strong>查看入口一安心適配職缺（${safeJobsCount} 筆綠色安全置頂）</strong>
                    <p>安全上限內標註綠色、超標不標色附第 15 條免計提示；付費絕不買排名</p>
                  </div>
                </button>
                <button type="button" class="portal-btn portal-btn--outline" data-action="goto" data-page="10C">
                  <span class="portal-icon">🤝</span>
                  <div>
                    <strong>額外查看急難救助與實物銀行資源</strong>
                    <p>若臨時有醫療、租屋或物資需求，可搭配民間補助減輕負擔</p>
                  </div>
                </button>
              `
            }
          </div>
        </section>

        <!-- 模塊 5：回訪留存提醒設定（對齊分頁四：5 種免個資提醒） -->
        <section class="page-card">
          <h3 class="section-title">🔔 免費訂閱 5 大「不掉補助」貼心提醒（不留個資）</h3>
          <p class="page-subtitle">只依你選的「${result.county.name}・${result.targetTierLabel}」推送，不收集姓名與電話：</p>
          <div class="retention-list">
            <label class="retention-item">
              <input type="checkbox" data-retention="monthlyPayday" ${retention.monthlyPayday ? 'checked' : ''} />
              <span>1. 每月補助入帳日提醒（確認款項是否正常入帳）</span>
            </label>
            <label class="retention-item">
              <input type="checkbox" data-retention="septReview" ${retention.septReview ? 'checked' : ''} />
              <span>2. 每年 9 月資格總清查前「先試算再申報」提醒</span>
            </label>
            <label class="retention-item">
              <input type="checkbox" data-retention="programDeadlines" ${retention.programDeadlines ? 'checked' : ''} />
              <span>3. 各項津貼與脫貧自立方案的申請期限提醒</span>
            </label>
            <label class="retention-item">
              <input type="checkbox" data-retention="beforeRaise" ${retention.beforeRaise ? 'checked' : ''} />
              <span>4. 加薪、轉全職或換工作前「30 秒重新試算」提醒</span>
            </label>
            <label class="retention-item">
              <input type="checkbox" data-retention="assetLimitWarn" ${retention.assetLimitWarn ? 'checked' : ''} />
              <span>5. 全戶存款接近動產上限時主動預警提醒</span>
            </label>
          </div>
          <div class="cta-row" style="margin-top:14px;">
            <button type="button" class="btn-outline btn-md" data-action="save-retention">確認儲存 5 項免個資提醒設定</button>
            <button type="button" class="btn-ghost btn-md" data-action="goto" data-page="1">重新修改家庭條件</button>
          </div>
        </section>
      </div>
    `;
  }

  /* ==================== Page 10A｜公所備件清單圖卡 ==================== */
  function renderPage10A(result) {
    return `
      <section class="page-card">
        <span class="q-badge q-badge--teal">Page 10A｜個人化公所備件清單</span>
        <h2 class="page-title">你的專屬公所備件清單（減少白跑補件 50%）</h2>
        <p class="page-subtitle">
          辦理窗口：<strong>${result.county.name}戶籍地鄉鎮市區公所社會課</strong> ｜ 社會局諮詢：<strong>${result.county.socialPhone}</strong>
        </p>

        <div class="checklist-preview-card">
          <div class="checklist-banner">
            <div>
              <strong>${result.county.name}｜${result.targetTierLabel}</strong>
              <span>應計算人口 ${result.hh.totalPeople} 人 ・ 安全月薪上限 ${result.safeMonthlySalary > 0 ? fmt(result.safeMonthlySalary) : '詳見邊緣戶轉介'}</span>
            </div>
            <span class="privacy-mini">🔒 不含姓名證號</span>
          </div>

          <ul class="checklist-items">
            ${result.checklistItems
              .map(
                (item) => `
                <li class="checklist-item ${item.group.includes('排雷') ? 'is-highlight' : ''}">
                  <span class="check-box-icon">☐</span>
                  <div>
                    <span class="item-group-tag">${escapeHtml(item.group)}</span>
                    <strong>${escapeHtml(item.title)}</strong>
                    <p>${escapeHtml(item.note)}</p>
                  </div>
                </li>
              `
              )
              .join('')}
          </ul>
        </div>

        <div class="cta-stack" style="margin-top:18px;">
          <button type="button" class="btn-primary btn-lg" data-action="download-checklist-png">
            📥 下載高解析 PNG 清單圖卡（可存手機傳 LINE）
          </button>
          <button type="button" class="btn-outline btn-md" data-action="copy-checklist-text">
            📋 複製純文字清單
          </button>
          <button type="button" class="btn-ghost btn-md" data-action="goto" data-page="9">
            ← 回到試算結果頁
          </button>
        </div>
      </section>
    `;
  }

  /* ==================== Page 10B｜入口一安心適配職缺（綠色 vs. 不標色！） ==================== */
  function renderPage10B(state, result) {
    const filterCounty = state.jobFilterCounty || 'all';
    const filterShift = state.jobFilterShift || 'all';
    const safeLimit = result.safeMonthlySalary;

    const allJobs = (state.jobs || []).filter((j) => j.auditStatus === 'approved');

    // 入口一排序規則（對齊分頁四）：嚴守倫理防火牆，完全忽略 spotlight / promoWeight，只依安全上限、通勤與班別適配度排序！
    const enriched = allJobs.map((job) => {
      const isSameCounty = job.countyId === result.county.id;
      const isSafe = safeLimit > 0 && job.salaryMax <= safeLimit;
      const matchScore =
        (isSafe ? 100 : 0) +
        (isSameCounty ? 35 : 0) +
        (job.govRegistered ? 10 : 0) +
        (job.commuteMinutes <= 15 ? 6 : 0);

      return Object.assign({}, job, {
        isSameCounty,
        isSafe,
        matchScore
      });
    });

    const filtered = enriched.filter((j) => {
      if (filterCounty === 'local' && !j.isSameCounty) return false;
      if (filterShift === 'day' && j.shiftType !== 'day') return false;
      if (filterShift === 'flex' && j.shiftType !== 'flex') return false;
      return true;
    });

    filtered.sort((a, b) => {
      if (a.isSafe !== b.isSafe) return a.isSafe ? -1 : 1;
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      return b.postedAt.localeCompare(a.postedAt);
    });

    const safeJobs = filtered.filter((j) => j.isSafe);
    const higherJobs = filtered.filter((j) => !j.isSafe);

    return `
      <div class="dashboard-stack">
        <section class="page-card">
          <div class="title-with-glossary">
            <span class="q-badge q-badge--green">入口一｜安心適配職缺通道（付費絕不可買排名）</span>
            ${glossaryBtn('employment-grant', '什麼是僱用獎助推介卡？')}
          </div>
          <h2 class="page-title">為你精準適配的職缺列表（共 ${filtered.length} 筆）</h2>
          <p class="page-subtitle">
            你的「${result.targetTierLabel}」安全月薪上限為 <strong>${safeLimit > 0 ? fmt(safeLimit) : '邊緣戶／請見資源轉介'}</strong>。
            月薪不超過安全上限的職缺將以 <span class="inline-green-tag">🟢 綠色安全標章</span> 優先排在上方；超過上限的職缺<strong>不標註任何顏色</strong>，並溫和提供《社會救助法》第 15 條免計提醒。
          </p>

          <div class="job-filter-bar">
            <button type="button" class="filter-pill ${filterCounty === 'all' ? 'active' : ''}" data-action="set-job-filter" data-filter="county" data-value="all">全部適配職缺（本縣市優先）</button>
            <button type="button" class="filter-pill ${filterCounty === 'local' ? 'active' : ''}" data-action="set-job-filter" data-filter="county" data-value="local">只看 ${result.county.name}</button>
            <button type="button" class="filter-pill ${filterShift === 'all' ? 'active' : ''}" data-action="set-job-filter" data-filter="shift" data-value="all">不限班別</button>
            <button type="button" class="filter-pill ${filterShift === 'day' ? 'active' : ''}" data-action="set-job-filter" data-filter="shift" data-value="day">早班／日班</button>
            <button type="button" class="filter-pill ${filterShift === 'flex' ? 'active' : ''}" data-action="set-job-filter" data-filter="shift" data-value="flex">彈性排班</button>
          </div>

          <div class="gov-reminder-box">
            <strong>🏛️ 雙向就服中心對接建議（解鎖每月最高 $11,000 僱用獎助）</strong>
            <p>
              我們建議您前往 <strong>${result.county.employmentCenter}</strong>（${result.county.employmentPhone}）辦理求職登記；同時平台也已同步引導合作企業至就服中心辦理求才登記。若您已失業滿 30 天並經就服員核發《僱用獎助推介卡》，企業錄用後可申請政府補助，通常更願意提供穩定職位！
            </p>
          </div>
        </section>

        <!-- 區塊一：綠色標註職缺（薪資 ≤ 安全上限） -->
        <section class="job-group-section">
          <div class="job-group-header job-group-header--green">
            <span>🟢 綠色安全標章職缺（月薪 ≤ ${fmt(safeLimit)}・不影響現有補助）</span>
            <strong>共 ${safeJobs.length} 筆</strong>
          </div>
          ${
            safeJobs.length > 0
              ? safeJobs.map((job) => renderEntry1JobCard(job, state, true, safeLimit)).join('')
              : `<div class="page-card empty-state">目前篩選條件下尚無低於安全上限的職缺，可切換「全部適配職缺」或在企業後台新增一筆安全薪資職缺體驗即時連動！</div>`
          }
        </section>

        <!-- 區塊二：超過安全上限之職缺（刻意不標註任何顏色！溫和附第 15 條免計提醒） -->
        <section class="job-group-section">
          <div class="job-group-header job-group-header--neutral">
            <span>薪資高於目前安全上限的職缺（不標註顏色・可搭配第 15 條免計脫貧）</span>
            <strong>共 ${higherJobs.length} 筆</strong>
          </div>
          ${
            higherJobs.length > 0
              ? higherJobs.map((job) => renderEntry1JobCard(job, state, false, safeLimit)).join('')
              : `<div class="page-card empty-state">此篩選下所有職缺皆在您的安全上限以內！</div>`
          }
        </section>

        <!-- 白名單民生贊助（與職缺完全視覺隔離） -->
        ${renderSponsorStrip()}

        <div class="cta-row">
          <button type="button" class="btn-outline btn-md" data-action="goto" data-page="9">← 回到試算結果頁</button>
          <button type="button" class="btn-ghost btn-md" data-action="goto" data-page="explore">前往入口二探索全站職缺 →</button>
        </div>
      </div>
    `;
  }

  function renderEntry1JobCard(job, state, isSafe, safeLimit) {
    const alreadyApplied = (state.appliedJobIds || []).includes(job.id);
    const salaryText =
      job.salaryType === 'hourly'
        ? `時薪 $${job.hourlyRate}（預估月薪 $${job.salaryMin.toLocaleString()} ～ $${job.salaryMax.toLocaleString()}）`
        : `月薪 $${job.salaryMin.toLocaleString()} ～ $${job.salaryMax.toLocaleString()}`;

    const belowAmount = safeLimit > 0 ? Math.max(0, safeLimit - job.salaryMax) : 0;
    const aboveAmount = safeLimit > 0 ? Math.max(0, job.salaryMax - safeLimit) : 0;

    // 對齊分頁四：安全上限內 → 醒目綠色卡片；超過上限 → 完全不標註紅／黃色（純淨中性白卡 + 溫和第 15 條免計提醒）
    return `
      <article class="job-card ${isSafe ? 'job-card--safe' : 'job-card--neutral'}">
        <div class="job-card-top">
          <div class="job-badges">
            ${isSafe ? `<span class="badge-safe-green">🟢 安全不掉款</span>` : ''}
            ${job.isSameCounty ? `<span class="badge-local">📍 本縣市優先</span>` : ''}
            ${job.esgPartner ? `<span class="badge-esg">🌿 ESG 共融認證企業</span>` : ''}
            ${job.govRegistered ? `<span class="badge-gov">🏛️ 支援僱用獎助</span>` : ''}
            ${job.isNewlyPosted ? `<span class="badge-new">✨ 企業剛上架</span>` : ''}
          </div>
          <span class="job-cat">${escapeHtml(job.category)}</span>
        </div>

        <h3 class="job-title">${escapeHtml(job.title)}</h3>
        <div class="job-company">${escapeHtml(job.company)} ・ ${escapeHtml(job.district)}</div>

        <div class="job-salary ${isSafe ? 'salary-green' : 'salary-neutral'}">${salaryText}</div>

        ${
          isSafe
            ? `<div class="job-safe-margin-line">✓ 低於您的安全上限 <strong>${fmt(belowAmount)}</strong>，安心任職不影響現有補助</div>`
            : ''
        }

        <div class="job-meta-grid">
          <span>🕒 ${escapeHtml(job.shift)}</span>
          <span>🛵 ${escapeHtml(job.commute)}</span>
          <span>✅ 116 年足額勞健保核對通過</span>
        </div>

        <ul class="job-highlights">
          ${(job.highlights || []).map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
        </ul>

        ${
          !isSafe
            ? `
            <div class="job-neutral-note">
              📘 <strong>高薪脫貧友善提示：</strong>此職缺薪資高於您目前的安全上限 ${fmt(aboveAmount)}。若您希望爭取高薪脫貧，建議於到職前先透過公立就業服務機構推介，或向戶籍地社會局申請《社會救助法》第 15 條收入免計（最長 3＋1 年不砍補助）。
            </div>
          `
            : ''
        }

        <div class="job-card-footer">
          <span class="job-posted">刊登日：${escapeHtml(job.postedAt)}</span>
          ${
            alreadyApplied
              ? `<button type="button" class="btn-applied" disabled>✓ 已送出應徵（已傳遞予企業人資接洽）</button>`
              : `<button type="button" class="${isSafe ? 'btn-safe-apply' : 'btn-outline-apply'}" data-action="open-apply" data-job-id="${job.id}">
                  註冊並應徵（自主選擇是否揭露身分）→
                </button>`
          }
        </div>
      </article>
    `;
  }

  /* ==================== Page 10C｜邊緣戶急難救助轉介 ==================== */
  function renderPage10C(state, result) {
    const allTags = ['全部資源', '失業', '單親', '租屋', '突發傷病', '育兒', '一般邊緣戶'];
    const selectedTag = state.edgeTag || '全部資源';

    const resources = SafePath.EDGE_RESOURCES.filter((r) => {
      const countyOk = r.counties === 'all' || r.counties.includes(result.county.id);
      const tagOk = selectedTag === '全部資源' || r.tags.includes(selectedTag);
      return countyOk && tagOk;
    });

    return `
      <div class="dashboard-stack">
        <section class="page-card">
          <span class="q-badge q-badge--amber">Page 10C｜模組四・邊緣戶與民間救助轉介</span>
          <h2 class="page-title">即使暫不符政府低收，還有這些資源接住你</h2>
          <p class="page-subtitle">
            點選最符合家裡目前狀況的標籤，立即篩選 <strong>${result.county.name}</strong> 可申請的急難紓困、實物銀行與民間補助：
          </p>

          <div class="job-filter-bar">
            ${allTags
              .map(
                (t) =>
                  `<button type="button" class="filter-pill ${selectedTag === t ? 'active' : ''}" data-action="set-edge-tag" data-tag="${t}">${t}</button>`
              )
              .join('')}
          </div>
        </section>

        ${resources
          .map(
            (r) => `
            <article class="page-card resource-card">
              <div class="resource-top">
                <span class="q-badge q-badge--teal">${escapeHtml(r.category)}</span>
                <span class="resource-updated">最後更新：${escapeHtml(r.updatedAt)}</span>
              </div>
              <h3 class="resource-title">${escapeHtml(r.title)}</h3>
              <div class="resource-benefit">🎁 <strong>補助內容：</strong>${escapeHtml(r.benefit)}</div>
              <p class="resource-detail"><strong>適用對象：</strong>${escapeHtml(r.eligibility)}</p>
              <p class="resource-detail"><strong>準備文件：</strong>${escapeHtml(r.docs)}</p>
              <div class="contact-pill">📞 申請窗口：${escapeHtml(r.contact)}</div>
            </article>
          `
          )
          .join('')}

        <div class="cta-row">
          <button type="button" class="btn-primary btn-md" data-action="goto" data-page="explore">前往入口二瀏覽全站職缺 →</button>
          <button type="button" class="btn-outline btn-md" data-action="goto" data-page="9">← 回到試算結果頁</button>
        </div>
      </div>
    `;
  }

  /**
   * 入口一應徵彈窗（對齊分頁四步驟 2、4、5：決定應徵才註冊＋弱勢身分自主揭露開關＋雙向就服中心引導＋交由雙方接洽）
   */
  function renderEntry1ApplyModal(job, result, memberProfile) {
    const prof = memberProfile || { name: '林小姐（範例）', contact: '0912-345-678', preferredShift: '早班／日班' };
    return `
      <div class="modal-header">
        <div>
          <span class="q-badge q-badge--green">入口一應徵・求職者全程免費</span>
          <h3>${escapeHtml(job.title)}</h3>
          <p class="modal-sub">${escapeHtml(job.company)} ・ ${escapeHtml(job.district)}</p>
        </div>
        <button type="button" class="modal-close" data-action="close-modal" aria-label="關閉">✕</button>
      </div>
      <div class="modal-body">
        <div class="step-mini-box">
          <strong>步驟 1：建立基本聯絡資訊（先前試算未存任何個資，應徵時才填寫）</strong>
          <div class="form-row-2" style="margin-top:10px;">
            <div class="form-group" style="margin-bottom:8px;">
              <label class="form-label" for="applyName">稱呼／姓名</label>
              <input id="applyName" type="text" class="text-input" value="${escapeHtml(prof.name)}" />
            </div>
            <div class="form-group" style="margin-bottom:8px;">
              <label class="form-label" for="applyContact">聯絡電話或 LINE</label>
              <input id="applyContact" type="text" class="text-input" value="${escapeHtml(prof.contact)}" />
            </div>
          </div>
        </div>

        <div class="step-mini-box" style="margin-top:12px;">
          <strong>步驟 2：經濟弱勢身分「自主揭露開關」（完全由您決定）</strong>
          <div class="radio-stack" style="margin-top:10px;">
            <label class="radio-card is-selected">
              <input type="radio" name="discloseChoice" value="disclosed" checked />
              <div class="radio-body">
                <strong>願意揭露經濟弱勢身分（有助優先面試與銜接僱用獎助）</strong>
                <p>方便企業配合公立就業服務中心程序；平台不留存您的證明影本，資格確認由公立就業中心辦理。</p>
              </div>
            </label>
            <label class="radio-card">
              <input type="radio" name="discloseChoice" value="private" />
              <div class="radio-body">
                <strong>暫不揭露（企業端僅見一般求職履歷，避免標籤化焦慮）</strong>
                <p>完全不向企業透露低收／中低收身分，以一般安全薪資職缺直接接洽面試。</p>
              </div>
            </label>
          </div>
        </div>

        <div class="gov-reminder-box" style="margin-top:12px;">
          <strong>🏛️ 步驟 3：建議至「${result.county.employmentCenter}」辦理求職登記</strong>
          <p>
            失業滿 30 天經評估核發《僱用獎助推介卡》，合作企業已同步引導至就服中心求才登記，雙方對齊後即可合法銜接補助。
          </p>
        </div>

        <p class="fee-note-soft" style="margin-top:10px;">
          ※ 平台嚴守《就業服務法》分工：完成應徵後由企業人資直接與您聯繫約定面試與工時；平台不向求職者收費、不代談條件、不抽成，並於到職第 30 天、90 天及第 13 個月匿名關懷留任。
        </p>

        <button type="button" class="btn-primary btn-lg" data-action="submit-entry1-apply" data-job-id="${job.id}">
          送出應徵並傳遞予企業人資接洽 →
        </button>
      </div>
    `;
  }

  /**
   * 入口二一般求職快速投遞彈窗（無須綁定社福身分）
   */
  function renderExploreApplyModal(job) {
    return `
      <div class="modal-header">
        <div>
          <span class="q-badge q-badge--blue">入口二・一般求職投遞（免綁定社福身分）</span>
          <h3>${escapeHtml(job.title)}</h3>
          <p class="modal-sub">${escapeHtml(job.company)} ・ ${escapeHtml(job.district)}</p>
        </div>
        <button type="button" class="modal-close" data-action="close-modal" aria-label="關閉">✕</button>
      </div>
      <div class="modal-body">
        <div class="form-row-2">
          <div class="form-group">
            <label class="form-label" for="expApplyName">姓名／稱呼</label>
            <input id="expApplyName" type="text" class="text-input" value="王小姐（範例）" />
          </div>
          <div class="form-group">
            <label class="form-label" for="expApplyContact">聯絡電話或 Email</label>
            <input id="expApplyContact" type="text" class="text-input" value="0988-123-456" />
          </div>
        </div>
        ${
          job.govRegistered
            ? `<div class="gov-reminder-box" style="margin-bottom:14px;">
                <strong>🏛️ 僱用獎助指引：</strong>此職缺適用政府僱用獎助，若您符合中高齡（45–65 歲）或特定對象失業滿 30 天條件，歡迎同步至公立就業中心辦理求職登記！
              </div>`
            : ''
        }
        <p class="fee-note-soft">
          ※ 投遞後將聯絡資訊轉交企業人資自行聯繫面試，求職者全程免費。
        </p>
        <button type="button" class="btn-primary btn-lg" data-action="submit-explore-apply" data-job-id="${job.id}">
          確認投遞履歷 →
        </button>
      </div>
    `;
  }

  SafePath.Seeker = {
    render,
    renderEntry1ApplyModal,
    renderExploreApplyModal
  };
})(window);
