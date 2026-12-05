import { createContext, useCallback, useContext, useState } from 'react';
import { FaCheckCircle } from 'react-icons/fa';
import './ui.css';

const ToastContext = createContext(() => {});

// const showToast = useToast();
// showToast('Groceries added.');
// showToast('Trash marked done.', { actionLabel: 'Undo', onAction: undoFn });
export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const showToast = useCallback((text, { actionLabel, onAction, duration = 5000 } = {}) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, actionLabel, onAction }]);
    setTimeout(() => dismiss(id), duration);
  }, [dismiss]);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className="toast-area" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            <FaCheckCircle className="toast-icon" aria-hidden />
            <span className="toast-text">{t.text}</span>
            {t.actionLabel && (
              <button className="toast-action" onClick={() => { t.onAction?.(); dismiss(t.id); }}>
                {t.actionLabel}
              </button>
            )}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}