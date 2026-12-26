/**
 * sauna Base — Google Apps Script (GAS) Web App Backend + API Proxy
 *
 * 【デプロイ手順（初回）】
 * 1. Googleスプレッドシートを新規作成し、「拡張機能 > Apps Script」を開く
 * 2. この Code.gs の内容を貼り付けて保存
 * 3. （推奨・APIキー隠蔽）左メニュー「プロジェクトの設定（歯車）」＞
 *    「スクリプト プロパティ」に以下を追加：
 *      - GEMINI_API_KEY : Google AI Studioで発行したGemini APIキー
 *      - PLACES_API_KEY : Google Cloud Consoleで発行したPlaces APIキー（任意）
 *      - GEMINI_MODEL   : 任意（未設定時は gemini-2.5-flash）
 * 4. 右上「デプロイ > 新しいデプロイ」をクリック
 * 5. 種類の選択で「ウェブアプリ」を選択
 * 6. 以下のように設定してデプロイ：
 *    - 説明: sauna Base API v2 (Proxy)
 *    - 次のユーザーとして実行: 自分
 *    - アクセスできるユーザー: 全員
 * 7. 発行された「ウェブアプリURL（.../exec）」を、sauna Baseアプリの
 *    右上歯車アイコン（設定）＞「GAS WebアプリURL」に貼り付けて保存！
 *
 * 【既存デプロイを更新する場合（URLを変えたくない場合）】
 * 1. Code.gs を上書き保存
 * 2. 右上「デプロイ > デプロイを管理」を開く
 * 3. 右上の鉛筆アイコン（編集）＞ バージョンで「新バージョン」を選択して「デプロイ」
 *
 * ※CORS対策について:
 *   GASのContentServiceはプリフライト(OPTIONS)に応答しないため、
 *   フロントエンド側(app.js)は Content-Type: text/plain;charset=utf-8 で
 *   POST送信する設計になっています。
 */

const SHEET_NAME = 'logs';
const HEADERS = [
  'id',
  'date',
  'facility',
  'saunaTemp',
  'coldTemp',
  'sets',
  'rating',
  'memo',
  'updatedAt',
];

/**
 * スクリプトプロパティから設定を取得（未設定なら空文字）
 */
function getProp_(key) {
  return String(PropertiesService.getScriptProperties().getProperty(key) || '').trim();
}

/**
 * シートを取得（存在しなければ作成しヘッダー行を自動追加）
 */
function getOrCreateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length)
      .setBackground('#0f221e')
      .setFontColor('#fbbf24')
      .setFontWeight('bold');
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/**
 * JSONレスポンス生成ヘルパー
 */
function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * 日付セル値を YYYY-MM-DD 文字列に正規化
 */
function formatDateCell_(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone() || 'Asia/Tokyo', 'yyyy-MM-dd');
  }
  return String(val).slice(0, 10);
}

/**
 * GET: サ活ログ一覧取得 (?action=list) / プロキシ状態確認 (?action=status)
 */
function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'list';

    if (action === 'ping') {
      return jsonResponse_({ ok: true, message: 'sauna Base GAS API is running' });
    }

    if (action === 'status') {
      // キー本体は絶対に返さず、設定有無（boolean）のみ返す
      return jsonResponse_({
        ok: true,
        proxy: true,
        hasGemini: Boolean(getProp_('GEMINI_API_KEY')),
        hasPlaces: Boolean(getProp_('PLACES_API_KEY')),
        geminiModel: getProp_('GEMINI_MODEL') || 'gemini-2.5-flash',
      });
    }

    const sheet = getOrCreateSheet_();
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return jsonResponse_({ ok: true, data: [] });
    }

    const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
    const records = values
      .filter((row) => row[0] !== '' || row[2] !== '')
      .map((row) => ({
        id: String(row[0]),
        date: formatDateCell_(row[1]),
        facility: String(row[2]),
        saunaTemp: row[3] === '' ? null : Number(row[3]),
        coldTemp: row[4] === '' ? null : Number(row[4]),
        sets: row[5] === '' ? 1 : Number(row[5]),
        rating: row[6] === '' ? 4 : Number(row[6]),
        memo: String(row[7] || ''),
        updatedAt: row[8] ? String(row[8]) : '',
      }));

    // 日付降順
    records.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    return jsonResponse_({ ok: true, data: records });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

/**
 * POST: サ活ログCRUD + Gemini / Google Places API プロキシ
 * body JSON:
 *   - { action: 'add' | 'update' | 'delete', record: { ... } }
 *   - { action: 'geminiGenerate', prompt: string, responseMimeType?: string }
 *   - { action: 'placesSearch', textQuery: string, lat: number, lng: number, radius?: number }
 */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ ok: false, error: 'Empty request body' });
    }

    const payload = JSON.parse(e.postData.contents);
    const action = payload.action || 'add';

    // APIプロキシ処理はシートロック不要なので先に実行
    if (action === 'geminiGenerate') {
      return handleGeminiProxy_(payload);
    }
    if (action === 'placesSearch') {
      return handlePlacesProxy_(payload);
    }

    // 以下、スプレッドシート更新は排他ロックで保護
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const record = payload.record || {};
      const sheet = getOrCreateSheet_();

      if (action === 'add' || action === 'update') {
        const id = String(record.id || Utilities.getUuid());
        const rowValues = [
          id,
          record.date ? String(record.date).slice(0, 10) : '',
          String(record.facility || ''),
          record.saunaTemp == null || record.saunaTemp === '' ? '' : Number(record.saunaTemp),
          record.coldTemp == null || record.coldTemp === '' ? '' : Number(record.coldTemp),
          record.sets == null || record.sets === '' ? 1 : Number(record.sets),
          record.rating == null || record.rating === '' ? 4 : Number(record.rating),
          String(record.memo || ''),
          new Date().toISOString(),
        ];

        // 既存IDがある場合は上書き更新（二重登録防止）
        const targetRowIndex = findRowIndexById_(sheet, id);
        if (targetRowIndex > 1) {
          sheet.getRange(targetRowIndex, 1, 1, HEADERS.length).setValues([rowValues]);
          return jsonResponse_({ ok: true, action: 'update', id: id });
        } else {
          sheet.appendRow(rowValues);
          return jsonResponse_({ ok: true, action: 'add', id: id });
        }
      }

      if (action === 'delete') {
        const id = String(record.id || '');
        if (!id) {
          return jsonResponse_({ ok: false, error: 'Missing record.id' });
        }
        const targetRowIndex = findRowIndexById_(sheet, id);
        if (targetRowIndex > 1) {
          sheet.deleteRow(targetRowIndex);
        }
        return jsonResponse_({ ok: true, action: 'delete', id: id });
      }

      return jsonResponse_({ ok: false, error: 'Unknown action: ' + action });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

/**
 * Gemini API プロキシ (スクリプトプロパティ GEMINI_API_KEY を使用)
 */
function handleGeminiProxy_(payload) {
  const apiKey = getProp_('GEMINI_API_KEY');
  if (!apiKey) {
    return jsonResponse_({
      ok: false,
      code: 'NO_GEMINI_KEY',
      error: 'GASのスクリプトプロパティに GEMINI_API_KEY が設定されていません。',
    });
  }

  const prompt = String(payload.prompt || '').trim();
  if (!prompt) {
    return jsonResponse_({ ok: false, error: 'prompt is required' });
  }

  const model = getProp_('GEMINI_MODEL') || 'gemini-2.5-flash';
  const responseMimeType = payload.responseMimeType || 'text/plain';
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(apiKey);

  const res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true,
    payload: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.5,
        responseMimeType: responseMimeType,
      },
    }),
  });

  const code = res.getResponseCode();
  const bodyText = res.getContentText();
  if (code < 200 || code >= 300) {
    return jsonResponse_({
      ok: false,
      code: 'GEMINI_HTTP_' + code,
      error: bodyText.slice(0, 300),
    });
  }

  const data = JSON.parse(bodyText);
  const text = data &&
    data.candidates &&
    data.candidates[0] &&
    data.candidates[0].content &&
    data.candidates[0].content.parts &&
    data.candidates[0].content.parts[0] &&
    data.candidates[0].content.parts[0].text;

  if (!text) {
    return jsonResponse_({ ok: false, error: 'Empty response from Gemini API' });
  }

  return jsonResponse_({ ok: true, text: text, model: model });
}

/**
 * Google Places API (New) プロキシ (スクリプトプロパティ PLACES_API_KEY を使用)
 */
function handlePlacesProxy_(payload) {
  const apiKey = getProp_('PLACES_API_KEY');
  if (!apiKey) {
    return jsonResponse_({
      ok: false,
      code: 'NO_PLACES_KEY',
      error: 'GASのスクリプトプロパティに PLACES_API_KEY が設定されていません。',
    });
  }

  const textQuery = String(payload.textQuery || 'サウナ 銭湯 スパ').trim();
  const lat = Number(payload.lat);
  const lng = Number(payload.lng);
  const radius = Math.min(Math.max(Number(payload.radius) || 8000, 500), 50000);

  const reqBody = {
    textQuery: textQuery,
    languageCode: 'ja',
    maxResultCount: 8,
  };
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    reqBody.locationBias = {
      circle: {
        center: { latitude: lat, longitude: lng },
        radius: radius,
      },
    };
  }

  const res = UrlFetchApp.fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true,
    headers: {
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask':
        'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.reviews',
    },
    payload: JSON.stringify(reqBody),
  });

  const code = res.getResponseCode();
  const bodyText = res.getContentText();
  if (code < 200 || code >= 300) {
    return jsonResponse_({
      ok: false,
      code: 'PLACES_HTTP_' + code,
      error: bodyText.slice(0, 300),
    });
  }

  const data = JSON.parse(bodyText);
  return jsonResponse_({ ok: true, places: data.places || [] });
}

/**
 * id列(A列)から該当行番号(1始まり)を検索。見つからなければ -1
 */
function findRowIndexById_(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return -1;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) {
      return i + 2;
    }
  }
  return -1;
}
