var OFFICE_START_TIME = "09:00:00"; // Format HH:mm:ss
var ADMIN_EMAIL = "abayomiabdulafeez533@gmail.com";

function doGet() {
  return HtmlService.createTemplateFromFile('Index')
      .evaluate()
      .setTitle('Attendance Dashboard')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function getLiveLogs() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Attendance");
  var data = sheet.getRange(sheet.getLastRow() - 9, 1, 10, 5).getValues(); 
  return data.reverse(); // Show newest first
}

function getAllLogs() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Attendance");
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return []; // Return empty if only header exists
  
  // Gets all data from row 2 to the end
  var data = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
  return data.reverse(); 
}

function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Attendance");
  var param = JSON.parse(e.postData.contents);
  var fingerID = param.id;
  var name = getNameById(fingerID);
  
  var now = new Date();
  var dateStr = Utilities.formatDate(now, Session.getScriptTimeZone(), "yyyy-MM-dd");
  var timeStr = Utilities.formatDate(now, Session.getScriptTimeZone(), "HH:mm:ss");

  var lastStatus = getLastStatus(sheet, fingerID, dateStr);
  var newStatus = (lastStatus === "Check-In") ? "Check-Out" : "Check-In";

  // LOG TO SHEET
  sheet.appendRow([dateStr, timeStr, fingerID, name, newStatus]);

  // LATE ARRIVAL LOGIC
  if (newStatus === "Check-In") {
    checkLateArrival(name, timeStr);
  }
  
  return ContentService.createTextOutput("Success");
}

function checkLateArrival(name, checkInTime) {
  // Compare times by converting them to comparable numbers
  var checkIn = parseInt(checkInTime.replace(/:/g, ''));
  var deadline = parseInt(OFFICE_START_TIME.replace(/:/g, ''));

  if (checkIn > deadline) {
    MailApp.sendEmail({
      to: ADMIN_EMAIL,
      subject: "⚠️ Late Arrival Alert: " + name,
      body: name + " checked in late today at " + checkInTime + ".\nScheduled start was " + OFFICE_START_TIME + "."
    });
  }
}


// --- Helper: Find the last thing this person did TODAY ---
function getLastStatus(sheet, id, todayDate) {
  var data = sheet.getDataRange().getValues();
  // Loop backwards from the bottom to find the most recent entry
  for (var i = data.length - 1; i >= 0; i--) {
    var rowDate = Utilities.formatDate(new Date(data[i][0]), Session.getScriptTimeZone(), "yyyy-MM-dd");
    var rowId = data[i][2]; // Column C contains ID
    
    // If we find a row for this person on this date
    if (rowId == id && rowDate == todayDate) {
      return data[i][4]; // Return the status (Column E)
    }
  }
  return "Empty"; // No record found today
}
 


function getNameById(id) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var userSheet = ss.getSheetByName("Users");
  var data = userSheet.getDataRange().getValues();
  
  // Start at index 1 to skip the header row
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] == id) {
      return data[i][1]; // Return the Name from the second column
    }
  }
  return "Unknown User (" + id + ")";
}
