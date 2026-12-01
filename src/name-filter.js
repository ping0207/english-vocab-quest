// 挑戰者名字安全檢查模組
// 依規格：禁止不雅字、人身攻擊與歧視、色情與暴力、變體與諧音之文字

(function () {
  const BLOCKED_CHINESE_PATTERNS = [
    // 不雅字、髒話與諧音變體
    "幹", "淦", "贛", "肏", "操你", "草泥馬", "草你", "尼瑪", "你媽", "他媽", "媽的", "馬的",
    "機掰", "雞掰", "擊敗", "雞巴", "老二", "懶覺", "覽叫", "LP", "靠北", "靠腰", "哭爸", "哭夭",
    "三小", "尛", "沙小", "衝三小", "銃三小", "王八", "賤人", "犯賤", "破麻", "婊子", "臭婊", "狗娘",
    // 人身攻擊與歧視
    "白痴", "白癡", "智障", "腦殘", "低能", "弱智", "北七", "白目", "廢物", "人渣", "垃圾", "敗類",
    "喜憨", "殘廢", "神經病", "瘋子", "醜八怪", "死胖子", "肥豬", "娘炮", "娘娘腔", "死同性戀",
    "黑鬼", "番仔", "外勞", "支那", "台巴子", "死阿陸",
    // 色情與暴力
    "色情", "做愛", "性交", "強姦", "性侵", "輪姦", "打手槍", "自慰", "口交", "肛交", "陰莖", "陰道",
    "乳房", "奶子", "大奶", "巨乳", "變態", "癡漢", "裸體", "賣淫", "嫖妓", "妓女", "援交",
    "去死", "死全家", "殺死", "殺人", "砍死", "砍人", "屠殺", "自殺", "跳樓", "炸彈", "血腥", "虐殺"
  ];

  const BLOCKED_ZHUYIN_PATTERNS = [
    "ㄍㄢ", "ㄘㄠ", "ㄎㄠ", "ㄐㄅ", "ㄇㄉ", "ㄋㄇ", "ㄅㄔ", "ㄓㄓ", "ㄌㄐ", "ㄎㄅ", "ㄎㄧ"
  ];

  const BLOCKED_HOMOPHONE_NUMS = [
    "87", "9487", "78", "5487", "08", "7414"
  ];

  const BLOCKED_ENGLISH_WORDS = [
    "fuck", "fuk", "fck", "fvck", "phuck", "shit", "sh1t", "bitch", "b1tch", "asshole",
    "bastard", "dick", "cock", "pussy", "cunt", "whore", "slut", "porn", "sex", "nude",
    "rape", "nazi", "hitler", "nigger", "nigga", "faggot", "retard", "idiot", "moron",
    "stupid", "loser", "kill", "murder", "suicide", "die", "penis", "vagina", "boobs"
  ];

  function toHalfWidth(str) {
    return str.replace(/[\uFF01-\uFF5E]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0xfee0)
    ).replace(/\u3000/g, " ");
  }

  function normalizeLeet(str) {
    return str
      .toLowerCase()
      .replace(/@/g, "a")
      .replace(/4/g, "a")
      .replace(/3/g, "e")
      .replace(/1|!/g, "i")
      .replace(/0/g, "o")
      .replace(/\$|5/g, "s")
      .replace(/7/g, "t")
      .replace(/(.)\1{2,}/g, "$1$1");
  }

  window.validateChallengerName = function (rawName) {
    if (typeof rawName !== "string") {
      return { valid: false, message: "請輸入挑戰者名字！" };
    }
    const trimmed = rawName.trim();
    if (!trimmed) {
      return { valid: false, message: "請先輸入你的挑戰者名字再開始闖關！" };
    }
    if (trimmed.length > 16) {
      return { valid: false, message: "挑戰者名字請勿超過 16 個字元喔！" };
    }

    const half = toHalfWidth(trimmed);
    // 移除空白、標點與特殊符號，防止「白 痴」、「f.u.c.k」繞過檢查
    const compact = half.replace(/[\s\p{P}\p{S}_\-·•*]+/gu, "");
    const lowerCompact = compact.toLowerCase();
    const leetCompact = normalizeLeet(lowerCompact);

    for (const bad of BLOCKED_CHINESE_PATTERNS) {
      if (lowerCompact.includes(bad.toLowerCase())) {
        return {
          valid: false,
          message: "暱稱包含不雅、攻擊、歧視或不當諧音字詞，請換一個正向帥氣的挑戰者名字！"
        };
      }
    }

    for (const zy of BLOCKED_ZHUYIN_PATTERNS) {
      if (compact.includes(zy)) {
        return {
          valid: false,
          message: "暱稱請勿包含注音不雅諧音符號，請換一個正向的挑戰者名字！"
        };
      }
    }

    if (BLOCKED_HOMOPHONE_NUMS.includes(compact)) {
      return {
        valid: false,
        message: "偵測到不雅數字諧音代號，請輸入正式暱稱或姓名！"
      };
    }

    for (const eng of BLOCKED_ENGLISH_WORDS) {
      if (lowerCompact.includes(eng) || leetCompact.includes(eng)) {
        return {
          valid: false,
          message: "暱稱包含不當英文或變體字詞，請換一個正向帥氣的挑戰者名字！"
        };
      }
    }

    return { valid: true, cleanName: trimmed };
  };
})();
