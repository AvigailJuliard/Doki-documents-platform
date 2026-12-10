import { FormEvent, useState } from 'react';
import { ApiError, DocumentInput, DocumentItem, documentsApi } from '../api';
import { Icon, Modal, useToast } from './ui';

export const DocumentForm = ({
  doc,
  onClose,
  onSaved,
}: {
  doc?: DocumentItem;
  onClose: () => void;
  onSaved: () => void;
}) => {
  const toast = useToast();
  const [values, setValues] = useState<DocumentInput>({
    path: doc?.path ?? '/',
    title: doc?.title ?? '',
    content: doc?.content ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (k: keyof DocumentInput) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!values.path.trim()) local.path = 'שדה חובה';
    if (!values.title.trim()) local.title = 'שדה חובה';
    setErrors(local);
    if (Object.keys(local).length) return;

    setSaving(true);
    try {
      if (doc) await documentsApi.update(doc.id, values);
      else await documentsApi.create(values);
      toast('success', doc ? 'המסמך עודכן בהצלחה' : 'המסמך נוצר בהצלחה');
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.details?.length) {
        setErrors(Object.fromEntries(err.details.map((d) => [d.field, d.message])));
      }
      toast('error', err instanceof Error ? err.message : 'שגיאה בשמירה');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={doc ? 'עריכת מסמך' : 'מסמך חדש'} onClose={onClose} wide>
      <form onSubmit={submit} className="form" noValidate>
        <div className="form-row">
          <label className="field">
            <span>כותרת</span>
            <input value={values.title} onChange={set('title')} placeholder="למשל: סיכום פגישה" autoFocus />
            {errors.title && <small className="err">{errors.title}</small>}
          </label>
          <label className="field">
            <span>נתיב</span>
            <input value={values.path} onChange={set('path')} placeholder="/projects/notes" dir="ltr" />
            {errors.path && <small className="err">{errors.path}</small>}
          </label>
        </div>
        <label className="field">
          <span>תוכן</span>
          <textarea value={values.content} onChange={set('content')} rows={10} placeholder="כתבו כאן את תוכן המסמך…" />
          {errors.content && <small className="err">{errors.content}</small>}
        </label>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            ביטול
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Icon name="check" size={16} /> {saving ? 'שומר…' : 'שמירה'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
