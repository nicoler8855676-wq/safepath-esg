/**
 * 薪安導航 SafePath ESG — B 端（企業刊登自動審核 × 入口二置頂加值 × ESG 影響力儀表板）
 * 對齊《薪安導航 SafePath ESG 完整修訂版》（分頁四），與入口一、入口二即時雙向連動。
 */
(function (global) {
  'use strict';

  const SafePath = (global.SafePath = global.SafePath || {});

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /**
   * 職缺合規自動審核引擎（116 年最低工資 30,900 / 時薪 205 / 足額投保 / 歧視性詞彙檢查）
   * 倫理紅線：ESG 年約企業一樣逐則審核，不免審核！
   */
  function auditJobDraft(draft) {
    const META = SafePath.META;
    const errors = [];
    const warnings = [];

    const title = (draft.title || '').trim();
    const company = (draft.company || '').trim();
    const highlightsText = (draft.highlightsText || '').trim();
    const fullText = `${title} ${company} ${highlightsText}`;

    if (!title) errors.push('請填寫職缺名稱');
    if (!company) errors.push('請填寫企業或門市名稱');

    if (draft.salaryType === 'monthly') {
      const sMin = Number(draft.salaryMin) || 0;
      const sMax = Number(draft.salaryMax) || 0;
      if (sMin < META.minMonthlyWage) {
        errors.push(`月薪下限 ($${sMin.toLocaleString()}) 低於 116 年法定最低工資 $${META.minMonthlyWage.toLocaleString()}`);
      }
      if (sMax < sMin) {
        errors.push('月薪上限不可低於月薪下限');
      }
    } else {
      const hr = Number(draft.hourlyRate) || 0;
      const hrs = Number(draft.hoursPerWeek) || 0;
      if (hr < META.minHourlyWage) {
        errors.push(`時薪 ($${hr}) 低於 116 年法定最低時薪 $${META.minHourlyWage}`);
      }
      if (hrs < 8 || hrs > 40) {
        warnings.push('建議每週排班工時填寫於 8～40 小時之間');
      }
    }

    if (!draft.fullInsurance) {
      errors.push('必須勾選「依實際工資足額投保勞健保與勞退」，才符合平台合規標準');
    }

    const foundBadWords = SafePath.DISCRIMINATION_KEYWORDS.filter((kw) => fullText.includes(kw));
    if (foundBadWords.length > 0) {
      errors.push(`偵測到疑似違反《就業服務法》第 5 條之就業歧視用語：「${foundBadWords.join('、')}」，請修正後再上架`);
    }

    if (!draft.govRegistered) {
      warnings.push('尚未勾選「已於公立就業服務中心辦理求才登記」：仍可上架，但完成求才登記並錄用持推介卡求職者才可申請政府每月 1.1 萬僱用獎助。');
    }

    return {
      passed: errors.length === 0,
      errors,
      warnings
    };
  }

  function createDefaultDraft(countyId) {
    const county = SafePath.getCountyById(countyId || 'chiayi-county');
    return {
      title: '日班社區清潔與環境維護正職（見紅休）',
      company: '安心潔淨物業股份有限公司（嘉義營業所）',
      countyId: county.id,
      district: county.name + '市區',
      category: '清潔物業',
      salaryType: 'monthly',
      salaryMin: 31000,
      salaryMax: 32000,
      hourlyRate: 210,
      hoursPerWeek: 30,
      shift: '日班（08:00–17:00）',
      shiftType: 'day',
      commute: '騎車 10 分鐘／公車可達',
      fullInsurance: true,
      govRegistered: true,
      esgPartner: true,
      spotlight: true,
      urgent: false,
      highlightsText: '準時上下班、足額投保勞健保、歡迎穩定求職者加入'
    };
  }

  function getStageMeta(stage) {
    const map = {
      submitted: { label: '剛收到應徵', cls: 'stage-blue', next: 'contacting', nextLabel: '企業聯繫面試中 →' },
      contacting: { label: '雙方自行接洽面試中', cls: 'stage-amber', next: 'hired_30', nextLabel: '已錄取（啟動 30 天追蹤）→' },
      hired_30: { label: '已到職（滿 30 天關懷）', cls: 'stage-teal', next: 'hired_90', nextLabel: '滿 90 天留任確認 →' },
      hired_90: { label: '滿 90 天穩定留任', cls: 'stage-teal', next: 'retained_13m', nextLabel: '第 13 個月留任驗證 ✓' },
      retained_13m: { label: '第 13 個月穩定留任通過', cls: 'stage-green', next: null, nextLabel: null }
    };
    return map[stage] || map.submitted;
  }

  function render(state) {
    const jobs = state.jobs || [];
    const apps = state.applications || [];
    const draft = state.employerDraft || createDefaultDraft(state.input.countyId);
    const seekerResult = SafePath.Engine.evaluate(state.input, state.sliderSalary);
    const audit = auditJobDraft(draft);

    const totalViews = jobs.reduce((acc, j) => acc + (j.views || 0), 0);
    const totalMatchedPool = jobs.reduce((acc, j) => acc + (j.matchedUsersCount || 0), 0);
    const hiredCount = apps.filter((a) => ['hired_30', 'hired_90', 'retained_13m'].includes(a.stage)).length;
    const retained90Count = apps.filter((a) => ['hired_90', 'retained_13m'].includes(a.stage)).length;
    const retentionRate = hiredCount > 0 ? Math.round((retained90Count / hiredCount) * 100) : 0;

    // 倫理紅線：單一企業實際錄用少於 5 人時只揭露區間，避免回推個人身分
    const esgHeadcountDisplay =
      hiredCount === 0 ? '尚無錄用（不出具報告）' : hiredCount < 5 ? '1～4 人（區間去識別化保護）' : `${hiredCount} 人`;
    const estNetIncomeCreated = hiredCount * 168000;

    const previewMaxMonthly =
      draft.salaryType === 'monthly'
        ? Number(draft.salaryMax) || 0
        : Math.round((Number(draft.hourlyRate) || 0) * (Number(draft.hoursPerWeek) || 0) * 4.33);
    const previewIsGreenForCurrentSeeker =
      seekerResult.safeMonthlySalary > 0 && previewMaxMonthly <= seekerResult.safeMonthlySalary;

    const countyOptions = SafePath.COUNTIES.map(
      (c) => `<option value="${c.id}" ${draft.countyId === c.id ? 'selected' : ''}>${c.name}</option>`
    ).join('');

    return `
      <div class="employer-shell">
        <!-- 頂部介紹帶（對齊分頁四企業價值主張） -->
        <section class="emp-hero">
          <div>
            <span class="q-badge q-badge--teal">SafePath ESG 企業端後台｜雙入口即時連動</span>
            <h1 class="emp-title">職缺合規刊登審核 × 入口二推廣置頂 × ESG 影響力憑證</h1>
            <p class="emp-subtitle">
              您缺的穩定人力一直都在，只是怕失去補助而不敢來；我們幫求職者算清安全線、雙向銜接政府最高 13.2 萬僱用獎助，並將穩定僱用成果轉化為寫進 2026 ESG 評鑑（社會面 31%）與政府標案的量化數據。
            </p>
          </div>
          <div class="emp-hero-actions">
            <button type="button" class="btn-outline btn-md" data-action="switch-view" data-view="seeker" data-page="10B">
              🟢 看入口一（綠色適配）
            </button>
            <button type="button" class="btn-outline btn-md" data-action="switch-view" data-view="seeker" data-page="explore">
              📌 看入口二（全站置頂）
            </button>
          </div>
        </section>

        <!-- KPI 總覽卡片 -->
        <section class="emp-kpi-grid">
          <div class="emp-kpi-card">
            <span class="emp-kpi-label">已審核上架職缺</span>
            <strong class="emp-kpi-value">${jobs.length} 則</strong>
            <small>100% 通過 116 年最低工資與反歧視審核</small>
          </div>
          <div class="emp-kpi-card">
            <span class="emp-kpi-label">符合安全薪資人數（去識別化）</span>
            <strong class="emp-kpi-value text-teal">${totalMatchedPool} 位</strong>
            <small>僅顯示統計熱度，絕不外洩任何個人資料</small>
          </div>
          <div class="emp-kpi-card">
            <span class="emp-kpi-label">雙入口累計職缺瀏覽</span>
            <strong class="emp-kpi-value">${totalViews.toLocaleString()} 次</strong>
            <small>入口一依安全適配排序・入口二支援置頂加值</small>
          </div>
          <div class="emp-kpi-card">
            <span class="emp-kpi-label">應徵追蹤／90 天穩定留任率</span>
            <strong class="emp-kpi-value text-green">${apps.length} 筆 ／ ${retentionRate}%</strong>
            <small>追蹤第 30 天、90 天及第 13 個月留任狀態</small>
          </div>
        </section>

        <!-- 主兩欄區：左新增職缺＋自動審核 / 右 ESG 影響力憑證＋應徵追蹤 -->
        <div class="emp-main-grid">
          <!-- 左欄：新增職缺表單、雙入口倫理防火牆與即時合規審核 -->
          <section class="page-card emp-form-card">
            <div class="section-head-row">
              <div>
                <span class="q-badge q-badge--green">雙入口即時連動</span>
                <h2 class="section-title">刊登新職缺（自動審核＋雙入口方案設定）</h2>
              </div>
            </div>
            <p class="small-desc" style="margin-bottom:14px;">
              通過審核後會<strong>同時曝光於「入口一」與「入口二」</strong>：入口一嚴守安全上限綠色標章（付費不買排名），入口二依您勾選之置頂／急徵方案加速曝光！
            </p>

            <form id="employerJobForm" class="emp-form">
              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="empTitle">職缺名稱 *</label>
                  <input id="empTitle" type="text" class="text-input" data-emp-field="title" value="${escapeHtml(draft.title)}" placeholder="例如：早班餐飲服務夥伴" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="empCompany">企業／門市名稱 *</label>
                  <input id="empCompany" type="text" class="text-input" data-emp-field="company" value="${escapeHtml(draft.company)}" placeholder="例如：嘉禾手作早午餐" />
                </div>
              </div>

              <div class="form-row-3">
                <div class="form-group">
                  <label class="form-label" for="empCounty">工作縣市</label>
                  <select id="empCounty" class="form-select" data-emp-field="countyId">${countyOptions}</select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="empDistrict">鄉鎮市區</label>
                  <input id="empDistrict" type="text" class="text-input" data-emp-field="district" value="${escapeHtml(draft.district)}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="empCategory">產業類別</label>
                  <select id="empCategory" class="form-select" data-emp-field="category">
                    ${['連鎖餐飲', '清潔物業', '物流理貨', '零售超商', '餐飲製造']
                      .map((cat) => `<option value="${cat}" ${draft.category === cat ? 'selected' : ''}>${cat}</option>`)
                      .join('')}
                  </select>
                </div>
              </div>

              <div class="form-row-3">
                <div class="form-group">
                  <label class="form-label" for="empSalaryType">計薪方式</label>
                  <select id="empSalaryType" class="form-select" data-emp-field="salaryType">
                    <option value="monthly" ${draft.salaryType === 'monthly' ? 'selected' : ''}>月薪（≥ $30,900）</option>
                    <option value="hourly" ${draft.salaryType === 'hourly' ? 'selected' : ''}>時薪（≥ $205）</option>
                  </select>
                </div>

                ${
                  draft.salaryType === 'monthly'
                    ? `
                    <div class="form-group">
                      <label class="form-label" for="empSalaryMin">月薪下限（元）</label>
                      <input id="empSalaryMin" type="number" step="500" class="text-input" data-emp-number="salaryMin" value="${draft.salaryMin}" />
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="empSalaryMax">月薪上限（元）</label>
                      <input id="empSalaryMax" type="number" step="500" class="text-input" data-emp-number="salaryMax" value="${draft.salaryMax}" />
                    </div>
                  `
                    : `
                    <div class="form-group">
                      <label class="form-label" for="empHourlyRate">時薪（元/時）</label>
                      <input id="empHourlyRate" type="number" step="5" class="text-input" data-emp-number="hourlyRate" value="${draft.hourlyRate}" />
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="empHoursWeek">每週排班工時</label>
                      <input id="empHoursWeek" type="number" min="8" max="40" step="1" class="text-input" data-emp-number="hoursPerWeek" value="${draft.hoursPerWeek}" />
                    </div>
                  `
                }
              </div>

              <div class="form-row-3">
                <div class="form-group">
                  <label class="form-label" for="empShiftType">班別類型</label>
                  <select id="empShiftType" class="form-select" data-emp-field="shiftType">
                    <option value="day" ${draft.shiftType === 'day' ? 'selected' : ''}>早班／日班</option>
                    <option value="evening" ${draft.shiftType === 'evening' ? 'selected' : ''}>晚班／輪班</option>
                    <option value="flex" ${draft.shiftType === 'flex' ? 'selected' : ''}>彈性排班</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="empShift">詳細工時說明</label>
                  <input id="empShift" type="text" class="text-input" data-emp-field="shift" value="${escapeHtml(draft.shift)}" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="empCommute">通勤條件說明</label>
                  <input id="empCommute" type="text" class="text-input" data-emp-field="commute" value="${escapeHtml(draft.commute)}" />
                </div>
              </div>

              <div class="form-group">
                <label class="form-label" for="empHighlights">職缺特色（以「、」分隔；系統自動偵測就業歧視詞彙）</label>
                <input id="empHighlights" type="text" class="text-input" data-emp-field="highlightsText" value="${escapeHtml(draft.highlightsText)}" />
              </div>

              <!-- 合規必要勾選 -->
              <div class="emp-checks">
                <label class="emp-check-item">
                  <input type="checkbox" data-emp-checkbox="fullInsurance" ${draft.fullInsurance ? 'checked' : ''} />
                  <span>✅ 承諾依實際工資足額投保勞健保與提撥 6% 勞退（強制必要條件，年約不免審核）</span>
                </label>
                <label class="emp-check-item">
                  <input type="checkbox" data-emp-checkbox="govRegistered" ${draft.govRegistered ? 'checked' : ''} />
                  <span>🏛️ 已同步於公立就業服務中心辦理求才登記（錄用持推介卡人選可申請每月最高 1.1 萬僱用獎助）</span>
                </label>
              </div>

              <!-- 入口二付費加值與 ESG 共融方案設定（雙軌倫理防火牆） -->
              <div class="promo-option-box">
                <div class="promo-option-title">📣 方案加值設定（僅影響入口二排序，絕不竄改入口一安全排序）</div>
                <div class="emp-checks" style="margin:8px 0 0;">
                  <label class="emp-check-item">
                    <input type="checkbox" data-emp-checkbox="esgPartner" ${draft.esgPartner ? 'checked' : ''} />
                    <span>🌿 <strong>ESG 共融夥伴認證標章</strong>（雙入口展示認證標章＋入口二 ESG 專區曝光＋年底彙整去識別化 SROI 影響力報告）</span>
                  </label>
                  <label class="emp-check-item">
                    <input type="checkbox" data-emp-checkbox="spotlight" ${draft.spotlight ? 'checked' : ''} />
                    <span>📌 <strong>入口二「付費置頂（Top Spotlight）」加值</strong>（於入口二排至最上方並標示「推廣」）</span>
                  </label>
                  <label class="emp-check-item">
                    <input type="checkbox" data-emp-checkbox="urgent" ${draft.urgent ? 'checked' : ''} />
                    <span>🔥 <strong>入口二「急徵高亮標籤」加值</strong>（加速旺季基層人力補齊）</span>
                  </label>
                </div>
              </div>

              <!-- 即時自動審核結果區 -->
              <div class="audit-box ${audit.passed ? 'audit-box--pass' : 'audit-box--fail'}" style="margin-top:14px;">
                <div class="audit-title">
                  ${audit.passed ? '🟢 自動合規審核通過（符合 116 年最低工資與反歧視規範）' : '🔴 自動合規審核未通過（請修正以下項目）'}
                </div>
                ${audit.errors.length > 0 ? `<ul class="audit-list audit-list--err">${audit.errors.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>` : ''}
                ${audit.warnings.length > 0 ? `<ul class="audit-list audit-list--warn">${audit.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join('')}</ul>` : ''}
                <div class="audit-sync-preview">
                  <div>📡 <strong>入口一預覽（安全優先・不賣排名）：</strong>對目前試算求職者（上限 NT$${seekerResult.safeMonthlySalary.toLocaleString()}），此職缺最高月薪 NT$${previewMaxMonthly.toLocaleString()}，將呈現為
                    ${
                      previewIsGreenForCurrentSeeker
                        ? `<span class="inline-green-tag">🟢 綠色安全標章（置頂）</span>`
                        : `<span class="inline-neutral-tag">不標註顏色（附第 15 條免計提示）</span>`
                    }
                  </div>
                  <div style="margin-top:4px;">📣 <strong>入口二預覽（開放職缺池）：</strong>
                    ${draft.spotlight ? '<span class="badge-promo">📌 推廣置頂</span> ' : ''}
                    ${draft.urgent ? '<span class="badge-urgent">🔥 急徵</span> ' : ''}
                    ${draft.esgPartner ? '<span class="badge-esg">🌿 ESG 共融認證</span>' : '標準曝光排序'}
                  </div>
                </div>
              </div>

              <div class="cta-row">
                <button type="submit" class="btn-primary btn-lg" ${audit.passed ? '' : 'disabled'}>
                  通過審核並同步上架至雙入口 →
                </button>
              </div>
            </form>
          </section>

          <!-- 右欄：ESG 共融影響力儀表板 ＋ 應徵與 30/90天/13個月留任追蹤 ＋ 就服求才懶人包 -->
          <div class="emp-right-col">
            <!-- ESG 共融影響力憑證預覽卡 -->
            <section class="page-card esg-panel-card">
              <div class="section-head-row">
                <div>
                  <span class="q-badge q-badge--green">ESG 共融夥伴專區｜社會面 S 權重 31%</span>
                  <h2 class="section-title">去識別化《ESG 共融就業影響力憑證》</h2>
                </div>
              </div>
              <p class="small-desc">
                對應 2026 臺灣證交所 ESG 評鑑（社會面 31%）、GRI 405 與政府最有利標 CSR 評分（中央 34.37%／國營 41.52%）。嚴守隱私紅線：<strong>少於 5 人只揭露區間、無實際錄用不出具報告</strong>。
              </p>

              <div class="esg-metrics-grid">
                <div class="esg-metric-box">
                  <span>弱勢與邊緣戶錄用人數</span>
                  <strong>${esgHeadcountDisplay}</strong>
                </div>
                <div class="esg-metric-box">
                  <span>推估創造家庭年增可支配所得</span>
                  <strong>${hiredCount > 0 ? 'NT$' + estNetIncomeCreated.toLocaleString() : '尚無數據'}</strong>
                </div>
                <div class="esg-metric-box">
                  <span>90 天穩定留任率（目標 ≥ 70%）</span>
                  <strong class="text-green">${retentionRate}%</strong>
                </div>
                <div class="esg-metric-box">
                  <span>對應國際永續指標</span>
                  <strong>GRI 405 ・ SDG 1/8/10</strong>
                </div>
              </div>

              <button type="button" class="btn-outline btn-md btn-full" data-action="open-esg-cert" style="margin-top:12px;">
                📄 預覽本年度去識別化 SROI 影響力憑證摘要
              </button>
            </section>

            <!-- 應徵與第 30 天／90 天／第 13 個月匿名留任追蹤 -->
            <section class="page-card">
              <span class="q-badge q-badge--blue">雙入口即時應徵與留任追蹤</span>
              <h2 class="section-title">求職者應徵與留任進度（共 ${apps.length} 筆）</h2>
              <p class="small-desc" style="margin-bottom:12px;">
                平臺不代約面試、不代談條件，交由企業人資直接聯繫；並於第 30 天、90 天及第 13 個月匿名關懷留任（若企業領完 12 個月獎助即解僱且 13 個月留任率 &lt; 50%，將降權或停權）。
              </p>

              <div class="app-track-list">
                ${apps
                  .map((app) => {
                    const st = getStageMeta(app.stage);
                    return `
                      <div class="app-track-card ${app.isNew ? 'is-new-app' : ''}">
                        <div class="app-track-top">
                          <span class="stage-pill ${st.cls}">${st.label}</span>
                          <span class="app-date">${escapeHtml(app.sourceEntry || '入口一')} ・ ${escapeHtml(app.appliedAt)}</span>
                        </div>
                        <div class="app-track-title">${escapeHtml(app.jobTitle)}</div>
                        <div class="app-track-sub">${escapeHtml(app.applicantLabel)} ・ ${escapeHtml(app.safeStatusLabel)}</div>
                        <div class="app-track-meta">
                          ${
                            app.disclosedStatus === 'disclosed'
                              ? `<span class="meta-chip meta-chip--teal">🛡️ 求職者自願揭露弱勢身分（可配合就服推介）</span>`
                              : app.disclosedStatus === 'private'
                              ? `<span class="meta-chip meta-chip--gray">🔒 求職者選擇暫不揭露社福身分（一般履歷）</span>`
                              : `<span class="meta-chip meta-chip--gray">🔍 入口二一般求職投遞</span>`
                          }
                          <span class="meta-chip">${escapeHtml(app.govCardStatus)}</span>
                        </div>
                        <div class="app-track-footer">
                          <span>${app.daysEmployed > 0 ? `累計穩定任職 ${app.daysEmployed} 天` : '已轉交企業人資接洽面試'}</span>
                          ${
                            st.next
                              ? `<button type="button" class="mini-advance-btn" data-action="advance-app" data-app-id="${app.id}">${st.nextLabel}</button>`
                              : `<span class="retained-done-tag">✓ 通過第 13 個月留任驗證</span>`
                          }
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </section>
          </div>
        </div>

        <!-- 一鍵對照：公立就服求才登記懶人包 × 企業財務效益帳（對齊分頁四第三、四章） -->
        <section class="page-card emp-guide-card">
          <div class="emp-guide-grid">
            <div>
              <span class="q-badge q-badge--teal">一鍵對照・公立就服求才登記懶人包</span>
              <h2 class="section-title">4 步驟合法銜接政府「僱用獎助」</h2>
              <ol class="policy-list">
                <li><strong>步驟 1：</strong>於本平台通過最低工資與足額投保審核並上架職缺。</li>
                <li><strong>步驟 2：</strong>同步於「台灣就業通」或鄰近公立就業服務中心完成<strong>求才登記</strong>（兩邊條件一致）。</li>
                <li><strong>步驟 3：</strong>錄用已辦理求職登記並持公立就服中心<strong>《僱用獎助推介卡》</strong>之低收／中低收或中高齡求職者（注意：須先領卡再錄用，事後補辦無效）。</li>
                <li><strong>步驟 4：</strong>滿 30 日起依法向公立就業中心申請僱用獎助，<strong>平台不代辦、不抽成</strong>。</li>
              </ol>
            </div>
            <div class="roi-summary-box">
              <span class="q-badge q-badge--amber">企業用人財務效益試算（每人首年）</span>
              <h4>為什麼比傳統人力銀行更划算？</h4>
              <div class="roi-line"><span>🏛️ 勞動部僱用獎助現金補貼（$11,000 × 12 月）</span><strong>最高 NT$132,000</strong></div>
              <div class="roi-line"><span>📉 離職率降 15%～40% 省下重招與培訓成本（推估）</span><strong>約 NT$185,000</strong></div>
              <div class="roi-line roi-line--total"><span>✨ 穩定僱用 1 位合格弱勢員工首年綜合效益</span><strong>最高約 NT$317,000</strong></div>
              <p class="small-desc" style="margin-top:8px;">
                ※ 平台提供彈性之「基礎／分級刊登」、「入口二置頂加值」與「ESG 共融夥伴年約」合作方案，詳依簽約方案計費；求職者全程免費。
              </p>
            </div>
          </div>
        </section>

        <!-- 底部：已刊登職缺成效管理表 -->
        <section class="page-card">
          <h2 class="section-title">目前上架職缺與雙入口狀態管理（共 ${jobs.length} 則）</h2>
          <div class="table-scroll">
            <table class="emp-table">
              <thead>
                <tr>
                  <th>職缺名稱／企業</th>
                  <th>地區與薪資</th>
                  <th>去識別化符合安全人數</th>
                  <th>瀏覽數</th>
                  <th>入口二推廣／ESG 狀態</th>
                  <th>公立就服求才登記</th>
                </tr>
              </thead>
              <tbody>
                ${jobs
                  .map(
                    (j) => `
                    <tr>
                      <td>
                        <strong>${escapeHtml(j.title)}</strong>
                        ${j.isNewlyPosted ? '<span class="badge-new" style="margin-left:6px;">✨ 新上架</span>' : ''}
                        <div class="tbl-sub">${escapeHtml(j.company)} ・ ${escapeHtml(j.category)}</div>
                      </td>
                      <td>
                        <div>${escapeHtml(j.district)}</div>
                        <div class="tbl-sub">
                          ${
                            j.salaryType === 'hourly'
                              ? `時薪 $${j.hourlyRate}（約 $${j.salaryMin.toLocaleString()}–$${j.salaryMax.toLocaleString()}）`
                              : `月薪 $${j.salaryMin.toLocaleString()}–$${j.salaryMax.toLocaleString()}`
                          }
                        </div>
                      </td>
                      <td><strong class="text-teal">${j.matchedUsersCount} 位</strong></td>
                      <td>${j.views} 次</td>
                      <td>
                        <div class="tbl-badges">
                          ${j.spotlight ? '<span class="badge-promo">📌 入口二置頂</span>' : ''}
                          ${j.urgent ? '<span class="badge-urgent">🔥 急徵</span>' : ''}
                          ${j.esgPartner ? '<span class="badge-esg">🌿 ESG 認證</span>' : '<span class="tbl-sub">一般刊登</span>'}
                        </div>
                      </td>
                      <td>
                        <button type="button" class="toggle-gov-btn ${j.govRegistered ? 'is-on' : ''}" data-action="toggle-gov-reg" data-job-id="${j.id}">
                          ${j.govRegistered ? '✓ 已完成求才登記' : '○ 尚未登記（點擊切換）'}
                        </button>
                      </td>
                    </tr>
                  `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;
  }

  /**
   * 去識別化《ESG 共融就業影響力憑證（SROI 報告）》預覽彈窗
   */
  function renderEsgCertificateModal(state) {
    const apps = state.applications || [];
    const hired = apps.filter((a) => ['hired_30', 'hired_90', 'retained_13m'].includes(a.stage));
    const hiredCount = hired.length;
    const retained90 = apps.filter((a) => ['hired_90', 'retained_13m'].includes(a.stage)).length;
    const retentionRate = hiredCount > 0 ? Math.round((retained90 / hiredCount) * 100) : 0;
    const headcountText =
      hiredCount === 0 ? '尚無實際錄用紀錄（依倫理紅線不出具憑證）' : hiredCount < 5 ? '1～4 人（未滿 5 人採區間揭露，防範回推個人身分）' : `${hiredCount} 人`;
    const netIncome = hiredCount * 168000;

    return `
      <div class="modal-header">
        <div>
          <span class="q-badge q-badge--green">去識別化平台統計報告（非第三方認證）</span>
          <h3>《ESG 共融就業影響力憑證（SROI 摘要）》</h3>
        </div>
        <button type="button" class="modal-close" data-action="close-modal" aria-label="關閉">✕</button>
      </div>
      <div class="modal-body">
        <div class="cert-preview-sheet">
          <div class="cert-top">
            <strong>薪安導航 SafePath ESG｜年度共融僱用成果統計</strong>
            <span>報告期間：115–116 年度 ・ 外部影響力顧問審閱框架</span>
          </div>
          <div class="cert-rows">
            <div><span>對應評鑑與揭露標準</span><strong>臺灣證交所 2026 ESG 評鑑（社會面 S 31%）、GRI 405、最有利標 CSR</strong></div>
            <div><span>經濟弱勢與近貧邊緣戶錄用規模</span><strong>${headcountText}</strong></div>
            <div><span>推估創造受助家庭年增可支配所得</span><strong>${hiredCount > 0 ? '約 NT$' + netIncome.toLocaleString() + '（採 70% 保守歸因）' : '—'}</strong></div>
            <div><span>90 天穩定留任率</span><strong>${hiredCount > 0 ? retentionRate + '%（目標 ≥ 70%）' : '—'}</strong></div>
            <div><span>聯合國永續發展目標對接</span><strong>SDG 1.3 ・ SDG 8.5 ・ SDG 10.2 ・ SDG 17.17</strong></div>
          </div>
          <p class="cert-footnote">
            ※ 隱私與倫理聲明：本統計完全去識別化，絕不含任何可辨識個別員工之姓名、身分證字號或社福證明文件；單一企業錄用人數未達 5 人時依法定倫理紅線僅揭露區間。本報告為平台實際錄用與留任追蹤之彙整統計，供永續報告書與標案佐證參考。
          </p>
        </div>
        <button type="button" class="btn-primary btn-md btn-full" data-action="close-modal" style="margin-top:14px;">關閉預覽</button>
      </div>
    `;
  }

  SafePath.Employer = {
    auditJobDraft,
    createDefaultDraft,
    render,
    renderEsgCertificateModal
  };
})(window);
