/**
 * 介面語言：中文（台灣）與英文。
 * 中文原文就是鍵值：程式裡寫 t("附近")，英文介面查下面的對照表；{0}、{1} 是代入的數字或名稱。
 * check.mjs 會擋下「用到但沒有英文」的句子；地點本身的名稱、地址、條件是原始資料，不翻譯。
 */
(function () {
  const EN = {
    // index.html
    "Ate Yet 呷飽沒｜免費資源與平價好物": "Ate Yet | Free essentials and low-cost finds",
    "切換地圖": "Switch map", "免費資源": "Free help", "食物、飲水、充電、住所": "Food, water, toilets",
    "平價好物": "Low cost", "便宜餐食、惜食、住宿": "Meals, stays",
    "更多": "More", "類別篩選": "Filter by category", "地圖": "Map", "回報新地點": "Add a place", "移到我的位置": "Go to my location",
    "附近地點": "Places nearby", "展開或收合清單": "Expand or collapse the list", "附近": "Nearby", "收合": "Close",
    "移動地圖，讓圖釘對準要回報的地點": "Move the map until the pin is on the place", "取消": "Cancel", "對準了，下一步": "Looks right, next",
    "支持呷飽沒": "Support Ate Yet", "店家與企業合作": "For shops and businesses", "回報資料錯誤": "Report wrong information",
    "關於與資料來源": "About and data sources", "關閉": "Close",
    // 圖層與類別
    "食物": "Food", "飲水": "Water", "充電": "Charging", "安全住所": "Shelter", "盥洗廁所": "Toilets & showers", "就業培訓": "Jobs", "社福服務": "Social services",
    "贊助優惠": "Sponsored", "平價餐食": "Cheap meals", "惜食折扣": "Food deals", "平價住宿": "Budget stays",
    // 地圖、清單
    "貢獻者": "contributors",
    "只顯示{0}，再點其他類別可加回來": "Showing only: {0}. Tap other categories to add them back",
    "查看 {0}": "View {0}", "離你最近的{0}": "Closest to you: {0}", "畫面中央最近的{0}": "Closest to map centre: {0}",
    "走路 {0} 分鐘": "{0} min walk", "附近共 {0} 處": "{0} nearby", "看全部": "See all",
    "知道這附近有免費資源嗎？按右邊的 ＋ 告訴大家": "Know of free help near here? Tap ＋ to tell everyone",
    "知道這附近有平價好店嗎？按右邊的 ＋ 告訴大家": "Know a good low-cost place near here? Tap ＋ to tell everyone",
    "放大地圖就會顯示這一區": "Zoom in to see this area", "用兩指放大，或按右邊的定位鈕": "Pinch to zoom, or tap the location button",
    "正在載入這一區…": "Loading this area…", "網路慢的時候要等幾秒": "This can take a few seconds on a slow connection",
    "這一區的資料暫時載入失敗": "Couldn't load this area", "請確認網路，移動地圖就會再試一次": "Check your connection, then move the map to try again",
    "這附近還沒有資料": "Nothing listed here yet",
    "附近 {0} 處{1}": "{1}: {0} nearby", "沒有標示名稱": "No name listed", "贊助": "Sponsored", "要先評估": "Assessment needed", "先聯絡": "Contact first",
    // 詳細資料
    "走路約 {0} 分鐘": "About {0} min walk", "從地圖中央算起": "From the centre of the map", "免費": "Free", "需要付費": "There is a charge",
    "{0} 天前確認過，可能已經變動，出發前最好先問一下": "Last checked {0} days ago. It may have changed, so ask before you go",
    "，{0} 天前確認過，可能已經變動，出發前最好先問一下": ", last checked {0} days ago. It may have changed, so ask before you go",
    "，今天確認過": ", checked today", "，{0} 天前確認過": ", checked {0} days ago", "、": ", ", "：": ": ",
    "今天確認過": "Checked today", "{0} 天前確認過": "Checked {0} days ago",
    "{0} 年之後沒有人更新過這個飲水點，可能已經撤除，最好準備備案": "No one has updated this water point since {0}. It may be gone, so have a backup",
    "資料來自 OpenStreetMap 社群": "From the OpenStreetMap community",
    "由{0}提供": "Provided by {0}",
    "資料來自政府開放資料": "From government open data", "。內容以機關公告為準，出發前最好先打電話確認。": ". The agency's own notice is what counts. Call before you go.",
    "很多食物銀行要先有轉介或領取券（voucher）才能領。出發前先聯絡，問清楚開放時間和要帶什麼。": "Many food banks need a referral or voucher first. Contact them before you travel to check opening times and what to bring.",
    "怎麼取得轉介（Citizens Advice）": "How to get a referral (Citizens Advice)",
    "資料來自 {0}（CC BY 4.0），我們還沒有逐一確認。": "From {0} (CC BY 4.0). We have not checked each entry.",
    "分享": "Share", "網站": "Website", "修正資料": "Fix this", "回報錯誤": "Report a mistake", "走路導航": "Walking directions", "回到附近": "Back to nearby",
    "已複製地點資訊，可以貼給朋友": "Copied. Paste it to a friend", "這台裝置不支援分享": "Sharing isn't available on this device",
    // 贊助版位
    "你的店有平價餐點或惜食優惠？": "Does your shop have cheap meals or end-of-day deals?", "合作刊登，讓附近想省錢的人找到你": "List it here so people nearby can find you", "廣告": "Ad",
    // 提示、定位
    "目前沒有網路，先顯示上次存下的資料": "You're offline. Showing the last saved data",
    "地點資料暫時載入失敗，移動地圖會再試一次": "Couldn't load places. Move the map to try again",
    "正在找你的位置…": "Finding your location…", "無法取得位置，可以直接拖曳地圖找": "Couldn't get your location. You can drag the map instead",
    "沒有定位權限。可以到手機的「設定」打開，或直接拖曳地圖找。": "Location is off for this app. Turn it on in Settings, or drag the map.",
    "這個瀏覽器不能定位，請直接拖曳地圖。": "This browser can't find your location. Please drag the map.",
    "沒有取得位置權限，可以直接拖曳地圖找。": "Location permission wasn't given. You can drag the map instead.",
    "分享這個地點": "Share this place", "網路恢復了": "Back online",
    // 支持
    "讓這張地圖一直免費": "Keep this map free", "呷飽沒不用註冊、不收費。": "Ate Yet is free, with no sign-up. ",
    "營運成本每月公開在這裡。": "We publish our running costs here every month.",
    "你的支持用來付伺服器和地圖服務，也讓我們能派人實地確認資料。": "Your support pays for servers and maps, and lets us check places in person.",
    "免費資源地圖永遠不放廣告。": "The free help map will never carry ads. ",
    "廣告和店家刊登只出現在「平價好物」，而且一定會標示「贊助」。": "Ads and shop listings appear only under “Low cost”, and are always marked “Sponsored”.",
    "{0} 營運狀況": "Running costs, {0}", "收支會在這裡每月公開。": "Income and costs will be published here every month.",
    "目前由開發者自費維運。": "Currently paid for by the developer.",
    "本月收入 NT${0}／成本 NT${1}": "Income NT${0} / costs NT${1} this month", "贊助管道還在準備中。": "Ways to support us are coming soon.",
    "你可以這樣幫忙": "How you can help", "不出錢也能幫忙": "Help without spending money",
    "按地圖上的 ＋，補上你知道的資源或平價好店": "Tap ＋ on the map to add a place you know", "發現資料錯了，點地點裡的「修正資料」": "See a mistake? Open the place and tap “Fix this”",
    "把這個網址傳給需要的人，或轉給社工": "Send this link to someone who needs it, or to a support worker",
    "這裡的贊助是支持本工具的開發與營運，不是公益勸募，所以無法開立捐款收據。": "Support goes to building and running this tool. It is not a charitable donation, so we can't issue donation receipts.",
    // 合作
    "填寫合作表單": "Fill in the partner form", "來信：": "Email: ", "我們只和真正幫得上忙的店家合作。": "We only work with shops that really help.",
    "平價店家刊登": "Low-cost shop listing", "在「平價好物」地圖用醒目的標誌顯示，排在附近清單最上面，並標示「贊助」。只收有百元內餐點或學生、長者優惠的店。": "A clear marker on the “Low cost” map and first place in the nearby list, marked “Sponsored”. Only for shops with meals under NT$100, or student or senior discounts.",
    "待用餐、免費餐合作": "Free and prepaid meals", "提供待用餐或免費餐的店家，會同時出現在「免費資源」地圖。": "Shops that offer free or prepaid meals also appear on the “Free help” map. ", "完全不收費。": "There is no charge.",
    "企業 ESG 認養": "Corporate sponsorship", "認養一個城市的資料維護，或贊助寒流避寒點即時更新這類專案，會在關於頁和年度報告中具名致謝。": "Fund data upkeep for a city, or a project such as live cold-weather shelter updates. We thank sponsors by name on the About page and in the annual report.",
    "我們不接的合作：": "We don't accept: ", "博弈、借貸與當鋪、投資理財推銷、成人內容、菸酒、減重療程。這些業別可能傷害手頭緊的使用者。": "gambling, loans and pawnshops, investment sales, adult content, tobacco and alcohol, or weight-loss treatments. These can harm people who are short of money.",
    "合作窗口還在準備中。": "Partner contact details are coming soon.",
    // 關於
    "供餐、盥洗、庇護等第一線資訊：合作團體提供（{0}），每兩個月確認一次": "Meals, washing and shelter from groups on the ground: {0}, confirmed every two months",
    "食物銀行、愛心餐食與待用餐、街友盥洗與中途之家、社福中心、就業服務站、免費手機充電站：政府開放資料（{0}），依{1}使用": "Taiwan food banks, free meals, services for homeless people, welfare centres, job centres and phone charging: government open data ({0}), used under the {1}",
    "政府資料開放授權條款第 1 版": "Open Government Data License, version 1.0",
    "倫敦的食物銀行：{0}，依{1}使用，只取倫敦地區並重新整理欄位": "London food banks: {0}, used under {1}. We took the London entries and rearranged the fields",
    "關於呷飽沒": "About Ate Yet", "幫手頭緊的人找到附近的免費食物、飲水、充電、盥洗、住所和就業資源，也幫每個想省錢的人找到划算的餐食和住宿。": "Helps people who are short of money find free food, water, charging, toilets, shelter and job help nearby, and helps anyone saving money find low-cost meals and places to stay.",
    "怎麼用": "How to use it", "上方切換「免費資源」和「平價好物」兩張地圖": "Switch between “Free help” and “Low cost” at the top", "點類別可以開關，長按只看那一類": "Tap a category to turn it on or off. Hold it to see only that one",
    "按定位鈕，下方會顯示離你最近的地點和走路時間": "Tap the location button to see the closest place and walking time", "資料從哪裡來": "Where the data comes from",
    "地圖和大部分地點：{0} 貢獻者（ODbL 授權）": "Map and most places: {0} contributors (ODbL)", "平價餐點、待用餐、贊助店家：使用者回報，經人工確認": "Cheap meals, prepaid meals and sponsored shops: sent in by users and checked by a person",
    "超商惜食時段：各品牌公開資訊，{0} 確認": "Taiwan convenience store deals: published by each brand, checked {0}", "地點資料更新於 {0}，每週更新一次。": "Places updated {0}. We update them every week.",
    "隱私": "Privacy", "不用註冊。你的位置只在你的手機上用來算距離，不會上傳。": "No sign-up. Your location stays on your phone, is used only to work out distances, and is never uploaded. ",
    "廣告是非個人化廣告。": "Ads are not personalised. ", "閱讀完整隱私權政策": "Read the full privacy policy",
    "資料可能有誤或過期，出發前打電話確認最保險。": "Information may be wrong or out of date. Call before you go. ",
    "在英國有立即危險請撥 <b>999</b>。": "In the UK, call <b>999</b> if you are in immediate danger.",
    "需要急難協助可撥 <b>1957</b> 福利諮詢專線；有立即危險請撥 <b>110</b> 或 <b>119</b>。": "In Taiwan, call the <b>1957</b> welfare helpline for emergency help, or <b>110</b> (police) or <b>119</b> (fire and ambulance) if you are in immediate danger.",
    // 回報
    "在地圖上點那個地點，再點「修正資料」，就能直接在 OpenStreetMap 改正，任何人都能編輯。": "Tap the place on the map, then “Fix this”, to correct it on OpenStreetMap. Anyone can edit.",
    "開啟回報表單": "Open the report form", "想新增地點，請關掉這個視窗，按地圖右邊的 ＋。": "To add a place, close this window and tap ＋ on the right of the map.",
    "回報一個地點": "Add a place", "送出後由人工確認，通常幾天內就會出現在地圖上。": "A person checks each one. It usually appears on the map within a few days.",
    "這是": "This is", "類別": "Category", "名稱": "Name", "例如：○○教會週三供餐、△△麵店": "e.g. Wednesday meal at a church",
    "品項": "Item", "例如：陽春麵": "e.g. noodle soup", "價格（元）": "Price (NT$)", "時間": "Opening times", "例如：週一到週五 11:30–13:00": "e.g. Mon to Fri 11:30–13:00",
    "條件或注意事項": "Conditions", "例如：免證件、要先登記、限 65 歲以上": "e.g. no ID needed, register first, over 65s only", "其他補充": "Anything else",
    "資訊來源（可不填）": "Source (optional)", "粉專或官網網址": "Website or social page address", "請不要填寫任何人的個人資料。": "Please don't include anyone's personal details.",
    "送出回報": "Send", "請填寫名稱": "Please enter a name", "送出中…": "Sending…", "已送出回報": "Sent", "謝謝你。確認後就會出現在地圖上。": "Thank you. It will appear on the map once checked.", "回到地圖": "Back to map",
    "價格": "Price", "條件": "Conditions", "補充": "Notes", "來源": "Source", "位置": "Location",
    "線上回報還沒開放。請複製下面的內容，貼到{0}：": "Online reports aren't open yet. Copy the text below into the {0}:", "回報表單": "report form",
    "線上回報還沒開放。請複製下面的內容傳給我們：": "Online reports aren't open yet. Please copy the text below and send it to us:",
    "複製內容": "Copy text", "已複製": "Copied", "請長按上面的文字複製": "Hold the text above to copy it",
    "沒有送出成功，請檢查網路後再按一次。": "That didn't send. Check your connection and try again.",
  };

  const KEY = "lang";
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* 被停用就跟著瀏覽器語言 */ }
  const lang = saved === "zh" || saved === "en" ? saved : /^zh\b/i.test(navigator.language || "") ? "zh" : "en";

  window.I18N = {
    lang, EN,
    toggle() {
      try { localStorage.setItem(KEY, lang === "zh" ? "en" : "zh"); } catch (e) { /* 存不了就換不了，畫面維持原樣 */ }
      location.reload();
    },
  };
  /** 翻譯一句介面文字；找不到英文就顯示中文（例如擁有者每月手寫的營運說明） */
  window.t = (zh, ...args) => ((lang === "en" && EN[zh]) || zh).replace(/\{(\d)\}/g, (_, i) => args[i]);

  if (lang === "en") {
    document.documentElement.lang = "en";
    document.title = window.t(document.title);
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const s = walk.currentNode.data.trim();
      if (EN[s]) walk.currentNode.data = EN[s];
    }
    document.querySelectorAll("[aria-label]").forEach((el) => el.setAttribute("aria-label", window.t(el.getAttribute("aria-label"))));
  }
})();
