/**
 * 薪安導航 SafePath ESG — 116 年度各縣市動態參數與基礎資料庫
 * 採「參數與規則分離」架構，對齊《薪安導航 SafePath ESG 完整修訂版》（分頁四）。
 */
(function (global) {
  'use strict';

  const SafePath = (global.SafePath = global.SafePath || {});

  SafePath.META = {
    brandName: '薪安導航 SafePath ESG',
    brandTagline: '福利精算 × 雙軌安全職缺 × ESG 共融賦能',
    yearROC: 116,
    yearAD: 2027,
    lastUpdated: '2026-11-27',
    minMonthlyWage: 30900,
    minHourlyWage: 205,
    mildDisabilityRatio: 0.7,
    mildDisabilityVirtualIncome: 21630, // 30900 * 0.7
    lowIncomeAssetPerPerson: 96000,     // 115 年臺灣省低收入戶動產限額（每人每年 9.6 萬）
    midLowAssetMultiplier: 1.5,         // 中低收入戶動產為低收 1.5 倍（14.4 萬）
    midLowAssetPerPerson: 144000,
    familySubsidyCat2: 6358,            // 112 年度臺灣省低收第 2 款家庭生活補助（元/戶/月）
    childSubsidyLow: 2802,              // 112 年度臺灣省兒童生活補助（15 歲以下，元/人/月）
    oldFarmerAllowance: 8110,           // 老農津貼參考額度
    amberBufferPercent: 0.05            // ±5% 警戒緩衝區
  };

  /**
   * 116 年度全臺各縣市最低生活費（低收第 3 款門檻，元／人／月）
   */
  SafePath.COUNTIES = [
    {
      id: 'chiayi-county',
      name: '嘉義縣',
      group: '首波試點與臺灣省',
      pilot: true,
      minLiving: 16298,
      socialBureau: '嘉義縣社會局 社會救助科',
      socialPhone: '05-3620900',
      employmentCenter: '勞動部朴子就業中心／民雄就業服務台',
      employmentPhone: '05-3621632',
      povertyProgram: '嘉義縣「脫貧自立資產累積與兒少發展帳戶」輔導方案'
    },
    {
      id: 'chiayi-city',
      name: '嘉義市',
      group: '首波試點與臺灣省',
      pilot: true,
      minLiving: 16298,
      socialBureau: '嘉義市政府社會處 救助及身障福利科',
      socialPhone: '05-2254321',
      employmentCenter: '勞動部嘉義就業中心',
      employmentPhone: '05-2240656',
      povertyProgram: '嘉義市「溫馨助脫貧・資產累積與就業自立」方案'
    },
    {
      id: 'taipei',
      name: '臺北市',
      group: '六都直轄市',
      pilot: true,
      minLiving: 21399,
      socialBureau: '臺北市政府社會局 社會救助科',
      socialPhone: '1999 轉 1609',
      employmentCenter: '臺北市就業服務處（各就業服務站）',
      employmentPhone: '02-23085231',
      povertyProgram: '臺北市「青年暨家庭脫貧自立方案」'
    },
    {
      id: 'new-taipei',
      name: '新北市',
      group: '六都直轄市',
      pilot: true,
      minLiving: 18500,
      socialBureau: '新北市政府社會局 社會救助科',
      socialPhone: '02-29603456 轉 5699',
      employmentCenter: '新北市政府就業服務處',
      employmentPhone: '02-22465066',
      povertyProgram: '新北市「實物銀行與家庭脫貧儲蓄計畫」'
    },
    {
      id: 'taoyuan',
      name: '桃園市',
      group: '六都直轄市',
      pilot: true,
      minLiving: 18045,
      socialBureau: '桃園市政府社會局 社會救助科',
      socialPhone: '03-3322101 轉 6406',
      employmentCenter: '桃園市政府就業職訓服務處',
      employmentPhone: '03-3322101 轉 8015',
      povertyProgram: '桃園市「安家實物銀行與兒少教育發展帳戶」'
    },
    {
      id: 'taichung',
      name: '臺中市',
      group: '六都直轄市',
      pilot: true,
      minLiving: 17252,
      socialBureau: '臺中市政府社會局 社會救助科',
      socialPhone: '04-22289111 轉 37200',
      employmentCenter: '臺中市就業服務處',
      employmentPhone: '04-22289111 轉 36100',
      povertyProgram: '臺中市「青年希望工程與脫貧自立補助方案」'
    },
    {
      id: 'tainan',
      name: '臺南市',
      group: '六都直轄市',
      pilot: true,
      minLiving: 16298,
      socialBureau: '臺南市政府社會局 社會救助科',
      socialPhone: '06-2995686',
      employmentCenter: '勞動部臺南就業中心／永康就業中心',
      employmentPhone: '06-2371218',
      povertyProgram: '臺南市「脫貧家庭資產累積與就業激勵方案」'
    },
    {
      id: 'kaohsiung',
      name: '高雄市',
      group: '六都直轄市',
      pilot: true,
      minLiving: 17890,
      socialBureau: '高雄市政府社會局 社會救助科',
      socialPhone: '07-3368333 轉 2061',
      employmentCenter: '高雄市政府勞工局訓練就業中心',
      employmentPhone: '07-7330823',
      povertyProgram: '高雄市「幸福脫貧資產累積與兒少發展帳戶」'
    },
    {
      id: 'pingtung',
      name: '屏東縣',
      group: '首波試點與臺灣省',
      pilot: true,
      minLiving: 16298,
      socialBureau: '屏東縣政府社會處 社會救助科',
      socialPhone: '08-7320415',
      employmentCenter: '勞動部屏東就業中心',
      employmentPhone: '08-7559955',
      povertyProgram: '屏東縣「弱勢家庭自立脫貧儲蓄方案」'
    },
    {
      id: 'yunlin',
      name: '雲林縣',
      group: '首波試點與臺灣省',
      pilot: true,
      minLiving: 16298,
      socialBureau: '雲林縣政府社會處 社會救助行政科',
      socialPhone: '05-5522655',
      employmentCenter: '勞動部斗六就業中心',
      employmentPhone: '05-5325105',
      povertyProgram: '雲林縣「脫貧自立與兒少未來教育發展帳戶」'
    },
    {
      id: 'changhua',
      name: '彰化縣',
      group: '首波試點與臺灣省',
      pilot: false,
      minLiving: 16298,
      socialBureau: '彰化縣政府社會處 社會救助科',
      socialPhone: '04-7532220',
      employmentCenter: '勞動部彰化就業中心',
      employmentPhone: '04-7274271',
      povertyProgram: '彰化縣脫貧自立與職業訓練免計諮詢'
    },
    {
      id: 'nantou',
      name: '南投縣',
      group: '首波試點與臺灣省',
      pilot: false,
      minLiving: 16298,
      socialBureau: '南投縣政府社會及勞動處',
      socialPhone: '049-2222106',
      employmentCenter: '勞動部南投就業中心',
      employmentPhone: '049-2224094',
      povertyProgram: '南投縣脫貧自立與兒少發展帳戶方案'
    },
    {
      id: 'hsinchu-city',
      name: '新竹市',
      group: '首波試點與臺灣省',
      pilot: false,
      minLiving: 16298,
      socialBureau: '新竹市政府社會處 社會救助與老人福利科',
      socialPhone: '03-5352386',
      employmentCenter: '勞動部新竹就業中心',
      employmentPhone: '03-5343011',
      povertyProgram: '新竹市脫貧方案與就業免計窗口'
    },
    {
      id: 'hsinchu-county',
      name: '新竹縣',
      group: '首波試點與臺灣省',
      pilot: false,
      minLiving: 16298,
      socialBureau: '新竹縣政府社會處 社會救助及社工科',
      socialPhone: '03-5518101',
      employmentCenter: '勞動部竹北就業中心',
      employmentPhone: '03-5542564',
      povertyProgram: '新竹縣家庭脫貧儲蓄與職訓方案'
    },
    {
      id: 'miaoli',
      name: '苗栗縣',
      group: '首波試點與臺灣省',
      pilot: false,
      minLiving: 16298,
      socialBureau: '苗栗縣政府社會處 社會救助及社工科',
      socialPhone: '037-559656',
      employmentCenter: '勞動部苗栗就業中心',
      employmentPhone: '037-358395',
      povertyProgram: '苗栗縣脫貧自立與兒少發展帳戶方案'
    },
    {
      id: 'keelung',
      name: '基隆市',
      group: '首波試點與臺灣省',
      pilot: false,
      minLiving: 16298,
      socialBureau: '基隆市政府社會處 社會救助科',
      socialPhone: '02-24201122',
      employmentCenter: '勞動部基隆就業中心',
      employmentPhone: '02-24225263',
      povertyProgram: '基隆市脫貧儲蓄與就業支持計畫'
    },
    {
      id: 'yilan',
      name: '宜蘭縣',
      group: '首波試點與臺灣省',
      pilot: false,
      minLiving: 16298,
      socialBureau: '宜蘭縣政府社會處 社會救助科',
      socialPhone: '03-9328822',
      employmentCenter: '勞動部羅東就業中心',
      employmentPhone: '03-9542094',
      povertyProgram: '宜蘭縣自立脫貧儲蓄與職訓免計窗口'
    },
    {
      id: 'hualien',
      name: '花蓮縣',
      group: '首波試點與臺灣省',
      pilot: false,
      minLiving: 16298,
      socialBureau: '花蓮縣政府社會處 社會救助科',
      socialPhone: '03-8227171',
      employmentCenter: '勞動部花蓮就業中心',
      employmentPhone: '03-8323262',
      povertyProgram: '花蓮縣脫貧自立方案與兒少發展帳戶'
    },
    {
      id: 'taitung',
      name: '臺東縣',
      group: '首波試點與臺灣省',
      pilot: false,
      minLiving: 16298,
      socialBureau: '臺東縣政府社會處 社會救助科',
      socialPhone: '089-350731',
      employmentCenter: '勞動部臺東就業中心',
      employmentPhone: '089-357126',
      povertyProgram: '臺東縣弱勢家庭脫貧自立與就業服務'
    },
    {
      id: 'penghu',
      name: '澎湖縣',
      group: '首波試點與臺灣省',
      pilot: false,
      minLiving: 16298,
      socialBureau: '澎湖縣政府社會處 社會救助科',
      socialPhone: '06-9274400',
      employmentCenter: '勞動部澎湖就業中心',
      employmentPhone: '06-9271207',
      povertyProgram: '澎湖縣脫貧儲蓄與兒少發展帳戶方案'
    },
    {
      id: 'kinmen',
      name: '金門縣',
      group: '離島地區',
      pilot: false,
      minLiving: 15510,
      socialBureau: '金門縣政府社會處 社會福利科',
      socialPhone: '082-318823',
      employmentCenter: '勞動部金門就業中心',
      employmentPhone: '082-311119',
      povertyProgram: '金門縣自立脫貧與兒少發展帳戶諮詢'
    },
    {
      id: 'lienchiang',
      name: '連江縣',
      group: '離島地區',
      pilot: false,
      minLiving: 15510,
      socialBureau: '連江縣政府民政社會處',
      socialPhone: '0836-25022',
      employmentCenter: '連江縣就業服務台',
      employmentPhone: '0836-23576',
      povertyProgram: '連江縣弱勢家庭脫貧扶助窗口'
    }
  ];

  SafePath.getCountyById = function (id) {
    return SafePath.COUNTIES.find((c) => c.id === id) || SafePath.COUNTIES[0];
  };

  /**
   * 白話翻譯氣泡資料庫（[? 白話解釋]）
   */
  SafePath.GLOSSARY = {
    'counted-members': {
      title: '什麼是「應計算人口」？',
      law: '《社會救助法》第 5 條',
      body: '公所算你家有幾個人時，不只是看同一張戶口名簿！配偶、父母、子女（一親等直系血親），就算「沒有住在一起」，原則上都會被算進來；另外，如果親戚報稅時把你家的人列為扶養親屬，那位親戚全家也會被算進來。如果有失聯多年的親屬，可以在後面的排雷題幫你標記申請排除。'
    },
    'virtual-income': {
      title: '什麼是「虛擬所得」？',
      law: '《社會救助法》第 5 條之 1、第 5 條之 3',
      body: '只要家裡有 16～64 歲、沒有就讀「日間部」學校、且有工作能力但目前沒有上班的家人，即使他實際上 0 收入，政府審查時還是會用 116 年最低工資（每月 30,900 元）當作他「有賺這麼多錢」來算！但懷孕、重度身障、或獨自照顧 6 歲以下幼童等情形（每戶限 1 位照顧者）可以依法免計。'
    },
    'assessed-value': {
      title: '什麼是「公告現值」與「共有持分」？',
      law: '《社會救助法》第 4 條',
      body: '政府算你家房子和土地值多少錢，不是看仲介賣的「市價」，而是看地政機關的「土地公告現值＋房屋評定現值」。最常見的地雷是：長輩過世留下鄉下荒地或老屋，跟十幾個親戚共同繼承、根本賣不掉，但你名下的那一小塊「持分」還是會被算進不動產總額。'
    },
    'benefits-cliff': {
      title: '什麼是「福利懸崖」？',
      law: '各縣市低收入戶類別與補助標準',
      body: '低收補助不是慢慢遞減，而是「一跨過門檻就整筆取消」。例如單親媽媽帶兩個小孩，月薪 32,596 元以內可保住第 2 款，每月多領 6,358 元家庭生活補助；但只要月薪多 1 元變 32,597 元，6,358 元補助立刻消失，等於薪水要賺到 38,954 元以上才不會比原本更窮。'
    },
    'track-b': {
      title: '什麼是「脫貧與就業收入免計」？',
      law: '《社會救助法》第 15 條、第 15 條之 1',
      body: '審計部報告指出高達 97.29% 的弱勢家庭沒用過這項保障！只要參加縣市社會局辦理或轉介的「職業訓練、就業服務、以工代賑」或「脫貧自立方案／兒少未來教育與發展帳戶」，新增的薪水或專戶存款在一定額度與期間內（最長 3＋1 年）可以「不算進家庭總收入」，幫你安全跨過福利懸崖！但必須事前向戶籍地社會局申請核准。'
    },
    'employment-grant': {
      title: '什麼是「僱用獎助推介卡」？',
      law: '《就業保險促進就業實施辦法》第 18～21 條',
      body: '如果你是低收、中低收入戶或 45～65 歲中高齡失業者，且失業滿 30 天，先到住家附近的「公立就業服務中心」辦理求職登記，就服員評估後可能會發給「僱用獎助推介卡」。企業僱用持卡人時，政府最高每月補貼雇主 11,000 元（時薪制 60 元/時，最長 12 個月、最高 13.2 萬元），所以企業通常會更願意錄用你！注意：一定要先登記領卡再錄取，事後補辦無效。'
    },
    'esg-partner': {
      title: '什麼是「ESG 共融認證企業」？',
      law: '2026 臺灣證交所 ESG 評鑑（社會面 S 權重 31%）× GRI 405',
      body: '參與薪安導航「ESG 共融夥伴方案」的企業，承諾落實 116 年足額投保、反就業歧視、並支持弱勢與近貧族群穩定就業。平台在年底以嚴格去識別化統計（少於 5 人只揭露區間，絕不外洩個人身分）彙整《ESG 共融就業影響力憑證》，協助企業將友善僱用成果納入永續報告書與政府標案 CSR 評分。'
    }
  };

  /**
   * 白名單民生品牌贊助廣告（收入來源四：與職缺列表完全隔離、不用個資精準投放）
   */
  SafePath.WHITELIST_SPONSORS = [
    {
      id: 'sp-telecom',
      category: '白名單民生贊助・低資費通訊',
      brand: '安心通電信・弱勢與學生平價月租專案',
      desc: '月租 $199 起含通話與上網流量，無綁約違約金，減輕家庭通訊負擔。',
      tag: '固定版位贊助・不使用個資投放'
    },
    {
      id: 'sp-market',
      category: '白名單民生贊助・平價生鮮超市',
      brand: '好鄰居平價生鮮超市・每週三鮮食安心價',
      desc: '在地生鮮蔬果、米油蛋奶平價供應，照顧家庭每日飲食開銷。',
      tag: '固定版位贊助・不影響職缺排序'
    }
  ];

  /**
   * 邊緣戶與民間急難救助資源庫（Page 10C）
   */
  SafePath.EDGE_RESOURCES = [
    {
      id: 'res-urgent-care',
      title: '衛福部「強化社會安全網－急難紓困實施方案」（馬上關懷）',
      category: '政府急難救助',
      tags: ['失業', '突發傷病', '單親', '租屋', '一般邊緣戶'],
      counties: 'all',
      benefit: '核發 10,000 ～ 30,000 元一次性急難紓困金（最快 24 小時訪視）',
      eligibility: '負家庭主要生計者死亡、失蹤、罹患重傷病、失業或其他原因無法工作，致家庭生活陷於困境。',
      docs: '身分證、戶口名簿、失業／醫療／困境證明文件',
      contact: '戶籍地或居住地鄉鎮市區公所、或撥打 1957 福利諮詢專線',
      updatedAt: '2026-11-20'
    },
    {
      id: 'res-special-family',
      title: '特殊境遇家庭扶助（緊急生活扶助、子女生活津貼與學雜費減免）',
      category: '政府專項扶助',
      tags: ['單親', '突發傷病', '家暴'],
      counties: 'all',
      benefit: '緊急生活扶助（最長 3 個月）、子女生活津貼、兒童托育津貼、學雜費減免 60%',
      eligibility: '單親（喪偶、離婚獨自扶養 18 歲以下子女）、配偶失蹤或家暴受害，且家庭總收入未達最低生活費 2.5 倍。',
      docs: '全戶戶籍謄本、財稅清單、離婚協議書／保護令或相關證明',
      contact: '各縣市政府社會局（處）或戶籍地公所社會課',
      updatedAt: '2026-11-20'
    },
    {
      id: 'res-vulnerable-child',
      title: '弱勢家庭兒童及少年緊急生活扶助',
      category: '政府兒少扶助',
      tags: ['單親', '失業', '突發傷病', '育兒'],
      counties: 'all',
      benefit: '每人每月補助 3,000 元，每次核定 6 個月（最長可延長至 12 個月）',
      eligibility: '家中有 18 歲以下兒少，父母因失業、重病、入獄或單親致生活陷困，未領取低收生活補助者。',
      docs: '戶口名簿、財稅證明、在學或困境證明',
      contact: '各縣市政府社會局兒少福利科／家庭福利服務中心',
      updatedAt: '2026-11-18'
    },
    {
      id: 'res-rent-subsidy',
      title: '300 億元中央擴大租金補貼專案',
      category: '租屋支持',
      tags: ['租屋', '單親', '育兒', '一般邊緣戶'],
      counties: 'all',
      benefit: '每月補貼 2,000 ～ 8,000 元以上，弱勢家庭最高可加碼 1.4 倍（不計入低收收入）',
      eligibility: '家庭成員無自有住宅、有租賃契約，每人每月平均所得低於各縣市最低生活費 3 倍。',
      docs: '租賃契約書影本、郵局或銀行存摺封面',
      contact: '內政部國土管理署租金補貼專線 02-7729-8003',
      updatedAt: '2026-11-15'
    },
    {
      id: 'res-foodbank-chiayi',
      title: '嘉義縣市實物銀行 × 安得烈／1919 食物銀行物資包',
      category: '民間食物銀行',
      tags: ['失業', '單親', '租屋', '育兒', '一般邊緣戶'],
      counties: ['chiayi-county', 'chiayi-city', 'yunlin', 'tainan'],
      benefit: '每月免費領取米、油、罐頭、奶粉及日用品物資箱，大幅減輕飲食開銷（占弱勢支出 47%）',
      eligibility: '經社工或里長評估生活困難之近貧戶、邊緣戶即可領取，不限法定低收資格。',
      docs: '身分證、社工／里長轉介單或困境說明',
      contact: '嘉義縣物資銀行 05-3620900 ／ 1919 救助專線 02-8660-9995',
      updatedAt: '2026-11-25'
    },
    {
      id: 'res-foodbank-national',
      title: '全臺各縣市實物銀行與民間基金會急難救助（家扶／慈濟／行天宮／全聯慶祥）',
      category: '民間急難與物資',
      tags: ['失業', '突發傷病', '單親', '租屋', '一般邊緣戶'],
      counties: 'all',
      benefit: '全聯愛心福利卡（每月 1,000 元物資採買）、民間急難慰問金 5,000 ～ 20,000 元、醫療費補助',
      eligibility: '不符合政府低收標準但實際生活困難（如土地共有持分卡關、突發醫療或失業）之家庭。',
      docs: '戶籍謄本、困境說明（醫療診斷書或土地持分說明）',
      contact: '當地家扶中心、社福服務中心、全聯慶祥慈善基金會 02-2533-7700',
      updatedAt: '2026-11-22'
    }
  ];

  /**
   * 預設職缺清單（雙入口共用：含入口二付費置頂 spotlight、急徵 urgent 與 ESG 共融認證企業 esgPartner 標籤）
   * 倫理防火牆：spotlight / urgent 只在入口二（全站職缺探索）影響排序；入口一永遠只看安全上限與適配度！
   */
  SafePath.INITIAL_JOBS = [
    {
      id: 'job-001',
      title: '早班餐飲內外場正職夥伴（見紅休、供膳）',
      company: '嘉禾手作早午餐（嘉義民雄店）',
      countyId: 'chiayi-county',
      district: '嘉義縣民雄鄉',
      category: '連鎖餐飲',
      salaryType: 'monthly',
      salaryMin: 31500,
      salaryMax: 32200,
      hourlyRate: null,
      hoursPerWeek: 40,
      shift: '早班（06:30–14:30）',
      shiftType: 'day',
      commute: '騎車 12 分鐘／公車直達',
      commuteMinutes: 12,
      fullInsurance: true,
      govRegistered: true,
      grantEligible: true,
      esgPartner: false,
      spotlight: false,
      urgent: true,
      promoWeight: 40,
      highlights: ['可配合接送小孩彈性調整班表', '已至朴子就業中心完成求才登記', '提供免費員工餐'],
      views: 86,
      matchedUsersCount: 24,
      postedAt: '2026-11-26',
      auditStatus: 'approved'
    },
    {
      id: 'job-002',
      title: '醫院與商辦日班清潔專員（免經驗、穩定班表）',
      company: '潔淨生活物業管理股份有限公司',
      countyId: 'chiayi-city',
      district: '嘉義市西區',
      category: '清潔物業',
      salaryType: 'monthly',
      salaryMin: 30900,
      salaryMax: 31800,
      hourlyRate: null,
      hoursPerWeek: 40,
      shift: '日班（08:00–17:00）',
      shiftType: 'day',
      commute: '騎車 10 分鐘／火車站步行 8 分鐘',
      commuteMinutes: 10,
      fullInsurance: true,
      govRegistered: true,
      grantEligible: true,
      esgPartner: true,
      spotlight: true,
      urgent: false,
      promoWeight: 95,
      highlights: ['ESG 共融認證企業・友善二度就業與中高齡', '116 年足額最低工資投保', '已於嘉義就業中心求才登記'],
      views: 142,
      matchedUsersCount: 31,
      postedAt: '2026-11-27',
      auditStatus: 'approved'
    },
    {
      id: 'job-003',
      title: '超商早班／彈性排班兼職人員（時薪 210 元）',
      company: '全家便利商店（嘉義太保加盟店）',
      countyId: 'chiayi-county',
      district: '嘉義縣太保市',
      category: '零售超商',
      salaryType: 'hourly',
      salaryMin: 25200,
      salaryMax: 29400,
      hourlyRate: 210,
      hoursPerWeek: 30,
      shift: '彈性排班（07:00–15:00 可議）',
      shiftType: 'flex',
      commute: '騎車 8 分鐘',
      commuteMinutes: 8,
      fullInsurance: true,
      govRegistered: true,
      grantEligible: true,
      esgPartner: false,
      spotlight: false,
      urgent: false,
      promoWeight: 20,
      highlights: ['可依個人安全工時排班', '依實際薪資足額投保勞健保', '鄰近縣府生活圈'],
      views: 74,
      matchedUsersCount: 29,
      postedAt: '2026-11-25',
      auditStatus: 'approved'
    },
    {
      id: 'job-004',
      title: '物流理貨與揀貨正職人員（含績效獎金）',
      company: '嘉南快捷冷鏈物流集團',
      countyId: 'chiayi-county',
      district: '嘉義縣水上鄉',
      category: '物流理貨',
      salaryType: 'monthly',
      salaryMin: 35000,
      salaryMax: 37500,
      hourlyRate: null,
      hoursPerWeek: 40,
      shift: '日班（08:30–17:30）',
      shiftType: 'day',
      commute: '騎車 18 分鐘',
      commuteMinutes: 18,
      fullInsurance: true,
      govRegistered: true,
      grantEligible: true,
      esgPartner: true,
      spotlight: true,
      urgent: true,
      promoWeight: 100,
      highlights: ['ESG 共融認證企業・支援彈性工時起步與第 15 條免計轉正', '固定週休二日', '足額投保勞健保與團保'],
      views: 158,
      matchedUsersCount: 15,
      postedAt: '2026-11-26',
      auditStatus: 'approved'
    },
    {
      id: 'job-005',
      title: '連鎖餐飲儲備副店長（晚班／輪班管理培訓）',
      company: '暖胃食堂餐飲集團（嘉義文化門市）',
      countyId: 'chiayi-city',
      district: '嘉義市東區',
      category: '連鎖餐飲',
      salaryType: 'monthly',
      salaryMin: 41000,
      salaryMax: 44000,
      hourlyRate: null,
      hoursPerWeek: 40,
      shift: '晚班／輪班（12:30–21:30）',
      shiftType: 'evening',
      commute: '騎車 15 分鐘／公車直達',
      commuteMinutes: 15,
      fullInsurance: true,
      govRegistered: false,
      grantEligible: false,
      esgPartner: true,
      spotlight: false,
      urgent: true,
      promoWeight: 65,
      highlights: ['完整升遷制度與透明調薪', 'ESG 共融友善職場', '月休 8–10 天'],
      views: 92,
      matchedUsersCount: 11,
      postedAt: '2026-11-22',
      auditStatus: 'approved'
    },
    {
      id: 'job-006',
      title: '量販生鮮包裝與補貨人員（日班準時下班）',
      company: '全心生鮮連鎖零售集團（臺中北屯店）',
      countyId: 'taichung',
      district: '臺中市北屯區',
      category: '零售超商',
      salaryType: 'monthly',
      salaryMin: 30900,
      salaryMax: 32000,
      hourlyRate: null,
      hoursPerWeek: 40,
      shift: '早班（07:30–16:30）',
      shiftType: 'day',
      commute: '捷運／公車 15 分鐘',
      commuteMinutes: 15,
      fullInsurance: true,
      govRegistered: true,
      grantEligible: true,
      esgPartner: true,
      spotlight: true,
      urgent: false,
      promoWeight: 88,
      highlights: ['ESG 共融認證企業・適合畢業青年與中低收家庭', '已於臺中市就業服務處登記求才', '員工購物優惠'],
      views: 133,
      matchedUsersCount: 38,
      postedAt: '2026-11-26',
      auditStatus: 'approved'
    },
    {
      id: 'job-007',
      title: '社區大樓日班物業清潔與收發專員',
      company: '安心家園物業管理（屏東市區）',
      countyId: 'pingtung',
      district: '屏東縣屏東市',
      category: '清潔物業',
      salaryType: 'monthly',
      salaryMin: 30900,
      salaryMax: 32500,
      hourlyRate: null,
      hoursPerWeek: 40,
      shift: '日班（08:00–17:00）',
      shiftType: 'day',
      commute: '騎車 10 分鐘',
      commuteMinutes: 10,
      fullInsurance: true,
      govRegistered: true,
      grantEligible: true,
      esgPartner: false,
      spotlight: false,
      urgent: false,
      promoWeight: 18,
      highlights: ['歡迎 45～65 歲中高齡求職者（適用僱用獎助）', '工作環境單純穩定', '準時發薪足額投保'],
      views: 68,
      matchedUsersCount: 22,
      postedAt: '2026-11-25',
      auditStatus: 'approved'
    },
    {
      id: 'job-008',
      title: '辦公大樓早班清潔與茶水整理專員',
      company: '好日子環境清潔（新北板橋區）',
      countyId: 'new-taipei',
      district: '新北市板橋區',
      category: '清潔物業',
      salaryType: 'monthly',
      salaryMin: 31500,
      salaryMax: 33500,
      hourlyRate: null,
      hoursPerWeek: 40,
      shift: '早班（07:30–16:30）',
      shiftType: 'day',
      commute: '捷運板橋站步行 6 分鐘',
      commuteMinutes: 12,
      fullInsurance: true,
      govRegistered: true,
      grantEligible: true,
      esgPartner: true,
      spotlight: false,
      urgent: false,
      promoWeight: 55,
      highlights: ['ESG 共融認證企業・友善身心障礙與二度就業夥伴', '已登記新北市就業服務處求才', '週休二日不加班'],
      views: 129,
      matchedUsersCount: 41,
      postedAt: '2026-11-27',
      auditStatus: 'approved'
    },
    {
      id: 'job-009',
      title: '電商倉儲晚班理貨與包貨正職（冷氣房）',
      company: '安達智慧物流（高雄小港／前鎮）',
      countyId: 'kaohsiung',
      district: '高雄市前鎮區',
      category: '物流理貨',
      salaryType: 'monthly',
      salaryMin: 31200,
      salaryMax: 34000,
      hourlyRate: null,
      hoursPerWeek: 40,
      shift: '晚班（14:00–22:30）',
      shiftType: 'evening',
      commute: '輕軌／騎車 14 分鐘',
      commuteMinutes: 14,
      fullInsurance: true,
      govRegistered: true,
      grantEligible: true,
      esgPartner: true,
      spotlight: false,
      urgent: true,
      promoWeight: 70,
      highlights: ['無需搬重物、作業單純', '完整職前訓練', '配合公立就業中心僱用獎助流程'],
      views: 91,
      matchedUsersCount: 27,
      postedAt: '2026-11-26',
      auditStatus: 'approved'
    },
    {
      id: 'job-010',
      title: '門市烘焙助手與包裝兼職（時薪 215 元）',
      company: '晨光手感烘焙（臺南永康店）',
      countyId: 'tainan',
      district: '臺南市永康區',
      category: '連鎖餐飲',
      salaryType: 'hourly',
      salaryMin: 25800,
      salaryMax: 30100,
      hourlyRate: 215,
      hoursPerWeek: 30,
      shift: '彈性排班（08:00–14:00）',
      shiftType: 'flex',
      commute: '騎車 10 分鐘',
      commuteMinutes: 10,
      fullInsurance: true,
      govRegistered: true,
      grantEligible: true,
      esgPartner: false,
      spotlight: false,
      urgent: false,
      promoWeight: 22,
      highlights: ['可依家庭照顧需求排班', '依實際工時足額投保', '享員工餐食'],
      views: 84,
      matchedUsersCount: 19,
      postedAt: '2026-11-25',
      auditStatus: 'approved'
    },
    {
      id: 'job-011',
      title: '連鎖速食店日間服務員（彈性排班／正職可）',
      company: '樂活漢堡餐飲集團（臺北市中正區）',
      countyId: 'taipei',
      district: '臺北市中正區',
      category: '連鎖餐飲',
      salaryType: 'monthly',
      salaryMin: 34000,
      salaryMax: 37000,
      hourlyRate: null,
      hoursPerWeek: 40,
      shift: '早班（08:00–17:00）',
      shiftType: 'day',
      commute: '捷運站出口步行 3 分鐘',
      commuteMinutes: 10,
      fullInsurance: true,
      govRegistered: true,
      grantEligible: true,
      esgPartner: true,
      spotlight: true,
      urgent: false,
      promoWeight: 90,
      highlights: ['ESG 共融認證企業・臺北市低收門檻高可安心保住補助', '免費制服與員工餐', '足額勞健保'],
      views: 162,
      matchedUsersCount: 35,
      postedAt: '2026-11-27',
      auditStatus: 'approved'
    },
    {
      id: 'job-012',
      title: '中央廚房備料與包裝專員（免外送、固定日班）',
      company: '好味鮮食科技（桃園中壢區）',
      countyId: 'taoyuan',
      district: '桃園市中壢區',
      category: '餐飲製造',
      salaryType: 'monthly',
      salaryMin: 32000,
      salaryMax: 35500,
      hourlyRate: null,
      hoursPerWeek: 40,
      shift: '日班（08:00–17:00）',
      shiftType: 'day',
      commute: '騎車 15 分鐘／廠車接駁',
      commuteMinutes: 15,
      fullInsurance: true,
      govRegistered: true,
      grantEligible: true,
      esgPartner: false,
      spotlight: false,
      urgent: false,
      promoWeight: 25,
      highlights: ['配合桃園市脫貧自立與職訓轉介', '週休二日', '已登記公立就業中心求才'],
      views: 77,
      matchedUsersCount: 21,
      postedAt: '2026-11-26',
      auditStatus: 'approved'
    }
  ];

  /**
   * 預設 B 端應徵與留任關懷追蹤資料（對齊分頁四：30 / 90 天及第 13 個月匿名留任追蹤）
   */
  SafePath.INITIAL_APPLICATIONS = [
    {
      id: 'app-101',
      jobId: 'job-002',
      jobTitle: '醫院與商辦日班清潔專員（免經驗、穩定班表）',
      company: '潔淨生活物業管理股份有限公司',
      sourceEntry: '入口一（福利精算通道）',
      applicantLabel: '求職者 #SP-2041（嘉義市）',
      disclosedStatus: 'disclosed', // disclosed | private | general
      govCardStatus: '已至嘉義就業中心開立推介卡',
      stage: 'retained_13m', // submitted | contacting | hired_30 | hired_90 | retained_13m
      appliedAt: '2025-10-15',
      daysEmployed: 395,
      safeStatusLabel: '綠色安全職缺（低收第 2 款）'
    },
    {
      id: 'app-102',
      jobId: 'job-001',
      jobTitle: '早班餐飲內外場正職夥伴（見紅休、供膳）',
      company: '嘉禾手作早午餐（嘉義民雄店）',
      sourceEntry: '入口一（福利精算通道）',
      applicantLabel: '求職者 #SP-2088（嘉義縣）',
      disclosedStatus: 'disclosed',
      govCardStatus: '已預約朴子就業中心求職登記',
      stage: 'hired_90',
      appliedAt: '2026-08-20',
      daysEmployed: 96,
      safeStatusLabel: '綠色安全職缺（低收第 2 款）'
    },
    {
      id: 'app-103',
      jobId: 'job-003',
      jobTitle: '超商早班／彈性排班兼職人員（時薪 210 元）',
      company: '全家便利商店（嘉義太保加盟店）',
      sourceEntry: '入口一（福利精算通道）',
      applicantLabel: '求職者 #SP-2105（未揭露弱勢身分）',
      disclosedStatus: 'private',
      govCardStatus: '求職者選擇暫不揭露社福身分',
      stage: 'hired_30',
      appliedAt: '2026-10-28',
      daysEmployed: 34,
      safeStatusLabel: '綠色安全職缺（中低收）'
    },
    {
      id: 'app-104',
      jobId: 'job-004',
      jobTitle: '物流理貨與揀貨正職人員（含績效獎金）',
      company: '嘉南快捷冷鏈物流集團',
      sourceEntry: '入口二（全站職缺探索）',
      applicantLabel: '一般求職者 #SP-2130（嘉義縣）',
      disclosedStatus: 'general',
      govCardStatus: '一般求職通道投遞',
      stage: 'contacting',
      appliedAt: '2026-11-26',
      daysEmployed: 0,
      safeStatusLabel: '入口二自主投遞'
    }
  ];

  /**
   * 就業服務法第 5 條歧視性詞彙自動審核清單
   */
  SafePath.DISCRIMINATION_KEYWORDS = [
    '限男性', '限女性', '限男', '限女', '限未婚', '未婚佳',
    '限30歲', '限35歲', '限40歲', '限45歲', '歲以下', '年輕佳',
    '限本國', '無身障', '身體健康無殘缺', '五官端正', '貌美', '限單身'
  ];
})(window);
