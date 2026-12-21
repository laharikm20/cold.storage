import React from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';

export function ToastStack() {
  const { toasts } = useApp();
  if (!toasts.length) return null;

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className="toast">
          {toast.variant === 'success' ? (
            <CheckCircle2 size={16} color="#8CE99A" />
          ) : (
            <Info size={16} color="#B7E4C7" />
          )}
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
