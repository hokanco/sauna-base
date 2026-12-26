/**
 * sauna Base — Google Apps Script (GAS) Web App Backend
 *
 * 【デプロイ手順】
 * 1. Googleスプレッドシートを新規作成し、「拡張機能 > Apps Script」を開く
 * 2. この Code.gs の内容を貼り付けて保存
 * 3. 右上「デプロイ > 新しいデプロイ」をクリック
 * 4. 種類の選択で「ウェブアプリ」を選択
 * 5. 以下のように設定してデプロイ：
 *    - 説明: sauna Base API v1
 *    - 次のユーザーとして実行: 自分
 *    - アクセスできるユーザー: 全員
 * 6. 発行された「ウェブアプリURL（.../exec）」を、sauna Baseアプリの
 *    右上歯車アイコン（設定）＞「GAS WebアプリURL」に貼り付けて保存！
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
 * GET: サ活ログ一覧取得 (?action=list)
 */
function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'list';
    if (action === 'ping') {
      return jsonResponse_({ ok: true, message: 'sauna Base GAS API is running' });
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
 * POST: サ活ログの新規追加・更新・削除
 * body JSON: { action: 'add' | 'update' | 'delete', record: { ... } }
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ ok: false, error: 'Empty request body' });
    }

    const payload = JSON.parse(e.postData.contents);
    const action = payload.action || 'add';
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
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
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
