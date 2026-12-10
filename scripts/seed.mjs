// Seed the Documents Platform with realistic sample documents.
// Usage:  node scripts/seed.mjs            (adds documents)
//         node scripts/seed.mjs --reset    (deletes ALL existing documents first)
const BASE = process.env.API_URL || 'http://localhost:3000';
const USER = process.env.SEED_USER || 'user-1';
const headers = { 'Content-Type': 'application/json', 'X-User-Id': USER };

const docs = [
  {
    path: '/product/specs',
    title: 'אפיון מוצר: מערכת התראות בזמן אמת',
    content:
      'מטרה\nלאפשר למשתמשים לקבל התראות מיידיות על שינויים במסמכים משותפים.\n\nדרישות פונקציונליות\n1. התראה בעת יצירה, עדכון או מחיקה של מסמך.\n2. העדפות התראה לכל משתמש (מייל, דחיפה, בתוך המערכת).\n3. סיכום יומי אוטומטי.\n\nמדדי הצלחה\n- זמן אספקה ממוצע של פחות משתי שניות.\n- שיעור פתיחה של לפחות 40 אחוז.\n\nלוח זמנים\nגרסת בטא ברבעון הקרוב, השקה מלאה כחודשיים לאחר מכן.',
  },
  {
    path: '/engineering/architecture',
    title: 'מסמך ארכיטקטורה: שירות המסמכים',
    content:
      'סקירה\nהשירות בנוי בארכיטקטורת שכבות: API, Services, DAL.\n\nרכיבים\n- Express 5 כשכבת HTTP.\n- Zod לוולידציה של גוף הבקשה.\n- Mongoose מול MongoDB.\n- PDFKit ליצירת קבצי PDF.\n- Winston ללוגים מובנים.\n\nהחלטות עיצוב\nכל פעולה משנה נרשמת בהיסטוריה באמצעות middleware ייעודי, כך שלוגיקת העסק נשארת נקייה.\n\nסיכונים\nעומס על הוצאת PDF בנפח גבוה. מומלץ לבחון תור עבודות בהמשך.',
  },
  {
    path: '/engineering/api',
    title: 'תיעוד API: ניהול מסמכים והיסטוריה',
    content:
      'כל הבקשות דורשות את הכותרת X-User-Id.\n\nמסמכים\nPOST /api/documents - יצירה\nGET /api/documents - רשימה עם חיפוש ועימוד\nGET /api/documents/:id - שליפה\nGET /api/documents/:id/pdf - הורדת PDF\nPUT /api/documents/:id - עדכון חלקי\nDELETE /api/documents/:id - מחיקה\n\nהיסטוריה\nGET /api/history - רשימה עם סינון\nDELETE /api/history - ניקוי היסטוריית המשתמש\n\nקודי שגיאה\n400 גוף בקשה לא תקין, 404 לא נמצא, 500 שגיאת שרת.',
  },
  {
    path: '/meetings/2026-q4',
    title: 'סיכום פגישת תכנון רבעון 4',
    content:
      'משתתפים: צוות מוצר, פיתוח ועיצוב.\n\nנושאים שנדונו\n- סדרי עדיפויות לרבעון הקרוב.\n- חוב טכני במודול ההיסטוריה.\n- מעבר ל-CI אוטומטי.\n\nהחלטות\n1. מתחילים בשיפור חוויית החיפוש.\n2. מוסיפים בדיקות אוטומטיות לשכבת ה-API.\n\nמשימות להמשך\n- הכנת אפיון מפורט עד סוף השבוע.\n- סקירת ביצועים של שאילתות MongoDB.',
  },
  {
    path: '/security/policies',
    title: 'מדיניות אבטחת מידע ארגונית',
    content:
      'עקרונות\nמינימום הרשאות, הגנה בשכבות, ותיעוד כל גישה למידע רגיש.\n\nנהלים\n- סודות וכתובות חיבור נשמרים במשתני סביבה בלבד, ולא בקוד.\n- קבצי .env אינם נכנסים לניהול גרסאות.\n- כל שינוי במסמך נרשם בהיסטוריה עם זהות המבצע.\n\nבקרה\nסקירה רבעונית של הרשאות ובדיקת תלויות לפגיעויות ידועות.',
  },
  {
    path: '/engineering/runbooks',
    title: 'מדריך תפעול: הקמה והפעלת השרת',
    content:
      'דרישות מקדימות\nNode.js 22 ומסד MongoDB זמין.\n\nהפעלה\n1. npm install\n2. יצירת קובץ .env לפי .env.example\n3. npm run dev לפיתוח, או npm run build ואז npm start לייצור.\n\nבדיקת תקינות\nשליחת בקשת GET ל-/api/documents עם הכותרת X-User-Id.\n\nפתרון תקלות\nאם החיבור למסד נכשל, יש לוודא את הערך של MONGO_URI ואת זמינות המסד.',
  },
  {
    path: '/hr/onboarding',
    title: 'מדריך קליטת עובדים חדשים',
    content:
      'שבוע ראשון\n- היכרות עם הצוות והמוצר.\n- הקמת סביבת פיתוח מקומית.\n- משימה ראשונה קטנה עם חונך צמוד.\n\nחודש ראשון\n- השתתפות בסקירות קוד.\n- הובלת תיקון באג עצמאי.\n\nשיחת משוב\nמתקיימת בסוף החודש הראשון עם המנהל הישיר.',
  },
  {
    path: '/product/roadmap',
    title: 'מפת דרכים לשנת 2027',
    content:
      'רבעון ראשון\nהשקת ממשק משתמש חדש וחיפוש טקסט מלא.\n\nרבעון שני\nשיתוף מסמכים בין משתמשים והרשאות לפי תפקיד.\n\nרבעון שלישי\nגרסאות מסמך והשוואה בין גרסאות.\n\nרבעון רביעי\nאינטגרציות חיצוניות ו-API ציבורי.',
  },
];

async function call(method, url, body) {
  const res = await fetch(BASE + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) throw new Error(`${method} ${url} -> ${res.status} ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const listItems = (raw) => (Array.isArray(raw) ? raw : raw?.items ?? raw?.data ?? raw?.documents ?? []);

async function reset() {
  let removed = 0;
  for (;;) {
    const items = listItems(await call('GET', '/api/documents?page=1&limit=100'));
    if (!items.length) break;
    for (const d of items) {
      await call('DELETE', `/api/documents/${d.id ?? d._id}`);
      removed++;
    }
  }
  console.log(`Deleted ${removed} existing documents`);
}

try {
  if (process.argv.includes('--reset')) await reset();
  for (const d of docs) {
    await call('POST', '/api/documents', d);
    console.log('Created:', d.title);
  }
  console.log(`Done. ${docs.length} documents created.`);
} catch (e) {
  console.error(e.message);
  console.error('Make sure the server is running (npm run dev) on', BASE);
  process.exit(1);
}
