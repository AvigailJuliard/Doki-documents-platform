https://github.com/AvigailJuliard/Doki-documents-platform/raw/refs/heads/main/docs/media/doki-screen-recording.mp4

<div dir="rtl">

# Doki | פלטפורמת מסמכים

[![CI](https://github.com/AvigailJuliard/Doki-documents-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/AvigailJuliard/Doki-documents-platform/actions/workflows/ci.yml)
[README באנגלית](README.md) · [תרומה לפרויקט](CONTRIBUTING.md) · [רישיון MIT](LICENSE)

Doki היא פלטפורמה לניהול מסמכים המבוססת על Node.js, TypeScript, Express, MongoDB ו־React. היא מאפשרת יצירה ועריכה של מסמכים, ארגון לפי נתיבים, מעקב אחר פעולות וייצוא ל־PDF, בממשק עברי מלא ובפריסת RTL.

## תכונות

- יצירה, צפייה, עדכון ומחיקה של מסמכים.
- ארגון מסמכים לפי קטגוריות ותיקיות הנגזרות מנתיבי המסמכים.
- חיפוש לפי כותרת, נתיב או כותב, לצד סינון ומיון.
- מעבר בין תצוגת רשת לתצוגת רשימה.
- ייצוא מסמכים ל־PDF עם תמיכה בגופנים עבריים.
- היסטוריית יצירה, עדכון ומחיקה בציר זמן הניתן לסינון.
- ממשק בעברית עם ערכת נושא בהירה וכהה.
- אוסף Postman עם בקשות לדוגמה ל־API.

## טכנולוגיות

### Backend
- Node.js ו־TypeScript
- Express 5 ו־Zod
- MongoDB ו־Mongoose
- PDFKit, Winston, `node-config` ו־dotenv

### Frontend
- React ו־TypeScript
- Vite
- גופן Heebo

### בדיקות
- Vitest ו־Supertest
- `mongodb-memory-server`

## דרישות מערכת

- Node.js בגרסה 22 ומעלה
- npm
- MongoDB מקומי או [MongoDB Atlas](https://www.mongodb.com/atlas)

## התקנה והרצה מקומית

1. התקינו את תלויות השרת והכינו קובץ הגדרות:

   ```powershell
   npm install
   Copy-Item .env.example .env
   ```

2. אם MongoDB אינו פועל בכתובת המקומית, עדכנו את `MONGO_URI` בקובץ `.env`.

3. הפעילו את ה־API מתיקיית המאגר הראשית:

   ```powershell
   npm run dev
   ```

   ה־API זמין בכתובת `http://localhost:3000`.

4. בטרמינל נפרד, התקינו והפעילו את הממשק:

   ```powershell
   cd client
   npm install
   npm run dev
   ```

   פתחו את כתובת Vite, בדרך כלל `http://localhost:5173`. Vite מעביר בקשות `/api` לפורט `3000`.

## פקודות שימושיות

```powershell
npm run build                 # בניית השרת
npm start                     # הרצת השרת שנבנה
npm run typecheck             # בדיקת טיפוסים לשרת בלי יצירת קבצים
npm test                      # בדיקות יחידה ו־API לשרת
npm --prefix client run build # בדיקת טיפוסים ובניית הממשק
npm --prefix client run typecheck
```

טעינת נתוני דוגמה: `node scripts/seed.mjs`. השתמשו ב־`--reset` רק מול מסד נתונים לפיתוח.

## משתני סביבה

| משתנה | ברירת מחדל | תיאור |
| --- | --- | --- |
| `PORT` | `3000` | פורט HTTP של ה־API |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/documents_platform` | כתובת MongoDB |
| `LOG_LEVEL` | `info` | רמת הלוגים של Winston |
| `PDF_FONT_PATH` | `fonts/Heebo-Regular.ttf` | הגופן המשמש לייצוא PDF |

הגדרות שרת, עימוד ו־PDF נוספות נמצאות ב־`config/default.json`.

## אימות API

כל בקשת API חייבת לכלול את הכותרת `X-User-Id`:

```text
X-User-Id: example-user
```

הכותרת משמשת לייחוס פעולות למסמך ולהיסטוריה; היא **אינה מנגנון אימות**.

## נקודות קצה עיקריות

| שיטה | נקודת קצה | תיאור |
| --- | --- | --- |
| `POST` | `/api/documents` | יצירת מסמך |
| `GET` | `/api/documents` | הצגת וסינון מסמכים |
| `GET` | `/api/documents/:id` | קבלת מסמך |
| `PUT` | `/api/documents/:id` | עדכון מסמך |
| `DELETE` | `/api/documents/:id` | מחיקת מסמך |
| `GET` | `/api/documents/:id/pdf` | הורדת PDF |
| `GET` | `/api/history` | הצגת היסטוריית פעולות |
| `DELETE` | `/api/history` | ניקוי ההיסטוריה של המשתמש הנוכחי |

[אוסף Postman](postman_collection.json) כולל בקשות לדוגמה.

## מבנה הפרויקט

```text
src/
  api/             נתיבי Express
  dal/             חיבור MongoDB ושכבת גישה לנתונים
  middlewares/     ולידציה, ייחוס משתמש, היסטוריה ושגיאות
  services/        לוגיקת מסמכים, היסטוריה ו־PDF
  types/           טיפוסי TypeScript משותפים
  utils/           פענוח query, שגיאות ולוגים
  app.ts           הגדרת אפליקציית Express
  index.ts         נקודת הכניסה של ה־API
client/            אפליקציית React ו־Vite
config/            הגדרות ברירת מחדל וסביבה
tests/             בדיקות יחידה ו־API
scripts/           טעינת נתוני דוגמה
docs/              תיעוד, צילומי מסך והקלטת מסך
```

## אבטחה

- אין להעלות את `.env`, פרטי MongoDB או סודות אחרים למאגר.
- השתמשו במסד נתונים נפרד לפיתוח ולבדיקות.
- `X-User-Id` משמש לייחוס פעולות בלבד. פריסה בסביבת ייצור דורשת אימות משתמשים ואכיפת הרשאות.
- גופי הבקשות עוברים ולידציה ומוגבלים בגודלם; שגיאות בלתי צפויות אינן חושפות stack traces ללקוחות ה־API.

## תרומה ורישיון

הנחיות התרומה נמצאות ב־[CONTRIBUTING.md](CONTRIBUTING.md). הפרויקט מופץ תחת [רישיון MIT](LICENSE).

</div>
