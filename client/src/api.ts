export type DocumentItem = {
  id: string;
  path: string;
  title: string;
  content: string;
  createdAt?: string;
  updatedAt?: string;
  [key: string]: unknown;
};

export type HistoryItem = {
  id: string;
  action: string;
  documentId?: string;
  userId?: string;
  timestamp?: string;
  [key: string]: unknown;
};

export type Page<T> = { items: T[]; total: number; page: number; limit: number };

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
  return (text ? JSON.parse(text) : undefined) as T;
}

// The server shape may be an array or a wrapper object; normalise it.
const normaliseId = <T extends Record<string, any>>(raw: T): T & { id: string } => ({
  ...raw,
  id: String(raw.id ?? raw._id ?? ''),
});

const normalisePage = <T extends Record<string, any>>(raw: any, page: number, limit: number): Page<T> => {
  const list: any[] = Array.isArray(raw)
    ? raw
    : raw?.items ?? raw?.data ?? raw?.documents ?? raw?.history ?? raw?.results ?? [];
  const total = Number(raw?.total ?? raw?.totalCount ?? raw?.pagination?.total ?? list.length);
  return {
    items: list.map(normaliseId) as unknown as T[],
    total,
    page: Number(raw?.page ?? raw?.pagination?.page ?? page),
    limit: Number(raw?.limit ?? raw?.pagination?.limit ?? limit),
  };
};

export const documentsApi = {
  async list(p: { page: number; limit: number; search?: string }): Promise<Page<DocumentItem>> {
    const raw = await request<any>(
      `/api/documents${toQuery({ page: p.page, limit: p.limit, search: p.search })}`,
      { headers: headers() },
    );
    return normalisePage<DocumentItem>(raw, p.page, p.limit);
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
  async downloadPdf(doc: DocumentItem): Promise<void> {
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
  async list(p: { page: number; limit: number; action?: string; documentId?: string }): Promise<Page<HistoryItem>> {
    const raw = await request<any>(
      `/api/history${toQuery({ page: p.page, limit: p.limit, action: p.action, documentId: p.documentId })}`,
      { headers: headers() },
    );
    return normalisePage<HistoryItem>(raw, p.page, p.limit);
  },
  async clear(): Promise<number> {
    const res = await request<{ deletedCount?: number }>('/api/history', {
      method: 'DELETE',
      headers: headers(),
    });
    return res?.deletedCount ?? 0;
  },
};
