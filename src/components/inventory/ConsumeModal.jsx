import React, { useEffect, useState } from 'react';
import { Utensils, X } from 'lucide-react';

export function ConsumeModal({ item, onClose, onConfirmConsume }) {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('Kitchen service prep');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!item) return;
    const defaultAmt = Math.min(Number(item.quantity), Number((item.quantity / 2).toFixed(1)) || item.quantity);
    setAmount(String(defaultAmt));
    setReason('Kitchen service prep');
    setError('');
  }, [item]);

  if (!item) return null;

  const maxQty = Number(item.quantity);

  const handleSubmit = (e) => {
    e.preventDefault();
    const num = Number(amount);
    if (!amount || Number.isNaN(num) || num <= 0) {
      setError('Enter an amount greater than 0.');
      return;
    }
    if (num > maxQty) {
      setError(`Cannot exceed available stock (${maxQty} ${item.unit}).`);
      return;
    }
    onConfirmConsume(item.id, num, reason);
    onClose();
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="consume-modal-title">
      <div className="modal-card compact">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Utensils size={18} color="var(--forest-800)" />
            <h3 id="consume-modal-title" className="card-title">
              Record Stock Usage
            </h3>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="card-beige" style={{ padding: '12px 14px' }}>
              <div style={{ fontWeight: 700, color: 'var(--forest-900)' }}>{item.name}</div>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Available: <strong>{item.quantity} {item.unit}</strong> · {item.storageLocation}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="consume-amount-input">
                Quantity Used ({item.unit})
              </label>
              <input
                id="consume-amount-input"
                className="input"
                type="number"
                step="0.1"
                min="0.1"
                max={maxQty}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <div style={{ display: 'flex', gap: '6px', marginTop: '4px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-beige btn-sm"
                  onClick={() => setAmount(String(Number((maxQty * 0.25).toFixed(2))))}
                >
                  25%
                </button>
                <button
                  type="button"
                  className="btn btn-beige btn-sm"
                  onClick={() => setAmount(String(Number((maxQty * 0.5).toFixed(2))))}
                >
                  50%
                </button>
                <button
                  type="button"
                  className="btn btn-beige btn-sm"
                  onClick={() => setAmount(String(maxQty))}
                >
                  All ({maxQty} {item.unit})
                </button>
              </div>
              {error && <span className="form-error">{error}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="consume-reason-input">
                Usage Note / Meal Service
              </label>
              <input
                id="consume-reason-input"
                className="input"
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., Lunch canteen prep, Hostel dinner"
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Log Usage
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
