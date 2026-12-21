import React, { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, X } from 'lucide-react';
import {
  CATEGORY_SHELF_LIFE_HINTS,
  FOOD_CATEGORIES,
  MEASUREMENT_UNITS,
  STORAGE_LOCATIONS,
} from '../../constants/foodData.js';
import {
  calculateUseByDate,
  formatDisplayDate,
  formatRemainingDaysLabel,
  getExpiryStatus,
  getRemainingDays,
  getTodayISO,
} from '../../utils/dateUtils.js';
import { StatusBadge } from '../common/StatusBadge.jsx';

export function InventoryModal({ open, editingItem, onClose, onSave }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState(FOOD_CATEGORIES[0]);
  const [quantity, setQuantity] = useState('5');
  const [unit, setUnit] = useState(MEASUREMENT_UNITS[0]);
  const [purchaseDate, setPurchaseDate] = useState(getTodayISO());
  const [storageLocation, setStorageLocation] = useState(STORAGE_LOCATIONS[0]);
  const [shelfLifeDays, setShelfLifeDays] = useState('7');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setName(editingItem.name || '');
      setCategory(editingItem.category || FOOD_CATEGORIES[0]);
      setQuantity(String(editingItem.quantity ?? ''));
      setUnit(editingItem.unit || MEASUREMENT_UNITS[0]);
      setPurchaseDate(editingItem.purchaseDate || getTodayISO());
      setStorageLocation(editingItem.storageLocation || STORAGE_LOCATIONS[0]);
      setShelfLifeDays(String(editingItem.shelfLifeDays ?? '7'));
      setNotes(editingItem.notes || '');
    } else {
      setName('');
      setCategory('Dairy');
      setQuantity('5');
      setUnit('kg');
      setPurchaseDate(getTodayISO());
      setStorageLocation(STORAGE_LOCATIONS[0]);
      setShelfLifeDays(String(CATEGORY_SHELF_LIFE_HINTS.Dairy));
      setNotes('');
    }
    setErrors({});
  }, [editingItem, open]);

  const previewUseByDate = useMemo(() => {
    const days = Number(shelfLifeDays);
    if (!purchaseDate || Number.isNaN(days) || days < 0) return '';
    return calculateUseByDate(purchaseDate, days);
  }, [purchaseDate, shelfLifeDays]);

  const previewRemainingDays = useMemo(() => {
    if (!previewUseByDate) return null;
    return getRemainingDays(previewUseByDate);
  }, [previewUseByDate]);

  const previewStatus = useMemo(() => {
    if (previewRemainingDays === null) return null;
    return getExpiryStatus(previewRemainingDays);
  }, [previewRemainingDays]);

  if (!open) return null;

  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory);
    if (!editingItem && CATEGORY_SHELF_LIFE_HINTS[nextCategory]) {
      setShelfLifeDays(String(CATEGORY_SHELF_LIFE_HINTS[nextCategory]));
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Food name is required.';
    const qtyNum = Number(quantity);
    if (!quantity || Number.isNaN(qtyNum) || qtyNum <= 0) {
      nextErrors.quantity = 'Enter a quantity greater than 0.';
    }
    if (!purchaseDate) nextErrors.purchaseDate = 'Purchase date is required.';
    const lifeNum = Number(shelfLifeDays);
    if (shelfLifeDays === '' || Number.isNaN(lifeNum) || lifeNum < 0) {
      nextErrors.shelfLifeDays = 'Shelf life must be 0 or more days.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSave({
      name,
      category,
      quantity: Number(quantity),
      unit,
      purchaseDate,
      storageLocation,
      shelfLifeDays: Math.round(Number(shelfLifeDays)),
      notes,
    });
    onClose();
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="inventory-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h3 id="inventory-modal-title" className="card-title">
              {editingItem ? 'Edit Food Batch' : 'Add Food Item to Cold Storage'}
            </h3>
            <p className="card-desc">
              Estimated use-by date calculates automatically from purchase date & shelf life.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-group full">
                <label className="form-label" htmlFor="food-name-input">
                  Food Name *
                </label>
                <input
                  id="food-name-input"
                  className="input"
                  type="text"
                  placeholder="e.g., Fresh Whole Milk, Chicken Breast, Baby Spinach"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="food-category-select">
                  Category *
                </label>
                <select
                  id="food-category-select"
                  className="select"
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                >
                  {FOOD_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="storage-location-select">
                  Storage Location *
                </label>
                <select
                  id="storage-location-select"
                  className="select"
                  value={storageLocation}
                  onChange={(e) => setStorageLocation(e.target.value)}
                >
                  {STORAGE_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="food-qty-input">
                  Quantity *
                </label>
                <input
                  id="food-qty-input"
                  className="input"
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
                {errors.quantity && <span className="form-error">{errors.quantity}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="food-unit-select">
                  Unit *
                </label>
                <select
                  id="food-unit-select"
                  className="select"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                >
                  {MEASUREMENT_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="purchase-date-input">
                  Purchase Date *
                </label>
                <input
                  id="purchase-date-input"
                  className="input"
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                />
                {errors.purchaseDate && <span className="form-error">{errors.purchaseDate}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="shelf-life-input">
                  Estimated Shelf Life (Days) *
                </label>
                <input
                  id="shelf-life-input"
                  className="input"
                  type="number"
                  min="0"
                  max="730"
                  value={shelfLifeDays}
                  onChange={(e) => setShelfLifeDays(e.target.value)}
                />
                {errors.shelfLifeDays ? (
                  <span className="form-error">{errors.shelfLifeDays}</span>
                ) : (
                  <span className="form-hint">
                    Suggested for {category}: {CATEGORY_SHELF_LIFE_HINTS[category] || 5} days
                  </span>
                )}
              </div>

              <div className="form-group full">
                <div className="computed-preview-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <CalendarCheck size={20} color="var(--forest-700)" />
                    <div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>
                        AUTO-CALCULATED ESTIMATED USE-BY DATE
                      </div>
                      <div style={{ fontWeight: 700, color: 'var(--forest-900)', fontSize: '15px' }}>
                        {previewUseByDate ? formatDisplayDate(previewUseByDate) : 'Enter valid date & days'}
                        {previewRemainingDays !== null && (
                          <span style={{ fontWeight: 500, color: 'var(--text-secondary)', marginLeft: '8px', fontSize: '13px' }}>
                            ({formatRemainingDaysLabel(previewRemainingDays)})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {previewStatus && <StatusBadge status={previewStatus} />}
                </div>
              </div>

              <div className="form-group full">
                <label className="form-label" htmlFor="food-notes-input">
                  Batch / Kitchen Notes (Optional)
                </label>
                <input
                  id="food-notes-input"
                  className="input"
                  type="text"
                  placeholder="e.g., Hostel breakfast counter, Vendor Lot #4"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {editingItem ? 'Save Changes' : 'Add Food Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
