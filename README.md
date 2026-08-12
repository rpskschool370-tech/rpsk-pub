# R.P.S.K Public School — Google Sheets Login Portal

## Kya hai isme
- **admission.html** — Public admission enquiry form (koi bhi bina login ke bhar sakta hai — website ke "Admission Enquiry" / "Apply Now" buttons yahan le jaate hain). Isme student photo upload, class ke hisaab se fee auto-dikhna, aur UPI payment (QR code + Transaction ID) bhi hai.
- **admin-login.html / teacher-login.html / student-login.html** — teeno alag login pages
- **admin-dashboard.html / teacher-dashboard.html / student-dashboard.html** — role ke hisaab se panel
- **Code.gs** — poora backend, jo Google Sheet ke andar hi chalta hai (Google Apps Script)
- Data ab **Google Sheet** mein permanently store hota hai — aap khud Sheet khol kar data dekh/edit bhi kar sakte hain

**Sabse badi baat: koi hosting, server, PHP, MySQL, Node — kuch bhi install nahi karna. Sirf ek Google account chahiye.**

---

## Setup — Step by Step

### Step 1: Google Sheet banayein
1. [sheets.google.com](https://sheets.google.com) par jayein → **Blank spreadsheet** banayein
2. Naam de dein: `RPSK School Database`

### Step 2: Apps Script jodein
1. Sheet ke andar: **Extensions → Apps Script**
2. Jo default code already likha hai (`function myFunction() {}`) use pura select karke delete kar dein
3. `Code.gs` file ka poora content copy karke wahan paste kar dein
4. Upar **Save** (💾 icon) dabayein — project ka naam kuch bhi rakh dein, jaise "RPSK Backend"

### Step 3: Setup function chalayein (ek baar)
1. Upar dropdown mein jahan function list hai, wahan **setup** select karein
2. **Run** (▶️) button dabayein
3. Pehli baar "Authorization required" popup aayega:
   - **Review permissions** → apna Google account choose karein
   - "Google hasn't verified this app" warning aa sakta hai — **Advanced** → **Go to [project name] (unsafe)** → **Allow**
   (Ye normal hai — ye aapka hi banaya hua script hai, sirf aapke Sheet tak access maangta hai)
4. Neeche "Execution log" mein likha aayega: `Setup complete! Default admin login -> username: admin, password: admin123`
5. Apni Google Sheet par wapas jayein — ab **Users, Students, Marks, Notices, Sessions** naam ke 5 naye tabs (sheets) dikhenge

### Step 4: Web App deploy karein
1. Apps Script editor mein, top-right **Deploy → New deployment**
2. Gear (⚙️) icon → **Web app** choose karein
3. Settings:
   - **Execute as**: Me
   - **Who has access**: Anyone
4. **Deploy** dabayein → permissions phir maangega to Allow kar dein
5. Ek URL milega jaisa: `https://script.google.com/macros/s/AKfycb.../exec`
   — **isko copy kar lein**, agle step mein chahiye

### Step 5: Website ko is URL se jodein
1. `api.js` file kholein (kisi text editor mein — Notepad bhi chalega)
2. Ye line dhoondhein:
   ```js
   const APPS_SCRIPT_URL = "PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE";
   ```
3. Apna copy kiya hua URL yahan paste karein:
   ```js
   const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycb.../exec";
   ```
4. File save kar dein

### Step 6: Website kholein
`new.html` ko double-click karke seedha browser mein khol sakte hain — is baar server chalane ki zaroorat NAHI hai, kyunki backend Google ke servers par already chal raha hai!

(Agar phir bhi kisi wajah se seedha kholne mein dikkat aaye, to ise kisi bhi free static hosting jaise **GitHub Pages** ya **Netlify** par daal dein — wahan bhi bina kisi extra setup ke chal jayega.)

**Default admin login**: `admin` / `admin123` — pehli baar login karke "Change Password" se turant badal lein.

---

## Zaroori update — Admission page ka UPI ID badlein
`admission.html` mein abhi ek sample UPI ID (`aryanpathak511@oksbi`) aur uska QR code laga hai — ise apne school ke asli UPI ID/QR se badal dein, warna payment galat jagah chali jayegi. File mein `upiIdText` id wala span aur uske paas ka QR image dhoondh kar update kar dein.

## Zaroori update — password ab plain text hai
Is version mein password **hashing hata di gayi hai** — passwords ab Sheet mein seedha (plain text) save hote hain, aur teeno login pages mein **"Remember Me"** checkbox add hua hai (tick karne par browser username/password yaad rakh lega, agli baar khud bhar dega).

**Agar aapne pehle wale Code.gs se already accounts bana rakhe hain**, to unka password Sheet mein "hashed" (lamba random text) format mein save hai — naya code plain text se match karega, isliye purane accounts login nahi karenge jab tak in mein se ek na karein:
- **Aasan tareeka**: Google Sheet ke "Users" tab mein jakar, us row ke "Password" column mein seedha simple password type kar dein (jaise `teach123`) — hashed text hata kar
- **Ya phir**: Admin panel se us account ko delete karke dobara naya bana lein

Naya Code.gs deploy karne ke liye: Apps Script editor mein **Deploy → Manage deployments → ✏️ (edit) → Version: New version → Deploy** — sirf Save karne se live URL update nahi hota.

## Data kahan dikhega
Apni Google Sheet kholein — **Users**, **Students**, **Marks**, **Notices** tabs mein sara data seedha dikhega. Chahe to aap khud bhi wahan directly edit kar sakte hain (though dashboard se karna zyada safe hai, kyunki wahan se password properly hash hoke save hota hai).

## Update kaise karein (agar aage kabhi feature badalna ho)
Code.gs mein badlav karke, Apps Script editor mein **Deploy → Manage deployments → ✏️ (edit) → New version → Deploy** karna hota hai — sirf Save karne se live URL update nahi hota.

## Kaise kaam karta hai (samajh ke liye)
```
Browser (login pages, dashboards)
        ↓  fetch() calls
    api.js  →  Google Apps Script Web App (Code.gs)
        ↓  reads/writes
    Google Sheet (Users / Students / Marks / Notices / Admissions / Sessions tabs)
```
- Login token-based hai (PHP session cookie jaisa nahi) — token `localStorage` mein rehta hai aur har request ke saath bheja jaata hai
- Passwords ab Sheet mein **plain text** mein save hote hain (pehle hashed the — jaisa README ke upar "Zaroori update" section mein bataya gaya hai)
- **Admissions**: website ka koi bhi visitor "Admission Enquiry" form (`admission.html`) bina login ke bhar sakta hai. Admin apne dashboard ke "Admissions" panel mein sab enquiries dekh kar ek click mein **Approve** ya **Reject** kar sakta hai — status aur reviewer ka naam Sheet mein save ho jaata hai
- Maine poora backend logic (Code.gs) ek test harness se, aur admissions + admin dashboard ka poora flow ek real browser mein (playwright se) verify kiya hai — login, marks add/view, notices, admission submit → approve/reject, security checks — sab pass hue

## Zaroori note
- `Assest` folder (logo, school photos) is package mein nahi hai — apni original images isi folder mein daal dein
- Google Apps Script free hai, lekin roz ki request limit hoti hai (~20,000/din free Google accounts ke liye) — ek chhote school ke liye ye kaafi zyada hai
- Agar kabhi "Access denied" jaisa error dikhe jab pehli baar site kholein, to Step 4 mein "Who has access: Anyone" dobara check kar lein