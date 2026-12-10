import { useCallback, useEffect, useMemo, useState } from 'react';
import { DocumentItem, documentsApi, DocumentSummary } from '../api';
import { DocumentForm } from './DocumentForm';
import { formatDate, Icon, Modal, Pagination, useDebounced, useToast } from './ui';

const LIMIT = 9;

export const DocumentsView = () => {
  const toast = useToast();
  const [all, setAll] = useState<DocumentSummary[] | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // The list endpoint returns summaries only, so the full document is fetched on demand.
  const [editing, setEditing] = useState<DocumentItem | 'new' | null>(null);
  const [viewing, setViewing] = useState<DocumentItem | null>(null);
  const [deleting, setDeleting] = useState<DocumentSummary | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setAll(await documentsApi.list());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'שגיאה בטעינה');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => setPage(1), [debounced]);

  const filtered = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    if (!q) return all ?? [];
    return (all ?? []).filter((d) =>
      [d.title, d.path, d.author].some((s) => String(s ?? '').toLowerCase().includes(q)),
    );
  }, [all, debounced]);

  const pages = Math.max(1, Math.ceil(filtered.length / LIMIT));
  const safePage = Math.min(page, pages);
  const items = filtered.slice((safePage - 1) * LIMIT, safePage * LIMIT);

  const open = async (summary: DocumentSummary, mode: 'view' | 'edit') => {
    setBusyId(summary.id);
    try {
      const full = await documentsApi.get(summary.id);
      if (mode === 'view') setViewing(full);
      else setEditing(full);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'טעינת המסמך נכשלה');
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await documentsApi.remove(deleting.id);
      toast('success', 'המסמך נמחק');
      setDeleting(null);
      load();
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'המחיקה נכשלה');
    }
  };

  const pdf = async (doc: { id: string; title: string }) => {
    try {
      await documentsApi.downloadPdf(doc);
      toast('success', 'ה-PDF ירד בהצלחה');
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'הורדת ה-PDF נכשלה');
    }
  };

  return (
    <section>
      <div className="toolbar">
        <div className="search">
          <Icon name="search" size={18} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="חיפוש לפי כותרת, נתיב או כותב…"
            aria-label="חיפוש מסמכים"
          />
        </div>
        <button className="btn btn-primary" onClick={() => setEditing('new')}>
          <Icon name="plus" size={18} /> מסמך חדש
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

      {!error && loading && !all && (
        <div className="grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card skeleton" />
          ))}
        </div>
      )}

      {!error && all && filtered.length === 0 && (
        <div className="state">
          <div className="state-icon">
            <Icon name="folder" size={34} />
          </div>
          <h3>{debounced ? 'לא נמצאו תוצאות' : 'עדיין אין מסמכים'}</h3>
          <p className="muted">{debounced ? 'נסו מילת חיפוש אחרת.' : 'צרו את המסמך הראשון שלכם כדי להתחיל.'}</p>
          {!debounced && (
            <button className="btn btn-primary" onClick={() => setEditing('new')}>
              <Icon name="plus" size={18} /> מסמך חדש
            </button>
          )}
        </div>
      )}

      {!error && items.length > 0 && (
        <div className={`grid ${loading ? 'dim' : ''}`}>
          {items.map((d) => (
            <article key={d.id} className="card" onDoubleClick={() => open(d, 'view')}>
              <div className="card-top">
                <span className="badge">
                  <Icon name="file" size={14} /> מסמך
                </span>
                <code className="path" dir="ltr">
                  {d.path}
                </code>
              </div>
              <h3 className="card-title">{d.title}</h3>
              <div className="card-foot">
                <span className="muted small">
                  <Icon name="user" size={13} /> <span dir="ltr">{d.author}</span>
                </span>
                <div className="actions">
                  <button className="icon-btn" title="צפייה" disabled={busyId === d.id} onClick={() => open(d, 'view')}>
                    <Icon name="eye" />
                  </button>
                  <button className="icon-btn" title="עריכה" disabled={busyId === d.id} onClick={() => open(d, 'edit')}>
                    <Icon name="edit" />
                  </button>
                  <button className="icon-btn" title="הורדת PDF" onClick={() => pdf(d)}>
                    <Icon name="download" />
                  </button>
                  <button className="icon-btn danger" title="מחיקה" onClick={() => setDeleting(d)}>
                    <Icon name="trash" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Pagination page={safePage} limit={LIMIT} total={filtered.length} onPage={setPage} />

      {editing && (
        <DocumentForm
          doc={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}

      {viewing && (
        <Modal title={viewing.title} onClose={() => setViewing(null)} wide>
          <div className="view-meta">
            <code dir="ltr">{viewing.path}</code>
            <span className="muted small">
              {viewing.lastUpdatedBy ? `עודכן על ידי ${viewing.lastUpdatedBy} · ` : ''}
              {formatDate(viewing.lastUpdatedAt ?? viewing.createdAt)}
            </span>
          </div>
          <pre className="view-content">{viewing.content || 'אין תוכן'}</pre>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => pdf(viewing)}>
              <Icon name="download" size={16} /> הורדת PDF
            </button>
            <button
              className="btn btn-primary"
              onClick={() => {
                setEditing(viewing);
                setViewing(null);
              }}
            >
              <Icon name="edit" size={16} /> עריכה
            </button>
          </div>
        </Modal>
      )}

      {deleting && (
        <Modal title="מחיקת מסמך" onClose={() => setDeleting(null)}>
          <p className="confirm-text">
            האם למחוק את <strong>{deleting.title}</strong>? הפעולה אינה הפיכה.
          </p>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setDeleting(null)}>
              ביטול
            </button>
            <button className="btn btn-danger" onClick={confirmDelete}>
              <Icon name="trash" size={16} /> מחיקה
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
};
