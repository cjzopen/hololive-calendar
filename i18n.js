// ====================================================
// HoloKoyomi i18n (ja / zh-TW / en)
// Member names, #tag values, fanName/mama/papa values,
// and special event titles stay in their original form.
// ====================================================
(function () {
  const STORAGE_KEY = "holokoyomi_lang";
  const SUPPORTED = ["ja", "zh-TW", "en"];

  const WEEKDAYS = {
    ja: ["日", "月", "火", "水", "木", "金", "土"],
    "zh-TW": ["日", "一", "二", "三", "四", "五", "六"],
    en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
  };

  const WEEKDAYS_LONG = {
    ja: ["日曜日", "月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日"],
    "zh-TW": ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"],
    en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
  };

  const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const TAG_LABELS = {
    "配信": { "zh-TW": "直播", en: "Stream" },
    "ファンアート": { "zh-TW": "二創圖", en: "Fan Art" },
    "同時視聴": { "zh-TW": "同步觀影", en: "Watch Party" },
    "MMD": { "zh-TW": "MMD", en: "MMD" },
    "リクエスト": { "zh-TW": "點播・許願", en: "Requests" },
    "ミステリー": { "zh-TW": "懸疑直播", en: "Mystery" },
    "コスメ": { "zh-TW": "美妝", en: "Cosmetics" },
    "好きの共有": { "zh-TW": "分享喜好", en: "Share Favorites" },
    "グッズ・ボイス": { "zh-TW": "周邊・語音", en: "Goods & Voice" },
    "切り抜き": { "zh-TW": "精華剪輯", en: "Clips" },
    "ミーム": { "zh-TW": "迷因", en: "Memes" },
    "総合": { "zh-TW": "綜合", en: "General" },
    "素材": { "zh-TW": "素材", en: "Assets" },
    "音楽": { "zh-TW": "音樂", en: "Music" },
    "ボイス": { "zh-TW": "語音感想", en: "Voice" },
    "お知らせ": { "zh-TW": "公告", en: "News" },
    "ファントーク": { "zh-TW": "粉絲交流", en: "Fan Talk" },
    "リクエスト・素材": { "zh-TW": "投稿・素材", en: "Requests" },
    "番組": { "zh-TW": "節目", en: "Show" },
    "スケジュール": { "zh-TW": "行程表", en: "Schedule" },
    "スペース": { "zh-TW": "語音空間", en: "Spaces" },
    "推し活": { "zh-TW": "推活", en: "Oshi" },
    "サムネ": { "zh-TW": "縮圖", en: "Thumbnails" },
    "楽曲感想": { "zh-TW": "歌曲感想", en: "Songs" },
    "ロケ地巡礼": { "zh-TW": "聖地巡禮", en: "Pilgrimage" },
    "ショート": { "zh-TW": "短影片", en: "Shorts" },
    "見てほしい": { "zh-TW": "想給你看", en: "Look" },
    "お出かけ": { "zh-TW": "出遊", en: "Outing" },
    "その他": { "zh-TW": "其他", en: "Other" },
    "提案": { "zh-TW": "建議", en: "Ideas" },
    "歌枠": { "zh-TW": "歌回", en: "Karaoke" },
    "ゲーム": { "zh-TW": "遊戲", en: "Gaming" },
    "建築": { "zh-TW": "建築", en: "Builds" },
    "講座": { "zh-TW": "教學", en: "Tutorials" },
    "配信・切り抜き": { "zh-TW": "直播・剪輯", en: "Stream & Clips" },
    "ごはん": { "zh-TW": "美食", en: "Food" },
    "おすすめ": { "zh-TW": "推薦", en: "Recs" },
    "小説": { "zh-TW": "小說", en: "Stories" },
    "Pebble": { "zh-TW": "Pebble", en: "Pebble" },
    "AIファンアート": { "zh-TW": "AI 二創", en: "AI Fan Art" },
    "呼びかけ": { "zh-TW": "呼喚", en: "Callout" }
  };

  const SLOT_LABELS = {
    "誕生日": { ja: "誕生日", "zh-TW": "生日", en: "Birthday" },
    "デビュー記念日": { ja: "デビュー記念日", "zh-TW": "出道紀念日", en: "Debut Anniversary" },
    "結成記念日": { ja: "結成記念日", "zh-TW": "成軍紀念日", en: "Formation Anniversary" },
    "爆誕": { ja: "爆誕", "zh-TW": "誕生紀念", en: "Birth" }
  };

  const MESSAGES = {
    ja: {
      docTitle: "ホロこよみ（非公式）| hololive calendar",
      badgeUnofficial: "非公式",
      navHome: "ホーム",
      navCalendar: "カレンダー",
      navMembers: "メンバー",
      menuOpen: "メニューを開く",
      langLabel: "言語",
      footerBrand: "ホロこよみ · hololive calendar（非公式）",

      heroTitleHtml: '<span class="_mint">きょうの</span><span class="_pink">ホロライブ</span>',
      heroDesc: "ホロメンの誕生日、デビュー日、ライブ情報をお届け！",

      todayTitle: "きょうの予定",
      loading: "読み込み中…",
      penlightBtn: "ペンライト",
      penlightOn: "ペンライト ON",
      penlightTitle: "ライブ演出（ダークモード）を切り替え",
      penlightToastOn: "✨ ペンライトモード ON",
      penlightToastOff: "☀️ ライトモードに切り替えました",
      shareTodayBtn: "きょうをシェア",
      shareTodayTitle: "きょうの予定カードをシェア",

      todayNoneSummary: "72時間以内の記念日・公式大型イベントはありません",
      todayCountSummary: "きょうは {count} 件のイベントがあります！",
      tomorrowWord: "あした",
      dayAfterWord: "あさって",
      upcomingFeaturedSummary: "{day}（{date}）に {count} 件のイベントがあります！",
      todayEmptyTitle: "きょうの予定はありません",
      todayEmptyDesc: "まったり推しの配信を楽しもう！カレンダーからこれからの予定もチェックできます。",
      btnGoCalendar: "カレンダーを見る",

      upcomingTitle: "これからの予定",
      upcomingSub: "記念日・ライブのカウントダウン",
      filterAll: "すべて",
      filterBirthday: "誕生日",
      filterDebut: "デビュー",
      filterSpecial: "スペシャル",
      typeBirthday: "誕生日",
      typeDebut: "デビュー記念日",
      typeSpecial: "スペシャル",
      upcomingEmptyTitle: "該当する予定はありません",
      upcomingEmptyDesc: "他のフィルターを選択してチェックしてみてください！",

      stageToday: "本日！",
      stagePopperAria: "クラッカーを鳴らす",
      stageCelebrateTitle: "クリックでお祝い！",
      stageRosette: "祝",
      teaserCaption: "あしたが待ちきれない〜！",
      teaserAlt: "あしたが待ちきれない！",
      prevSlide: "前へ",
      nextSlide: "次へ",

      countdownToday: "今日！",
      countdownTomorrow: "明日！",
      countdownDayAfter: "あさって！",
      countdownDays: "あと {days} 日",
      countdownDaysStack: "あと<br>{days} 日",
      memberCardTodayBirthday: "誕祭！",
      memberCardTodayAnniv: "記念！",

      calendarTitle: "カレンダー",
      calendarSub: "日付をクリックすると、その日の予定を表示します",
      prevMonth: "前月",
      nextMonth: "翌月",
      btnToday: "今月 / 今日",
      memberSelectAria: "メンバーで絞り込み",
      memberSelectAll: "全員",
      clearMemberFilter: "✕ 全員表示に戻す",
      calendarFilteringMember: "{name} の予定のみ表示中",
      detailBadge: "選択中の日付",
      dialogClose: "閉じる",
      dayEmpty: "この日の予定はありません",
      moreItems: "+{count} 件",
      othersCount: "{name} 他{count}人",
      nonLeapSuffix: "{event} (平年)",

      membersTitle: "メンバー一覧",
      membersSub: "メンバーを選択すると、そのメンバー専用画面に切り替わります",
      membersSearchPlaceholder: "名前・推しマーク・IDで検索…",
      memberBackBtn: "← メンバー一覧へもどる",
      memberShareBtn: "推しカードをシェア",
      memberViewCalendarBtn: "このメンバーのカレンダーを見る",
      memberTimelineTitle: "出演イベント・ライブ",
      memberTimelinePastTitle: "過去の出演イベント・ライブ",
      memberTimelineCount: "全 {count} 件",
      memberTimelineEmpty: "出演イベントの登録はまだありません。",
      memberUpcomingCount: "{count} 件の開催予定",
      memberEventPast: "終了",

      unregistered: "未登録",
      birthdayTodayMsg: "きょうがお誕生日です！",
      birthdayCountdownMsg: "次の誕生日まで あと {days} 日",
      annivTodayMsg: "きょうが{prefix} {years} 周年です！",
      annivCountdownMsg: "{years} 周年まで あと {days} 日",

      metaFanName: "ファンネーム",
      metaMama: "ママ",
      metaPapa: "パパ",
      metaAria: "プロフィール・ハッシュタグ",
      socialAria: "SNS・公式リンク",
      socialMarshmallow: "マシュマロ",
      socialSub: "{label} (サブ)",

      focusTitle: "現在のフォーカス",
      focusClear: "✕ フォーカス解除",
      heartTitle: "{name}を推す！",
      shareEventTitle: "この予定をカードでシェア",
      shareEventAria: "この予定をシェア",
      officialSite: "公式サイト",
      birthdayEventTitle: "{name} の誕生日",
      annivEventTitle: "{name} {label}",
      multiDaySuffix: "（全{count}日）",

      // Share card UI & canvas
      shareDialogDefault: "シェアカードを作成",
      shareDialogToday: "きょうの予定カードをシェア",
      shareDialogOshi: "{name} の推しカードをシェア",
      shareDialogEvent: "イベント・記念日カードをシェア",
      shareThemeAria: "カードテーマ",
      shareThemeLight: "手帳ライト",
      shareThemePenlight: "ペンライト",
      shareRatioAria: "カードサイズ",
      shareRatioLandscape: "横長 (Twitter / PC)",
      shareRatioPortrait: "縦長 (ストーリー)",
      shareDownload: "画像を保存",
      shareCopy: "画像をコピー",
      shareTweet: "Twitter でツイート",
      shareNative: "アプリで共有",
      toastSaved: "📥 カード画像を保存しました！",
      toastCopied: "📋 画像をコピーしました！そのまま貼り付けできます",
      toastCopyUnsupported: "⚠️ お使いのブラウザは画像コピー非対応です。「画像を保存」をご利用ください",
      toastTweetCopied: "📋 カード画像もコピーしました！Twitter の投稿画面で貼り付け（Ctrl+V）できます",
      toastShareFailed: "⚠️ 共有に失敗しました",

      cardTodayTitle: "きょうのホロライブ予定",
      cardUpcomingTitle: "これからのホロライブ予定",
      cardQuietSub: "本日（{m}/{d}）の大型予定はお休み · 直近の注目イベントをピックアップ！",
      cardTodaySub: "本日は {count} 件の記念日・イベントがあります！",
      cardEmptyMsg: "まったり推しの配信を楽しもう！",
      cardMoreEvents: "+ 他 {count} 件のイベント",
      cardOshiNextAnniv: "次の記念日まで",
      cardOshiBirthdayToday: "本日お誕生日！",
      cardOshiYearsToday: "祝 {years} 周年！",
      cardOshiYearsUntil: "{years} 周年まで",
      cardOshiFooter: "{name} の記念日・イベントをホロこよみでチェック！",
      cardOshiLiveToday: "LIVE TODAY! ✨",
      cardOshiNextLive: "NEXT LIVE · あと {days} 日",
      cardEventTomorrow: "明日開催！",
      cardEventArchive: "アーカイブ",
      cardEventOthers: " 他{count}名",
      postTodayHeader: "📅 {y}/{m}/{d}（{w}）きょうのホロライブ予定",
      postUpcomingHeader: "📅 {y}/{m}/{d}（{w}）のホロこよみ",
      postItemDays: "・{event}（あと{days}日）",
      postMoreCount: "…ほか全 {count} 件！",
      postOshiHeader: "{emoji} {name} 推しスケジュール"
    },

    "zh-TW": {
      docTitle: "Holo 曆（非官方）| hololive calendar",
      badgeUnofficial: "非官方",
      navHome: "首頁",
      navCalendar: "月曆",
      navMembers: "成員",
      menuOpen: "開啟選單",
      langLabel: "語言",
      footerBrand: "ホロこよみ · hololive calendar（非官方）",

      heroTitleHtml: '<span class="_mint">今日的</span><span class="_pink">hololive</span>',
      heroDesc: "為你整理 hololive 成員的生日、出道紀念日與演唱會活動資訊！",

      todayTitle: "今日活動",
      loading: "載入中…",
      penlightBtn: "應援燈",
      penlightOn: "應援燈 ON",
      penlightTitle: "切換演唱會應援深色模式",
      penlightToastOn: "✨ 應援燈模式 ON",
      penlightToastOff: "☀️ 已切換回日間模式",
      shareTodayBtn: "分享今日卡片",
      shareTodayTitle: "分享今日活動卡片",

      todayNoneSummary: "72 小時內沒有紀念日或官方大型活動",
      todayCountSummary: "今天有 {count} 項活動！",
      tomorrowWord: "明天",
      dayAfterWord: "後天",
      upcomingFeaturedSummary: "{day}（{date}）有 {count} 項活動！",
      todayEmptyTitle: "今天沒有預定活動",
      todayEmptyDesc: "悠閒享受推的直播吧！也可以到月曆查看接下來的活動行程。",
      btnGoCalendar: "查看月曆",

      upcomingTitle: "即將到來",
      upcomingSub: "紀念日・演唱會倒數計時",
      filterAll: "全部",
      filterBirthday: "生日",
      filterDebut: "出道",
      filterSpecial: "特別活動",
      typeBirthday: "生日",
      typeDebut: "出道紀念日",
      typeSpecial: "特別活動",
      upcomingEmptyTitle: "沒有符合條件的活動",
      upcomingEmptyDesc: "試著切換其他分類篩選看看吧！",

      stageToday: "就是今天！",
      stagePopperAria: "拉響慶祝彩帶",
      stageCelebrateTitle: "點擊慶祝！",
      stageRosette: "祝",
      teaserCaption: "等不及啦！",
      teaserAlt: "等不及啦！",
      prevSlide: "上一張",
      nextSlide: "下一張",

      countdownToday: "今天！",
      countdownTomorrow: "明天！",
      countdownDayAfter: "後天！",
      countdownDays: "還有 {days} 天",
      countdownDaysStack: "還有<br>{days} 天",
      memberCardTodayBirthday: "生日！",
      memberCardTodayAnniv: "紀念！",

      calendarTitle: "月曆",
      calendarSub: "點擊日期即可查看當天的所有活動",
      prevMonth: "上個月",
      nextMonth: "下個月",
      btnToday: "本月 / 今天",
      memberSelectAria: "依成員篩選",
      memberSelectAll: "全部成員",
      clearMemberFilter: "✕ 恢復顯示全部",
      calendarFilteringMember: "僅顯示 {name} 的活動",
      detailBadge: "已選擇日期",
      dialogClose: "關閉",
      dayEmpty: "這天沒有活動",
      moreItems: "+{count} 項",
      othersCount: "{name} 等 {count} 人",
      nonLeapSuffix: "{event} (平年)",

      membersTitle: "成員一覽",
      membersSub: "點擊成員即可進入專屬主題頁面",
      membersSearchPlaceholder: "搜尋名字、推記號或 ID…",
      memberBackBtn: "← 返回成員一覽",
      memberShareBtn: "分享推倒數卡",
      memberViewCalendarBtn: "查看此成員的月曆",
      memberTimelineTitle: "出演活動・演唱會",
      memberTimelinePastTitle: "過往出演活動・演唱會",
      memberTimelineCount: "共 {count} 場",
      memberTimelineEmpty: "目前尚未登錄出演活動。",
      memberUpcomingCount: "共 {count} 項預定活動",
      memberEventPast: "已結束",

      unregistered: "未登錄",
      birthdayTodayMsg: "今天就是生日！",
      birthdayCountdownMsg: "距離下次生日還有 {days} 天",
      annivTodayMsg: "今天是{prefix} {years} 週年！",
      annivCountdownMsg: "距離 {years} 週年還有 {days} 天",

      metaFanName: "粉絲名",
      metaMama: "媽媽",
      metaPapa: "爸爸",
      metaAria: "個人資訊・標籤",
      socialAria: "社群與官方連結",
      socialMarshmallow: "棉花糖",
      socialSub: "{label} (副帳)",

      focusTitle: "目前鎖定成員",
      focusClear: "✕ 取消鎖定",
      heartTitle: "收藏 {name}！",
      shareEventTitle: "製作活動分享卡",
      shareEventAria: "分享此活動",
      officialSite: "官方網站",
      birthdayEventTitle: "{name} 的生日",
      annivEventTitle: "{name} {label}",
      multiDaySuffix: "（共{count}天）",

      shareDialogDefault: "建立分享卡片",
      shareDialogToday: "分享今日活動卡片",
      shareDialogOshi: "分享 {name} 的推倒數卡",
      shareDialogEvent: "分享活動・紀念日卡片",
      shareThemeAria: "卡片主題",
      shareThemeLight: "手帳亮色",
      shareThemePenlight: "應援深色",
      shareRatioAria: "卡片尺寸",
      shareRatioLandscape: "橫式 (Twitter / PC)",
      shareRatioPortrait: "直式 (限時動態)",
      shareDownload: "下載圖片",
      shareCopy: "複製圖片",
      shareTweet: "發佈到 Twitter",
      shareNative: "透過 App 分享",
      toastSaved: "📥 已下載分享卡圖片！",
      toastCopied: "📋 已複製圖片！可直接貼上使用",
      toastCopyUnsupported: "⚠️ 目前瀏覽器不支援複製圖片，請使用「下載圖片」",
      toastTweetCopied: "📋 已一併複製圖片！可在 Twitter 發文畫面直接貼上（Ctrl+V）",
      toastShareFailed: "⚠️ 分享失敗",

      cardTodayTitle: "今日 hololive 活動",
      cardUpcomingTitle: "近期 hololive 活動預告",
      cardQuietSub: "今日（{m}/{d}）無大型活動 · 精選接下來最受矚目的行程！",
      cardTodaySub: "今天共有 {count} 項紀念日與官方活動！",
      cardEmptyMsg: "悠閒享受推的直播吧！",
      cardMoreEvents: "+ 另外 {count} 項活動",
      cardOshiNextAnniv: "距離下次紀念日",
      cardOshiBirthdayToday: "今日壽星！",
      cardOshiYearsToday: "祝 {years} 週年！",
      cardOshiYearsUntil: "距離 {years} 週年",
      cardOshiFooter: "在 Holo 曆查看 {name} 的紀念日與活動！",
      cardOshiLiveToday: "LIVE TODAY! ✨",
      cardOshiNextLive: "NEXT LIVE · 還有 {days} 天",
      cardEventTomorrow: "明天舉辦！",
      cardEventArchive: "活動紀錄",
      cardEventOthers: " 等{count}人",
      postTodayHeader: "📅 {y}/{m}/{d}（{w}）今日 hololive 活動",
      postUpcomingHeader: "📅 {y}/{m}/{d}（{w}）Holo 曆精選",
      postItemDays: "・{event}（還有 {days} 天）",
      postMoreCount: "…等共 {count} 項活動！",
      postOshiHeader: "{emoji} {name} 推活行事曆"
    },

    en: {
      docTitle: "HoloKoyomi (Unofficial) | hololive calendar",
      badgeUnofficial: "Unofficial",
      navHome: "Home",
      navCalendar: "Calendar",
      navMembers: "Members",
      menuOpen: "Open menu",
      langLabel: "Language",
      footerBrand: "HoloKoyomi · hololive calendar (Unofficial)",

      heroTitleHtml: '<span class="_mint">Today\'s</span> <span class="_pink">hololive</span>',
      heroDesc: "Birthdays, debut anniversaries, concerts, and special events for hololive talents!",

      todayTitle: "Today",
      loading: "Loading…",
      penlightBtn: "Penlight",
      penlightOn: "Penlight ON",
      penlightTitle: "Toggle live concert dark mode",
      penlightToastOn: "✨ Penlight Mode ON",
      penlightToastOff: "☀️ Switched to Light Mode",
      shareTodayBtn: "Share Today",
      shareTodayTitle: "Share today's digest card",

      todayNoneSummary: "No anniversaries or major events within 72 hours",
      todayCountSummary: "{count} event(s) happening today!",
      tomorrowWord: "Tomorrow",
      dayAfterWord: "In 2 days",
      upcomingFeaturedSummary: "{day} ({date}): {count} event(s)!",
      todayEmptyTitle: "No events scheduled today",
      todayEmptyDesc: "Relax and enjoy your oshi's streams! Check the calendar for upcoming dates.",
      btnGoCalendar: "Open Calendar",

      upcomingTitle: "",
      upcomingSub: "Anniversary & concert countdowns",
      filterAll: "All",
      filterBirthday: "Birthday",
      filterDebut: "Debut",
      filterSpecial: "Special",
      typeBirthday: "Birthday",
      typeDebut: "Debut Anniversary",
      typeSpecial: "Special Event",
      upcomingEmptyTitle: "No matching events",
      upcomingEmptyDesc: "Try selecting another filter category!",

      stageToday: "TODAY!",
      stagePopperAria: "Pop confetti",
      stageCelebrateTitle: "Click to celebrate!",
      stageRosette: "★",
      teaserCaption: "Can't wait for tomorrow!",
      teaserAlt: "Can't wait for tomorrow!",
      prevSlide: "Previous",
      nextSlide: "Next",

      countdownToday: "Today!",
      countdownTomorrow: "Tomorrow!",
      countdownDayAfter: "In 2d!",
      countdownDays: "In {days}d",
      countdownDaysStack: "In<br>{days}d",
      memberCardTodayBirthday: "B-Day!",
      memberCardTodayAnniv: "Anniv!",

      calendarTitle: "",
      calendarSub: "Click a date to view all events for that day",
      prevMonth: "Previous month",
      nextMonth: "Next month",
      btnToday: "Today",
      memberSelectAria: "Filter by member",
      memberSelectAll: "All Members",
      clearMemberFilter: "✕ Show All",
      calendarFilteringMember: "Showing events for {name}",
      detailBadge: "Selected Date",
      dialogClose: "Close",
      dayEmpty: "No events on this day",
      moreItems: "+{count} more",
      othersCount: "{name} +{count}",
      nonLeapSuffix: "{event} (Non-leap)",

      membersTitle: "",
      membersSub: "Select a member to open their spotlight page",
      membersSearchPlaceholder: "Search by name, oshi mark, or ID…",
      memberBackBtn: "← Back to Members",
      memberShareBtn: "Share Oshi Card",
      memberViewCalendarBtn: "View in Calendar",
      memberTimelineTitle: "Events & Concerts",
      memberTimelinePastTitle: "Past Events & Concerts",
      memberTimelineCount: "{count} total",
      memberTimelineEmpty: "No events registered yet.",
      memberUpcomingCount: "{count} upcoming",
      memberEventPast: "Ended",

      unregistered: "N/A",
      birthdayTodayMsg: "Happy Birthday today!",
      birthdayCountdownMsg: "{days} day(s) until next birthday",
      annivTodayMsg: "Happy {years} {prefix} today!",
      annivCountdownMsg: "{days}d until {years} anniversary",

      metaFanName: "Fan Name",
      metaMama: "Mama",
      metaPapa: "Papa",
      metaAria: "Profile & Hashtags",
      socialAria: "Social & Official Links",
      socialMarshmallow: "Marshmallow",
      socialSub: "{label} (Sub)",

      focusTitle: "Focused Member",
      focusClear: "✕ Clear Focus",
      heartTitle: "Favorite {name}!",
      shareEventTitle: "Share this event as a card",
      shareEventAria: "Share event",
      officialSite: "Official Site",
      birthdayEventTitle: "{name}'s Birthday",
      annivEventTitle: "{name} {label}",
      multiDaySuffix: " ({count} days)",

      shareDialogDefault: "Create Share Card",
      shareDialogToday: "Share Today's Card",
      shareDialogOshi: "Share {name}'s Oshi Card",
      shareDialogEvent: "Share Event Card",
      shareThemeAria: "Card Theme",
      shareThemeLight: "Journal Light",
      shareThemePenlight: "Penlight Dark",
      shareRatioAria: "Card Ratio",
      shareRatioLandscape: "Landscape (Twitter / PC)",
      shareRatioPortrait: "Portrait (Story)",
      shareDownload: "Save Image",
      shareCopy: "Copy Image",
      shareTweet: "Post on Twitter",
      shareNative: "Share via App",
      toastSaved: "📥 Card image saved!",
      toastCopied: "📋 Image copied to clipboard!",
      toastCopyUnsupported: "⚠️ Clipboard image copy is unsupported here. Use Save Image instead.",
      toastTweetCopied: "📋 Image copied too! Paste (Ctrl+V) in Twitter composer.",
      toastShareFailed: "⚠️ Share failed",

      cardTodayTitle: "TODAY IN HOLOLIVE",
      cardUpcomingTitle: "UPCOMING HOLOLIVE EVENTS",
      cardQuietSub: "Quiet day ({m}/{d}) · Highlighting the next upcoming events!",
      cardTodaySub: "{count} anniversary / event(s) happening today!",
      cardEmptyMsg: "Relax and enjoy your oshi's streams!",
      cardMoreEvents: "+ {count} more event(s)",
      cardOshiNextAnniv: "Until next anniversary",
      cardOshiBirthdayToday: "Birthday Today!",
      cardOshiYearsToday: "Happy {years} Anniv!",
      cardOshiYearsUntil: "Until {years} Anniv",
      cardOshiFooter: "Track {name}'s events on HoloKoyomi!",
      cardOshiLiveToday: "LIVE TODAY! ✨",
      cardOshiNextLive: "NEXT LIVE · IN {days}D",
      cardEventTomorrow: "TOMORROW!",
      cardEventArchive: "Archive",
      cardEventOthers: " +{count}",
      postTodayHeader: "📅 {y}/{m}/{d} ({w}) Today in hololive",
      postUpcomingHeader: "📅 {y}/{m}/{d} ({w}) HoloKoyomi Highlights",
      postItemDays: "・{event} (in {days}d)",
      postMoreCount: "…and {count} total!",
      postOshiHeader: "{emoji} {name} Oshi Schedule"
    }
  };

  function detectLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED.includes(saved)) return saved;
    } catch (_) {}
    const langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "ja"];
    for (const raw of langs) {
      const lower = String(raw || "").toLowerCase();
      if (lower.startsWith("zh")) return "zh-TW";
      if (lower.startsWith("ja")) return "ja";
      if (lower.startsWith("en")) return "en";
    }
    return "ja";
  }

  let currentLang = detectLang();
  const listeners = new Set();

  function t(key, params) {
    const dict = MESSAGES[currentLang] || MESSAGES.ja;
    let str = dict[key] ?? MESSAGES.ja[key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        str = str.replaceAll(`{${k}}`, String(v));
      }
    }
    return str;
  }

  function tTagLabel(jaLabel) {
    if (!jaLabel || currentLang === "ja") return jaLabel || "";
    return TAG_LABELS[jaLabel]?.[currentLang] || jaLabel;
  }

  function tSlotLabel(jaLabel) {
    if (!jaLabel) return "";
    return SLOT_LABELS[jaLabel]?.[currentLang] || jaLabel;
  }

  function getWeekdays() {
    return WEEKDAYS[currentLang] || WEEKDAYS.ja;
  }

  function getWeekdayLong(idx) {
    return (WEEKDAYS_LONG[currentLang] || WEEKDAYS_LONG.ja)[idx] || "";
  }

  function formatYearMonth(year, monthIdx) {
    if (currentLang === "en") return `${MONTHS_EN[monthIdx]} ${year}`;
    return `${year}年 ${monthIdx + 1}月`;
  }

  function formatFullDate(y, m, d, wIdx) {
    const w = getWeekdays()[wIdx] || "";
    if (currentLang === "en") return `${MONTHS_EN[m - 1]} ${d}, ${y} (${w})`;
    return `${y}年${m}月${d}日 (${w})`;
  }

  function formatOrdinal(n) {
    if (currentLang !== "en") return String(n);
    const mod100 = n % 100;
    if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
    const mod10 = n % 10;
    if (mod10 === 1) return `${n}st`;
    if (mod10 === 2) return `${n}nd`;
    if (mod10 === 3) return `${n}rd`;
    return `${n}th`;
  }

  function applyDom() {
    document.documentElement.lang = currentLang;
    document.title = t("docTitle");

    document.querySelectorAll("[data-i18n]").forEach(el => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-html]").forEach(el => {
      el.innerHTML = t(el.dataset.i18nHtml);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });
    document.querySelectorAll("[data-i18n-title]").forEach(el => {
      el.title = t(el.dataset.i18nTitle);
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(el => {
      el.setAttribute("aria-label", t(el.dataset.i18nAria));
    });

    const weekdays = getWeekdays();
    document.querySelectorAll(".weekday-labels-grid .weekday-header").forEach((el, idx) => {
      if (weekdays[idx]) el.textContent = weekdays[idx];
    });

    document.querySelectorAll("[data-lang-btn]").forEach(btn => {
      const active = btn.dataset.langBtn === currentLang;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  function setLang(lang) {
    if (!SUPPORTED.includes(lang) || lang === currentLang) return;
    currentLang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (_) {}
    applyDom();
    listeners.forEach(fn => {
      try { fn(currentLang); } catch (err) { console.error(err); }
    });
  }

  function initSwitcher() {
    document.querySelectorAll("[data-lang-btn]").forEach(btn => {
      btn.addEventListener("click", () => setLang(btn.dataset.langBtn));
    });
    applyDom();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSwitcher);
  } else {
    initSwitcher();
  }

  window.HoloI18n = {
    getLang: () => currentLang,
    setLang,
    t,
    tTagLabel,
    tSlotLabel,
    getWeekdays,
    getWeekdayLong,
    formatYearMonth,
    formatFullDate,
    formatOrdinal,
    applyDom,
    onChange: fn => listeners.add(fn)
  };
})();
