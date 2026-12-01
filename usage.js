'use strict';
// Android アプリ版でだけ使える「アプリの使用状況」連携。ブラウザでは available=false になり何もしない
// ネイティブ側は android-native/UsageStatsPlugin.java（Capacitor プラグイン "UsageStats"）
const Usage = (() => {
  const cap = window.Capacitor;
  let plugin = null;
  try {
    if (cap && cap.isNativePlatform && cap.isNativePlatform() && cap.getPlatform() === 'android' && cap.registerPlugin) {
      plugin = cap.registerPlugin('UsageStats');
    }
  } catch { plugin = null; }
  let appsCache = null;
  return {
    available: !!plugin,
    async hasPermission() {
      try { return !!(await plugin.checkPermission()).granted; } catch { return false; }
    },
    async openSettings() {
      try { await plugin.openSettings(); } catch { /* 設定画面を開けない端末もある */ }
    },
    // 端末にインストールされている（ホーム画面に出る）アプリの一覧 [{ package, label }]
    async listApps() {
      if (appsCache) return appsCache;
      try { appsCache = (await plugin.listApps()).apps || []; } catch { appsCache = []; }
      return appsCache;
    },
    // { [package]: { totalMs, lastUsed } }  過去 days 日分
    async getUsage(packages, days = 30) {
      try { return (await plugin.getUsage({ packages, days })).usage || {}; } catch { return {}; }
    },
  };
})();

// 過去30日の使用状況から「どのくらい使っているか」を判定
//  ほぼ使ってない：30日以上使っていない、または合計5分未満
//  よく使う　　　：合計3時間以上、または直近3日以内に使っていて合計1時間以上
//  たまに　　　　：それ以外
function usageLevel(u) {
  if (!u || !u.lastUsed) return 'rarely';
  const sinceDays = (Date.now() - u.lastUsed) / 86400000;
  const total = u.totalMs || 0;
  if (sinceDays > 30 || total < 5 * 60e3) return 'rarely';
  if (total >= 3 * 3600e3 || (sinceDays <= 3 && total >= 3600e3)) return 'often';
  return 'sometimes';
}
