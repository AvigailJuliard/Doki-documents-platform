<div dir="rtl">

# Doki: פלטפורמת מסמכים

[![CI](https://github.com/AvigailJuliard/Doki-documents-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/AvigailJuliard/Doki-documents-platform/actions/workflows/ci.yml)

פלטפורמת מסמכים מלאה: שרת REST ליצירה וניהול של מסמכים, מעקב אחרי כל שינוי בהיסטוריית פעולות, וייצוא מסמכים ל-PDF, יחד עם לקוח React בעברית (RTL) עם מצב בהיר ומצב כהה.

[English](README.md)

</div>

![המסמכים, מצב בהיר](docs/screenshots/documents-light.png)

<table>
  <tr>
    <td><img src="docs/screenshots/documents-dark.png" alt="המסמכים, מצב כהה"></td>
    <td><img src="docs/screenshots/history.png" alt="ציר זמן של ההיסטוריה"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/document-view.png" alt="צפייה במסמך"></td>
    <td><img src="docs/screenshots/pdf-export.png" alt="ייצוא ל-PDF"></td>
  </tr>
</table>

<div dir="rtl">

## תכונות

- יצירה, שליפה, עדכון ומחיקה של מסמכים
- סינון מסמכים לפי תחילית נתיב וכותב, ומיון לפי כל שדה
- ייצוא מסמך ל-PDF עם תמיכה בעברית (PDFKit)
- היסטוריית פעולות אוטומטית: כל יצירה, עדכון ומחיקה נרשמים עם המשתמש, המסמך והזמן
- סינון ההיסטוריה לפי משתמש, מסמך, נתיב, כותב וסוג פעולה, עם עימוד
- ולידציה של בקשות באמצעות Zod
- לוגים באמצעות Winston
- הגדרות בשכבות עם `node-config` ומשתני סביבה
- CI עם GitHub Actions: בדיקת טיפוסים ובנייה בכל push ובכל pull request
- לקוח React + TypeScript: חיפוש, עימוד, צפייה, עריכה, מחיקה, הורדת PDF, ציר זמן להיסטוריה ומצב כהה
- סקריפט seed שממלא את מסד הנתונים במסמכי דוגמה
- אוסף Postman לכל ה-API

## ארכיטקטורה

```mermaid
flowchart LR
    Client["לקוח React (Vite)"] -->|"/api, כותרת X-User-Id"| Routes["נתיבי Express"]
    Routes --> Validation["ולידציה (Zod)"]
    Validation --> History["Middleware של היסטוריה"]
    History --> Services["שירותים (לוגיקה, PDF)"]
    Services --> DAL["שכבת גישה לנתונים"]
    DAL --> DB[("MongoDB")]
```

## טכנולוגיות

| שכבה   | טכנולוגיות                                             |
| ------ | ------------------------------------------------------ |
| שרת    | Node.js, TypeScript, Express 5, Mongoose, Zod, Winston |
| PDF    | PDFKit                                                 |
| הגדרות | node-config, dotenv                                    |
| לקוח   | React, TypeScript, Vite                                |
| כלים   | tsx, Prettier, GitHub Actions                          |

## התחלה מהירה

### דרישות

- Node.js 22 ומעלה
- npm
- MongoDB מקומי או [MongoDB Atlas](https://www.mongodb.com/atlas)
- גופן TrueType עם תמיכה בעברית, לייצוא PDF (ראו [גופן ל-PDF](#גופן-ל-pdf))

### הרצת השרת

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

ה-API זמין ב-`http://localhost:3000`.

בנייה והרצה של הגרסה המקומפלת:

```powershell
npm run build
npm start
```

### הרצת הלקוח

בטרמינל שני:

```powershell
cd client
npm install
npm run dev
```

פתחו את `http://localhost:5173`. בפיתוח, Vite מעביר את `/api` לשרת בפורט 3000.

### טעינת נתוני דוגמה

כשהשרת רץ:

```powershell
node scripts/seed.mjs
```

הסקריפט יוצר 8 מסמכי דוגמה דרך ה-API, כך שגם ההיסטוריה מתמלאת. הוספת `--reset` מוחקת קודם את כל המסמכים הקיימים.

### גופן ל-PDF

ייצוא PDF דורש גופן TrueType שכולל אותיות עבריות. גופנים לא נשמרים בריפו. שימו קובץ גופן בתיקייה `fonts/` והגדירו את `PDF_FONT_PATH` אליו. ברירת המחדל היא `fonts/arial.ttf`.

## הגדרות

ברירות המחדל נמצאות ב-`config/default.json`. משתני הסביבה הבאים דורסים אותן:

| משתנה           | ברירת מחדל                                     | תיאור                         |
| --------------- | ---------------------------------------------- | ----------------------------- |
| `PORT`          | `3000`                                         | פורט ה-HTTP                   |
| `MONGO_URI`     | `mongodb://127.0.0.1:27017/documents_platform` | כתובת החיבור ל-MongoDB        |
| `LOG_LEVEL`     | `info`                                         | רמת הלוגים של Winston         |
| `PDF_FONT_PATH` | `fonts/arial.ttf`                              | קובץ הגופן לייצוא PDF         |

הגדרות נוספות (גודל גוף בקשה, ברירות מחדל לעימוד, עיצוב ה-PDF) נמצאות ב-`config/default.json`.

## תיעוד ה-API

כל בקשה חייבת לכלול את הכותרת `X-User-Id`. הערך נשמר ככותב המסמך ובתור המשתמש שביצע כל פעולה בהיסטוריה.

### מסמכים: `/api/documents`

| Method   | נתיב       | תיאור                                                  |
| -------- | ---------- | ------------------------------------------------------ |
| `POST`   | `/`        | יצירת מסמך. גוף: `path`, `title`, `content`            |
| `GET`    | `/`        | רשימת מסמכים (id, author, path, title)                 |
| `GET`    | `/:id`     | מסמך מלא, כולל תוכן ופרטי עדכון                        |
| `GET`    | `/:id/pdf` | הורדת המסמך כ-PDF                                      |
| `PUT`    | `/:id`     | עדכון מסמך. גוף: כל אחד מהשדות `path`, `title`, `content` |
| `DELETE` | `/:id`     | מחיקת מסמך                                             |

פרמטרים ל-`GET /api/documents`:

| פרמטר        | תיאור                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------- |
| `pathPrefix` | מסמכים בנתיב הזה או בתוכו. `/a/b` תואם ל-`/a/b/c` אבל לא ל-`/a/bc`                                          |
| `author`     | מסמכים של כותב מסוים                                                                                        |
| `sortBy`     | אחד מהשדות `id`, `author`, `path`, `title`, `createdAt`, `lastUpdatedAt`, `lastUpdatedBy`. תחילית `-` למיון יורד |

### היסטוריה: `/api/history`

| Method | נתיב | תיאור                                |
| ------ | ---- | ------------------------------------ |
| `GET`    | `/`  | רשימת פעולות שנרשמו, עם סינון ועימוד |
| `DELETE` | `/`  | ניקוי ההיסטוריה                      |

פרמטרים:

| פרמטר            | תיאור                                    |
| ---------------- | ---------------------------------------- |
| `operationType`  | `CREATE`, `UPDATE` או `DELETE`           |
| `pathPrefix`     | פעולות על מסמכים בנתיב הזה או בתוכו      |
| `user`           | פעולות שביצע משתמש מסוים                 |
| `documentId`     | פעולות על מסמך מסוים                     |
| `documentAuthor` | פעולות על מסמכים של כותב מסוים           |
| `page`           | מספר עמוד, ברירת מחדל `1`                |
| `limit`          | גודל עמוד, ברירת מחדל `10`, מקסימום `100` |

מבנה התגובה:

```json
{
  "data": [
    {
      "user": "user-1",
      "documentId": "6b1afd97df659622f1f9a207",
      "documentPath": "/product/specs",
      "documentAuthor": "user-1",
      "timestamp": "2026-12-10T18:00:00.000Z",
      "operationType": "CREATE"
    }
  ],
  "page": 1,
  "limit": 10,
  "totalItems": 1,
  "totalPages": 1
}
```

[אוסף Postman](postman_collection.json) מלא כולל את כל נקודות הקצה.

## מבנה הפרויקט

```
src/
  api/             הגדרת הנתיבים (documents, history)
  dal/             שכבת גישה לנתונים (חיבור, מסמכים, היסטוריה)
  middlewares/     ולידציה ורישום היסטוריה
  services/        לוגיקה עסקית והפקת PDF
  types/           טיפוסי TypeScript משותפים
  utils/           כלי עזר, כולל פענוח פרמטרי query
  app.ts           הגדרת אפליקציית Express
  index.ts         נקודת הכניסה של השרת
client/            לקוח React + Vite
config/            קבצי node-config
scripts/           סקריפט ה-seed
docs/screenshots/  תמונות ל-README
.github/workflows/ צינור ה-CI
```

## פקודות

| פקודה               | תיאור                              |
| ------------------- | ---------------------------------- |
| `npm run dev`       | הרצת השרת עם טעינה מחדש אוטומטית   |
| `npm run build`     | קומפילציה של TypeScript ל-`dist/`  |
| `npm start`         | הרצת השרת המקומפל                  |
| `npm run typecheck` | בדיקת טיפוסים בלי יצירת קבצים      |
| `npm run format`    | עיצוב `src/` עם Prettier           |

## אבטחה

- אין להעלות את `.env` ל-Git. הוא מופיע ב-`.gitignore`.
- אין לשמור כתובות חיבור אמיתיות בקוד. משתמשים במשתני סביבה.
- מומלץ להשתמש במסד נתונים נפרד לפיתוח.

## מפת דרכים

- החלפת גופן ברירת המחדל הקנייני בגופן עברי חופשי
- בדיקות אוטומטיות ב-CI
- פריסה ציבורית (MongoDB Atlas, Render, Vercel)

</div>
