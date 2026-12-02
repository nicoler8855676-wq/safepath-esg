/**
 * 薪安導航 SafePath — 116 年度福利精算與斷崖演算引擎
 * 純函式運算核心，與畫面解耦，並支援 8 大端對端案例自動化驗證。
 */
(function (global) {
  'use strict';

  const SafePath = (global.SafePath = global.SafePath || {});

  function createDefaultInput() {
    return {
      countyId: 'chiayi-county',
      resided183Days: true,
      currentStatus: 'low_2', // low_1 | low_2 | low_3 | low_unsure | mid_low | none
      selfAge: '16_64',       // 16_64 | 65_plus | under_15
      selfWorkStatus: 'working', // working | day_student | unemployed
      selfMonthlySalary: 20000,
      kidsUnder15: 2,
      dayStudents16to25: 0,
      adults16to64: 0,
      adults16to64Working: 0,
      adults16to64TotalWage: 0,
      elders65Plus: 0,
      nonWageIncome: 0,
      assetBracket: 'under_low', // under_low | between_low_mid | over_limit | unsure
      savingsWan: 4,
      realEstate: 'none',        // none | one_home | two_or_more
      // 第二階段排雷（Q5～Q8）
      excludedEstrangedCount: 0,
      exemptPregnant: 0,
      exemptSevereDisability: 0,
      exemptMildDisability: 0,
      exemptCaregiver: false, // 強制上限 Max = 1 人
      taxDependentByRelative: 'no', // no | yes | unsure
      povertyPrograms: [] // ['child_account', 'vocational_training', 'county_savings']
    };
  }

  /**
   * 計算有效家庭成員組成、虛擬所得與工作能力比例
   */
  function computeHouseholdStructure(input) {
    const META = SafePath.META;
    const rawSelfCount = 1;
    const kidsUnder15 = Math.max(0, Number(input.kidsUnder15) || 0);
    const dayStudents = Math.max(0, Number(input.dayStudents16to25) || 0);
    const otherAdultsTotal = Math.max(0, Number(input.adults16to64) || 0);
    const otherAdultsWorking = Math.min(otherAdultsTotal, Math.max(0, Number(input.adults16to64Working) || 0));
    const otherAdultsUnemployed = Math.max(0, otherAdultsTotal - otherAdultsWorking);
    const elders = Math.max(0, Number(input.elders65Plus) || 0);
    const rawTotalPeople = rawSelfCount + kidsUnder15 + dayStudents + otherAdultsTotal + elders;

    // 步驟 1：排除失聯／未盡扶養義務親屬（社救法第 5 條第 3 項第 9 款）
    // 優先從「其他未就業 16~64 歲親屬」扣除，再依序扣除其他有工作親屬、長輩、在學子女，保留申請人本人
    let remainingToExclude = Math.min(Math.max(0, Number(input.excludedEstrangedCount) || 0), Math.max(0, rawTotalPeople - 1));
    const actualExcluded = remainingToExclude;

    let effOtherUnemployed = otherAdultsUnemployed;
    let effOtherWorking = otherAdultsWorking;
    let effElders = elders;
    let effDayStudents = dayStudents;
    let effOtherWorkingWage = Math.max(0, Number(input.adults16to64TotalWage) || 0);

    const dropUnemployed = Math.min(effOtherUnemployed, remainingToExclude);
    effOtherUnemployed -= dropUnemployed;
    remainingToExclude -= dropUnemployed;

    if (remainingToExclude > 0 && effOtherWorking > 0) {
      const dropWorking = Math.min(effOtherWorking, remainingToExclude);
      const ratioKept = (effOtherWorking - dropWorking) / effOtherWorking;
      effOtherWorking -= dropWorking;
      effOtherWorkingWage = Math.round(effOtherWorkingWage * ratioKept);
      remainingToExclude -= dropWorking;
    }

    if (remainingToExclude > 0 && effElders > 0) {
      const dropElders = Math.min(effElders, remainingToExclude);
      effElders -= dropElders;
      remainingToExclude -= dropElders;
    }

    if (remainingToExclude > 0 && effDayStudents > 0) {
      const dropStudents = Math.min(effDayStudents, remainingToExclude);
      effDayStudents -= dropStudents;
      remainingToExclude -= dropStudents;
    }

    const totalPeople = Math.max(1, rawTotalPeople - actualExcluded);

    // 步驟 2：判定申請人本人工作能力與未就業狀態
    const selfIs16to64 = input.selfAge === '16_64';
    const selfIsWorking = selfIs16to64 && input.selfWorkStatus === 'working';
    const selfIsUnemployed = selfIs16to64 && input.selfWorkStatus === 'unemployed';
    const selfSalary = selfIsWorking ? Math.max(0, Number(input.selfMonthlySalary) || 0) : 0;

    // 步驟 3：未就業 16~64 歲非日間部總人數（待 Q6 豁免精算）
    const totalUnemployed16to64 = (selfIsUnemployed ? 1 : 0) + effOtherUnemployed;

    // 步驟 4：Q6 虛擬所得豁免精算（照顧者強制鎖定 Max = 1 人）
    const caregiverExemptCount = input.exemptCaregiver ? 1 : 0;
    const requestedFullExempt =
      Math.max(0, Number(input.exemptPregnant) || 0) +
      Math.max(0, Number(input.exemptSevereDisability) || 0) +
      caregiverExemptCount;
    const actualFullExempt = Math.min(totalUnemployed16to64, requestedFullExempt);

    const remainingAfterFull = Math.max(0, totalUnemployed16to64 - actualFullExempt);
    const actualMildExempt = Math.min(remainingAfterFull, Math.max(0, Number(input.exemptMildDisability) || 0));
    const fullVirtualCount = Math.max(0, remainingAfterFull - actualMildExempt);

    // 將豁免優先套用在申請人本人（若本人未就業），其餘套用至其他未就業成人
    let selfFullExempt = 0;
    let selfMildExempt = 0;
    let selfFullVirtual = 0;

    if (selfIsUnemployed) {
      if (actualFullExempt >= 1) {
        selfFullExempt = 1;
      } else if (actualMildExempt >= 1) {
        selfMildExempt = 1;
      } else {
        selfFullVirtual = 1;
      }
    }

    const otherMildVirtualCount = Math.max(0, actualMildExempt - selfMildExempt);
    const otherFullVirtualCount = Math.max(0, fullVirtualCount - selfFullVirtual);

    const selfBaselineIncome = selfIsWorking
      ? selfSalary
      : selfMildExempt * META.mildDisabilityVirtualIncome + selfFullVirtual * META.minMonthlyWage;

    const otherVirtualIncome =
      otherMildVirtualCount * META.mildDisabilityVirtualIncome +
      otherFullVirtualCount * META.minMonthlyWage;

    const nonWageIncome = Math.max(0, Number(input.nonWageIncome) || 0);
    const otherTotalIncome = effOtherWorkingWage + otherVirtualIncome + nonWageIncome;
    const baselineTotalIncome = selfBaselineIncome + otherTotalIncome;
    const baselinePerCapita = Math.round(baselineTotalIncome / totalPeople);

    // 工作能力人數計算：有工作者 + 輕中度身障（具 70% 部分工作能力）+ 未豁免之未就業 16~64 歲成人
    const workCapableCount =
      (selfIsWorking ? 1 : 0) +
      effOtherWorking +
      actualMildExempt +
      fullVirtualCount;

    const workCapableRatio = workCapableCount / totalPeople;
    const passesCat2WorkRatio = workCapableRatio <= (1 / 3) + 1e-9;

    // 若申請人模擬投入就業（用於安全月薪試算），計算該情境下有工作能力人數
    const selfAlreadyWorkCapable = selfIsWorking || selfMildExempt > 0 || selfFullVirtual > 0;
    const workCapableIfSelfWorks = selfAlreadyWorkCapable ? workCapableCount : workCapableCount + 1;
    const passesCat2WorkRatioIfSelfWorks = (workCapableIfSelfWorks / totalPeople) <= (1 / 3) + 1e-9;

    return {
      rawTotalPeople,
      actualExcluded,
      totalPeople,
      kidsUnder15,
      effDayStudents,
      effElders,
      effOtherWorking,
      effOtherUnemployed,
      totalUnemployed16to64,
      actualFullExempt,
      actualMildExempt,
      fullVirtualCount,
      caregiverExemptCount,
      selfIsWorking,
      selfIsUnemployed,
      selfFullExempt,
      selfMildExempt,
      selfFullVirtual,
      selfBaselineIncome,
      effOtherWorkingWage,
      otherVirtualIncome,
      nonWageIncome,
      otherTotalIncome,
      baselineTotalIncome,
      baselinePerCapita,
      workCapableCount,
      workCapableRatio,
      passesCat2WorkRatio,
      workCapableIfSelfWorks,
      passesCat2WorkRatioIfSelfWorks
    };
  }

  /**
   * 檢查動產與不動產是否符合低收 / 中低收
   */
  function evaluateAssets(input, totalPeople) {
    const META = SafePath.META;
    const lowAssetLimit = META.lowIncomeAssetPerPerson * totalPeople;
    const midLowAssetLimit = META.midLowAssetPerPerson * totalPeople;
    const savingsNtd = Math.max(0, Number(input.savingsWan) || 0) * 10000;

    let lowAssetPass = true;
    let midLowAssetPass = true;
    let assetUnsure = false;

    if (input.assetBracket === 'under_low') {
      lowAssetPass = savingsNtd <= lowAssetLimit;
      midLowAssetPass = savingsNtd <= midLowAssetLimit;
    } else if (input.assetBracket === 'between_low_mid') {
      lowAssetPass = false;
      midLowAssetPass = savingsNtd <= midLowAssetLimit || savingsNtd === 0;
    } else if (input.assetBracket === 'over_limit') {
      lowAssetPass = false;
      midLowAssetPass = false;
    } else {
      assetUnsure = true;
      lowAssetPass = true;
      midLowAssetPass = true;
    }

    // 不動產：2 筆以上（含繼承共有持分）判定為不動產超標風險
    const realEstateExceeded = input.realEstate === 'two_or_more';
    if (realEstateExceeded) {
      lowAssetPass = false;
      midLowAssetPass = false;
    }

    return {
      lowAssetLimit,
      midLowAssetLimit,
      savingsNtd,
      lowAssetPass,
      midLowAssetPass,
      assetUnsure,
      realEstateExceeded
    };
  }

  /**
   * 完整評測與結果計算（含保級模式、新申請瀑布流模式、安全月薪、斷崖圖表座標、黃燈緩衝）
   */
  function evaluate(input, simulatedSalaryOverride) {
    const META = SafePath.META;
    const county = SafePath.getCountyById(input.countyId);
    const hh = computeHouseholdStructure(input);
    const assets = evaluateAssets(input, hh.totalPeople);

    const minLiving = county.minLiving;
    const cat2PerCapita = Math.floor((minLiving * 2) / 3);
    const cat3PerCapita = minLiving;
    const midLowPerCapita = Math.floor(minLiving * 1.5);

    const cat2HouseholdLimit = Math.floor((minLiving * 2 * hh.totalPeople) / 3);
    const cat3HouseholdLimit = minLiving * hh.totalPeople;
    const midLowHouseholdLimit = Math.floor((minLiving * 3 * hh.totalPeople) / 2);

    // 現金補助基準（以 112 臺灣省標準示意）
    const cat2FamilyCash = META.familySubsidyCat2;
    const childCash = hh.kidsUnder15 * META.childSubsidyLow;
    const cat2TotalCash = cat2FamilyCash + childCash;
    const cat3TotalCash = childCash;

    // 判斷模式：保級試算 vs 新申請瀑布流
    const isNewApplication = input.currentStatus === 'none';
    let qualifiedTier = 'edge'; // low_1 | low_2 | low_3 | mid_low | edge
    let targetTier = 'low_2';
    let disqualificationReasons = [];

    if (!input.resided183Days) {
      disqualificationReasons.push('未滿國內實際居住 183 天要件（社救法第 4 條）');
    }
    if (assets.realEstateExceeded) {
      disqualificationReasons.push('名下有 2 筆以上房屋或土地（含共有繼承持分，依公告現值計入）');
    }
    if (input.assetBracket === 'over_limit') {
      disqualificationReasons.push('全戶動產（存款、股票、儲蓄險等）超過法定上限');
    }

    // 瀑布流評估（決定實際可達最高資格）
    let waterfallTier = 'edge';
    if (input.resided183Days && !assets.realEstateExceeded) {
      if (
        assets.lowAssetPass &&
        hh.workCapableCount === 0 &&
        hh.baselineTotalIncome === 0
      ) {
        waterfallTier = 'low_1';
      } else if (
        assets.lowAssetPass &&
        hh.passesCat2WorkRatio &&
        hh.baselineTotalIncome <= cat2HouseholdLimit
      ) {
        waterfallTier = 'low_2';
      } else if (
        assets.lowAssetPass &&
        hh.baselineTotalIncome <= cat3HouseholdLimit
      ) {
        waterfallTier = 'low_3';
      } else if (
        assets.midLowAssetPass &&
        hh.baselineTotalIncome <= midLowHouseholdLimit
      ) {
        waterfallTier = 'mid_low';
      } else {
        waterfallTier = 'edge';
      }
    }

    if (isNewApplication) {
      qualifiedTier = waterfallTier;
      targetTier = waterfallTier === 'edge' ? 'mid_low' : waterfallTier;
    } else {
      qualifiedTier = waterfallTier;
      if (input.currentStatus === 'low_unsure') {
        targetTier = hh.passesCat2WorkRatio ? 'low_2' : 'low_3';
      } else {
        targetTier = input.currentStatus;
      }
    }

    // 若使用者選保級但本身財產／居住條件明顯超標，也要誠實提示邊緣風險
    const isEdgeCase =
      !input.resided183Days ||
      assets.realEstateExceeded ||
      input.assetBracket === 'over_limit' ||
      (isNewApplication && waterfallTier === 'edge');

    // 計算「申請人本人安全月薪上限」（保住 targetTier）
    const targetHouseholdLimit =
      targetTier === 'low_1'
        ? cat2HouseholdLimit
        : targetTier === 'low_2'
        ? cat2HouseholdLimit
        : targetTier === 'low_3'
        ? cat3HouseholdLimit
        : midLowHouseholdLimit;

    // 各款別對申請人個人而言的安全月薪上限（全戶上限扣除其他家人收入）
    const safeSalaryCat2 = hh.passesCat2WorkRatioIfSelfWorks
      ? Math.max(0, cat2HouseholdLimit - hh.otherTotalIncome)
      : 0;
    const safeSalaryCat3 = Math.max(0, cat3HouseholdLimit - hh.otherTotalIncome);
    const safeSalaryMidLow = Math.max(0, midLowHouseholdLimit - hh.otherTotalIncome);

    let safeMonthlySalary = 0;
    if (isEdgeCase) {
      safeMonthlySalary = 0;
    } else if (targetTier === 'low_1') {
      // 低收第 1 款本無工作能力，若透過軌道 B 脫貧方案就業則可享免計；一般就業則對標第 2/3 款
      safeMonthlySalary = hh.passesCat2WorkRatioIfSelfWorks ? safeSalaryCat2 : safeSalaryCat3;
    } else if (targetTier === 'low_2') {
      safeMonthlySalary = hh.passesCat2WorkRatioIfSelfWorks ? safeSalaryCat2 : 0;
    } else if (targetTier === 'low_3') {
      safeMonthlySalary = safeSalaryCat3;
    } else {
      safeMonthlySalary = safeSalaryMidLow;
    }

    // 模擬預期月薪（滑桿值，預設 116 年最低工資 30,900）
    const simulatedSalary =
      simulatedSalaryOverride !== undefined && simulatedSalaryOverride !== null
        ? Math.max(0, Number(simulatedSalaryOverride))
        : META.minMonthlyWage;

    // 計算「模擬薪資下的現金補助與實領總現金」
    const isMidLowMode = targetTier === 'mid_low' || (!isNewApplication && input.currentStatus === 'mid_low');
    const simTotalHouseholdIncome = simulatedSalary + hh.otherTotalIncome;

    function getMonthlySubsidyAtSalary(salary) {
      if (isEdgeCase || isMidLowMode) return 0;
      const totalInc = salary + hh.otherTotalIncome;
      if (hh.passesCat2WorkRatioIfSelfWorks && totalInc <= cat2HouseholdLimit) {
        return cat2TotalCash;
      }
      if (totalInc <= cat3HouseholdLimit) {
        return cat3TotalCash;
      }
      return 0;
    }

    const simSubsidy = getMonthlySubsidyAtSalary(simulatedSalary);
    const simTotalCash = simulatedSalary + hh.otherTotalIncome + simSubsidy;

    // 計算中低收入戶年度隱形福利價值（健保 50% + 高中職以上學雜費 60% 減免，約 35,000 ~ 55,000 元/年）
    const annualHiddenBenefitValue = Math.min(
      55000,
      Math.max(35000, 18000 + hh.totalPeople * 7500 + (hh.effDayStudents + hh.kidsUnder15) * 8500)
    );
    const simAnnualHiddenBenefit = simTotalHouseholdIncome <= midLowHouseholdLimit ? annualHiddenBenefitValue : 0;

    // 計算「福利斷崖虧損區」（越賺越窮區間）
    const cliff1Start = safeSalaryCat2;
    const cliff1Drop = hh.passesCat2WorkRatioIfSelfWorks && !isMidLowMode && !isEdgeCase ? cat2FamilyCash : 0;
    const cliff1BreakEven = cliff1Drop > 0 ? cliff1Start + cliff1Drop : 0;
    const cliff2Start = safeSalaryCat3;
    const cliff2Drop = !isMidLowMode && !isEdgeCase ? childCash : 0;
    const cliff2BreakEven = cliff2Drop > 0 ? cliff2Start + cliff2Drop : 0;

    const inCliff1LossZone =
      cliff1Drop > 0 && simulatedSalary > cliff1Start && simulatedSalary < cliff1BreakEven;
    const inCliff2LossZone =
      cliff2Drop > 0 && simulatedSalary > cliff2Start && simulatedSalary < cliff2BreakEven;

    // 紅黃綠燈狀態判定（門檻上下 ±5% 強制黃燈緩衝！）
    let statusLight = 'green'; // green | amber | red
    let statusTitle = '';
    let statusMessage = '';

    const activeLimit = safeMonthlySalary;
    const diffRatio = activeLimit > 0 ? Math.abs(activeLimit - simulatedSalary) / activeLimit : 1;
    const isNearThreshold = activeLimit > 0 && diffRatio <= META.amberBufferPercent;

    const activeAssetLimit = isMidLowMode ? assets.midLowAssetLimit : assets.lowAssetLimit;
    const assetGapRatio =
      activeAssetLimit > 0 && assets.savingsNtd > 0
        ? Math.abs(activeAssetLimit - assets.savingsNtd) / activeAssetLimit
        : 1;
    const isAssetNearThreshold =
      input.assetBracket === 'under_low' && assets.savingsNtd > 0 && assetGapRatio <= META.amberBufferPercent;

    const tierLabelMap = {
      low_1: '低收入戶第 1 款',
      low_2: '低收入戶第 2 款',
      low_3: '低收入戶第 3 款',
      mid_low: '中低收入戶',
      edge: '邊緣戶（不符政府法定門檻）'
    };

    if (isEdgeCase) {
      statusLight = 'red';
      statusTitle = '目前不符政府低收／中低收門檻，建議啟用邊緣戶資源轉介';
      statusMessage =
        disqualificationReasons.length > 0
          ? '主要卡關原因：' + disqualificationReasons.join('；') + '。別擔心，下方已為你配對民間急難救助、實物銀行與其他政府專案。'
          : '全戶平均月收略高於中低收入戶標準，下方已為你配對特殊境遇、馬上關懷與實物銀行等可申請資源。';
    } else if (targetTier === 'low_1' && isNewApplication) {
      statusLight = 'green';
      statusTitle = '符合「低收入戶第 1 款」資格，並可搭配軌道 B 脫貧專戶免計';
      statusMessage =
        '全戶目前無工作能力且無收入超標，符合最高扶助等級。未來若要開始工作或儲蓄，建議事前向社會局申請脫貧自立方案，可享最高 3～4 年新增收入與專戶存款免計！';
    } else if (targetTier === 'low_2' && !hh.passesCat2WorkRatioIfSelfWorks && !isNewApplication) {
      statusLight = 'red';
      statusTitle = '注意！全戶有工作能力人口超過 1/3，恐無法維持第 2 款';
      statusMessage = `第 2 款規定「有工作能力人數 ≤ 全戶 1/3」，目前為 ${hh.workCapableIfSelfWorks}/${hh.totalPeople} 人。若有失聯親屬或未就業豁免條件，請確認排雷題（Q5、Q6）；改保第 3 款的安全月薪上限為 NT$${safeSalaryCat3.toLocaleString()}。`;
    } else if (isNearThreshold || isAssetNearThreshold) {
      statusLight = 'amber';
      statusTitle = '邊緣警戒：非常接近審查門檻（差距在 5% 內）';
      statusMessage = `你的預期月薪 NT$${simulatedSalary.toLocaleString()}（或存款水位）距離「${tierLabelMap[targetTier]}」門檻（月薪上限 NT$${activeLimit.toLocaleString()}）不到 5%！接工作或送件前，強烈建議先免費撥打 1957 福利諮詢專線或向公所社工確認。`;
    } else if (simulatedSalary > activeLimit) {
      statusLight = 'red';
      if (inCliff1LossZone) {
        statusTitle = `警戒！月薪落在「越賺越窮虧損區」`;
        statusMessage = `月薪超過 NT$${activeLimit.toLocaleString()} 會從第 2 款降為第 3 款，每月減少 NT$${cat2FamilyCash.toLocaleString()} 家庭生活補助；月薪需達 NT$${cliff1BreakEven.toLocaleString()} 以上才回到懸崖前實領水準！`;
      } else {
        statusTitle = `提醒！預期月薪超過「${tierLabelMap[targetTier]}」安全上限`;
        statusMessage = `以你們家目前條件，保住${tierLabelMap[targetTier]}的安全月薪上限為 NT$${activeLimit.toLocaleString()}。若想接更高薪工作，請先查看下方「軌道 B 社會局收入免計管道」。`;
      }
    } else {
      statusLight = 'green';
      statusTitle = `安心！月薪在 NT$${activeLimit.toLocaleString()} 以內可保住「${tierLabelMap[targetTier]}」`;
      statusMessage = isMidLowMode
        ? `以預期月薪 NT$${simulatedSalary.toLocaleString()} 計算，全戶每人月均收入約 NT$${Math.round(simTotalHouseholdIncome / hh.totalPeople).toLocaleString()}（低於${county.name}中低收標準 NT$${midLowPerCapita.toLocaleString()}），可安心保有健保 50% 與學雜費 60% 減免！`
        : `以預期月薪 NT$${simulatedSalary.toLocaleString()} 計算，仍穩穩維持「${tierLabelMap[targetTier]}」資格，全家每月實領總現金約 NT$${simTotalCash.toLocaleString()}（另保有健保全額補助與學雜費減免）。`;
    }

    // 動產軌道 C 計算
    const remainingSavingsAllowance = Math.max(0, activeAssetLimit - assets.savingsNtd);
    const savingsUsagePercent =
      activeAssetLimit > 0 ? Math.min(100, Math.round((assets.savingsNtd / activeAssetLimit) * 100)) : 100;

    // Logic Gate：是否可跳過第二階段排雷（無 16~64 未就業非日間部 + 收入與財產均遠低於門檻 > 20%）
    const incomeFarBelowLimit =
      targetHouseholdLimit > 0 &&
      hh.baselineTotalIncome <= targetHouseholdLimit * 0.8;
    const assetFarBelowLimit =
      input.assetBracket === 'under_low' &&
      !assets.realEstateExceeded &&
      assets.savingsNtd <= activeAssetLimit * 0.8;
    const canSkipPhase2 =
      hh.totalUnemployed16to64 === 0 &&
      incomeFarBelowLimit &&
      assetFarBelowLimit &&
      input.resided183Days;

    // 虛擬所得轉實領提示（如小傑案例）
    const virtualToRealOpportunity =
      hh.selfIsUnemployed && hh.selfFullVirtual > 0 && !isEdgeCase;

    // 客製化公所備件清單（Page 10A）
    const checklistItems = buildChecklist(input, county, hh, assets, targetTier);

    return {
      county,
      hh,
      assets,
      thresholds: {
        minLiving,
        cat2PerCapita,
        cat3PerCapita,
        midLowPerCapita,
        cat2HouseholdLimit,
        cat3HouseholdLimit,
        midLowHouseholdLimit,
        targetHouseholdLimit
      },
      subsidies: {
        cat2FamilyCash,
        childCash,
        cat2TotalCash,
        cat3TotalCash,
        annualHiddenBenefitValue
      },
      isNewApplication,
      isEdgeCase,
      isMidLowMode,
      waterfallTier,
      qualifiedTier,
      targetTier,
      targetTierLabel: tierLabelMap[targetTier],
      qualifiedTierLabel: tierLabelMap[qualifiedTier],
      safeSalaryCat2,
      safeSalaryCat3,
      safeSalaryMidLow,
      safeMonthlySalary,
      simulatedSalary,
      simTotalHouseholdIncome,
      simSubsidy,
      simTotalCash,
      simAnnualHiddenBenefit,
      cliff: {
        cliff1Start,
        cliff1Drop,
        cliff1BreakEven,
        cliff2Start,
        cliff2Drop,
        cliff2BreakEven,
        inCliff1LossZone,
        inCliff2LossZone
      },
      statusLight,
      statusTitle,
      statusMessage,
      isNearThreshold,
      isAssetNearThreshold,
      trackBEnabled: (input.povertyPrograms && input.povertyPrograms.length > 0) || targetTier === 'low_1',
      trackC: {
        activeAssetLimit,
        savingsNtd: assets.savingsNtd,
        remainingSavingsAllowance,
        savingsUsagePercent
      },
      canSkipPhase2,
      needsQ6: hh.totalUnemployed16to64 > 0,
      virtualToRealOpportunity,
      taxGhostWarning: input.taxDependentByRelative === 'yes' || input.taxDependentByRelative === 'unsure',
      checklistItems,
      getMonthlySubsidyAtSalary
    };
  }

  /**
   * 依使用者答題與排雷結果，產出客製化「公所備件清單」
   */
  function buildChecklist(input, county, hh, assets, targetTier) {
    const items = [
      {
        group: '基礎必備文件',
        title: '全戶最新戶口名簿影本（或近 3 個月戶籍謄本）',
        note: '記事欄請勿省略，須含配偶及一親等直系血親資料。'
      },
      {
        group: '基礎必備文件',
        title: '申請人與印章、郵局或指定銀行存摺封面影本',
        note: '作為補助核發入帳帳戶使用。'
      },
      {
        group: '基礎必備文件',
        title: '全戶各類所得資料清單與財產歸屬資料清單',
        note: '可攜帶身分證至鄰近國稅局或稅捐稽徵處免費申請（公所亦可代查，自備可加速核對）。'
      }
    ];

    if (hh.effDayStudents > 0 || (input.selfAge === '16_64' && input.selfWorkStatus === 'day_student')) {
      items.push({
        group: '在學免計證明',
        title: '16～25 歲「日間部」在學證明或學生證正反面影本',
        note: '須蓋有當學期註冊章，確認免計虛擬所得（夜校／進修部不適用）。'
      });
    }

    if (hh.actualExcluded > 0) {
      items.push({
        group: '家戶排雷專件（第 5 條第 3 項第 9 款）',
        title: `失聯／未盡扶養義務親屬排除申請（共 ${hh.actualExcluded} 位）`,
        note: '請向公所申請社工實地訪視評估，並視情形備妥警政失蹤協尋紀錄、家暴保護令或法院裁定等佐證文件。'
      });
    }

    if (Number(input.exemptPregnant) > 0) {
      items.push({
        group: '虛擬所得豁免證明',
        title: '孕婦健康手冊影本（懷孕中或產後 2 個月內）',
        note: '確認該成員當期免計工作能力與虛擬所得。'
      });
    }

    if (Number(input.exemptSevereDisability) > 0 || Number(input.exemptMildDisability) > 0) {
      items.push({
        group: '虛擬所得豁免證明',
        title: '身心障礙證明正反面影本／重大傷病卡／醫師診斷證明書',
        note:
          Number(input.exemptMildDisability) > 0
            ? '輕／中度身障依法按 70% 折算（21,630 元）；若經醫師鑑定確實無工作能力，請加附診斷證明爭取全額免計。'
            : '重度／極重度身障或重大傷病致不能工作者，可免計虛擬所得。'
      });
    }

    if (input.exemptCaregiver) {
      items.push({
        group: '虛擬所得豁免證明',
        title: '主要照顧者說明（每戶限 1 人）與被照顧者證明',
        note: '照顧 6 歲以下幼童附戶口名簿；照顧重病／失能家人請附公立醫院診斷證明書。'
      });
    }

    if (input.taxDependentByRelative === 'yes' || input.taxDependentByRelative === 'unsure') {
      items.push({
        group: '報稅幽靈人口排雷（重要！）',
        title: '向國稅局申請「綜合所得稅扶養親屬確認清單」',
        note: '確認去年 5 月報稅未被親戚列報扶養；若已被列報，請親戚辦理剔除扶養，以免親戚全家財稅併計。'
      });
    }

    if (input.povertyPrograms && input.povertyPrograms.length > 0) {
      items.push({
        group: '軌道 B 收入／存款免計文件',
        title: `${county.name}脫貧自立方案／兒少發展帳戶或職訓核定函`,
        note: `依《社會救助法》第 15、15-1 條，請先洽 ${county.socialBureau}（${county.socialPhone}）確認當年度名額與免計額度。`
      });
    }

    if (assets.realEstateExceeded) {
      items.push({
        group: '不動產持分核對',
        title: '土地／建物登記謄本與公告現值試算表',
        note: '若為與親戚共有繼承且無收益之土地持分，可向公所洽詢特殊境遇或民間救助轉介。'
      });
    }

    items.push({
      group: '求職加分提醒（自願辦理）',
      title: `至「${county.employmentCenter}」辦理求職登記`,
      note: `失業滿 30 天之低收／中低收或中高齡者，可由就服員評估核發「僱用獎助推介卡」（電話：${county.employmentPhone}）。`
    });

    return items;
  }

  /**
   * 內建企劃書 8 大端對端測試案例，供自動化邏輯驗證
   */
  function runSelfVerification() {
    const cases = [
      {
        name: 'Case 1｜阿芳轉全職（嘉義縣、低收第2款、2名國小童、存款4萬）',
        input: Object.assign(createDefaultInput(), {
          countyId: 'chiayi-county',
          currentStatus: 'low_2',
          selfAge: '16_64',
          selfWorkStatus: 'working',
          selfMonthlySalary: 18000,
          kidsUnder15: 2,
          savingsWan: 4,
          povertyPrograms: ['child_account']
        }),
        slider: 30900,
        assert: (res) =>
          res.safeMonthlySalary === 32596 &&
          res.statusLight === 'green' &&
          res.simTotalCash === 42862 &&
          res.cliff.cliff1BreakEven === 38954 &&
          res.cliff.cliff2Start === 48894
      },
      {
        name: 'Case 2｜阿芳變體：失聯父親排除＋1/3 比例動態重算',
        input: Object.assign(createDefaultInput(), {
          countyId: 'chiayi-county',
          currentStatus: 'low_2',
          selfAge: '16_64',
          selfWorkStatus: 'working',
          selfMonthlySalary: 18000,
          kidsUnder15: 2,
          adults16to64: 1,
          adults16to64Working: 0,
          excludedEstrangedCount: 1,
          savingsWan: 4
        }),
        slider: 30900,
        assert: (res) =>
          res.hh.totalPeople === 3 &&
          res.hh.passesCat2WorkRatio === true &&
          res.safeMonthlySalary === 32596
      },
      {
        name: 'Case 3｜小傑畢業／夜間部與親戚報稅地雷（臺中市、中低收）',
        input: Object.assign(createDefaultInput(), {
          countyId: 'taichung',
          currentStatus: 'mid_low',
          selfAge: '16_64',
          selfWorkStatus: 'unemployed',
          kidsUnder15: 0,
          dayStudents16to25: 1,
          adults16to64: 1,
          adults16to64Working: 1,
          adults16to64TotalWage: 31000,
          taxDependentByRelative: 'yes',
          savingsWan: 5
        }),
        slider: 30900,
        assert: (res) =>
          res.hh.totalPeople === 3 &&
          res.hh.baselineTotalIncome === 61900 &&
          res.isMidLowMode === true &&
          res.taxGhostWarning === true &&
          res.virtualToRealOpportunity === true
      },
      {
        name: 'Case 4｜陳大哥邊緣戶＋雙軌動產過關（屏東縣、老農津貼、存款35萬）',
        input: Object.assign(createDefaultInput(), {
          countyId: 'pingtung',
          currentStatus: 'none',
          selfAge: '16_64',
          selfWorkStatus: 'unemployed',
          kidsUnder15: 0,
          elders65Plus: 2,
          nonWageIncome: 16220,
          assetBracket: 'between_low_mid',
          savingsWan: 35
        }),
        slider: 30900,
        assert: (res) =>
          res.hh.baselineTotalIncome === 47120 &&
          res.hh.baselinePerCapita === 15707 &&
          res.qualifiedTier === 'mid_low'
      },
      {
        name: 'Case 5｜輕度身障 70% 折算＋±5% 黃燈緩衝（新北市）',
        input: Object.assign(createDefaultInput(), {
          countyId: 'new-taipei',
          currentStatus: 'none',
          selfAge: '16_64',
          selfWorkStatus: 'unemployed',
          kidsUnder15: 1,
          exemptMildDisability: 1,
          savingsWan: 2
        }),
        slider: 35500,
        assert: (res) =>
          res.hh.baselineTotalIncome === 21630 &&
          res.hh.baselinePerCapita === 10815 &&
          res.qualifiedTier === 'low_3' &&
          res.safeMonthlySalary === 37000 &&
          res.statusLight === 'amber'
      },
      {
        name: 'Case 6｜雙親失業帶 4 歲幼兒，驗證照顧者 Max = 1 人（高雄市）',
        input: Object.assign(createDefaultInput(), {
          countyId: 'kaohsiung',
          currentStatus: 'none',
          selfAge: '16_64',
          selfWorkStatus: 'unemployed',
          kidsUnder15: 1,
          adults16to64: 1,
          adults16to64Working: 0,
          exemptCaregiver: true,
          savingsWan: 3
        }),
        slider: 30900,
        assert: (res) =>
          res.hh.caregiverExemptCount === 1 &&
          res.hh.baselineTotalIncome === 30900 &&
          res.hh.baselinePerCapita === 10300 &&
          res.qualifiedTier === 'low_2'
      },
      {
        name: 'Case 7｜低收第 1 款極端弱勢＋脫貧專戶（桃園市）',
        input: Object.assign(createDefaultInput(), {
          countyId: 'taoyuan',
          currentStatus: 'none',
          selfAge: '16_64',
          selfWorkStatus: 'unemployed',
          kidsUnder15: 1,
          exemptSevereDisability: 1,
          povertyPrograms: ['child_account'],
          savingsWan: 1
        }),
        slider: 0,
        assert: (res) =>
          res.hh.workCapableCount === 0 &&
          res.hh.baselineTotalIncome === 0 &&
          res.qualifiedTier === 'low_1' &&
          res.trackBEnabled === true
      },
      {
        name: 'Case 8｜收入合格但繼承共有祖產土地持分超標（臺南市）',
        input: Object.assign(createDefaultInput(), {
          countyId: 'tainan',
          currentStatus: 'none',
          selfAge: '16_64',
          selfWorkStatus: 'working',
          selfMonthlySalary: 16000,
          kidsUnder15: 1,
          savingsWan: 2,
          realEstate: 'two_or_more'
        }),
        slider: 16000,
        assert: (res) =>
          res.hh.baselinePerCapita === 8000 &&
          res.assets.realEstateExceeded === true &&
          res.isEdgeCase === true &&
          res.qualifiedTier === 'edge'
      }
    ];

    return cases.map((c) => {
      const res = evaluate(c.input, c.slider);
      return {
        name: c.name,
        passed: Boolean(c.assert(res)),
        summary: {
          tier: res.qualifiedTier,
          safeSalary: res.safeMonthlySalary,
          light: res.statusLight,
          baselineIncome: res.hh.baselineTotalIncome,
          simTotalCash: res.simTotalCash
        }
      };
    });
  }

  SafePath.Engine = {
    createDefaultInput,
    computeHouseholdStructure,
    evaluateAssets,
    evaluate,
    runSelfVerification
  };
})(window);
