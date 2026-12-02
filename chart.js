/**
 * 薪安導航 SafePath — 互動式福利斷崖 SVG 圖表 & 離線 PNG 公所備件清單生成器
 * 零外部依賴，離線雙擊 index.html 即可完整運作。
 */
(function (global) {
  'use strict';

  const SafePath = (global.SafePath = global.SafePath || {});

  function formatMoney(n) {
    return '$' + Math.round(n).toLocaleString('zh-TW');
  }

  /**
   * Page 0 迷你版福利懸崖示意圖（純 SVG）
   */
  function renderMiniCliffSvg() {
    return `
      <svg viewBox="0 0 360 150" class="mini-cliff-svg" role="img" aria-label="福利懸崖示意圖：綠燈安全區與紅燈斷崖區">
        <defs>
          <linearGradient id="safeZoneGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#16A34A" stop-opacity="0.16" />
            <stop offset="100%" stop-color="#16A34A" stop-opacity="0.02" />
          </linearGradient>
          <linearGradient id="cliffZoneGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#DC2626" stop-opacity="0.22" />
            <stop offset="100%" stop-color="#DC2626" stop-opacity="0.04" />
          </linearGradient>
        </defs>
        <rect x="34" y="16" width="154" height="102" fill="url(#safeZoneGrad)" rx="6" />
        <rect x="188" y="16" width="84" height="102" fill="url(#cliffZoneGrad)" rx="4" />
        <line x1="34" y1="118" x2="342" y2="118" stroke="#CBD5E1" stroke-width="1.5" />
        <line x1="34" y1="16" x2="34" y2="118" stroke="#CBD5E1" stroke-width="1.5" />
        <!-- 軌道 B 虛線 -->
        <line x1="188" y1="42" x2="332" y2="22" stroke="#64748B" stroke-width="2" stroke-dasharray="5 4" />
        <!-- 一般就業藍線階梯 -->
        <polyline points="34,94 188,42 188,78 272,42 332,26" fill="none" stroke="#0F766E" stroke-width="3.2" stroke-linejoin="round" />
        <!-- 垂直斷崖線 -->
        <line x1="188" y1="16" x2="188" y2="118" stroke="#DC2626" stroke-width="1.5" stroke-dasharray="4 3" />
        <!-- 最低工資綠點 -->
        <circle cx="164" cy="50" r="5.5" fill="#16A34A" stroke="#FFFFFF" stroke-width="2" />
        <!-- 標註文字 -->
        <text x="110" y="32" text-anchor="middle" fill="#15803D" font-size="11" font-weight="700">🟢 綠燈安全區</text>
        <text x="230" y="32" text-anchor="middle" fill="#B91C1C" font-size="11" font-weight="700">🔴 越賺越窮斷崖</text>
        <text x="164" y="69" text-anchor="middle" fill="#15803D" font-size="10" font-weight="700">安全月薪內</text>
        <text x="292" y="18" text-anchor="middle" fill="#475569" font-size="10">免計軌道</text>
        <text x="342" y="135" text-anchor="end" fill="#64748B" font-size="10.5">預期月薪 →</text>
        <text x="38" y="135" text-anchor="start" fill="#64748B" font-size="10.5">補助＋薪資總實領</text>
      </svg>
    `;
  }

  /**
   * Page 9 核心互動「福利斷崖（Benefits Cliff）」折線階梯圖
   * 支援低收入戶（現金補助階梯）與中低收入戶（年度隱形福利價值階梯）自動切換
   */
  function renderBenefitsCliffSvg(result) {
    const META = SafePath.META;
    const isMidLow = result.isMidLowMode;

    // 動態調整 X 軸最大值（預設 65,000，若安全上限較高則自動延伸）
    const maxRef = Math.max(
      65000,
      result.safeMonthlySalary + 12000,
      result.cliff.cliff2Start + 10000,
      result.simulatedSalary + 5000
    );
    const maxX = Math.ceil(maxRef / 5000) * 5000;

    const width = 620;
    const height = 310;
    const pad = { top: 34, right: 26, bottom: 52, left: 66 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const xToPx = (val) => pad.left + (Math.min(maxX, Math.max(0, val)) / maxX) * plotW;

    if (isMidLow) {
      // 中低收入戶模式：年度總價值（年薪＋其他年收＋年度隱形福利價值）
      const hiddenVal = result.subsidies.annualHiddenBenefitValue;
      const safeX = result.safeSalaryMidLow;
      const otherAnnual = result.hh.otherTotalIncome * 12;

      const calcAnnualY = (salary) =>
        salary * 12 + otherAnnual + (salary <= safeX ? hiddenVal : 0);

      const maxY = Math.ceil((maxX * 12 + otherAnnual + hiddenVal + 60000) / 100000) * 100000;
      const minY = Math.max(0, Math.floor(otherAnnual / 100000) * 100000);
      const yToPx = (val) =>
        pad.top + plotH - ((Math.min(maxY, Math.max(minY, val)) - minY) / (maxY - minY || 1)) * plotH;

      const breakEvenSalary = Math.min(maxX, safeX + Math.round(hiddenVal / 12));

      // 折線點
      const pts = [];
      pts.push([0, calcAnnualY(0)]);
      if (safeX > 0 && safeX < maxX) {
        pts.push([safeX, calcAnnualY(safeX)]);
        pts.push([safeX + 1, calcAnnualY(safeX + 1)]);
      }
      pts.push([maxX, calcAnnualY(maxX)]);

      const polyPoints = pts.map(([x, y]) => `${xToPx(x).toFixed(1)},${yToPx(y).toFixed(1)}`).join(' ');

      // 軌道 B 虛線（維持免計）
      const trackBLine =
        safeX > 0 && safeX < maxX
          ? `<line x1="${xToPx(safeX).toFixed(1)}" y1="${yToPx(calcAnnualY(safeX)).toFixed(1)}" x2="${xToPx(maxX).toFixed(1)}" y2="${yToPx(maxX * 12 + otherAnnual + hiddenVal).toFixed(1)}" stroke="#64748B" stroke-width="2.2" stroke-dasharray="6 5" />`
          : '';

      // 紅色年度虧損區
      const redRect =
        safeX > 0 && safeX < maxX
          ? `
            <rect x="${xToPx(safeX).toFixed(1)}" y="${pad.top}" width="${Math.max(4, xToPx(breakEvenSalary) - xToPx(safeX)).toFixed(1)}" height="${plotH}" fill="#DC2626" fill-opacity="0.14" />
            <text x="${((xToPx(safeX) + xToPx(breakEvenSalary)) / 2).toFixed(1)}" y="${pad.top + 16}" text-anchor="middle" fill="#B91C1C" font-size="11" font-weight="700">年度福利落差區</text>
          `
          : '';

      const curX = xToPx(result.simulatedSalary);
      const curY = yToPx(calcAnnualY(result.simulatedSalary));
      const dotColor =
        result.statusLight === 'red' ? '#DC2626' : result.statusLight === 'amber' ? '#D97706' : '#16A34A';

      // X 軸刻度
      const xTicks = [];
      const xStep = maxX > 70000 ? 15000 : 10000;
      for (let v = 0; v <= maxX; v += xStep) {
        xTicks.push(`
          <line x1="${xToPx(v).toFixed(1)}" y1="${pad.top + plotH}" x2="${xToPx(v).toFixed(1)}" y2="${pad.top + plotH + 5}" stroke="#94A3B8" />
          <text x="${xToPx(v).toFixed(1)}" y="${pad.top + plotH + 20}" text-anchor="middle" fill="#475569" font-size="11">${v === 0 ? '$0' : '$' + (v / 1000) + 'k'}</text>
        `);
      }

      // Y 軸刻度
      const yTicks = [];
      const ySteps = 4;
      for (let i = 0; i <= ySteps; i++) {
        const val = minY + ((maxY - minY) / ySteps) * i;
        const py = yToPx(val);
        yTicks.push(`
          <line x1="${pad.left}" y1="${py.toFixed(1)}" x2="${width - pad.right}" y2="${py.toFixed(1)}" stroke="#E2E8F0" stroke-dasharray="3 3" />
          <text x="${pad.left - 8}" y="${(py + 4).toFixed(1)}" text-anchor="end" fill="#475569" font-size="11">${Math.round(val / 10000)}萬</text>
        `);
      }

      return `
        <svg viewBox="0 0 ${width} ${height}" class="cliff-chart-svg" data-max-x="${maxX}" data-pad-left="${pad.left}" data-plot-w="${plotW}" role="img" aria-label="中低收入戶年度隱形福利價值階梯圖">
          ${yTicks.join('')}
          ${redRect}
          <line x1="${pad.left}" y1="${pad.top + plotH}" x2="${width - pad.right}" y2="${pad.top + plotH}" stroke="#94A3B8" stroke-width="1.5" />
          <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" stroke="#94A3B8" stroke-width="1.5" />
          <!-- 最低工資參考線 -->
          <line x1="${xToPx(META.minMonthlyWage).toFixed(1)}" y1="${pad.top}" x2="${xToPx(META.minMonthlyWage).toFixed(1)}" y2="${pad.top + plotH}" stroke="#16A34A" stroke-width="1.5" stroke-dasharray="4 3" />
          <text x="${xToPx(META.minMonthlyWage).toFixed(1)}" y="${pad.top - 10}" text-anchor="middle" fill="#15803D" font-size="11" font-weight="700">最低工資 $30.9k</text>
          <!-- 中低收上限參考線 -->
          ${safeX > 0 && safeX <= maxX ? `
            <line x1="${xToPx(safeX).toFixed(1)}" y1="${pad.top}" x2="${xToPx(safeX).toFixed(1)}" y2="${pad.top + plotH}" stroke="#D97706" stroke-width="1.6" stroke-dasharray="5 3" />
            <text x="${Math.min(width - 75, Math.max(pad.left + 65, xToPx(safeX))).toFixed(1)}" y="${pad.top + plotH - 8}" text-anchor="middle" fill="#B45309" font-size="11" font-weight="700">中低收上限 ${formatMoney(safeX)}</text>
          ` : ''}
          ${trackBLine}
          <polyline points="${polyPoints}" fill="none" stroke="#0F766E" stroke-width="3.2" stroke-linejoin="round" />
          <!-- 目前滑桿位置 -->
          <line x1="${curX.toFixed(1)}" y1="${curY.toFixed(1)}" x2="${curX.toFixed(1)}" y2="${pad.top + plotH}" stroke="${dotColor}" stroke-width="1.5" stroke-dasharray="2 2" />
          <circle cx="${curX.toFixed(1)}" cy="${curY.toFixed(1)}" r="7" fill="${dotColor}" stroke="#FFFFFF" stroke-width="2.5" />
          ${xTicks.join('')}
          <text x="${pad.left + plotW / 2}" y="${height - 8}" text-anchor="middle" fill="#334155" font-size="12" font-weight="600">申請人預期月薪（元／月）</text>
          <text x="16" y="${pad.top + plotH / 2}" text-anchor="middle" fill="#334155" font-size="11.5" font-weight="600" transform="rotate(-90 16 ${pad.top + plotH / 2})">全家年度總價值（含健保/學費減免）</text>
        </svg>
      `;
    }

    // 低收入戶（現金補助福利斷崖階梯圖）
    const otherInc = result.hh.otherTotalIncome;
    const c1 = result.cliff.cliff1Start;
    const c1Drop = result.cliff.cliff1Drop;
    const c1BE = result.cliff.cliff1BreakEven;
    const c2 = result.cliff.cliff2Start;
    const c2Drop = result.cliff.cliff2Drop;

    const calcMonthlyCash = (salary) => salary + otherInc + result.getMonthlySubsidyAtSalary(salary);

    const sampleMax = Math.max(
      calcMonthlyCash(maxX),
      calcMonthlyCash(c1),
      calcMonthlyCash(c2),
      maxX + otherInc + result.subsidies.cat2TotalCash
    );
    const maxY = Math.ceil((sampleMax + 5000) / 10000) * 10000;
    const minY = Math.max(0, Math.floor(otherInc / 10000) * 10000);

    const yToPx = (val) =>
      pad.top + plotH - ((Math.min(maxY, Math.max(minY, val)) - minY) / (maxY - minY || 1)) * plotH;

    // 建立階梯折線點
    const points = [[0, calcMonthlyCash(0)]];
    if (c1Drop > 0 && c1 > 0 && c1 < maxX) {
      points.push([c1, calcMonthlyCash(c1)]);
      points.push([c1 + 1, calcMonthlyCash(c1 + 1)]);
    }
    if (c2Drop > 0 && c2 > c1 && c2 < maxX) {
      points.push([c2, calcMonthlyCash(c2)]);
      points.push([c2 + 1, calcMonthlyCash(c2 + 1)]);
    }
    points.push([maxX, calcMonthlyCash(maxX)]);

    const polyPoints = points.map(([x, y]) => `${xToPx(x).toFixed(1)},${yToPx(y).toFixed(1)}`).join(' ');

    // 軌道 B 虛線（從第一個懸崖處線性向上不掉落）
    const trackBStart = c1Drop > 0 && c1 > 0 ? c1 : c2Drop > 0 && c2 > 0 ? c2 : 0;
    const trackBStartSub = result.getMonthlySubsidyAtSalary(trackBStart);
    const trackBSvg =
      trackBStart > 0 && trackBStart < maxX
        ? `
          <line x1="${xToPx(trackBStart).toFixed(1)}" y1="${yToPx(trackBStart + otherInc + trackBStartSub).toFixed(1)}"
                x2="${xToPx(maxX).toFixed(1)}" y2="${yToPx(maxX + otherInc + trackBStartSub).toFixed(1)}"
                stroke="#64748B" stroke-width="2.2" stroke-dasharray="6 5" />
          <text x="${(xToPx(maxX) - 6).toFixed(1)}" y="${Math.max(pad.top + 14, yToPx(maxX + otherInc + trackBStartSub) - 10).toFixed(1)}"
                text-anchor="end" fill="#475569" font-size="10.5" font-weight="700">軌道 B：收入免計（示意）</text>
        `
        : '';

    // 紅色半透明「越賺越窮虧損區」
    const redBadgeX = Math.min(width - pad.right - 158, Math.max(pad.left + 6, xToPx(c1) + 4));
    const redZone1Svg =
      c1Drop > 0 && c1 > 0 && c1 < maxX
        ? `
          <rect x="${xToPx(c1).toFixed(1)}" y="${pad.top}"
                width="${Math.max(6, xToPx(Math.min(maxX, c1BE)) - xToPx(c1)).toFixed(1)}" height="${plotH}"
                fill="#DC2626" fill-opacity="0.14" />
          <line x1="${xToPx(c1).toFixed(1)}" y1="${yToPx(calcMonthlyCash(c1)).toFixed(1)}"
                x2="${xToPx(Math.min(maxX, c1BE)).toFixed(1)}" y2="${yToPx(calcMonthlyCash(c1)).toFixed(1)}"
                stroke="#DC2626" stroke-width="1.2" stroke-dasharray="3 3" />
          <rect x="${redBadgeX.toFixed(1)}" y="${pad.top + 24}" width="154" height="34" rx="6" fill="#FEF2F2" stroke="#FCA5A5" />
          <text x="${(redBadgeX + 77).toFixed(1)}" y="${pad.top + 38}" text-anchor="middle" fill="#B91C1C" font-size="10.5" font-weight="700">越賺越窮虧損區 (-${formatMoney(c1Drop)})</text>
          <text x="${(redBadgeX + 77).toFixed(1)}" y="${pad.top + 52}" text-anchor="middle" fill="#991B1B" font-size="10">需達 ${formatMoney(c1BE)} 才回本</text>
        `
        : '';

    // 垂直參考線：最低工資、第2款上限、第3款上限
    const minWageX = xToPx(META.minMonthlyWage);
    const refLines = `
      <line x1="${minWageX.toFixed(1)}" y1="${pad.top}" x2="${minWageX.toFixed(1)}" y2="${pad.top + plotH}" stroke="#16A34A" stroke-width="1.5" stroke-dasharray="4 3" />
      <text x="${minWageX.toFixed(1)}" y="${pad.top - 10}" text-anchor="middle" fill="#15803D" font-size="10.5" font-weight="700">最低工資 $30,900</text>
      ${c1Drop > 0 && c1 > 0 && c1 < maxX ? `
        <line x1="${xToPx(c1).toFixed(1)}" y1="${pad.top}" x2="${xToPx(c1).toFixed(1)}" y2="${pad.top + plotH}" stroke="#DC2626" stroke-width="1.4" stroke-dasharray="4 3" />
        <text x="${xToPx(c1).toFixed(1)}" y="${pad.top + plotH - 8}" text-anchor="middle" fill="#B91C1C" font-size="10" font-weight="700">第2款上限 ${formatMoney(c1)}</text>
      ` : ''}
      ${c2 > 0 && c2 < maxX ? `
        <line x1="${xToPx(c2).toFixed(1)}" y1="${pad.top}" x2="${xToPx(c2).toFixed(1)}" y2="${pad.top + plotH}" stroke="#D97706" stroke-width="1.4" stroke-dasharray="4 3" />
        <text x="${Math.min(width - 68, xToPx(c2)).toFixed(1)}" y="${pad.top + plotH - 22}" text-anchor="middle" fill="#B45309" font-size="10" font-weight="700">低收上限 ${formatMoney(c2)}</text>
      ` : ''}
    `;

    // 當前滑桿位置點
    const curX = xToPx(result.simulatedSalary);
    const curCash = calcMonthlyCash(result.simulatedSalary);
    const curY = yToPx(curCash);
    const dotColor =
      result.statusLight === 'red' ? '#DC2626' : result.statusLight === 'amber' ? '#D97706' : '#16A34A';

    // X 軸刻度
    const xTicks = [];
    const xStep = maxX > 70000 ? 15000 : 10000;
    for (let v = 0; v <= maxX; v += xStep) {
      xTicks.push(`
        <line x1="${xToPx(v).toFixed(1)}" y1="${pad.top + plotH}" x2="${xToPx(v).toFixed(1)}" y2="${pad.top + plotH + 5}" stroke="#94A3B8" />
        <text x="${xToPx(v).toFixed(1)}" y="${pad.top + plotH + 20}" text-anchor="middle" fill="#475569" font-size="11">${v === 0 ? '$0' : '$' + (v / 1000) + 'k'}</text>
      `);
    }

    // Y 軸刻度
    const yTicks = [];
    const ySteps = 4;
    for (let i = 0; i <= ySteps; i++) {
      const val = minY + ((maxY - minY) / ySteps) * i;
      const py = yToPx(val);
      yTicks.push(`
        <line x1="${pad.left}" y1="${py.toFixed(1)}" x2="${width - pad.right}" y2="${py.toFixed(1)}" stroke="#E2E8F0" stroke-dasharray="3 3" />
        <text x="${pad.left - 8}" y="${(py + 4).toFixed(1)}" text-anchor="end" fill="#475569" font-size="11">${formatMoney(val)}</text>
      `);
    }

    return `
      <svg viewBox="0 0 ${width} ${height}" class="cliff-chart-svg" data-max-x="${maxX}" data-pad-left="${pad.left}" data-plot-w="${plotW}" role="img" aria-label="福利斷崖折線階梯圖">
        ${yTicks.join('')}
        ${redZone1Svg}
        <line x1="${pad.left}" y1="${pad.top + plotH}" x2="${width - pad.right}" y2="${pad.top + plotH}" stroke="#94A3B8" stroke-width="1.5" />
        <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + plotH}" stroke="#94A3B8" stroke-width="1.5" />
        ${refLines}
        ${trackBSvg}
        <!-- 一般就業實心藍線 -->
        <polyline points="${polyPoints}" fill="none" stroke="#1D4ED8" stroke-width="3.2" stroke-linejoin="round" />
        <!-- 當前滑桿位置 -->
        <line x1="${curX.toFixed(1)}" y1="${curY.toFixed(1)}" x2="${curX.toFixed(1)}" y2="${pad.top + plotH}" stroke="${dotColor}" stroke-width="1.6" stroke-dasharray="2 2" />
        <circle cx="${curX.toFixed(1)}" cy="${curY.toFixed(1)}" r="7.5" fill="${dotColor}" stroke="#FFFFFF" stroke-width="2.5" />
        ${xTicks.join('')}
        <text x="${pad.left + plotW / 2}" y="${height - 8}" text-anchor="middle" fill="#334155" font-size="12" font-weight="600">申請人預期月薪（元／月）— 可直接點擊圖表或拖曳下方滑桿</text>
        <text x="16" y="${pad.top + plotH / 2}" text-anchor="middle" fill="#334155" font-size="11.5" font-weight="600" transform="rotate(-90 16 ${pad.top + plotH / 2})">全家每月實際總現金（元）</text>
      </svg>
    `;
  }

  /**
   * 離線原生 Canvas 繪製「公所備件清單 PNG 長圖」並下載（Page 10A）
   */
  function wrapCanvasText(ctx, text, maxWidth) {
    const lines = [];
    let current = '';
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '\n') {
        lines.push(current);
        current = '';
        continue;
      }
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function downloadChecklistPng(result) {
    const W = 840;
    const padX = 44;
    const contentW = W - padX * 2;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const fontFamily = '"PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';

    // 先計算總高度
    ctx.font = '20px ' + fontFamily;
    let estY = 230;
    result.checklistItems.forEach((item) => {
      const titleLines = wrapCanvasText(ctx, item.title, contentW - 56);
      ctx.font = '16px ' + fontFamily;
      const noteLines = wrapCanvasText(ctx, item.note, contentW - 56);
      ctx.font = '20px ' + fontFamily;
      estY += 46 + titleLines.length * 28 + noteLines.length * 23 + 18;
    });
    const H = Math.max(760, estY + 130);

    canvas.width = W;
    canvas.height = H;

    // 背景
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, W, H);

    // 頂部標題帶
    ctx.fillStyle = '#0F766E';
    ctx.fillRect(0, 0, W, 152);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 30px ' + fontFamily;
    ctx.fillText('薪安導航 SafePath｜公所專屬備件清單', padX, 56);

    ctx.fillStyle = '#CCFBF1';
    ctx.font = '18px ' + fontFamily;
    ctx.fillText(
      `戶籍地：${result.county.name}　｜　目標等級：${result.targetTierLabel}　｜　應計算人口：${result.hh.totalPeople} 人`,
      padX,
      94
    );
    ctx.fillText(
      `安全月薪參考上限：${result.safeMonthlySalary > 0 ? formatMoney(result.safeMonthlySalary) : '請見邊緣戶轉介資源'}　｜　社福窗口：${result.county.socialPhone}`,
      padX,
      126
    );

    // 副標提醒條
    ctx.fillStyle = '#ECFEFF';
    ctx.fillRect(padX, 170, contentW, 42);
    ctx.fillStyle = '#0F766E';
    ctx.font = 'bold 16px ' + fontFamily;
    ctx.fillText(
      `辦理窗口：${result.county.name}戶籍地鄉鎮市區公所社會課 ／ 免費諮詢專線 1957`,
      padX + 14,
      197
    );

    // 繪製每一張清單卡
    let y = 230;
    result.checklistItems.forEach((item) => {
      ctx.font = 'bold 19px ' + fontFamily;
      const titleLines = wrapCanvasText(ctx, item.title, contentW - 60);
      ctx.font = '16px ' + fontFamily;
      const noteLines = wrapCanvasText(ctx, item.note, contentW - 60);

      const cardH = 44 + titleLines.length * 27 + noteLines.length * 23;

      // 白卡底
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(padX, y, contentW, cardH);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(padX, y, contentW, cardH);

      // 左側綠條
      ctx.fillStyle = item.group.includes('排雷') ? '#D97706' : '#0F766E';
      ctx.fillRect(padX, y, 6, cardH);

      // 勾選框
      ctx.strokeStyle = '#0F766E';
      ctx.lineWidth = 2;
      ctx.strokeRect(padX + 20, y + 20, 20, 20);

      // 分類標籤
      ctx.fillStyle = item.group.includes('排雷') ? '#B45309' : '#0F766E';
      ctx.font = 'bold 14px ' + fontFamily;
      ctx.fillText(item.group, padX + 52, y + 26);

      // 標題
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 19px ' + fontFamily;
      let ty = y + 52;
      titleLines.forEach((line) => {
        ctx.fillText(line, padX + 52, ty);
        ty += 27;
      });

      // 備註
      ctx.fillStyle = '#475569';
      ctx.font = '16px ' + fontFamily;
      noteLines.forEach((line) => {
        ctx.fillText(line, padX + 52, ty);
        ty += 23;
      });

      y += cardH + 14;
    });

    // 底部免責聲明
    ctx.fillStyle = '#64748B';
    ctx.font = '14px ' + fontFamily;
    ctx.fillText(
      '※ 本清單依匿名試算結果自動生成，未留存個人身分資料；最終資格與所需文件仍以戶籍地公所及社會局正式審核為準。',
      padX,
      H - 54
    );
    ctx.fillText(
      `生成日期：${new Date().toLocaleDateString('zh-TW')}　｜　薪安導航 SafePath（116 年度最新參數）`,
      padX,
      H - 28
    );

    const link = document.createElement('a');
    link.download = `薪安導航_公所備件清單_${result.county.name}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  SafePath.Chart = {
    renderMiniCliffSvg,
    renderBenefitsCliffSvg,
    downloadChecklistPng
  };
})(window);
