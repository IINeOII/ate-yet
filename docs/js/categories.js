/**
 * 圖層與類別定義（唯一來源）
 * match(tags)：判斷一筆 OpenStreetMap 資料屬不屬於這個類別。
 *   - 建置資料時（scripts/build-tiles.mjs）用它從台灣全島資料中挑出地點
 *   - 覆蓋率報告也用同一套判斷，所以數字和 App 顯示的一致
 * 同一圖層內依陣列順序判斷，先符合先贏。
 */
(function () {
  const has = (t, k, re) => t[k] !== undefined && (re ? re.test(t[k]) : true);
  const CHAIN_RE = /全家|familymart|7-?eleven|統一超商|萊爾富|hi-?life|ok便利|ok mart|okmart/i;
  // 不對外開放的地點，一律不放進免費資源（例如私人廁所、員工專用）
  const closed = (t) => /^(private|no|customers|permit)$/.test(t.access || "");
  // 長照、安養等機構屬於社福設施，但不是一般人可以走進去求助的地方
  const CARE_HOME = /^(nursing_home|assisted_living|group_home|hospice)$/;
  // 家暴、性侵、婦女庇護的地點需要保密，公開標示可能讓加害人找上門：不論資料來源，一律不放上地圖
  // （政府開放資料的匯入程式 scripts/gov-datasets.mjs 也用這一條）
  // 「庇護」不放進來：街友的緊急庇護也用這個詞，不能一起擋掉（測試 data.spec.mjs 的 w4）
  const SENSITIVE_NAME = /婦女|家庭暴力|家暴|性侵|性暴力|受暴|保護服務|shelter for women|women'?s shelter/i;
  const SENSITIVE_FOR = /abused|victim|women|woman|girl|domestic_violence/;
  const sensitive = (t) => SENSITIVE_NAME.test([t.name, t["name:zh"], t.operator, t.description].filter(Boolean).join(" ")) || SENSITIVE_FOR.test(t["social_facility:for"] || "");
  window.SENSITIVE_NAME = SENSITIVE_NAME;

  // ── 2026-12-15 抽核後收緊（audit/REPORT.md、docs/adr/0004）：OSM 的這三類，抽核發現大多不是「一般人走進去能求助」的地方 ──
  // 安全住所：OSM 的 social_facility=shelter 幾乎都是防災避難所（公園、活動中心、學校），15 筆只有 2 筆是街友服務
  const homeless = (t) => /homeless/.test(t["social_facility:for"] || "");
  const disasterOnly = (t) => t.emergency === "assembly_point" || /^(school|community_centre|place_of_worship|townhall)$/.test(t.amenity || "") || t.leisure === "park";
  // 社福服務：190 筆裡多數是長照、教養院、護理之家、殯儀館、職訓協會（規則 9：只服務特定對象的不放）；只收名稱看得出是一般求助窗口的
  const GENERAL_HELP = /社會福利服務中心|社福中心|家庭服務中心|家庭福利服務中心|社福館|社會福利(綜合)?館|街友|遊民|外展|食物銀行|實物銀行|物資銀行/;
  const RESTRICTED_FOR = /senior|elderly|older|disabled|child|juvenile|youngsters|orphan|mental_health|diseased|learning_disabled/;
  const RESTRICTED_NAME = /親子|兒童|托育|少年|長照|老人|身心障礙|啟智|教養|護理之家/;
  const generalHelp = (t) => GENERAL_HELP.test(t["name:zh"] || t.name || "") || homeless(t) ||
    (t.social_facility === "outreach" && !RESTRICTED_FOR.test(t["social_facility:for"] || "") && !RESTRICTED_NAME.test(t.name || ""));
  // 就業：OSM 的 employment_agency 也包括私人人力仲介、外勞仲介；只收公立就業服務
  const PUBLIC_JOBS = /就業(服務)?(中心|站|臺|台|處)|職業訓練|職訓/;
  const PUBLIC_OPERATOR = /政府|勞工局|勞動部|勞動力發展署|就業服務處|市政府|縣政府/;
  const publicJobs = (t) => PUBLIC_JOBS.test(t["name:zh"] || t.name || "") || PUBLIC_OPERATOR.test(t.operator || "");

  window.LAYERS = {
    free: {
      id: "free",
      label: "免費資源",
      icon: "heart",
      ads: false, // 設計原則：免費資源圖層永遠無廣告
      exclude: (t) => closed(t) || sensitive(t),
      categories: [
        {
          id: "food", label: "食物", icon: "soup", color: "#E4572E",
          match: (t) => has(t, "social_facility", /^(food_bank|soup_kitchen)$/) || t.amenity === "food_sharing",
        },
        {
          id: "water", label: "飲水", icon: "droplet", color: "#1C7ED6",
          match: (t) => (t.amenity === "drinking_water" && t.drinking_water !== "no") || t["drinking_water:refill"] === "yes",
        },
        {
          id: "charge", label: "充電", icon: "plug-zap", color: "#6741D9",
          match: (t) => has(t, "amenity", /^(device_charging_station|power_supply)$/),
        },
        {
          id: "shelter", label: "安全住所", icon: "house", color: "#C2255C",
          match: (t) => homeless(t) || (t.social_facility === "shelter" && t.amenity === "social_facility" && !disasterOnly(t)),
        },
        {
          id: "hygiene", label: "盥洗廁所", icon: "shower-head", color: "#0C8599",
          match: (t) => t.amenity === "shower" || t.amenity === "toilets",
        },
        {
          id: "jobs", label: "就業培訓", icon: "briefcase-business", color: "#495A6E",
          match: (t) => (t.office === "employment_agency" && publicJobs(t)) || (t.amenity === "social_facility" && has(t, "social_facility:for", /unemployed/)),
        },
        {
          id: "social", label: "社福服務", icon: "hand-heart", color: "#9C36B5",
          match: (t) => t.amenity === "social_facility" && !CARE_HOME.test(t.social_facility || "") && generalHelp(t),
        },
      ],
    },
    cheap: {
      id: "cheap",
      label: "平價好物",
      icon: "badge-percent",
      ads: true,
      exclude: (t) => t.access === "private",
      categories: [
        {
          id: "sponsored", label: "贊助優惠", icon: "star", color: "#1B2A41",
          match: () => false, // 只來自後端（店家付費刊登，一律標示「贊助」）
        },
        {
          id: "meal", label: "平價餐食", icon: "utensils", color: "#E4572E",
          match: () => false, // 群眾回報、人工整理
        },
        {
          id: "rescue", label: "惜食折扣", icon: "badge-percent", color: "#2B8A3E",
          match: (t) =>
            (t.shop === "convenience" && (CHAIN_RE.test(t.brand || "") || CHAIN_RE.test(t.name || ""))) ||
            (t.shop === "supermarket" && /全聯/.test(t.name || t.brand || "")),
        },
        {
          id: "stay", label: "平價住宿", icon: "bed-double", color: "#3B5BDB",
          match: (t) => t.tourism === "hostel",
        },
      ],
    },
  };

  /** 依 tags 找出所屬類別；找不到或不開放回傳 null */
  window.classifyTags = function (layerId, tags) {
    const layer = window.LAYERS[layerId];
    if (layer.exclude && layer.exclude(tags)) return null;
    for (const c of layer.categories) {
      if (c.match(tags)) return c.id;
    }
    return null;
  };

  // ── 台灣以外的試點城市（docs/adr/0005）：類別採白名單，沒有逐項抽查過的類別不收 ──
  // 倫敦的 tourism=hostel 混有街友宿舍、婦女宿舍和學生宿舍，只收認得出是給旅客的青年旅館
  const TOURIST_HOSTEL = /\bYHA\b|backpackers|st\.? christopher|\bclink\b|\bgenerator\b|wombat|\bastor\b|safestay|\ba&o\b|meininger|onefam|\bsmart (hyde|russell|camden)|palmers lodge|kabannas|urbany|\bNX london/i;
  window.PILOTS = [{
    id: "london",
    box: [51.28, -0.52, 51.70, 0.34], // 南、西、北、東
    center: [51.5074, -0.1278],
    timeZone: "Europe/London", // 手機時區是這個就從這個城市開始，不必先要定位權限
    osm: { free: { water: true, charge: true, hygiene: true }, cheap: { stay: (t) => TOURIST_HOSTEL.test(t.name || "") && !sensitive(t) } },
  }];
  window.inBox = ([s, w, n, e], lat, lng) => lat >= s && lat <= n && lng >= w && lng <= e;
  window.pilotAt = (lat, lng) => window.PILOTS.find((x) => window.inBox(x.box, lat, lng)) || null;

  window.findCategory = function (layerId, catId) {
    return window.LAYERS[layerId].categories.find((c) => c.id === catId) || null;
  };
})();
