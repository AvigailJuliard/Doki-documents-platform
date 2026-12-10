import { useEffect, useState } from 'react';
import { getUserId, setUserId } from './api';
import { DocumentsView } from './components/DocumentsView';
import { HistoryView } from './components/HistoryView';
import { Icon, ToastProvider } from './components/ui';

type Tab = 'documents' | 'history';
type Theme = 'light' | 'dark';

const initialTheme = (): Theme => {
  try {
    const saved = localStorage.getItem('doki.theme') as Theme | null;
    if (saved) return saved;
  } catch {
    /* ignore */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export default function App() {
  const [tab, setTab] = useState<Tab>('documents');
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [user, setUser] = useState(getUserId());
  const [epoch, setEpoch] = useState(0);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('doki.theme', theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  const changeUser = (v: string) => {
    setUser(v);
    setUserId(v.trim() || 'user-1');
  };

  return (
    <ToastProvider>
      <div className="app">
        <header className="topbar">
          <div className="brand">
            <div className="logo">
              <Icon name="file" size={20} />
            </div>
            <div>
              <h1>Doki</h1>
              <span className="muted small">פלטפורמת ניהול מסמכים</span>
            </div>
          </div>

          <nav className="tabs" aria-label="ניווט ראשי">
            <button className={tab === 'documents' ? 'active' : ''} onClick={() => setTab('documents')}>
              <Icon name="file" size={16} /> מסמכים
            </button>
            <button className={tab === 'history' ? 'active' : ''} onClick={() => setTab('history')}>
              <Icon name="clock" size={16} /> היסטוריה
            </button>
          </nav>

          <div className="top-actions">
            <label className="user-box" title="מזהה המשתמש שנשלח בכותרת X-User-Id">
              <Icon name="user" size={16} />
              <input
                dir="ltr"
                value={user}
                onChange={(e) => changeUser(e.target.value)}
                onBlur={() => setEpoch((n) => n + 1)}
                aria-label="מזהה משתמש"
              />
            </label>
            <button
              className="icon-btn"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label="החלפת ערכת נושא"
              title="החלפת ערכת נושא"
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
          </div>
        </header>

        <main className="content">
          <div className="page-head">
            <h2>{tab === 'documents' ? 'המסמכים שלי' : 'היסטוריית פעולות'}</h2>
            <p className="muted">
              {tab === 'documents'
                ? 'צרו, ערכו, חפשו והורידו מסמכים כקובץ PDF.'
                : 'מעקב אחר כל פעולות היצירה, העדכון והמחיקה.'}
            </p>
          </div>
          {tab === 'documents' ? <DocumentsView key={epoch} /> : <HistoryView key={epoch} />}
        </main>

        <footer className="footer muted small">Doki · Documents Platform</footer>
      </div>
    </ToastProvider>
  );
}
