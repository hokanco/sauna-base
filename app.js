/* sauna Base — Main Client Logic (Vanilla JS, Zero Build Step) */
(() => {
  'use strict';

  const APP_VERSION = 'v1.1.9';

  const STORAGE_KEYS = {
    settings: 'saunaBase.settings.v1',
    logs: 'saunaBase.logs.v1',
    pending: 'saunaBase.pending.v1',
    aiSummaries: 'saunaBase.aiSummaries.v1',
    lastSync: 'saunaBase.lastSync.v1',
    gasCaps: 'saunaBase.gasCaps.v1',
  };

  // Default fallback coordinate: 松戸駅 (Matsudo Station)
  const DEFAULT_COORDS = { lat: 35.7844, lng: 139.9006, label: '松戸駅周辺（デフォルト）' };

  const AREA_PRESETS = {
    '松戸': { lat: 35.7844, lng: 139.9006 },
    '柏': { lat: 35.8621, lng: 139.9708 },
    '千葉': { lat: 35.6132, lng: 140.1135 },
    '上野': { lat: 35.7138, lng: 139.7773 },
    '浅草': { lat: 35.7119, lng: 139.7983 },
    '秋葉原': { lat: 35.6984, lng: 139.7731 },
    '神田': { lat: 35.6917, lng: 139.7709 },
    '新宿': { lat: 35.6896, lng: 139.7006 },
    '渋谷': { lat: 35.6580, lng: 139.7016 },
    '池袋': { lat: 35.7295, lng: 139.7109 },
  };

  const RATING_LABELS = {
    1: '1 / 5（今日は軽め）',
    2: '2 / 5（まずまず）',
    3: '3 / 5（気持ちよかった）',
    4: '4 / 5（いい汗かけた）',
    5: '5 / 5（究極にととのった）',
  };

  // Realistic mock sauna dataset (松戸・柏・千葉・都内近郊)
  const MOCK_FACILITIES = [
    {
      id: 'mock-creil-matsudo',
      name: 'カプセルホテル＆サウナ クレール松戸',
      area: '松戸',
      address: '千葉県松戸市本町20-16',
      lat: 35.7849,
      lng: 139.8992,
      rating: 4.1,
      userRatingCount: 428,
      saunaTemp: 100,
      coldTemp: 15,
      tags: ['オートロウリュ', '昭和ストロング', '駅前'],
      rawReviews: [
        '松戸駅西口から徒歩2分。サ室は100度超えのしっかり熱いセッティングで、15分置きのオートロウリュ時は湿度も上がって発汗抜群。',
        '水風呂は15度前後でほどよく冷えていてキレが良い。外気浴スペースはないが浴室内のととのい椅子で十分リラックスできる。',
        '平日の夜は仕事帰りの常連さんでやや賑わうが、待ちが発生することは少ない。コスパ良くサクッとととのえる駅前の名店。',
      ],
      defaultSummary: {
        heat: '100℃前後のしっかり熱い設定。15分ごとのオートロウリュで湿度も加わり発汗力◎。',
        cold: '約15℃で安定。バイブラ控えめで羽衣を感じやすく、キレと入りやすさのバランスが良好。',
        airBath: '外気浴はなし。浴室内の椅子での内気浴になるが、導線が短くストレスフリー。',
        crowd: '平日夕方〜夜はやや賑わうが基本スムーズ。休日昼は比較的穴場。',
        recommend: '駅徒歩2分で熱いサウナと程よい水風呂をサクッと楽しめる、仕事帰りの強い味方。',
      },
    },
    {
      id: 'mock-minakashiwa',
      name: 'スパ＆サウナ みなと柏（柏エリア）',
      area: '柏',
      address: '千葉県柏市柏1丁目周辺',
      lat: 35.8628,
      lng: 139.9722,
      rating: 4.3,
      userRatingCount: 615,
      saunaTemp: 94,
      coldTemp: 13,
      tags: ['セルフロウリュ', '外気浴充実', 'アウフグース'],
      rawReviews: [
        'フィンランド式サ室はセルフロウリュ可能でアロマの香りが心地よい。温度は94度だが湿度が高いので体感はかなり熱く感じる。',
        '水風呂は13度で深さがあり、肩までしっかり浸かれて一気にクールダウンできる。',
        '屋上の外気浴デッキにインフィニティチェアが並んでおり、柏の夜風を浴びながら深くととのえる。土日は少し混雑するので午前中が狙い目。',
      ],
      defaultSummary: {
        heat: '94℃ながらセルフロウリュで高湿度をキープ。香りと柔らかな蒸気が心地よく芯から温まる。',
        cold: '13℃の深め水風呂。頭からつま先まで一気に引き締まり、キレ味抜群。',
        airBath: 'インフィニティチェアを備えた外気浴スペースが広々。開放感があり最高にととのえる。',
        crowd: '土日の午後は待ちが出ることも。平日夜や午前中の訪問が快適。',
        recommend: '千葉エリアでセルフロウリュと開放的な外気浴をセットで堪能できる注目施設。',
      },
    },
    {
      id: 'mock-hokuo-ueno',
      name: 'サウナ＆カプセルホテル 北欧',
      area: '上野',
      address: '東京都台東区上野7-2-16',
      lat: 35.7127,
      lng: 139.7785,
      rating: 4.4,
      userRatingCount: 2890,
      saunaTemp: 110,
      coldTemp: 14,
      tags: ['聖地', '露天外気浴', '北欧カレー'],
      rawReviews: [
        'サ室の温度は110度とかなりストロング。定期的にスタッフによるロウリュやアウフグースもあり、湿度・熱波ともに文句なし。',
        '水風呂は14度でしっかり冷たく、隣には温浴と露天風呂もある。',
        'なんといっても屋上露天スペースでの外気浴が最高。都会の空を見上げながらトゴールの湯とセットで休憩できる。完全予約制のため混雑しすぎず快適。',
      ],
      defaultSummary: {
        heat: '110℃のストロング設定に加え、ロウリュと重厚な熱気が圧巻。上級者も大満足の熱さ。',
        cold: '14℃前後のキレのある水風呂。熱々サ室からの落差が大きく、一気にディープリラックスへ。',
        airBath: '屋上露天エリアの風が気持ちよく、都会の真ん中で空を仰ぐ格別の外気浴体験。',
        crowd: '事前予約制が導入されており、サ室・椅子ともに極端な混雑は少ない。',
        recommend: 'サ道ファン必見の聖地。熱いサ室・屋上外気浴・名物カレーの三拍子が揃う名施設。',
      },
    },
    {
      id: 'mock-kanda-central',
      name: '神田セントラルホテル サウナ',
      area: '秋葉原',
      address: '東京都千代田区内神田3-19-10',
      lat: 35.6929,
      lng: 139.7712,
      rating: 4.0,
      userRatingCount: 312,
      saunaTemp: 98,
      coldTemp: 16,
      tags: ['昭和レトロ', '隠れ家', '神田駅近'],
      rawReviews: [
        '神田駅すぐのビジネスホテル内にある穴場サウナ。98度でカラッとした昭和スタイルだが、意外と汗の出が良い。',
        '水風呂は16度ほどで入りやすく、冷たすぎるのが苦手な人でもじっくり浸かれる。',
        '派手な外気浴はないが、利用者層が落ち着いていて黙浴マナーも良好。秋葉原・神田エリアで静かにととのいたい時におすすめ。',
      ],
      defaultSummary: {
        heat: '98℃のクラシックなドライサウナ。直感的に温まる素直な熱さで初心者〜中級者にも◎。',
        cold: '約16℃でマイルド。急激な刺激が少なく、長く浸かって身体を冷やしたい派に好適。',
        airBath: '外気浴はなし。落ち着いた静かな浴室で、自分のペースで内気浴に集中できる。',
        crowd: 'ビジネス街のため平日の夜ピーク以外はかなり静かで快適。',
        recommend: '都心の喧騒から離れて静かに汗をかきたい時に重宝する、大人の隠れ家的サウナ。',
      },
    },
    {
      id: 'mock-karumaru-style',
      name: 'サウナ＆ホテル かるまる池袋（都内）',
      area: '新宿',
      address: '東京都豊島区池袋2-7-7',
      lat: 35.7321,
      lng: 139.7082,
      rating: 4.5,
      userRatingCount: 4120,
      saunaTemp: 95,
      coldTemp: 7,
      tags: ['シングル水風呂', '4種サウナ', 'おひとり様'],
      rawReviews: [
        '岩・ケロ・蒸・薪の4種類のサウナがあり、その日の気分で使い分けできるのが最高。特にケロサウナは湿度が高く香りが抜群。',
        'サンダートルネードは6〜7度のシングル水風呂！そのあと隣のアクリルアヴァントや昇天に繋ぐ冷冷交代浴が病みつきになる。',
        'おひとり様限定ルールのおかげで館内が驚くほど静か。屋上外気浴のデッキチェアも豊富で満足度が高い。',
      ],
      defaultSummary: {
        heat: '4種の個性的なサ室を完備。岩サウナの熱気からケロの高湿度、薪の揺らぎまで網羅。',
        cold: '6〜7℃の超低温「サンダートルネード」と中温水風呂の冷冷交代浴が圧巻のキレ。',
        airBath: '屋上に多数の休憩椅子と外気浴ベッドを配置。おひとり様優先で静寂に包まれる。',
        crowd: '週末夜は入館待ちあり。平日昼間や深夜帯はゆったり贅沢に回れる。',
        recommend: '一度は体験したいサウナのテーマパーク。極寒シングル水風呂と黙浴の徹底度が随一。',
      },
    },
    {
      id: 'mock-shin-matsudo-yu',
      name: '松戸湯乃泉 チルスパ（松戸・新松戸）',
      area: '松戸',
      address: '千葉県松戸市新松戸エリア',
      lat: 35.8253,
      lng: 139.9214,
      rating: 4.2,
      userRatingCount: 540,
      saunaTemp: 92,
      coldTemp: 14,
      tags: ['露天風呂', '駐車場あり', '炭酸泉'],
      rawReviews: [
        '遠赤外線と対流式のダブル熱源で92度。広々としていて上段でも息苦しくなくじっくり10分入れる。',
        '地下水かけ流しの水風呂は14度で肌当たりがまろやか。ずっと入っていたくなる水質。',
        '露天エリアに畳のゴロ寝スペースとリクライニングチェアがあり、青空や星空の下での外気浴が最高に気持ち良い。家族連れで夕方は少し混む。',
      ],
      defaultSummary: {
        heat: '92℃で息苦しさの少ないマイルドかつ芯まで温まるセッティング。じっくり派に最適。',
        cold: '14℃の柔らかな水質。キレと肌当たりの良さを両立した良質な水風呂。',
        airBath: '露天エリアにリクライニングチェアと畳の休憩所があり、開放的な外気浴を満喫できる。',
        crowd: '土日の夕方はファミリー層で賑わう。平日の午前〜昼や21時以降が狙い目。',
        recommend: '広い露天外気浴とまろやかな水風呂が魅力。週末にゆっくり過ごすのにぴったり。',
      },
    },
  ];

  // App State
  let settings = loadJSON(STORAGE_KEYS.settings, {
    gasUrl: '',
    geminiKey: '',
    placesKey: '',
  });
  let logs = loadJSON(STORAGE_KEYS.logs, null);
  let pendingQueue = loadJSON(STORAGE_KEYS.pending, []);
  let aiSummaries = loadJSON(STORAGE_KEYS.aiSummaries, {});
  let lastSync = localStorage.getItem(STORAGE_KEYS.lastSync) || '';
  let gasCapabilities = loadJSON(STORAGE_KEYS.gasCaps, {
    checked: false,
    proxy: false,
    hasGemini: false,
    hasPlaces: false,
  });

  const summarizingIds = new Set();
  let exploreMap = null;
  let mapMarkersLayer = null;
  let mapUserMarker = null;
  let lastMapKey = '';
  let mapCollapsed = false;
  let currentCoords = { ...DEFAULT_COORDS };
  let currentAreaFilter = 'すべて';
  let currentSearchQuery = '';
  let currentFacilities = [];
  let deferredInstallPrompt = null;
  let lastCopyMessage = '';
  const copyTimers = new WeakMap();

  // Seed demo logs ONLY on very first run when user has no saved data & no GAS URL
  if (!Array.isArray(logs)) {
    const y = new Date().getFullYear();
    logs = [
      {
        id: 'seed-1',
        facility: 'カプセルホテル＆サウナ クレール松戸',
        date: `${y}-12-18`,
        saunaTemp: 100,
        coldTemp: 15,
        sets: 4,
        rating: 4,
        memo: '仕事帰りに4セット。オートロウリュの蒸気がしっかり降りてきて発汗抜群だった。',
        synced: true,
        isSample: true,
      },
      {
        id: 'seed-2',
        facility: 'サウナ＆カプセルホテル 北欧',
        date: `${y}-11-29`,
        saunaTemp: 110,
        coldTemp: 14,
        sets: 3,
        rating: 5,
        memo: '念願の北欧！屋上外気浴の冷たい風とトゴールの湯の組み合わせが最高すぎた。カレーも完食。',
        synced: true,
        isSample: true,
      },
      {
        id: 'seed-3',
        facility: 'カプセルホテル＆サウナ クレール松戸',
        date: `${y}-10-12`,
        saunaTemp: 100,
        coldTemp: 15,
        sets: 3,
        rating: 4,
        memo: '休日昼間のホームサウナ。空いていて静かに3セットととのった。',
        synced: true,
        isSample: true,
      },
      {
        id: 'seed-4',
        facility: 'スパ＆サウナ みなと柏（柏エリア）',
        date: `${y}-09-05`,
        saunaTemp: 94,
        coldTemp: 13,
        sets: 4,
        rating: 5,
        memo: 'セルフロウリュの白樺アロマが最高。インフィニティチェアで久々に飛んだ。',
        synced: true,
        isSample: true,
      },
      {
        id: 'seed-5',
        facility: '松戸湯乃泉 チルスパ（松戸・新松戸）',
        date: `${y}-07-22`,
        saunaTemp: 92,
        coldTemp: 14,
        sets: 3,
        rating: 4,
        memo: '夏の夕暮れの外気浴。畳スペースで風を感じながら休憩できて至福。',
        synced: true,
        isSample: true,
      },
      {
        id: 'seed-6',
        facility: '神田セントラルホテル サウナ',
        date: `${y}-04-14`,
        saunaTemp: 98,
        coldTemp: 16,
        sets: 3,
        rating: 3,
        memo: '外出ついでに軽く。昭和レトロな雰囲気で落ち着く穴場。',
        synced: true,
        isSample: true,
      },
    ];
    saveJSON(STORAGE_KEYS.logs, logs);
  }

  // DOM Cache
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // Helpers
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn('localStorage write failed:', e);
    }
  }

  function escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function todayISO() {
    const d = new Date();
    const tzOffset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - tzOffset).toISOString().slice(0, 10);
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = (v) => (v * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function mapsDirectionsUrl(facility) {
    const dest = facility.address || facility.name;
    const params = new URLSearchParams({
      api: '1',
      destination: `${facility.name} ${dest}`.trim(),
    });
    if (facility.placeId) {
      params.set('destination_place_id', facility.placeId);
    }
    return `https://www.google.com/maps/dir/?${params.toString()}`;
  }

  function makeId() {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    return `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  // Toast Notifications (popover="manual" + aria-live fallback)
  function showToast(message, type = 'info', durationMs = 3800) {
    const region = $('#toastRegion');
    const settingsDialog = $('#settingsDialog');
    // Don't surface toast over an open modal dialog's inert background
    if (settingsDialog?.open) {
      const announcer = $('#ariaAnnouncer');
      if (announcer) announcer.textContent = message;
      return;
    }

    const toast = document.createElement('div');
    toast.className = 'toast-item';
    toast.setAttribute('popover', 'manual');
    toast.dataset.type = type;

    const text = document.createElement('span');
    text.textContent = message;
    text.className = 'flex-1 leading-snug';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'toast-close';
    closeBtn.setAttribute('aria-label', '通知を閉じる');
    closeBtn.innerHTML = '×';

    const dismiss = () => {
      clearTimeout(timer);
      if (typeof toast.hidePopover === 'function') {
        try { toast.hidePopover(); } catch { /* ignore */ }
      }
      toast.remove();
    };
    closeBtn.addEventListener('click', dismiss);

    toast.append(text, closeBtn);
    region.appendChild(toast);

    if (typeof toast.showPopover === 'function') {
      try { toast.showPopover(); } catch { /* ignore */ }
    }

    // Screen reader announce
    if (typeof window.ariaNotify === 'function') {
      try { window.ariaNotify(message); } catch { /* ignore */ }
    } else {
      const announcer = $('#ariaAnnouncer');
      if (announcer) {
        announcer.textContent = '';
        requestAnimationFrame(() => { announcer.textContent = message; });
      }
    }

    let timer = setTimeout(() => {
      if (!toast.contains(document.activeElement)) {
        dismiss();
      }
    }, durationMs);

    toast.addEventListener('focusout', () => {
      clearTimeout(timer);
      timer = setTimeout(dismiss, 2200);
    });
  }

  function canUseGemini() {
    return Boolean(settings.geminiKey?.trim() || (settings.gasUrl?.trim() && gasCapabilities.hasGemini));
  }

  function canUsePlaces() {
    return Boolean(settings.placesKey?.trim() || (settings.gasUrl?.trim() && gasCapabilities.hasPlaces));
  }

  async function checkGasProxyStatus({ showToastOnResult = false } = {}) {
    const gasUrl = settings.gasUrl?.trim();
    if (!gasUrl || !navigator.onLine) {
      return gasCapabilities;
    }
    try {
      const sep = gasUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${gasUrl}${sep}action=status&_t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`GAS status HTTP ${res.status}`);
      const json = await res.json();
      if (json && json.ok && json.proxy) {
        gasCapabilities = {
          checked: true,
          proxy: true,
          hasGemini: Boolean(json.hasGemini),
          hasPlaces: Boolean(json.hasPlaces),
          geminiModel: json.geminiModel || 'gemini-2.5-flash',
        };
      } else {
        gasCapabilities = { checked: true, proxy: false, hasGemini: false, hasPlaces: false };
      }
      saveJSON(STORAGE_KEYS.gasCaps, gasCapabilities);
      updateConnectionStatusUI();
      if (showToastOnResult) {
        if (gasCapabilities.proxy) {
          const g = gasCapabilities.hasGemini ? 'Gemini有効' : 'Gemini未設定';
          const p = gasCapabilities.hasPlaces ? 'Places有効' : 'Places未設定';
          showToast(`GASプロキシ接続OK（${g} / ${p}）`, 'success');
        } else {
          showToast('GASに接続できましたが、旧版Code.gsです。最新版に更新してください。', 'warning');
        }
      }
    } catch (err) {
      console.warn('GAS status check failed:', err);
      if (showToastOnResult) {
        showToast('GAS接続確認に失敗しました。URL・デプロイ設定をご確認ください。', 'error');
      }
    }
    return gasCapabilities;
  }

  // Connection Mode Indicator
  function updateConnectionStatusUI() {
    const hasGas = Boolean(settings.gasUrl?.trim());
    const hasGemini = canUseGemini();
    const hasPlaces = canUsePlaces();
    const usingProxy = hasGas && (gasCapabilities.hasGemini || gasCapabilities.hasPlaces);

    const badge = $('#connectionBadge');
    const dot = $('#connectionDot');
    const settingsBadge = $('#settingsModeBadge');
    const offlineChip = $('#offlineChip');
    const proxyStatusText = $('#gasProxyStatusText');

    offlineChip.classList.toggle('hidden', navigator.onLine);

    let modeLabel = 'モック動作モード';
    let dotClass = 'inline-block w-2 h-2 rounded-full bg-amber-400';
    let settingsClass = 'text-xs font-bold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/35';

    if (hasGas && hasGemini && hasPlaces) {
      modeLabel = usingProxy ? 'フル連携（GASプロキシ）' : 'フルAPI連携モード';
      dotClass = 'inline-block w-2 h-2 rounded-full bg-emerald-400';
      settingsClass = 'text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/35';
    } else if (hasGas || hasGemini || hasPlaces) {
      const parts = [];
      if (hasGas) parts.push(usingProxy ? 'GASプロキシ' : 'GAS');
      if (hasGemini) parts.push('Gemini');
      if (hasPlaces) parts.push('Places');
      modeLabel = `連携中（${parts.join('・')}）`;
      dotClass = 'inline-block w-2 h-2 rounded-full bg-teal-400';
      settingsClass = 'text-xs font-bold px-2.5 py-1 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/35';
    }

    badge.textContent = modeLabel;
    dot.className = dotClass;
    settingsBadge.textContent = modeLabel;
    settingsBadge.className = settingsClass;

    if (proxyStatusText) {
      if (!hasGas) {
        proxyStatusText.textContent = 'GAS URL未設定';
        proxyStatusText.className = 'text-[11px] text-slate-400';
      } else if (!gasCapabilities.checked) {
        proxyStatusText.textContent = '未確認（「接続確認」で確認）';
        proxyStatusText.className = 'text-[11px] text-slate-300';
      } else if (!gasCapabilities.proxy) {
        proxyStatusText.textContent = '旧版GAS（プロキシ未対応）';
        proxyStatusText.className = 'text-[11px] text-amber-300';
      } else {
        const g = gasCapabilities.hasGemini ? 'Gemini: ✓' : 'Gemini: 未設定';
        const p = gasCapabilities.hasPlaces ? 'Places: ✓' : 'Places: 未設定';
        proxyStatusText.textContent = `${g} / ${p}`;
        proxyStatusText.className = 'text-[11px] text-emerald-300 font-semibold';
      }
    }
  }

  // Tab Switching
  function switchTab(tabName) {
    $$('[role="tab"]').forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    ['explore', 'log', 'summary'].forEach((name) => {
      const panel = $(`#tab-${name}`);
      panel.classList.toggle('hidden', name !== tabName);
    });
    if (tabName === 'summary') {
      renderDashboard();
    } else if (tabName === 'log') {
      renderRecentLogs();
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // ==========================================================
  // TAB 1: 案内 (Explore + Google Places + Gemini Summary)
  // ==========================================================
  async function loadFacilities({ usePlacesApi = true } = {}) {
    const sourceLabel = $('#exploreSourceLabel');

    let placesError = '';
    // Attempt Google Places API (via GAS proxy or direct key) if available & online
    if (usePlacesApi && canUsePlaces() && navigator.onLine) {
      try {
        const fetched = await fetchFromPlacesAPI();
        if (fetched.length > 0) {
          currentFacilities = fetched;
          const via = settings.gasUrl?.trim() && gasCapabilities.hasPlaces ? 'GASプロキシ経由' : '直接接続';
          sourceLabel.textContent = `表示元: Google Places API / ${via}（${fetched.length}件）`;
          renderFacilities();
          autoSummarizeTop3();
          return;
        }
        placesError = '0件';
      } catch (err) {
        console.warn('Places API failed, falling back to mock:', err);
        placesError = String(err?.message || err || 'エラー').slice(0, 140);
        showToast(`Places API取得失敗: ${placesError}`, 'warning', 6500);
      }
    }

    // Fallback to mock facilities filtered by area / query
    let list = MOCK_FACILITIES.map((f) => ({
      ...f,
      distanceKm: haversineKm(currentCoords.lat, currentCoords.lng, f.lat, f.lng),
    }));

    const q = (currentSearchQuery || '').trim().toLowerCase();
    if (q) {
      list = list.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.area.toLowerCase().includes(q) ||
          f.address.toLowerCase().includes(q) ||
          f.tags.some((t) => t.toLowerCase().includes(q))
      );
    } else if (currentAreaFilter && currentAreaFilter !== 'すべて') {
      list = list.filter((f) => f.area.includes(currentAreaFilter));
    }

    list.sort((a, b) => a.distanceKm - b.distanceKm);
    currentFacilities = list;
    sourceLabel.textContent = canUsePlaces()
      ? placesError
        ? `表示元: サンプル（Places失敗: ${placesError}）`
        : '表示元: サンプルデータ（Places APIフォールバック）'
      : '表示元: サンプルデータ（松戸・千葉・都内近郊）';
    renderFacilities();
  }

  async function fetchFromPlacesAPI() {
    const queryText = currentSearchQuery.trim()
      ? `${currentSearchQuery.trim()} サウナ`
      : currentAreaFilter !== 'すべて'
      ? `${currentAreaFilter} サウナ`
      : 'サウナ 銭湯 スパ';

    let places = [];
    const gasUrl = settings.gasUrl?.trim();

    if (gasUrl && gasCapabilities.hasPlaces) {
      // Proxy through GAS (avoids CORS & hides PLACES_API_KEY)
      const res = await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'placesSearch',
          textQuery: queryText,
          lat: currentCoords.lat,
          lng: currentCoords.lng,
          radius: 8000,
        }),
      });
      if (!res.ok) throw new Error(`GAS Places HTTP ${res.status}`);
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || 'GAS Places proxy error');
      places = json.places || [];
    } else {
      const key = settings.placesKey.trim();
      if (!key) throw new Error('NO_PLACES_KEY');
      const endpoint = 'https://places.googleapis.com/v1/places:searchText';
      const body = {
        textQuery: queryText,
        languageCode: 'ja',
        maxResultCount: 8,
        locationBias: {
          circle: {
            center: { latitude: currentCoords.lat, longitude: currentCoords.lng },
            radius: 8000,
          },
        },
      };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': key,
          'X-Goog-FieldMask':
            'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.reviews',
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        throw new Error(`Places API HTTP ${res.status}`);
      }

      const data = await res.json();
      places = data.places || [];
    }

    return places
      .map((p) => {
        const lat = p.location?.latitude ?? currentCoords.lat;
        const lng = p.location?.longitude ?? currentCoords.lng;
        const rawReviews = (p.reviews || [])
          .slice(0, 5)
          .map((r) => r.text?.text || r.originalText?.text || '')
          .filter(Boolean);
        return {
          id: `gplace-${p.id}`,
          placeId: p.id,
          name: p.displayName?.text || 'サウナ施設',
          area: currentAreaFilter !== 'すべて' ? currentAreaFilter : '周辺',
          address: p.formattedAddress || '',
          lat,
          lng,
          distanceKm: haversineKm(currentCoords.lat, currentCoords.lng, lat, lng),
          rating: p.rating ?? null,
          userRatingCount: p.userRatingCount ?? 0,
          saunaTemp: null,
          coldTemp: null,
          tags: ['Places連携'],
          rawReviews,
          defaultSummary: null,
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }

  function updateExploreMap() {
    const titleEl = $('#mapCardTitle');
    const wrapper = $('#saunaMapWrapper');
    const fallbackEl = $('#mapFallbackMsg');
    const mapEl = $('#saunaMap');
    if (!mapEl || !wrapper) return;

    const validFacilities = currentFacilities.filter(
      (f) => Number.isFinite(Number(f.lat)) && Number.isFinite(Number(f.lng))
    );
    if (titleEl) {
      titleEl.textContent = validFacilities.length
        ? `マップ表示（${validFacilities.length}件）`
        : 'マップ表示';
    }
    if (mapCollapsed) return;

    if (typeof window.L === 'undefined' || !navigator.onLine) {
      if (fallbackEl) fallbackEl.classList.remove('hidden');
      return;
    }
    if (fallbackEl) fallbackEl.classList.add('hidden');

    if (!exploreMap) {
      exploreMap = L.map(mapEl, {
        zoomControl: true,
        attributionControl: true,
        scrollWheelZoom: false,
      }).setView([currentCoords.lat, currentCoords.lng], 12);

      L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png', {
        attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener noreferrer">地理院タイル</a>',
        maxZoom: 18,
        minZoom: 5,
      }).addTo(exploreMap);

      mapMarkersLayer = L.layerGroup().addTo(exploreMap);

      // Handle clicks on popup "カードへ" buttons
      mapEl.addEventListener('click', (e) => {
        const jumpBtn = e.target.closest('.map-jump-card-btn');
        if (!jumpBtn) return;
        const id = jumpBtn.dataset.id;
        const card = document.querySelector(`article[data-facility-id="${CSS.escape(id)}"]`);
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          card.classList.remove('card-highlight');
          void card.offsetWidth;
          card.classList.add('card-highlight');
          exploreMap.closePopup();
        }
      });
    }

    const boundsKey = `${currentCoords.lat.toFixed(4)},${currentCoords.lng.toFixed(4)}|${validFacilities.map((f) => f.id).join(',')}`;
    const shouldRefit = boundsKey !== lastMapKey;
    if (!shouldRefit) return;
    lastMapKey = boundsKey;

    mapMarkersLayer.clearLayers();
    const boundsPoints = [];

    // Reference / current location dot
    const userIcon = L.divIcon({
      className: '',
      html: '<div class="user-map-pin" aria-label="現在地"></div>',
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    });
    mapUserMarker = L.marker([currentCoords.lat, currentCoords.lng], {
      icon: userIcon,
      zIndexOffset: 500,
    })
      .bindPopup('<div class="text-xs font-bold text-teal-300">現在地 / 基準地点</div>')
      .addTo(mapMarkersLayer);
    boundsPoints.push([currentCoords.lat, currentCoords.lng]);

    // Numbered sauna candidate pins
    validFacilities.forEach((f, idx) => {
      const lat = Number(f.lat);
      const lng = Number(f.lng);
      const pinIcon = L.divIcon({
        className: '',
        html: `<div class="sauna-map-pin">${idx + 1}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -14],
      });
      const stars = f.rating ? `★${f.rating.toFixed(1)}` : '';
      const dist = Number.isFinite(f.distanceKm)
        ? f.distanceKm < 1
          ? `${Math.round(f.distanceKm * 1000)}m`
          : `${f.distanceKm.toFixed(1)}km`
        : '';
      const popupHtml = `
        <div class="space-y-1.5">
          <div class="text-xs font-bold text-slate-50 leading-snug">${idx + 1}. ${escapeHTML(f.name)}</div>
          <div class="text-[11px] text-amber-300 font-semibold">${[stars, dist].filter(Boolean).join(' ・ ')}</div>
          <div class="flex items-center gap-1.5 pt-1">
            <a href="${escapeHTML(mapsDirectionsUrl(f))}" target="_blank" rel="noopener noreferrer" class="flex-1 text-center text-[11px] font-bold py-1 px-2 rounded-lg bg-amber-500 text-forest-950 no-underline">ルート</a>
            <button type="button" class="map-jump-card-btn flex-1 text-[11px] font-semibold py-1 px-2 rounded-lg bg-forest-700 text-slate-100 border border-forest-600" data-id="${escapeHTML(f.id)}">カードへ</button>
          </div>
        </div>`;

      L.marker([lat, lng], { icon: pinIcon })
        .bindPopup(popupHtml)
        .addTo(mapMarkersLayer);
      boundsPoints.push([lat, lng]);
    });

    if (boundsPoints.length >= 2) {
      exploreMap.fitBounds(L.latLngBounds(boundsPoints), { padding: [34, 34], maxZoom: 15 });
    } else {
      exploreMap.setView([currentCoords.lat, currentCoords.lng], 13);
    }
    setTimeout(() => exploreMap?.invalidateSize(), 120);
  }

  function renderFacilities() {
    const container = $('#saunaList');
    if (!currentFacilities.length) {
      container.innerHTML = `
        <div class="card p-6 text-center space-y-2">
          <p class="text-sm font-semibold text-slate-200">該当する施設が見つかりませんでした</p>
          <p class="text-xs text-slate-400">別の駅名・エリア名で検索するか、「すべて」を選択してください。</p>
        </div>
      `;
      updateExploreMap();
      return;
    }

    // Update datalist suggestions for Log tab
    const datalist = $('#facilitySuggestions');
    if (datalist) {
      const names = new Set([
        ...MOCK_FACILITIES.map((f) => f.name),
        ...currentFacilities.map((f) => f.name),
        ...logs.map((l) => l.facility),
      ]);
      datalist.innerHTML = Array.from(names)
        .filter(Boolean)
        .map((n) => `<option value="${escapeHTML(n)}"></option>`)
        .join('');
    }

    container.innerHTML = currentFacilities
      .map((f, idx) => {
        const ai = aiSummaries[f.id] || f.defaultSummary;
        const isAiGenerated = Boolean(aiSummaries[f.id]?.generatedByGemini);
        const distLabel = Number.isFinite(f.distanceKm)
          ? f.distanceKm < 1
            ? `${Math.round(f.distanceKm * 1000)}m`
            : `${f.distanceKm.toFixed(1)}km`
          : '';
        const stars = f.rating ? f.rating.toFixed(1) : '-';
        const reviewsCount = f.userRatingCount ? `${f.userRatingCount.toLocaleString()}件` : '口コミ';

        const tempBadges = [
          f.saunaTemp ? `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-300 border border-orange-500/30">サ ${f.saunaTemp}℃</span>` : '',
          f.coldTemp ? `<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">水 ${f.coldTemp}℃</span>` : '',
        ].join('');

        const tagsHtml = (f.tags || [])
          .slice(0, 3)
          .map((t) => `<span class="text-[10px] font-medium px-2 py-0.5 rounded-full bg-forest-800 text-slate-300 border border-forest-600/60">#${escapeHTML(t)}</span>`)
          .join('');

        const summaryHtml = ai
          ? `
          <div class="rounded-xl bg-forest-950/70 border border-forest-700/70 p-3 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"/>
                </svg>
                ${isAiGenerated ? 'Gemini 口コミ要約' : '口コミ構造化要約（サンプル）'}
              </span>
              <button
                type="button"
                class="summarize-one-btn text-[11px] font-semibold text-amber-400 hover:text-amber-300 underline underline-offset-2"
                data-id="${escapeHTML(f.id)}"
              >
                ${isAiGenerated ? '再要約' : 'Geminiで要約'}
              </button>
            </div>
            <dl class="space-y-1.5 text-xs leading-relaxed">
              <div class="grid grid-cols-[6.2rem_1fr] gap-2">
                <dt class="text-orange-300 font-semibold">熱さ・湿度</dt>
                <dd class="text-slate-200">${escapeHTML(ai.heat)}</dd>
              </div>
              <div class="grid grid-cols-[6.2rem_1fr] gap-2">
                <dt class="text-cyan-300 font-semibold">水風呂のキレ</dt>
                <dd class="text-slate-200">${escapeHTML(ai.cold)}</dd>
              </div>
              <div class="grid grid-cols-[6.2rem_1fr] gap-2">
                <dt class="text-emerald-300 font-semibold">外気浴</dt>
                <dd class="text-slate-200">${escapeHTML(ai.airBath)}</dd>
              </div>
              <div class="grid grid-cols-[6.2rem_1fr] gap-2">
                <dt class="text-slate-400 font-semibold">混雑傾向</dt>
                <dd class="text-slate-300">${escapeHTML(ai.crowd)}</dd>
              </div>
              <div class="pt-1.5 mt-1 border-t border-forest-700/60">
                <dt class="text-amber-300 font-semibold text-[11px] mb-0.5">一言おすすめ理由</dt>
                <dd class="text-amber-100 font-medium">${escapeHTML(ai.recommend)}</dd>
              </div>
            </dl>
          </div>`
          : summarizingIds.has(f.id)
          ? `
          <div class="rounded-xl bg-forest-950/60 border border-amber-500/35 p-3 flex items-center justify-between gap-2">
            <span class="text-xs text-amber-200 flex items-center gap-2">
              <span class="inline-block w-3 h-3 rounded-full border-2 border-amber-400 border-t-transparent animate-spin-fast"></span>
              Geminiで口コミを要約中...
            </span>
          </div>`
          : `
          <div class="rounded-xl bg-forest-950/60 border border-dashed border-forest-600/80 p-3 flex items-center justify-between gap-2">
            <span class="text-xs text-slate-400">まだAI要約が作成されていません</span>
            <button
              type="button"
              class="summarize-one-btn shrink-0 text-xs font-bold px-2.5 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/35 hover:bg-amber-500/30 transition"
              data-id="${escapeHTML(f.id)}"
            >
              Geminiで要約
            </button>
          </div>`;

        return `
        <article class="card p-4 space-y-3" data-facility-id="${escapeHTML(f.id)}">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h3 class="text-sm font-bold text-slate-50 leading-snug flex items-center gap-1.5">
                <span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-500 text-forest-950 text-[11px] font-extrabold shrink-0">${idx + 1}</span>
                <span class="truncate">${escapeHTML(f.name)}</span>
              </h3>
              <p class="text-[11px] text-slate-400 mt-0.5 truncate">${escapeHTML(f.address)}</p>
            </div>
            <div class="text-right shrink-0">
              <div class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/30">
                <span class="text-amber-400 text-xs">★</span>
                <span class="text-xs font-bold text-amber-200 tabular-nums">${stars}</span>
              </div>
              <p class="text-[10px] text-slate-400 mt-0.5 tabular-nums">${reviewsCount}${distLabel ? ` ・ ${distLabel}` : ''}</p>
            </div>
          </div>

          <div class="flex flex-wrap gap-1.5">
            ${tempBadges}
            ${tagsHtml}
          </div>

          ${summaryHtml}

          <div class="flex items-center gap-2 pt-0.5">
            <a
              href="${escapeHTML(mapsDirectionsUrl(f))}"
              target="_blank"
              rel="noopener noreferrer"
              class="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-forest-950 font-bold text-xs transition active:scale-[0.98]"
            >
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polygon points="3 11 22 2 13 21 11 13 3 11"/>
              </svg>
              ルートを見る
            </a>
            <button
              type="button"
              class="log-this-facility-btn inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-xl bg-forest-700 hover:bg-forest-600 border border-forest-600/80 text-slate-100 font-semibold text-xs transition active:scale-[0.98]"
              data-id="${escapeHTML(f.id)}"
            >
              サ活記録へ
            </button>
          </div>
        </article>`;
      })
      .join('');

    // Wire per-card buttons
    $$('.summarize-one-btn').forEach((btn) => {
      btn.addEventListener('click', () => handleSummarizeFacility(btn.dataset.id, btn));
    });
    $$('.log-this-facility-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const f = currentFacilities.find((item) => item.id === btn.dataset.id);
        if (!f) return;
        $('#logFacility').value = f.name;
        if (f.saunaTemp) $('#logSaunaTemp').value = f.saunaTemp;
        if (f.coldTemp) $('#logColdTemp').value = f.coldTemp;
        switchTab('log');
        showToast(`「${f.name}」を記録フォームに入力しました`, 'info');
      });
    });

    updateExploreMap();
  }

  async function callGemini(promptText, { responseMimeType = 'text/plain' } = {}) {
    const gasUrl = settings.gasUrl?.trim();
    if (gasUrl && gasCapabilities.hasGemini) {
      // Proxy through GAS (keeps GEMINI_API_KEY in GAS Script Properties)
      const res = await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'geminiGenerate',
          prompt: promptText,
          responseMimeType,
        }),
      });
      if (!res.ok) {
        throw new Error(`GAS Gemini HTTP ${res.status}`);
      }
      const json = await res.json();
      if (!json.ok || !json.text) {
        const prefix = json.code ? `[${json.code}] ` : '';
        throw new Error(`${prefix}${json.error || 'GAS Gemini proxy error'}`);
      }
      return json.text;
    }

    const key = settings.geminiKey?.trim();
    if (!key) throw new Error('NO_GEMINI_KEY');
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(key)}`;
    const body = {
      contents: [{ role: 'user', parts: [{ text: promptText }] }],
      generationConfig: {
        responseMimeType,
      },
    };
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 140)}`);
    }
    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty Gemini response');
    return text;
  }

  async function handleSummarizeFacility(facilityId, btnEl = null, { silent = false } = {}) {
    const f = currentFacilities.find((item) => item.id === facilityId);
    if (!f) return;
    if (summarizingIds.has(f.id)) return;

    if (!canUseGemini()) {
      if (!silent) {
        showToast('GASプロキシ（GEMINI_API_KEY）または設定のGemini APIキーが必要です', 'warning');
        openSettingsDialog();
      }
      return;
    }

    summarizingIds.add(f.id);
    if (btnEl) {
      btnEl.textContent = '要約中...';
      btnEl.disabled = true;
    } else {
      renderFacilities();
    }

    try {
      const reviewsText = (f.rawReviews || []).length
        ? f.rawReviews.map((r, i) => `口コミ${i + 1}: ${r}`).join('\n')
        : `施設名「${f.name}」（住所: ${f.address}）に関する一般的な評価・特徴をもとに要約してください。`;

      const prompt = `あなたはサウナ愛好家の編集者です。以下のサウナ施設の口コミをもとに、必ず次のJSON形式（日本語、各項目1〜2文で簡潔に）で構造化要約を返してください。
{
  "heat": "サ室の熱さ・湿度",
  "cold": "水風呂のキレ",
  "airBath": "外気浴の快適さ",
  "crowd": "混雑傾向",
  "recommend": "一言おすすめ理由"
}

施設名: ${f.name}
住所: ${f.address}
評価: ${f.rating ?? '不明'} (${f.userRatingCount ?? 0}件)
${reviewsText}`;

      const raw = await callGemini(prompt, { responseMimeType: 'application/json' });
      const cleaned = raw.replace(/```json|```/g, '').trim();
      const match = cleaned.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(match ? match[0] : cleaned);
      aiSummaries[f.id] = {
        heat: parsed.heat || '情報なし',
        cold: parsed.cold || '情報なし',
        airBath: parsed.airBath || '情報なし',
        crowd: parsed.crowd || '情報なし',
        recommend: parsed.recommend || 'ぜひ一度訪れたい施設です。',
        generatedByGemini: true,
        updatedAt: new Date().toISOString(),
      };
      saveJSON(STORAGE_KEYS.aiSummaries, aiSummaries);
      if (!silent) {
        showToast(`「${f.name}」の口コミをGeminiで要約しました`, 'success');
      }
    } catch (err) {
      console.error('Gemini summarize error:', err);
      if (!silent) {
        const reason = String(err?.message || err || 'エラー').slice(0, 180);
        showToast(`Gemini要約失敗: ${reason}`, 'error', 8000);
      }
    } finally {
      summarizingIds.delete(f.id);
      renderFacilities();
    }
  }

  function autoSummarizeTop3() {
    if (!canUseGemini() || !navigator.onLine) return;
    const targets = currentFacilities
      .slice(0, 3)
      .filter((f) => !aiSummaries[f.id]?.generatedByGemini && !summarizingIds.has(f.id));
    if (!targets.length) return;
    Promise.allSettled(
      targets.map((f) => handleSummarizeFacility(f.id, null, { silent: true }))
    );
  }

  async function handleSummarizeAll() {
    if (!canUseGemini()) {
      showToast('GASプロキシ（GEMINI_API_KEY）または設定のGemini APIキーが必要です', 'warning');
      openSettingsDialog();
      return;
    }
    const target = currentFacilities.slice(0, 3);
    if (!target.length) return;
    showToast(`上位${target.length}施設をGeminiで要約中...`, 'info', 2500);
    await Promise.allSettled(
      target.map((f) => handleSummarizeFacility(f.id, null, { silent: true }))
    );
    showToast(`上位${target.length}施設のGemini要約を更新しました`, 'success');
  }

  function handleGetGeolocation() {
    const status = $('#locationStatus');
    if (!('geolocation' in navigator)) {
      status.textContent = '位置情報非対応ブラウザのため、松戸駅を基準に表示します';
      loadFacilities();
      return;
    }
    status.textContent = '現在地を取得中...';
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        currentCoords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: `現在地 (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`,
        };
        currentSearchQuery = '';
        $('#areaQueryInput').value = '';
        currentAreaFilter = 'すべて';
        updateAreaChipActive();
        status.textContent = `取得完了: ${currentCoords.label}`;
        showToast('現在地を取得し、近い順に並べ替えました', 'success');
        loadFacilities();
      },
      (err) => {
        console.warn('Geolocation error:', err);
        currentCoords = { ...DEFAULT_COORDS };
        status.textContent = '位置情報が許可されませんでした（デフォルト: 松戸駅周辺）';
        showToast('位置情報を取得できないため、デフォルト座標（松戸）を表示します', 'warning');
        loadFacilities();
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  }

  function updateAreaChipActive() {
    $$('.area-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.area === currentAreaFilter && !currentSearchQuery);
    });
  }

  // ==========================================================
  // TAB 2: 記録 (Log Form + GAS Save + Offline Queue + IG Caption)
  // ==========================================================
  function setStarRating(value) {
    const v = Math.min(5, Math.max(1, Number(value) || 4));
    $('#logRating').value = String(v);
    $$('#starRatingGroup .star-btn').forEach((btn) => {
      const bVal = Number(btn.dataset.value);
      btn.classList.toggle('filled', bVal <= v);
      btn.setAttribute('aria-checked', String(bVal === v));
    });
    $('#starRatingLabel').textContent = RATING_LABELS[v] || `${v} / 5`;
  }

  function resetLogForm() {
    $('#saunaLogForm').reset();
    $('#editRecordId').value = '';
    $('#logDate').value = todayISO();
    $('#logSets').value = '3';
    setStarRating(4);
    $('#logFormHeading').textContent = 'サ活を記録する';
    $('#saveLogBtn').textContent = 'サ活を保存する';
    $('#cancelEditBtn').classList.add('hidden');
  }

  function startEditLog(logId) {
    const entry = logs.find((l) => l.id === logId);
    if (!entry) return;
    $('#editRecordId').value = entry.id;
    $('#logFacility').value = entry.facility || '';
    $('#logDate').value = entry.date || todayISO();
    $('#logSets').value = String(entry.sets ?? 3);
    $('#logSaunaTemp').value = entry.saunaTemp ?? '';
    $('#logColdTemp').value = entry.coldTemp ?? '';
    setStarRating(entry.rating ?? 4);
    $('#logMemo').value = entry.memo || '';
    $('#logFormHeading').textContent = 'サ活を編集する';
    $('#saveLogBtn').textContent = '変更を更新する';
    $('#cancelEditBtn').classList.remove('hidden');
    generateInstagramCaption();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function saveLogToGAS(record, action = 'add') {
    const gasUrl = settings.gasUrl?.trim();
    if (!gasUrl || !navigator.onLine) {
      return { ok: false, reason: !gasUrl ? 'NO_GAS_URL' : 'OFFLINE' };
    }
    try {
      // Use text/plain so browsers treat this as a CORS simple request (no preflight OPTIONS)
      const res = await fetch(gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, record }),
      });
      if (!res.ok) throw new Error(`GAS HTTP ${res.status}`);
      const json = await res.json().catch(() => ({ ok: true }));
      return { ok: json.ok !== false, data: json };
    } catch (err) {
      console.warn('GAS POST failed:', err);
      return { ok: false, reason: 'NETWORK_ERROR', error: err };
    }
  }

  async function handleLogSubmit(e) {
    e.preventDefault();
    const saveBtn = $('#saveLogBtn');
    const editId = $('#editRecordId').value;
    const isEdit = Boolean(editId);

    const record = {
      id: isEdit ? editId : makeId(),
      facility: $('#logFacility').value.trim(),
      date: $('#logDate').value || todayISO(),
      saunaTemp: $('#logSaunaTemp').value ? Number($('#logSaunaTemp').value) : null,
      coldTemp: $('#logColdTemp').value ? Number($('#logColdTemp').value) : null,
      sets: Number($('#logSets').value) || 1,
      rating: Number($('#logRating').value) || 4,
      memo: $('#logMemo').value.trim(),
      updatedAt: new Date().toISOString(),
      synced: false,
    };

    if (!record.facility) {
      showToast('施設名を入力してください', 'warning');
      return;
    }

    // Update caption automatically
    generateInstagramCaption(record);

    saveBtn.disabled = true;
    saveBtn.textContent = '保存中...';

    // Save locally immediately for snappy UX
    if (isEdit) {
      logs = logs.map((l) => (l.id === editId ? { ...l, ...record } : l));
    } else {
      logs = [record, ...logs];
    }
    sortLogsDescending();
    saveJSON(STORAGE_KEYS.logs, logs);

    const gasResult = await saveLogToGAS(record, isEdit ? 'update' : 'add');

    if (gasResult.ok) {
      record.synced = true;
      logs = logs.map((l) => (l.id === record.id ? { ...l, synced: true } : l));
      saveJSON(STORAGE_KEYS.logs, logs);
      // Remove from pending queue if present
      pendingQueue = pendingQueue.filter((q) => q.record.id !== record.id);
      saveJSON(STORAGE_KEYS.pending, pendingQueue);
      lastSync = new Date().toLocaleString('ja-JP');
      localStorage.setItem(STORAGE_KEYS.lastSync, lastSync);
      showToast(isEdit ? 'サ活を更新し、スプレッドシートへ保存しました' : '保存完了！スプレッドシートに記録しました', 'success');
    } else if (gasResult.reason === 'NO_GAS_URL') {
      showToast('端末（ローカル）に保存しました。GAS URLを設定するとスプレッドシートにも同期できます。', 'info');
    } else {
      // Queue for retry when back online
      pendingQueue = pendingQueue.filter((q) => q.record.id !== record.id);
      pendingQueue.push({ action: isEdit ? 'update' : 'add', record });
      saveJSON(STORAGE_KEYS.pending, pendingQueue);
      showToast('オフラインまたは通信エラーのためローカルに一時保存しました（あとで再送信できます）', 'warning');
    }

    saveBtn.disabled = false;
    resetLogForm();
    renderRecentLogs();
    renderDashboard();
    updatePendingBanner();
  }

  async function handleDeleteLog(logId) {
    const target = logs.find((l) => l.id === logId);
    if (!target) return;
    if (!window.confirm(`「${target.facility}」（${target.date}）の記録を削除しますか？`)) return;

    logs = logs.filter((l) => l.id !== logId);
    saveJSON(STORAGE_KEYS.logs, logs);
    pendingQueue = pendingQueue.filter((q) => q.record.id !== logId);
    saveJSON(STORAGE_KEYS.pending, pendingQueue);

    if (settings.gasUrl?.trim() && navigator.onLine) {
      await saveLogToGAS({ id: logId }, 'delete');
    }

    showToast('記録を削除しました', 'info');
    renderRecentLogs();
    renderDashboard();
    updatePendingBanner();
  }

  function sortLogsDescending() {
    logs.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }

  function renderRecentLogs() {
    const container = $('#recentLogsList');
    const countBadge = $('#logCountBadge');
    countBadge.textContent = `${logs.length}件`;

    if (!logs.length) {
      container.innerHTML = `
        <div class="card p-5 text-center text-xs text-slate-400">
          まだサ活ログがありません。上のフォームから最初の1件を記録してみましょう！
        </div>
      `;
      return;
    }

    container.innerHTML = logs
      .slice(0, 20)
      .map((l) => {
        const stars = '★'.repeat(l.rating || 0) + '☆'.repeat(Math.max(0, 5 - (l.rating || 0)));
        const tempInfo = [
          l.saunaTemp ? `サ${l.saunaTemp}℃` : '',
          l.coldTemp ? `水${l.coldTemp}℃` : '',
        ]
          .filter(Boolean)
          .join(' / ');

        const syncBadge = l.synced
          ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">同期済</span>`
          : settings.gasUrl?.trim()
          ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">未送信</span>`
          : `<span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-300">ローカル</span>`;

        return `
        <article class="card p-3.5 space-y-2">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-[11px] font-semibold text-slate-400 tabular-nums">${escapeHTML(l.date)}</span>
                ${syncBadge}
              </div>
              <h4 class="text-sm font-bold text-slate-100 mt-0.5 truncate">${escapeHTML(l.facility)}</h4>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" class="edit-log-btn text-[11px] px-2 py-1 rounded-lg bg-forest-800 hover:bg-forest-700 text-slate-200 border border-forest-600/60" data-id="${escapeHTML(l.id)}">編集</button>
              <button type="button" class="delete-log-btn text-[11px] px-2 py-1 rounded-lg bg-forest-800 hover:bg-rose-900/60 text-rose-300 border border-forest-600/60" data-id="${escapeHTML(l.id)}">削除</button>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 text-[11px]">
            <span class="text-amber-400 tracking-tighter font-bold">${stars}</span>
            <span class="px-2 py-0.5 rounded-full bg-forest-800 text-amber-200 font-semibold">${escapeHTML(l.sets)}セット</span>
            ${tempInfo ? `<span class="px-2 py-0.5 rounded-full bg-forest-800 text-slate-300">${escapeHTML(tempInfo)}</span>` : ''}
          </div>

          ${l.memo ? `<p class="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">${escapeHTML(l.memo)}</p>` : ''}
        </article>`;
      })
      .join('');

    $$('.edit-log-btn').forEach((btn) =>
      btn.addEventListener('click', () => startEditLog(btn.dataset.id))
    );
    $$('.delete-log-btn').forEach((btn) =>
      btn.addEventListener('click', () => handleDeleteLog(btn.dataset.id))
    );
  }

  // Instagram Caption Generator
  function getFormDataForCaption() {
    return {
      facility: $('#logFacility').value.trim() || '今日のホームサウナ',
      date: $('#logDate').value || todayISO(),
      saunaTemp: $('#logSaunaTemp').value ? Number($('#logSaunaTemp').value) : null,
      coldTemp: $('#logColdTemp').value ? Number($('#logColdTemp').value) : null,
      sets: Number($('#logSets').value) || 3,
      rating: Number($('#logRating').value) || 4,
      memo: $('#logMemo').value.trim(),
    };
  }

  function generateInstagramCaption(overrideData = null) {
    const d = overrideData || getFormDataForCaption();
    const dateFormatted = (d.date || todayISO()).replace(/-/g, '.');
    const starText = '★'.repeat(d.rating || 4) + '☆'.repeat(Math.max(0, 5 - (d.rating || 4)));
    const specLines = [];
    if (d.saunaTemp) specLines.push(`・サウナ：${d.saunaTemp}℃ 🔥`);
    if (d.coldTemp) specLines.push(`・水風呂：${d.coldTemp}℃ 🧊`);
    specLines.push(`・セット数：${d.sets}セット ♨️`);
    specLines.push(`・満足度：${starText} (${d.rating}/5)`);

    const facilityTag = d.facility.replace(/[\s　・＆&（）()]/g, '');
    const caption = [
      `【サ活記録】${d.facility} (${dateFormatted})`,
      '',
      d.memo || '今日もいい汗かいて、しっかりリセットできました🍃',
      '',
      ...specLines,
      '',
      `#サ活 #サウナ #ととのった #サウナ好きな人と繋がりたい #${facilityTag} #saunaBase`,
    ].join('\n');

    $('#igCaptionOutput').value = caption;
    return caption;
  }

  async function handlePolishCaption() {
    if (!canUseGemini()) {
      showToast('GASプロキシ（GEMINI_API_KEY）または設定のGemini APIキーが必要です', 'warning');
      openSettingsDialog();
      return;
    }

    const baseCaption = $('#igCaptionOutput').value.trim() || generateInstagramCaption();
    const btn = $('#polishCaptionBtn');
    const origHtml = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = 'ブラッシュアップ中...';

    try {
      const prompt = `あなたはInstagramで人気のサウナ系アカウントのライターです。
以下のサ活ログの投稿文案をもとに、より自然で読みやすく、ととのい感が伝わる魅力的な日本語キャプションにブラッシュアップしてください。
条件：
- 程よく絵文字を使う
- 改行を入れてスマホで読みやすくする
- 末尾にサ活に合うハッシュタグを6〜8個付ける（#saunaBase を含める）
- 出力はキャプション本文のみ（説明や前置きは不要）

元の文案:
${baseCaption}`;

      const polished = await callGemini(prompt, { responseMimeType: 'text/plain' });
      $('#igCaptionOutput').value = polished.trim();
      showToast('GeminiでInstagram投稿文をブラッシュアップしました！', 'success');
    } catch (err) {
      console.error('Gemini caption polish error:', err);
      const reason = String(err?.message || err || 'エラー').slice(0, 180);
      showToast(`Geminiエラー: ${reason}`, 'error', 8000);
    } finally {
      btn.disabled = false;
      btn.innerHTML = origHtml;
    }
  }

  // Accessible Copy Button (Modern Web Guidance Invoker Commands pattern + fallback)
  async function performCopy(button, target) {
    const text = target.matches('input, textarea') ? target.value : target.innerText.trim();
    if (!text) {
      showToast('コピーする投稿文がまだありません', 'warning');
      return;
    }
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = legacyCopy(text);
    }
    reportCopyFeedback(button, ok);
  }

  function legacyCopy(text) {
    const prev = document.activeElement;
    const field = Object.assign(document.createElement('textarea'), { value: text });
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
    document.body.append(field);
    field.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      field.remove();
      prev?.focus({ preventScroll: true });
    }
  }

  function reportCopyFeedback(button, ok) {
    const tip = button.nextElementSibling;
    const label = button.querySelector('.copy-label');
    clearTimeout(copyTimers.get(button));
    button.removeAttribute('data-copied');
    button.removeAttribute('data-failed');
    let msg = ok ? 'コピーしました' : 'コピー失敗';
    if (msg === lastCopyMessage) msg += '\u00A0';
    lastCopyMessage = msg;

    if (tip) tip.textContent = '';
    void button.offsetWidth;
    button.setAttribute(ok ? 'data-copied' : 'data-failed', '');
    if (label) label.textContent = ok ? '完了' : '失敗';
    requestAnimationFrame(() => {
      if (tip) tip.textContent = msg;
    });

    copyTimers.set(
      button,
      setTimeout(() => {
        button.removeAttribute('data-copied');
        button.removeAttribute('data-failed');
        if (label) label.textContent = 'コピー';
        if (tip) tip.textContent = '';
      }, 2200)
    );
  }

  // ==========================================================
  // TAB 3: まとめ (Annual Dashboard & GAS Sync)
  // ==========================================================
  function populateYearSelect() {
    const select = $('#summaryYearSelect');
    const currentYear = new Date().getFullYear();
    const years = new Set([currentYear, currentYear - 1]);
    logs.forEach((l) => {
      const y = Number((l.date || '').slice(0, 4));
      if (y >= 2000 && y <= 2100) years.add(y);
    });
    const prevSelected = select.value || String(currentYear);
    select.innerHTML = Array.from(years)
      .sort((a, b) => b - a)
      .map((y) => `<option value="${y}">${y}年</option>`)
      .join('');
    select.value = years.has(Number(prevSelected)) ? prevSelected : String(currentYear);
  }

  function renderDashboard() {
    populateYearSelect();
    const selectedYear = $('#summaryYearSelect').value || String(new Date().getFullYear());
    $('#summaryYearLabel').textContent = selectedYear;
    $('#lastSyncText').textContent = lastSync
      ? `最終同期: ${lastSync}`
      : '最終同期: ローカルキャッシュ表示中';

    const yearLogs = logs.filter((l) => (l.date || '').startsWith(selectedYear));

    // KPIs
    const totalVisits = yearLogs.length;
    const totalSets = yearLogs.reduce((acc, l) => acc + (Number(l.sets) || 0), 0);
    const avgRating = totalVisits
      ? (yearLogs.reduce((acc, l) => acc + (Number(l.rating) || 0), 0) / totalVisits).toFixed(1)
      : '-';

    const sTemps = yearLogs.map((l) => Number(l.saunaTemp)).filter((n) => Number.isFinite(n) && n > 0);
    const cTemps = yearLogs.map((l) => Number(l.coldTemp)).filter((n) => Number.isFinite(n) && n > 0);
    const avgSauna = sTemps.length ? `${Math.round(sTemps.reduce((a, b) => a + b, 0) / sTemps.length)}℃` : '-';
    const avgCold = cTemps.length ? `${(cTemps.reduce((a, b) => a + b, 0) / cTemps.length).toFixed(1)}℃` : '-';

    $('#kpiTotalVisits').textContent = String(totalVisits);
    $('#kpiTotalSets').textContent = String(totalSets);
    $('#kpiAvgRating').textContent = avgRating;
    $('#kpiAvgTemps').textContent = `${avgSauna} / ${avgCold}`;

    // Monthly Bar Chart (1-12)
    const monthlyCounts = Array(12).fill(0);
    yearLogs.forEach((l) => {
      const m = Number((l.date || '').slice(5, 7));
      if (m >= 1 && m <= 12) monthlyCounts[m - 1]++;
    });
    const maxCount = Math.max(...monthlyCounts, 1);

    $('#monthlyChart').innerHTML = monthlyCounts
      .map((count, idx) => {
        const pct = count > 0 ? Math.max(12, Math.round((count / maxCount) * 100)) : 4;
        return `
        <div class="flex flex-col items-center justify-end h-full gap-1">
          <span class="text-[10px] font-bold ${count > 0 ? 'text-amber-300' : 'text-transparent'} tabular-nums leading-none">${count}</span>
          <div class="w-full flex-1 flex items-end">
            <div class="chart-bar-fill ${count === 0 ? 'empty' : ''}" style="height: ${pct}%" title="${idx + 1}月: ${count}回"></div>
          </div>
          <span class="text-[10px] text-slate-400 tabular-nums leading-none">${idx + 1}</span>
        </div>`;
      })
      .join('');

    // Top 3 Facilities Ranking
    const countsByFacility = new Map();
    yearLogs.forEach((l) => {
      const name = (l.facility || '').trim();
      if (!name) return;
      const cur = countsByFacility.get(name) || { name, visits: 0, sets: 0 };
      cur.visits += 1;
      cur.sets += Number(l.sets) || 0;
      countsByFacility.set(name, cur);
    });

    const top3 = Array.from(countsByFacility.values())
      .sort((a, b) => b.visits - a.visits || b.sets - a.sets)
      .slice(0, 3);

    const rankingEl = $('#topFacilitiesList');
    if (!top3.length) {
      rankingEl.innerHTML = `<li class="text-xs text-slate-400 text-center py-3">${selectedYear}年のサ活記録はまだありません</li>`;
      return;
    }

    const medals = [
      'bg-amber-400 text-forest-950',
      'bg-slate-300 text-forest-950',
      'bg-orange-700 text-amber-100',
    ];
    rankingEl.innerHTML = top3
      .map(
        (item, idx) => `
      <li class="flex items-center gap-3 p-2.5 rounded-xl bg-forest-950/65 border border-forest-700/60">
        <span class="w-6 h-6 rounded-lg ${medals[idx]} text-xs font-extrabold flex items-center justify-center shrink-0">${idx + 1}</span>
        <div class="min-w-0 flex-1">
          <p class="text-xs font-bold text-slate-100 truncate">${escapeHTML(item.name)}</p>
          <p class="text-[10px] text-slate-400 mt-0.5 tabular-nums">合計 ${item.sets}セット</p>
        </div>
        <span class="text-sm font-extrabold text-amber-300 tabular-nums shrink-0">${item.visits}<span class="text-[10px] font-medium text-slate-400 ml-0.5">回</span></span>
      </li>`
      )
      .join('');
  }

  function updatePendingBanner() {
    const banner = $('#pendingSyncBanner');
    const count = pendingQueue.length;
    $('#pendingSyncCount').textContent = String(count);
    banner.classList.toggle('hidden', count === 0);
  }

  async function retryPendingSync() {
    if (!settings.gasUrl?.trim()) {
      showToast('設定からGAS WebアプリURLを入力してください', 'warning');
      return;
    }
    if (!navigator.onLine) {
      showToast('現在オフラインです。接続回復後に再送信してください。', 'warning');
      return;
    }
    if (!pendingQueue.length) return;

    const remaining = [];
    let successCount = 0;
    for (const item of pendingQueue) {
      const res = await saveLogToGAS(item.record, item.action);
      if (res.ok) {
        successCount++;
        logs = logs.map((l) => (l.id === item.record.id ? { ...l, synced: true } : l));
      } else {
        remaining.push(item);
      }
    }
    pendingQueue = remaining;
    saveJSON(STORAGE_KEYS.pending, pendingQueue);
    saveJSON(STORAGE_KEYS.logs, logs);
    updatePendingBanner();
    renderRecentLogs();
    renderDashboard();

    if (successCount > 0) {
      lastSync = new Date().toLocaleString('ja-JP');
      localStorage.setItem(STORAGE_KEYS.lastSync, lastSync);
      showToast(`${successCount}件の未送信ログをスプレッドシートに同期しました！`, 'success');
    } else {
      showToast('再送信に失敗しました。GAS URLとデプロイ設定をご確認ください。', 'error');
    }
  }

  async function syncFromGAS() {
    const gasUrl = settings.gasUrl?.trim();
    if (!gasUrl) {
      showToast('設定（歯車アイコン）からGAS WebアプリURLを入力してください', 'warning');
      openSettingsDialog();
      return;
    }
    if (!navigator.onLine) {
      showToast('オフラインのためローカルキャッシュを表示しています', 'warning');
      return;
    }

    const icon = $('#syncIcon');
    const btn = $('#syncGasBtn');
    icon.classList.add('animate-spin-fast');
    btn.disabled = true;

    try {
      // First flush any pending offline changes
      if (pendingQueue.length > 0) {
        await retryPendingSync();
      }

      const sep = gasUrl.includes('?') ? '&' : '?';
      const res = await fetch(`${gasUrl}${sep}action=list&_t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`GAS GET HTTP ${res.status}`);
      const json = await res.json();
      const remoteLogs = Array.isArray(json.data) ? json.data : Array.isArray(json) ? json : [];

      // Keep any still-pending local records so nothing is lost
      const pendingIds = new Set(pendingQueue.map((q) => q.record.id));
      const pendingLocals = logs.filter((l) => pendingIds.has(l.id));

      logs = [
        ...pendingLocals,
        ...remoteLogs.map((r) => ({
          id: String(r.id || makeId()),
          facility: String(r.facility || ''),
          date: String(r.date || todayISO()).slice(0, 10),
          saunaTemp: r.saunaTemp === '' || r.saunaTemp == null ? null : Number(r.saunaTemp),
          coldTemp: r.coldTemp === '' || r.coldTemp == null ? null : Number(r.coldTemp),
          sets: Number(r.sets) || 1,
          rating: Number(r.rating) || 4,
          memo: String(r.memo || ''),
          updatedAt: r.updatedAt || '',
          synced: true,
        })),
      ];
      sortLogsDescending();
      saveJSON(STORAGE_KEYS.logs, logs);

      lastSync = new Date().toLocaleString('ja-JP');
      localStorage.setItem(STORAGE_KEYS.lastSync, lastSync);
      renderRecentLogs();
      renderDashboard();
      showToast(`GASから${remoteLogs.length}件のサ活データを同期しました`, 'success');
    } catch (err) {
      console.error('GAS sync error:', err);
      showToast('GAS同期に失敗しました。URL・アクセス権（全員）をご確認ください。', 'error');
    } finally {
      icon.classList.remove('animate-spin-fast');
      btn.disabled = false;
    }
  }

  // ==========================================================
  // SETTINGS MODAL (<dialog>)
  // ==========================================================
  function openSettingsDialog() {
    $('#settingGasUrl').value = settings.gasUrl || '';
    $('#settingGeminiKey').value = settings.geminiKey || '';
    $('#settingPlacesKey').value = settings.placesKey || '';
    updateConnectionStatusUI();
    $('#settingsDialog').showModal();
  }

  function closeSettingsDialog() {
    $('#settingsDialog').close();
  }

  function setupDialogFallback() {
    const dialog = $('#settingsDialog');
    // Light-dismiss fallback for browsers without <dialog closedby="any">
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e)) dialog.close();
      });
    }
  }

  function exportLogsBackup() {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'sauna Base',
      logs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sauna-base-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('ログをJSONファイルで書き出しました', 'success');
  }

  // ==========================================================
  // INIT & EVENT LISTENERS
  // ==========================================================
  function init() {
    const versionBadge = $('#appVersionBadge');
    if (versionBadge) versionBadge.textContent = APP_VERSION;
    // Set default date in form
    $('#logDate').value = todayISO();
    setStarRating(4);
    updateConnectionStatusUI();
    updatePendingBanner();
    setupDialogFallback();

    // Navigation tabs
    $$('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Explore tab listeners
    $('#getGeoBtn').addEventListener('click', handleGetGeolocation);
    $('#areaSearchForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const q = $('#areaQueryInput').value.trim();
      currentSearchQuery = q;
      currentAreaFilter = 'すべて';
      // Update reference coordinates if query matches a preset station
      for (const [key, coords] of Object.entries(AREA_PRESETS)) {
        if (q.includes(key)) {
          currentCoords = { ...coords, label: `${key}周辺` };
          $('#locationStatus').textContent = `検索エリア: ${key}周辺`;
          break;
        }
      }
      if (q && !Object.keys(AREA_PRESETS).some((k) => q.includes(k))) {
        $('#locationStatus').textContent = `検索キーワード: ${q}`;
      }
      updateAreaChipActive();
      loadFacilities();
    });

    $$('.area-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const area = chip.dataset.area;
        currentAreaFilter = area;
        currentSearchQuery = '';
        $('#areaQueryInput').value = '';
        if (area !== 'すべて' && AREA_PRESETS[area]) {
          currentCoords = { ...AREA_PRESETS[area], label: `${area}周辺` };
          $('#locationStatus').textContent = `エリア表示: ${area}周辺`;
        } else {
          currentCoords = { ...DEFAULT_COORDS };
          $('#locationStatus').textContent = '全エリアを表示中（基準: 松戸駅）';
        }
        updateAreaChipActive();
        loadFacilities();
      });
    });

    $('#summarizeAllBtn').addEventListener('click', handleSummarizeAll);
    const toggleMapBtn = $('#toggleMapBtn');
    if (toggleMapBtn) {
      toggleMapBtn.addEventListener('click', () => {
        mapCollapsed = !mapCollapsed;
        $('#saunaMapWrapper').classList.toggle('hidden', mapCollapsed);
        toggleMapBtn.setAttribute('aria-expanded', String(!mapCollapsed));
        toggleMapBtn.textContent = mapCollapsed ? '表示する' : '折りたたむ';
        if (!mapCollapsed) {
          lastMapKey = '';
          updateExploreMap();
          setTimeout(() => exploreMap?.invalidateSize(), 150);
        }
      });
    }

    // Log tab listeners
    $$('#starRatingGroup .star-btn').forEach((btn) => {
      btn.addEventListener('click', () => setStarRating(btn.dataset.value));
    });
    $('#saunaLogForm').addEventListener('submit', handleLogSubmit);
    $('#resetLogFormBtn').addEventListener('click', resetLogForm);
    $('#cancelEditBtn').addEventListener('click', resetLogForm);
    $('#generateCaptionBtn').addEventListener('click', () => {
      generateInstagramCaption();
      showToast('Instagram投稿文を生成しました', 'info', 2200);
    });
    $('#polishCaptionBtn').addEventListener('click', handlePolishCaption);

    // Copy button via Invoker Commands API (with fallback)
    if ('CommandEvent' in window) {
      document.addEventListener(
        'command',
        (event) => {
          if (event.command === '--copy') {
            performCopy(event.source, event.target);
          }
        },
        true
      );
    } else {
      document.addEventListener('click', (event) => {
        if (event.defaultPrevented) return;
        const button = event.target.closest('button[command="--copy"]');
        if (!button) return;
        const target = document.getElementById(button.getAttribute('commandfor'));
        if (target) performCopy(button, target);
      });
    }

    // Dashboard tab listeners
    $('#summaryYearSelect').addEventListener('change', renderDashboard);
    $('#syncGasBtn').addEventListener('click', syncFromGAS);
    $('#retryPendingSyncBtn').addEventListener('click', retryPendingSync);

    // Settings dialog listeners
    $('#openSettingsBtn').addEventListener('click', openSettingsDialog);
    $('#closeSettingsIconBtn').addEventListener('click', closeSettingsDialog);
    $('#cancelSettingsBtn').addEventListener('click', closeSettingsDialog);
    const checkProxyBtn = $('#checkProxyStatusBtn');
    if (checkProxyBtn) {
      checkProxyBtn.addEventListener('click', async () => {
        const draftUrl = $('#settingGasUrl').value.trim();
        if (!draftUrl) {
          showToast('先にGAS WebアプリURLを入力してください', 'warning');
          return;
        }
        const prevUrl = settings.gasUrl;
        settings.gasUrl = draftUrl;
        checkProxyBtn.disabled = true;
        checkProxyBtn.textContent = '確認中...';
        try {
          await checkGasProxyStatus({ showToastOnResult: true });
        } finally {
          settings.gasUrl = prevUrl;
          checkProxyBtn.disabled = false;
          checkProxyBtn.textContent = '接続確認';
        }
      });
    }
    $('#settingsForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      settings = {
        gasUrl: $('#settingGasUrl').value.trim(),
        geminiKey: $('#settingGeminiKey').value.trim(),
        placesKey: $('#settingPlacesKey').value.trim(),
      };
      saveJSON(STORAGE_KEYS.settings, settings);
      if (!settings.gasUrl) {
        gasCapabilities = { checked: false, proxy: false, hasGemini: false, hasPlaces: false };
        saveJSON(STORAGE_KEYS.gasCaps, gasCapabilities);
      } else {
        await checkGasProxyStatus({ showToastOnResult: false });
      }
      updateConnectionStatusUI();
      closeSettingsDialog();
      showToast('連携設定を保存しました', 'success');
      loadFacilities();
      renderRecentLogs();
    });
    $('#clearSettingsBtn').addEventListener('click', () => {
      if (!window.confirm('保存されたAPIキーとGAS URLをすべてクリアしますか？')) return;
      settings = { gasUrl: '', geminiKey: '', placesKey: '' };
      gasCapabilities = { checked: false, proxy: false, hasGemini: false, hasPlaces: false };
      saveJSON(STORAGE_KEYS.settings, settings);
      saveJSON(STORAGE_KEYS.gasCaps, gasCapabilities);
      $('#settingGasUrl').value = '';
      $('#settingGeminiKey').value = '';
      $('#settingPlacesKey').value = '';
      updateConnectionStatusUI();
      showToast('API設定をクリアしました（モック動作モード）', 'info');
      loadFacilities();
    });
    $('#exportBackupBtn').addEventListener('click', exportLogsBackup);

    // Online / Offline listeners
    window.addEventListener('online', () => {
      updateConnectionStatusUI();
      showToast('オンラインに復帰しました', 'success');
      if (settings.gasUrl?.trim()) {
        checkGasProxyStatus({ showToastOnResult: false });
      }
      if (pendingQueue.length > 0 && settings.gasUrl?.trim()) {
        retryPendingSync();
      }
    });
    window.addEventListener('offline', () => {
      updateConnectionStatusUI();
      showToast('オフラインになりました（ローカルキャッシュで動作中）', 'warning');
    });

    // Initial render
    updateAreaChipActive();
    loadFacilities({ usePlacesApi: false });
    renderRecentLogs();
    renderDashboard();

    // Auto-detect GAS proxy capabilities on launch
    if (settings.gasUrl?.trim() && navigator.onLine) {
      checkGasProxyStatus({ showToastOnResult: false }).then(() => {
        if (gasCapabilities.hasPlaces) {
          loadFacilities({ usePlacesApi: true });
        }
      });
    }

    // Register Service Worker
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch((err) => {
          console.warn('Service Worker registration failed:', err);
        });
      });
    }

    // PWA Install Prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      $('#installAppBtn').classList.remove('hidden');
    });
    $('#installAppBtn').addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      $('#installAppBtn').classList.add('hidden');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
