import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api.js';
import { useToast } from '../Toast.jsx';
import { CHORES_CHANGED, announceChoresChanged } from './choreUtils.js';

// const { chores, loading, error, reload } = useChores();
// Re-loads automatically whenever any chore is changed anywhere in the app.
export function useChores() {
  const [chores, setChores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = () =>
      api('/api/chores')
        .then((data) => { if (active) { setChores(data.chores); setError(''); } })
        .catch((err) => { if (active) setError(err.message); })
        .finally(() => { if (active) setLoading(false); });
    load();
    window.addEventListener(CHORES_CHANGED, load);
    return () => {
      active = false;
      window.removeEventListener(CHORES_CHANGED, load);
    };
  }, []);

  // Re-load every chore widget on screen
  const reload = announceChoresChanged;

  return { chores, loading, error, reload };
}

// const { markDone, busyId } = useMarkDone();
// markDone(chore) -> marks it done and shows a toast with Undo.
export function useMarkDone() {
  const showToast = useToast();
  const [busyId, setBusyId] = useState(null);

  const undo = useCallback(async (chore, logId) => {
    try {
      await api(`/api/chores/logs/${logId}/undo`, { method: 'POST' });
      announceChoresChanged();
      showToast(`${chore.name} is back on your list.`);
    } catch (err) {
      showToast(err.message);
    }
  }, [showToast]);

  const markDone = useCallback(async (chore) => {
    setBusyId(chore.id);
    try {
      const { logId } = await api(`/api/chores/${chore.id}/done`, { method: 'POST' });
      announceChoresChanged();
      showToast(`${chore.name} marked done.`, { actionLabel: 'Undo', onAction: () => undo(chore, logId), duration: 8000 });
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusyId(null);
    }
  }, [showToast, undo]);

  return { markDone, busyId };
}
