/**
 * Google Apps Script - Muat Naik Terus Bahan e-MMI EduShare ke Folder Google Drive "BAHAN MMI"
 *
 * Cara Pasang (Sekali Sahaja):
 * 1. Buka https://script.google.com dan cipta projek baharu (guna akaun pemilik folder BAHAN MMI).
 * 2. Padam semua kod sedia ada dan tampal keseluruhan kod ini.
 * 3. (Pilihan) Jika mahu log rekod ke Google Sheets, buka Project Settings > Script Properties
 *    dan tambah: SHEET_ID = <ID Google Sheet anda>.
 * 4. Klik Deploy > New deployment > Pilih jenis "Web app":
 *    - Description   : e-MMI EduShare Drive Uploader
 *    - Execute as    : Me (sekolah-5098-pgb@moe-dl.edu.my)
 *    - Who has access: Anyone
 * 5. Klik Deploy, berikan kebenaran (Authorize access), dan salin Web app URL (/exec).
 * 6. Masukkan URL tersebut sebagai VITE_GAS_WEBHOOK_URL dalam .env / Secrets aplikasi.
 */

var DEFAULT_FOLDER_ID = '1P81qnDoVko7Q4DKTBOdvBmd5JHLgUKzx'; // Folder: BAHAN MMI
var MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

var ALLOWED_EXTENSIONS = [
  '.pdf',
  '.docx',
  '.doc',
  '.pptx',
  '.ppt',
  '.xlsx',
  '.xls',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.mp4',
  '.webm',
];

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function isAllowedFileName(fileName) {
  var lower = String(fileName || '').toLowerCase();
  for (var i = 0; i < ALLOWED_EXTENSIONS.length; i++) {
    if (lower.slice(-ALLOWED_EXTENSIONS[i].length) === ALLOWED_EXTENSIONS[i]) {
      return true;
    }
  }
  return false;
}

function setShareablePermission(file) {
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return;
  } catch (err1) {
    try {
      file.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (err2) {
      // Abaikan jika dasar organisasi tidak membenarkan perkongsian automatik
    }
  }
}

function doGet() {
  var props = PropertiesService.getScriptProperties();
  var folderId = props.getProperty('BACKUP_FOLDER_ID') || DEFAULT_FOLDER_ID;
  return jsonResponse({
    ok: true,
    service: 'e-MMI EduShare Drive Uploader',
    folderId: folderId,
  });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Tiada data dihantar.' });
    }

    var props = PropertiesService.getScriptProperties();
    var folderId = props.getProperty('BACKUP_FOLDER_ID') || DEFAULT_FOLDER_ID;
    var sheetId = props.getProperty('SHEET_ID');

    var payload = JSON.parse(e.postData.contents);
    var folder = DriveApp.getFolderById(folderId);
    var createdFile = null;

    if (payload.base64Data && payload.fileName) {
      var fileName = String(payload.fileName).trim();
      if (!isAllowedFileName(fileName)) {
        return jsonResponse({
          ok: false,
          error: 'Jenis fail tidak disokong untuk muat naik ke Drive.',
        });
      }

      var bytes = Utilities.base64Decode(payload.base64Data);
      if (bytes.length > MAX_FILE_BYTES) {
        return jsonResponse({
          ok: false,
          error: 'Saiz fail melebihi had maksimum 25 MB.',
        });
      }

      var mimeType = payload.mimeType || 'application/octet-stream';
      var blob = Utilities.newBlob(bytes, mimeType, fileName);
      createdFile = folder.createFile(blob);
      setShareablePermission(createdFile);
    } else if (payload.fileUrl && payload.fileName) {
      var response = UrlFetchApp.fetch(payload.fileUrl);
      var fetchedBlob = response
        .getBlob()
        .setName((payload.id ? payload.id + '_' : '') + payload.fileName);
      createdFile = folder.createFile(fetchedBlob);
      setShareablePermission(createdFile);
    } else {
      return jsonResponse({
        ok: false,
        error: 'Sila sertakan fail (base64Data & fileName) untuk dimuat naik.',
      });
    }

    var fileId = createdFile.getId();
    var fileUrl = 'https://drive.google.com/uc?export=download&id=' + fileId;
    var viewUrl = 'https://drive.google.com/file/d/' + fileId + '/view';

    if (sheetId) {
      try {
        var ss = SpreadsheetApp.openById(sheetId);
        var sheet = ss.getSheets()[0];
        if (sheet.getLastRow() === 0) {
          sheet.appendRow([
            'Tarikh Rekod',
            'Nama Fail',
            'Tajuk Bahan',
            'Mata Pelajaran',
            'Tingkatan',
            'Penyumbang',
            'Pautan Google Drive',
          ]);
        }
        sheet.appendRow([
          new Date(),
          createdFile.getName(),
          payload.title || '',
          payload.subjectName || payload.subjectId || '',
          payload.form ? 'Tingkatan ' + payload.form : '',
          payload.ownerName || '',
          viewUrl,
        ]);
      } catch (sheetErr) {
        // Jangan gagalkan muat naik Drive jika log Sheet gagal
      }
    }

    return jsonResponse({
      ok: true,
      fileId: fileId,
      fileName: createdFile.getName(),
      fileUrl: fileUrl,
      viewUrl: viewUrl,
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}
