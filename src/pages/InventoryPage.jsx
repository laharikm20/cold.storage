import React, { useEffect, useMemo, useState } from 'react';
import {
  Edit2,
  FilterX,
  Plus,
  Search,
  Trash2,
  Utensils,
} from 'lucide-react';
import { FOOD_CATEGORIES, STORAGE_LOCATIONS } from '../constants/foodData.js';
import { useApp } from '../context/AppContext.jsx';
import { formatDisplayDate, formatRemainingDaysLabel } from '../utils/dateUtils.js';
import { CategoryIcon, FreshBasketIllustration } from '../components/common/FoodIllustrations.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { ConfirmModal } from '../components/common/ConfirmModal.jsx';
import { InventoryModal } from '../components/inventory/InventoryModal.jsx';
import { ConsumeModal } from '../components/inventory/ConsumeModal.jsx';

export function InventoryPage() {
  const {
    enrichedInventory,
    addItemModalTrigger,
    addFoodItem,
    updateFoodItem,
    deleteFoodItem,
    consumeFoodItem,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [consumingItem, setConsumingItem] = useState(null);

  // Open modal automatically when "+ Add Food Item" is clicked from Header or Dashboard
  useEffect(() => {
    if (addItemModalTrigger > 0) {
      setEditingItem(null);
      setModalOpen(true);
    }
  }, [addItemModalTrigger]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return enrichedInventory.filter((item) => {
      if (query) {
        const hay = `${item.name} ${item.category} ${item.storageLocation} ${item.notes || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (locationFilter !== 'All' && item.storageLocation !== locationFilter) return false;
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      return true;
    });
  }, [enrichedInventory, searchQuery, categoryFilter, locationFilter, statusFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    categoryFilter !== 'All' ||
    locationFilter !== 'All' ||
    statusFilter !== 'All';

  const clearFilters = () => {
    setSearchQuery('');
    setCategoryFilter('All');
    setLocationFilter('All');
    setStatusFilter('All');
  };

  const handleOpenAdd = () => {
    setEditingItem(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setModalOpen(true);
  };

  const handleSave = (payload) => {
    if (editingItem) {
      updateFoodItem(editingItem.id, payload);
    } else {
      addFoodItem(payload);
    }
  };

  return (
    <div>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Food Stock & Cold Storage Batches</h2>
            <p className="card-desc">
              Showing {filteredItems.length} of {enrichedInventory.length} stored batches · Auto-saved in localStorage
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={handleOpenAdd}>
            <Plus size={16} />
            <span>Add Food Item</span>
          </button>
        </div>

        {/* Search & Filters */}
        <div className="filter-bar">
          <div className="search-input-wrap">
            <Search size={16} className="search-input-icon" />
            <input
              type="search"
              className="input with-icon"
              placeholder="Search food name, notes, or storage..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search inventory"
            />
          </div>

          <select
            className="select filter-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="All">All Categories</option>
            {FOOD_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            className="select filter-select"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            aria-label="Filter by storage location"
          >
            <option value="All">All Locations</option>
            {STORAGE_LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            className="select filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by expiry status"
          >
            <option value="All">All Statuses</option>
            <option value="Fresh">Fresh</option>
            <option value="Use Soon">Use Soon</option>
            <option value="Urgent">Urgent</option>
            <option value="Expired">Expired</option>
          </select>

          {hasActiveFilters && (
            <button type="button" className="btn btn-beige btn-sm" onClick={clearFilters}>
              <FilterX size={15} />
              <span>Clear</span>
            </button>
          )}
        </div>

        {/* Inventory Table */}
        {filteredItems.length === 0 ? (
          <div className="empty-state">
            <FreshBasketIllustration />
            <h4>No matching food batches found</h4>
            <p>
              {hasActiveFilters
                ? 'Try clearing or adjusting your search and filters.'
                : 'Click "Add Food Item" to start tracking perishable stock.'}
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Food Item</th>
                  <th>Category</th>
                  <th>Quantity</th>
                  <th>Storage Location</th>
                  <th>Purchase Date</th>
                  <th>Shelf Life</th>
                  <th>Est. Use-By Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="food-cell">
                        <div className="food-avatar">
                          <CategoryIcon category={item.category} size={18} />
                        </div>
                        <div>
                          <div className="food-name">{item.name}</div>
                          {item.notes && <div className="food-meta">{item.notes}</div>}
                        </div>
                      </div>
                    </td>
                    <td>{item.category}</td>
                    <td className="tabular-nums">
                      <strong>
                        {item.quantity} {item.unit}
                      </strong>
                    </td>
                    <td>{item.storageLocation}</td>
                    <td className="tabular-nums">{formatDisplayDate(item.purchaseDate)}</td>
                    <td className="tabular-nums">{item.shelfLifeDays} days</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{formatDisplayDate(item.useByDate)}</div>
                      <div className="food-meta">{formatRemainingDaysLabel(item.remainingDays)}</div>
                    </td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button
                          type="button"
                          className="btn btn-beige btn-sm"
                          onClick={() => setConsumingItem(item)}
                          title="Record kitchen usage"
                        >
                          <Utensils size={13} />
                          <span>Use</span>
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => handleOpenEdit(item)}
                          title={`Edit ${item.name}`}
                          aria-label={`Edit ${item.name}`}
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn danger"
                          onClick={() => setDeletingItem(item)}
                          title={`Delete ${item.name}`}
                          aria-label={`Delete ${item.name}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <InventoryModal
        open={modalOpen}
        editingItem={editingItem}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
      />

      <ConsumeModal
        item={consumingItem}
        onClose={() => setConsumingItem(null)}
        onConfirmConsume={consumeFoodItem}
      />

      <ConfirmModal
        open={Boolean(deletingItem)}
        title="Delete Food Item"
        message={
          deletingItem
            ? `Remove "${deletingItem.name}" (${deletingItem.quantity} ${deletingItem.unit}) from inventory?`
            : ''
        }
        confirmLabel="Delete Item"
        onConfirm={() => {
          if (deletingItem) deleteFoodItem(deletingItem.id);
          setDeletingItem(null);
        }}
        onCancel={() => setDeletingItem(null)}
      />
    </div>
  );
}
