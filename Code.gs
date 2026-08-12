/**
 * R.P.S.K PUBLIC SCHOOL — Google Apps Script Backend
 * -----------------------------------------------------
 * Ye script Google Sheet ke andar chalta hai aur ek "Web App" ke roop mein
 * deploy hota hai. Website (HTML/CSS/JS) isi Web App URL par requests
 * bhejti hai, aur ye script Google Sheet mein data padhta/likhta hai.
 *
 * SETUP (README.md mein bhi hai):
 *   1. Google Sheets mein nayi Sheet banayein.
 *   2. Extensions -> Apps Script kholein, is poori file ka code paste karein
 *      (jo bhi default code hai use hata kar).
 *   3. Upar "Run" dropdown se "setup" function select karke Run karein
 *      (pehli baar permission maangega, Allow kar dein).
 *   4. Deploy -> New deployment -> gear icon -> Web app.
 *        Execute as: Me
 *        Who has access: Anyone
 *      Deploy dabayein, jo URL mile use copy karein.
 *   5. Us URL ko api.js file ke andar APPS_SCRIPT_URL variable mein paste karein.
 */

// ---------- entry points ----------

function doGet(e) {
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e);
}

function handleRequest(e) {
  let data = {};
  try {
    if (e.postData && e.postData.contents) {
      data = JSON.parse(e.postData.contents);
    } else if (e.parameter) {
      data = e.parameter;
    }
  } catch (err) {
    return jsonResponse({ error: "Invalid request" });
  }

  const action = data.action;

  try {
    switch (action) {
      case "login": return login(data);
      case "logout": return logout(data);
      case "me": return me(data);
      case "changePassword": return changePassword(data);
      case "addUser": return addUser(data);
      case "listUsers": return listUsers(data);
      case "deleteUser": return deleteUser(data);
      case "listStudents": return listStudents(data);
      case "addMarks": return addMarks(data);
      case "getMarks": return getMarks(data);
      case "listNotices": return listNotices(data);
      case "addNotice": return addNotice(data);
      case "deleteNotice": return deleteNotice(data);
      case "submitAdmission": return submitAdmission(data);
      case "listAdmissions": return listAdmissions(data);
      case "approveAdmission": return approveAdmission(data);
      case "rejectAdmission": return rejectAdmission(data);
      default: return jsonResponse({ error: "Unknown action: " + action });
    }
  } catch (err) {
    return jsonResponse({ error: "Server error: " + err.message });
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- sheet helpers ----------

function getSheet(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  return sheet;
}

function todayStr() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
}

function newId(prefix) {
  return prefix + "_" + new Date().getTime() + "_" + Math.floor(Math.random() * 1000);
}

function deleteRowsWhere(sheetName, colIndex, value) {
  const sheet = getSheet(sheetName);
  const rows = sheet.getDataRange().getValues();
  for (let i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][colIndex]) === String(value)) sheet.deleteRow(i + 1);
  }
}

// ---------- one-time setup ----------

function setup() {
  const users = getSheet("Users");
  if (users.getLastRow() === 0) users.appendRow(["ID", "Username", "Role", "Name", "Password"]);

  const students = getSheet("Students");
  if (students.getLastRow() === 0) students.appendRow(["UserID", "Class", "RollNo"]);

  const marks = getSheet("Marks");
  if (marks.getLastRow() === 0) marks.appendRow(["ID", "StudentID", "Subject", "ExamName", "Marks", "MaxMarks", "AddedBy", "Date"]);

  const notices = getSheet("Notices");
  if (notices.getLastRow() === 0) notices.appendRow(["ID", "Title", "Message", "PostedBy", "Date"]);

  const admissions = getSheet("Admissions");
  if (admissions.getLastRow() === 0) {
    admissions.appendRow([
      "ID", "StudentName", "ParentName", "Class", "Phone", "Email", "Message",
      "Status", "Date", "ReviewedBy", "PaymentStatus", "UTR", "Photo",
    ]);
  }

  const sessions = getSheet("Sessions");
  if (sessions.getLastRow() === 0) sessions.appendRow(["Token", "UserID", "Name", "Role", "Username", "CreatedAt"]);

  const rows = users.getDataRange().getValues();
  let adminExists = false;
  for (let i = 1; i < rows.length; i++) if (rows[i][1] === "admin") adminExists = true;

  if (!adminExists) {
    users.appendRow(["u_admin", "admin", "admin", "School Admin", "admin123"]);
  }

  Logger.log("Setup complete! Default admin login -> username: admin, password: admin123");
}

// ---------- auth ----------

function getSessionUser(token) {
  if (!token) return null;
  const rows = getSheet("Sessions").getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === token) {
      return { id: rows[i][1], name: rows[i][2], role: rows[i][3], username: rows[i][4] };
    }
  }
  return null;
}

function requireAuth(data, allowedRoles) {
  const user = getSessionUser(data.token);
  if (!user) return { error: { error: "Login required" } };
  if (allowedRoles && allowedRoles.indexOf(user.role) === -1) return { error: { error: "Access denied" } };
  return { user };
}

function login(data) {
  const username = (data.username || "").trim();
  const password = data.password || "";
  const role = data.role || "";

  const rows = getSheet("Users").getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][1] === username && rows[i][2] === role) {
      if (rows[i][4] !== password) break;
      const user = { id: rows[i][0], name: rows[i][3], role: rows[i][2], username: rows[i][1] };
      const token = Utilities.getUuid();
      getSheet("Sessions").appendRow([token, user.id, user.name, user.role, user.username, new Date()]);
      return jsonResponse({ user, token });
    }
  }
  return jsonResponse({ error: "Galat username ya password" });
}

function logout(data) {
  deleteRowsWhere("Sessions", 0, data.token);
  return jsonResponse({ ok: true });
}

function me(data) {
  const auth = requireAuth(data);
  if (auth.error) return jsonResponse(auth.error);
  return jsonResponse({ user: auth.user });
}

function changePassword(data) {
  const auth = requireAuth(data);
  if (auth.error) return jsonResponse(auth.error);

  const sheet = getSheet("Users");
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(auth.user.id)) {
      if (rows[i][4] !== (data.oldPassword || "")) {
        return jsonResponse({ error: "Purana password galat hai" });
      }
      sheet.getRange(i + 1, 5).setValue(data.newPassword || "");
      return jsonResponse({ ok: true });
    }
  }
  return jsonResponse({ error: "User nahi mila" });
}

// ---------- admin: accounts ----------

function addUser(data) {
  const auth = requireAuth(data, ["admin"]);
  if (auth.error) return jsonResponse(auth.error);

  const username = (data.username || "").trim();
  const password = data.password || "";
  const name = (data.name || "").trim();
  const role = data.role || "";
  const studentClass = data.studentClass || "";
  const rollNo = data.rollNo || "";

  if (!username || !password || !name || (role !== "teacher" && role !== "student")) {
    return jsonResponse({ error: "Sab fields sahi se bharein" });
  }

  const sheet = getSheet("Users");
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][1] === username) return jsonResponse({ error: "Ye username pehle se hai" });
  }

  const id = newId("u");
  sheet.appendRow([id, username, role, name, password]);

  if (role === "student") {
    getSheet("Students").appendRow([id, studentClass, rollNo]);
  }

  return jsonResponse({ ok: true, user: { id, username, name, role } });
}

function listUsers(data) {
  const auth = requireAuth(data, ["admin", "teacher"]);
  if (auth.error) return jsonResponse(auth.error);

  const rows = getSheet("Users").getDataRange().getValues();
  const users = [];
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][2] !== "admin") {
      users.push({ id: rows[i][0], username: rows[i][1], role: rows[i][2], name: rows[i][3] });
    }
  }
  return jsonResponse({ users });
}

function deleteUser(data) {
  const auth = requireAuth(data, ["admin"]);
  if (auth.error) return jsonResponse(auth.error);

  deleteRowsWhere("Users", 0, data.id);
  deleteRowsWhere("Students", 0, data.id);
  deleteRowsWhere("Marks", 1, data.id);
  return jsonResponse({ ok: true });
}

// ---------- students / marks ----------

function listStudents(data) {
  const auth = requireAuth(data, ["admin", "teacher"]);
  if (auth.error) return jsonResponse(auth.error);

  const usersRows = getSheet("Users").getDataRange().getValues();
  const nameMap = {};
  for (let i = 1; i < usersRows.length; i++) nameMap[usersRows[i][0]] = usersRows[i][3];

  const studentsRows = getSheet("Students").getDataRange().getValues();
  const students = [];
  for (let j = 1; j < studentsRows.length; j++) {
    const uid = studentsRows[j][0];
    students.push({ id: uid, name: nameMap[uid] || "", class: studentsRows[j][1], rollNo: studentsRows[j][2] });
  }
  return jsonResponse({ students });
}

function addMarks(data) {
  const auth = requireAuth(data, ["admin", "teacher"]);
  if (auth.error) return jsonResponse(auth.error);

  const studentId = data.studentId;
  const subject = (data.subject || "").trim();
  const examName = (data.examName || "").trim() || "Unit Test";
  const marks = data.marks;
  const maxMarks = data.maxMarks || 100;

  if (!studentId || !subject || marks === undefined || marks === "") {
    return jsonResponse({ error: "Sab fields bharein" });
  }

  getSheet("Marks").appendRow([newId("m"), studentId, subject, examName, marks, maxMarks, auth.user.name, todayStr()]);
  return jsonResponse({ ok: true });
}

function getMarks(data) {
  const auth = requireAuth(data);
  if (auth.error) return jsonResponse(auth.error);

  const studentId = data.studentId;
  if (auth.user.role === "student" && String(auth.user.id) !== String(studentId)) {
    return jsonResponse({ error: "Access denied" });
  }

  const rows = getSheet("Marks").getDataRange().getValues();
  const marks = [];
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][1]) === String(studentId)) {
      marks.push({
        id: rows[i][0], studentId: rows[i][1], subject: rows[i][2], examName: rows[i][3],
        marks: rows[i][4], maxMarks: rows[i][5], addedBy: rows[i][6], date: rows[i][7],
      });
    }
  }
  return jsonResponse({ marks });
}

// ---------- notices ----------

function listNotices(data) {
  const auth = requireAuth(data);
  if (auth.error) return jsonResponse(auth.error);

  const rows = getSheet("Notices").getDataRange().getValues();
  const notices = [];
  for (let i = 1; i < rows.length; i++) {
    notices.push({ id: rows[i][0], title: rows[i][1], message: rows[i][2], postedBy: rows[i][3], date: rows[i][4] });
  }
  notices.reverse();
  return jsonResponse({ notices });
}

function addNotice(data) {
  const auth = requireAuth(data, ["admin", "teacher"]);
  if (auth.error) return jsonResponse(auth.error);

  const title = (data.title || "").trim();
  const message = (data.message || "").trim();
  if (!title || !message) return jsonResponse({ error: "Title aur message dono chahiye" });

  getSheet("Notices").appendRow([newId("n"), title, message, auth.user.name, todayStr()]);
  return jsonResponse({ ok: true });
}

function deleteNotice(data) {
  const auth = requireAuth(data, ["admin", "teacher"]);
  if (auth.error) return jsonResponse(auth.error);

  deleteRowsWhere("Notices", 0, data.id);
  return jsonResponse({ ok: true });
}

// ---------- admissions ----------

// Public endpoint — koi bhi website visitor ye form bhar sakta hai,
// login ki zaroorat nahi. Data seedha "Pending" status ke saath save
// hota hai — jab tak admin Approve/Reject na kare, ye active/official
// nahi mana jaata.
function submitAdmission(data) {
  const studentName = (data.studentName || "").trim();
  const parentName = (data.parentName || "").trim();
  const studentClass = (data.studentClass || "").trim();
  const phone = (data.phone || "").trim();
  const email = (data.email || "").trim();
  const message = (data.message || "").trim();
  const paymentStatus = (data.paymentStatus || "Pending").trim();
  const utr = (data.utr || "").trim();
  let photo = data.photo || ""; // base64 data URL, small resized image
  if (photo.length > 45000) photo = ""; // Google Sheets cell limit safety (~50,000 chars)

  if (!studentName || !parentName || !phone) {
    return jsonResponse({ error: "Student ka naam, parent ka naam aur phone number zaroori hai" });
  }

  getSheet("Admissions").appendRow([
    newId("adm"), studentName, parentName, studentClass, phone, email, message,
    "Pending", todayStr(), "", paymentStatus, utr, photo,
  ]);

  return jsonResponse({ ok: true });
}

function listAdmissions(data) {
  const auth = requireAuth(data, ["admin"]);
  if (auth.error) return jsonResponse(auth.error);

  const rows = getSheet("Admissions").getDataRange().getValues();
  const admissions = [];
  for (let i = 1; i < rows.length; i++) {
    admissions.push({
      id: rows[i][0], studentName: rows[i][1], parentName: rows[i][2], class: rows[i][3],
      phone: rows[i][4], email: rows[i][5], message: rows[i][6], status: rows[i][7],
      date: rows[i][8], reviewedBy: rows[i][9], paymentStatus: rows[i][10], utr: rows[i][11],
      photo: rows[i][12],
    });
  }
  admissions.reverse();
  return jsonResponse({ admissions });
}

function approveAdmission(data) {
  const auth = requireAuth(data, ["admin"]);
  if (auth.error) return jsonResponse(auth.error);
  return setAdmissionStatus(data.id, "Approved", auth.user.name);
}

function rejectAdmission(data) {
  const auth = requireAuth(data, ["admin"]);
  if (auth.error) return jsonResponse(auth.error);
  return setAdmissionStatus(data.id, "Rejected", auth.user.name);
}

function setAdmissionStatus(id, status, reviewerName) {
  const sheet = getSheet("Admissions");
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]) === String(id)) {
      sheet.getRange(i + 1, 8).setValue(status);      // Status column
      sheet.getRange(i + 1, 10).setValue(reviewerName); // ReviewedBy column
      return jsonResponse({ ok: true });
    }
  }
  return jsonResponse({ error: "Admission record nahi mila" });
}