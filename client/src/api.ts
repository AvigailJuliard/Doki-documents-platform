export type DocumentSummary = {
  id: string;
  author: string;
  path: string;
  title: string;
};

export type DocumentItem = DocumentSummary & {
  content: string;
  createdAt?: string;
  lastUpdatedAt?: string;
  lastUpdatedBy?: string;
};

export type OperationType = 'CREATE' | 'UPDATE' | 'DELETE';

export type HistoryItem = {
  user: string;
  documentId: string;
  documentPath: string;
  documentAuthor: string;
  timestamp: string;
  operationType: OperationType;
};

export type Page<T> = { items: T[]; total: number; page: number; limit: number; totalPages: number };

export type DocumentInput = { path: string; title: string; content: string };

export class ApiError extends Error {
  status: number;
  details?: { field: string; message: string }[];
  constructor(message: string, status: number, details?: { field: string; message: string }[]) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const USER_KEY = 'doki.userId';

export const getUserId = (): string => {
  try {
    return localStorage.getItem(USER_KEY) || 'user-1';
  } catch {
    return 'user-1';
  }
};

export const setUserId = (id: string) => {
  try {
    localStorage.setItem(USER_KEY, id);
  } catch {
    /* ignore */
  }
};

const headers = (json = false): HeadersInit => ({
  'X-User-Id': getUserId(),
  ...(json ? { 'Content-Type': 'application/json' } : {}),
});

const toQuery = (params: Record<string, string | number | undefined>) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') q.set(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : '';
};

async function request<T>(url: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new ApiError('לא ניתן להתחבר לשרת. ודאו שהשרת רץ על פורט 3000.', 0);
  }
  if (!res.ok) {
    let body: any = null;
    try {
      body = await res.json();
    } catch {
      /* not json */
    }
    const message = body?.message || body?.error?.message || body?.error || `שגיאה ${res.status}`;
    throw new ApiError(typeof message === 'string' ? message : `שגיאה ${res.status}`, res.status, body?.details ?? body?.error?.details);
  }
  const text = await res.text();
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new ApiError('השרת החזיר תשובה לא תקינה. ודאו שהשרת רץ ושהכתובת /api מנותבת אליו.', res.status);
  }
}

const normaliseId = <T extends Record<string, any>>(raw: T): T & { id: string } => ({
  ...raw,
  id: String(raw.id ?? raw._id ?? ''),
});

export const documentsApi = {
  // The server returns a plain array of summaries (no content), filtered by optional pathPrefix/author.
  async list(): Promise<DocumentSummary[]> {
    const raw = await request<any>('/api/documents', { headers: headers() });
    const list: any[] = Array.isArray(raw) ? raw : raw?.data ?? [];
    return list.map(normaliseId) as DocumentSummary[];
  },
  async get(id: string): Promise<DocumentItem> {
    return normaliseId(await request<any>(`/api/documents/${id}`, { headers: headers() }));
  },
  async create(input: DocumentInput): Promise<DocumentItem> {
    return normaliseId(
      await request<any>('/api/documents', {
        method: 'POST',
        headers: headers(true),
        body: JSON.stringify(input),
      }),
    );
  },
  async update(id: string, input: Partial<DocumentInput>): Promise<DocumentItem> {
    return normaliseId(
      await request<any>(`/api/documents/${id}`, {
        method: 'PUT',
        headers: headers(true),
        body: JSON.stringify(input),
      }),
    );
  },
  async remove(id: string): Promise<void> {
    await request<unknown>(`/api/documents/${id}`, { method: 'DELETE', headers: headers() });
  },
  async downloadPdf(doc: { id: string; title: string }): Promise<void> {
    const res = await fetch(`/api/documents/${doc.id}/pdf`, { headers: headers() });
    if (!res.ok) throw new ApiError('יצירת ה-PDF נכשלה', res.status);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.title || 'document'}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};

export const historyApi = {
  async list(p: {
    page: number;
    limit: number;
    operationType?: string;
    pathPrefix?: string;
    user?: string;
  }): Promise<Page<HistoryItem>> {
    const raw = await request<any>(
      `/api/history${toQuery({
        page: p.page,
        limit: p.limit,
        operationType: p.operationType,
        pathPrefix: p.pathPrefix,
        user: p.user,
      })}`,
      { headers: headers() },
    );
    return {
      items: raw?.data ?? [],
      total: Number(raw?.totalItems ?? 0),
      page: Number(raw?.page ?? p.page),
      limit: Number(raw?.limit ?? p.limit),
      totalPages: Number(raw?.totalPages ?? 1),
    };
  },
  async clear(): Promise<number> {
    const res = await request<{ deletedCount?: number }>('/api/history', {
      method: 'DELETE',
      headers: headers(),
    });
    return res?.deletedCount ?? 0;
  },
};
