import { useCallback, useEffect, useState } from 'react';
import { HistoryItem, historyApi, Page } from '../api';
import { formatDate, Icon, Modal, Pagination, useDebounced, useToast } from './ui';

const LIMIT = 10;

const ACTIONS: { value: string; label: string }[] = [
  { value: '', label: 'כל הפעולות' },
  { value: 'CREATE', label: 'יצירה' },
  { value: 'UPDATE', label: 'עדכון' },
  { value: 'DELETE', label: 'מחיקה' },
];

const actionLabel = (a: string) => ACTIONS.find((x) => x.value === a)?.label ?? a;

export const HistoryView = () => {
  const toast = useToast();
  const [data, setData] = useState<Page<HistoryItem> | null>(null);
  const [page, setPage] = useState(1);
  const [operationType, setOperationType] = useState('');
  const [pathPrefix, setPathPrefix] = useState('');
  const debouncedPath = useDebounced(pathPrefix);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(
        await historyApi.list({
          page,
          limit: LIMIT,
          operationType: operationType || undefined,
          pathPrefix: debouncedPath.trim() || undefined,
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'שגיאה בטעינה');
    } finally {
      setLoading(false);
    }
  }, [page, operationType, debouncedPath]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => setPage(1), [debouncedPath]);

  const clear = async () => {
    try {
      const n = await historyApi.clear();
      toast('success', `נמחקו ${n} רשומות היסטוריה`);
      setConfirmClear(false);
      setPage(1);
      load();
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'הניקוי נכשל');
    }
  };

  return (
    <section>
      <div className="toolbar">
        <div className="filters">
          <select
            value={operationType}
            onChange={(e) => {
              setOperationType(e.target.value);
              setPage(1);
            }}
            aria-label="סינון לפי פעולה"
          >
            {ACTIONS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
          <div className="search compact">
            <Icon name="search" size={16} />
            <input
              dir="ltr"
              value={pathPrefix}
              onChange={(e) => setPathPrefix(e.target.value)}
              placeholder="/נתיב/מסמך"
              aria-label="סינון לפי נתיב"
            />
          </div>
        </div>
        <button className="btn btn-danger-ghost" onClick={() => setConfirmClear(true)}>
          <Icon name="trash" size={16} /> ניקוי היסטוריה
        </button>
      </div>

      {error && (
        <div className="state state-error">
          <Icon name="alert" size={28} />
          <p>{error}</p>
          <button className="btn btn-ghost" onClick={load}>
            <Icon name="refresh" size={16} /> נסו שוב
          </button>
        </div>
      )}

      {!error && loading && !data && <div className="card skeleton tall" />}

      {!error && data && data.items.length === 0 && (
        <div className="state">
          <div className="state-icon">
            <Icon name="clock" size={34} />
          </div>
          <h3>אין היסטוריית פעולות</h3>
          <p className="muted">פעולות יצירה, עדכון ומחיקה יופיעו כאן.</p>
        </div>
      )}

      {!error && data && data.items.length > 0 && (
        <ol className={`timeline ${loading ? 'dim' : ''}`}>
          {data.items.map((h, i) => {
            const kind = h.operationType.toLowerCase();
            return (
              <li key={`${h.documentId}-${h.timestamp}-${i}`} className="tl-item">
                <span className={`tl-dot a-${kind}`} />
                <div className="tl-body">
                  <div className="tl-head">
                    <span className={`pill a-${kind}`}>{actionLabel(h.operationType)}</span>
                    <span className="muted small">{formatDate(h.timestamp)}</span>
                  </div>
                  <div className="tl-path" dir="ltr">
                    {h.documentPath}
                  </div>
                  <div className="tl-meta">
                    <span>
                      <Icon name="user" size={13} /> בוצע על ידי <code dir="ltr">{h.user}</code>
                    </span>
                    <span>
                      כותב המסמך: <code dir="ltr">{h.documentAuthor}</code>
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {data && <Pagination page={page} limit={LIMIT} total={data.total} onPage={setPage} />}

      {confirmClear && (
        <Modal title="ניקוי היסטוריה" onClose={() => setConfirmClear(false)}>
          <p className="confirm-text">למחוק את כל היסטוריית הפעולות של המשתמש הנוכחי? הפעולה אינה הפיכה.</p>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setConfirmClear(false)}>
              ביטול
            </button>
            <button className="btn btn-danger" onClick={clear}>
              <Icon name="trash" size={16} /> ניקוי
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
};
