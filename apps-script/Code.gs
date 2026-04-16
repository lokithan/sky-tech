/**
 * Sky Tech Offers API (Google Apps Script)
 * Columns (Row 1): id | title | description | price | validTill | active
 */
const SHEET_NAME = "Sheet1"; // change if needed
// Store your secret via: Apps Script > Project Settings > Script Properties > Add "OFFERS_API_SECRET"
const SECRET = PropertiesService.getScriptProperties().getProperty("OFFERS_API_SECRET") || "";

function doGet(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET_NAME);

  const values = sh.getDataRange().getValues();
  const headers = values[0];

  const rows = values.slice(1).map(r => {
    const obj = {};
    headers.forEach((h, i) => obj[h] = r[i]);
    return obj;
  });

  const activeOffers = rows.filter(o => String(o.active).toUpperCase() === "TRUE");
  return json({ ok: true, offers: activeOffers });
}

function doPost(e) {
  const body = JSON.parse(e.postData.contents || "{}");
  if (body.secret !== SECRET) return json({ ok: false, message: "Unauthorized" });

  const action = body.action; // add | update | delete
  const payload = body.payload || {};

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(SHEET_NAME);
  const values = sh.getDataRange().getValues();
  const headers = values[0];

  const idCol = headers.indexOf("id") + 1;
  if (idCol <= 0) return json({ ok: false, message: "No 'id' column" });

  if (action === "add") {
    const newRow = headers.map(h => payload[h] ?? "");
    sh.appendRow(newRow);
    return json({ ok: true });
  }

  const id = String(payload.id ?? "");
  let rowIndex = -1;
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][idCol - 1]) === id) { rowIndex = i + 1; break; }
  }
  if (rowIndex === -1) return json({ ok: false, message: "ID not found" });

  if (action === "update") {
    headers.forEach((h, idx) => {
      if (payload[h] !== undefined) sh.getRange(rowIndex, idx + 1).setValue(payload[h]);
    });
    return json({ ok: true });
  }

  if (action === "delete") {
    sh.deleteRow(rowIndex);
    return json({ ok: true });
  }

  return json({ ok: false, message: "Invalid action" });
}

function json(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
