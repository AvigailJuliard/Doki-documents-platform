import { useCallback, useEffect, useMemo, useState } from 'react';
import { DocumentItem, documentsApi, DocumentSummary } from '../api';
import { DocumentForm } from './DocumentForm';
import { formatDate, Icon, Modal, Pagination, useDebounced, useToast } from './ui';

const LIMIT = 9;

type FolderNode = { name: string; path: string; count: number; children: FolderNode[] };

const makeFolderTree = (documents: DocumentSummary[]): FolderNode[] => {
  const roots: FolderNode[] = [];
  const nodes = new Map<string, FolderNode>();

  documents.forEach((document) => {
    let parent: FolderNode | undefined;
    let path = '';
    document.path
      .split('/')
      .filter(Boolean)
      .forEach((name) => {
        path += `/${name}`;
        let node = nodes.get(path);
        if (!node) {
          node = { name, path, count: 0, children: [] };
          nodes.set(path, node);
          if (parent) parent.children.push(node);
          else roots.push(node);
        }
        node.count += 1;
        parent = node;
      });
  });

  return roots;
};

export const DocumentsView = () => {
  const toast = useToast();
  const [all, setAll] = useState<DocumentSummary[] | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [authorFilter, setAuthorFilter] = useState('');
  const [sortBy, setSortBy] = useState<'title' | 'path' | 'author'>('title');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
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
  useEffect(() => setPage(1), [debounced, selectedFolder, authorFilter, sortBy]);

  const folderTree = useMemo(() => makeFolderTree(all ?? []), [all]);
  const authors = useMemo(
    () => [...new Set((all ?? []).map((document) => document.author))].sort((a, b) => a.localeCompare(b)),
    [all],
  );

  const filtered = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    return (all ?? [])
      .filter((document) => {
        const inFolder =
          !selectedFolder || document.path === selectedFolder || document.path.startsWith(`${selectedFolder}/`);
        const matchesAuthor = !authorFilter || document.author === authorFilter;
        const matchesSearch =
          !q || [document.title, document.path, document.author].some((value) => value.toLowerCase().includes(q));
        return inFolder && matchesAuthor && matchesSearch;
      })
      .sort((a, b) => a[sortBy].localeCompare(b[sortBy], 'he'));
  }, [all, debounced, selectedFolder, authorFilter, sortBy]);

  const pages = Math.max(1, Math.ceil(filtered.length / LIMIT));
  const safePage = Math.min(page, pages);
  const items = filtered.slice((safePage - 1) * LIMIT, safePage * LIMIT);
  const selectedFolderLabel = selectedFolder?.split('/').filter(Boolean).join(' / ') ?? 'כל הקבצים';

  const renderFolder = (folder: FolderNode, depth = 0) => (
    <div className="folder-branch" key={folder.path}>
      <button
        className={`folder-link ${selectedFolder === folder.path ? 'active' : ''}`}
        style={{ paddingInlineStart: `${12 + depth * 15}px` }}
        onClick={() => setSelectedFolder(folder.path)}
        aria-current={selectedFolder === folder.path ? 'page' : undefined}
      >
        <Icon name="folder" size={16} />
        <span className="folder-name" dir="ltr">
          {folder.name}
        </span>
        <small>{folder.count}</small>
      </button>
      {folder.children.map((child) => renderFolder(child, depth + 1))}
    </div>
  );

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
    <section className="library-shell">
      <aside className="folder-sidebar" aria-label="תיקיות מסמכים">
        <button
          className={`folder-link folder-all ${selectedFolder === null ? 'active' : ''}`}
          onClick={() => setSelectedFolder(null)}
          aria-current={selectedFolder === null ? 'page' : undefined}
        >
          <Icon name="folder" size={17} />
          <span>כל המסמכים</span>
          <small>{all?.length ?? 0}</small>
        </button>
        <div className="folder-sidebar-heading">
          <span>קטגוריות ותיקיות</span>
          <span className="folder-total">{folderTree.length}</span>
        </div>
        <div className="folder-tree">
          {folderTree.map((folder) => renderFolder(folder))}
          {all?.length === 0 && <p className="folder-empty muted small">תיקיות יופיעו עם הוספת מסמכים.</p>}
        </div>
        <div className="sidebar-summary">
          <span className="sidebar-summary-icon">
            <Icon name="file" size={16} />
          </span>
          <div>
            <strong>{all?.length ?? 0} מסמכים</strong>
            <span className="muted small">בספרייה</span>
          </div>
        </div>
      </aside>

      <div className="library-main">
        <div className="library-heading">
          <div>
            <div className="breadcrumb">
              <button onClick={() => setSelectedFolder(null)}>כל המסמכים</button>
              {selectedFolder && <span aria-hidden="true">/</span>}
              {selectedFolder && <span dir="ltr">{selectedFolderLabel}</span>}
            </div>
            <h3>
              {selectedFolder
                ? selectedFolder.split('/').filter(Boolean)[selectedFolder.split('/').filter(Boolean).length - 1]
                : 'כל הקבצים'}
            </h3>
            <p className="muted small">
              {filtered.length} מסמכים <span aria-hidden="true">·</span> {folderTree.length} קטגוריות
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => setEditing('new')}>
            <Icon name="plus" size={18} /> מסמך חדש
          </button>
        </div>

        <div className="library-toolbar">
          <div className="library-search search">
            <Icon name="search" size={18} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="חיפוש קבצים ותיקיות"
              aria-label="חיפוש מסמכים"
            />
          </div>
          <label className="toolbar-select">
            <Icon name="user" size={16} />
            <select value={authorFilter} onChange={(e) => setAuthorFilter(e.target.value)} aria-label="סינון לפי כותב">
              <option value="">כל הכותבים</option>
              {authors.map((author) => (
                <option key={author} value={author}>
                  {author}
                </option>
              ))}
            </select>
          </label>
          <label className="toolbar-select sort-select">
            <Icon name="sort" size={16} />
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} aria-label="מיון מסמכים">
              <option value="title">לפי כותרת</option>
              <option value="path">לפי נתיב</option>
              <option value="author">לפי כותב</option>
            </select>
          </label>
          <div className="view-toggle" role="group" aria-label="תצוגת מסמכים">
            <button
              className={viewMode === 'grid' ? 'active' : ''}
              onClick={() => setViewMode('grid')}
              aria-label="תצוגת רשת"
              aria-pressed={viewMode === 'grid'}
            >
              <Icon name="grid" size={17} />
            </button>
            <button
              className={viewMode === 'list' ? 'active' : ''}
              onClick={() => setViewMode('list')}
              aria-label="תצוגת רשימה"
              aria-pressed={viewMode === 'list'}
            >
              <Icon name="list" size={17} />
            </button>
          </div>
          <button className="icon-btn refresh-button" onClick={load} aria-label="רענון מסמכים" title="רענון מסמכים">
            <Icon name="refresh" size={17} />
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
        <div className={`grid document-grid ${viewMode === 'list' ? 'is-list' : ''} ${loading ? 'dim' : ''}`}>
          {items.map((d) => (
            <article key={d.id} className={`card document-card ${viewMode === 'list' ? 'document-row' : ''}`} onDoubleClick={() => open(d, 'view')}>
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
                  <button className="icon-btn" title="צפייה" aria-label="צפייה" disabled={busyId === d.id} onClick={() => open(d, 'view')}>
                    <Icon name="eye" />
                  </button>
                  <button className="icon-btn" title="עריכה" aria-label="עריכה" disabled={busyId === d.id} onClick={() => open(d, 'edit')}>
                    <Icon name="edit" />
                  </button>
                  <button className="icon-btn" title="הורדת PDF" aria-label="הורדת PDF" onClick={() => pdf(d)}>
                    <Icon name="download" />
                  </button>
                  <button className="icon-btn danger" title="מחיקה" aria-label="מחיקה" onClick={() => setDeleting(d)}>
                    <Icon name="trash" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Pagination page={safePage} limit={LIMIT} total={filtered.length} onPage={setPage} />
      </div>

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
