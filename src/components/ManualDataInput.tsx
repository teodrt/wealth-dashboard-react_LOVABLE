import React, { useState, useCallback, useMemo } from 'react';
import { Plus, Calendar, DollarSign, Building2, Trash2 } from 'lucide-react';
import GlassCard from './GlassCard';
import { useDataStore } from '../store/dataStore';
import { CATEGORIES, CategoryId } from '../config/categories';
import { formatCurrencyEU } from '../lib/format';
import { selectAvailableSubs } from '../selectors/portfolio';

interface ManualEntry {
  id: string;
  date: string;
  category: CategoryId;
  subcategory: string;
  value: number;
}

const ManualDataInput = React.memo(function ManualDataInput() {
  const { raw, setRaw } = useDataStore();
  const [entries, setEntries] = useState<ManualEntry[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);

  // Get available subcategories from existing data based on selected category
  const getAvailableSubcategories = useCallback((category: CategoryId) => {
    return selectAvailableSubs(raw, category);
  }, [raw]);

  // Get the latest month from existing data to suggest next month
  const getNextMonth = useCallback(() => {
    if (raw.length === 0) {
      const now = new Date();
      return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    }
    
    const latestMonth = raw
      .map(r => r.date.slice(0, 7))
      .sort((a, b) => a.localeCompare(b))
      .pop() as string;
    
    const [year, month] = latestMonth.split('-');
    const nextDate = new Date(parseInt(year), parseInt(month), 1);
    nextDate.setMonth(nextDate.getMonth() + 1);
    
    return `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}`;
  }, [raw]);

  const addNewEntry = useCallback(() => {
    // Get first available category and its first subcategory
    const firstCategory = CATEGORIES[0].id;
    const availableSubs = getAvailableSubcategories(firstCategory);
    
    const newEntry: ManualEntry = {
      id: `manual_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      date: getNextMonth() + '-01',
      category: firstCategory,
      subcategory: availableSubs[0] || '',
      value: 0
    };
    setEntries(prev => [...prev, newEntry]);
  }, [getNextMonth, getAvailableSubcategories]);

  const updateEntry = useCallback((id: string, field: keyof ManualEntry, value: string | number) => {
    setEntries(prev => prev.map(entry => {
      if (entry.id === id) {
        const updatedEntry = { ...entry, [field]: value };
        // If category changed, reset subcategory to first available option
        if (field === 'category') {
          const availableSubcategories = getAvailableSubcategories(value as CategoryId);
          updatedEntry.subcategory = availableSubcategories[0] || '';
        }
        return updatedEntry;
      }
      return entry;
    }));
  }, [getAvailableSubcategories]);

  const removeEntry = useCallback((id: string) => {
    setEntries(prev => prev.filter(entry => entry.id !== id));
  }, []);

  const saveEntries = useCallback(() => {
    if (entries.length === 0) return;

    const newPositions = entries.map(entry => ({
      date: entry.date,
      account: entry.subcategory,
      category: entry.category,
      assetClass: 'Manual Entry',
      currency: 'EUR',
      value: entry.value
    }));

    // Add to existing data
    setRaw([...raw, ...newPositions]);
    
    // Clear entries
    setEntries([]);
    setIsExpanded(false);
  }, [entries, raw, setRaw]);

  const totalValue = entries.reduce((sum, entry) => sum + entry.value, 0);
  const hasValidEntries = entries.length > 0 && entries.every(e => e.subcategory && e.value > 0);

  return (
    <GlassCard className="manual-input-card">
      <div className="manual-input-header">
        <h3>
          <Plus size={20} />
          Add Future Data
        </h3>
        <p className="manual-input-description">
          Add new portfolio values for future months. All data will be integrated with existing charts and categories.
        </p>
      </div>

      <div className="manual-input-actions">
        <button
          className="btn btn-primary"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <Plus size={16} />
          {isExpanded ? 'Hide' : 'Add'} Manual Entries
        </button>
        
        {isExpanded && (
          <button
            className="btn btn-secondary"
            onClick={addNewEntry}
          >
            <Plus size={16} />
            New Entry
          </button>
        )}
      </div>

      {isExpanded && (
        <div className="manual-input-content">
          {entries.length === 0 ? (
            <div className="manual-input-empty">
              <Calendar size={48} />
              <p>No entries yet. Click "New Entry" to start adding data.</p>
            </div>
          ) : (
            <>
              <div className="manual-entries-list">
                {entries.map((entry, index) => (
                  <div key={entry.id} className="manual-entry">
                    <div className="entry-number">#{index + 1}</div>
                    
                    <div className="entry-fields">
                      <div className="field-group">
                        <label>
                          <Calendar size={14} />
                          Date
                        </label>
                        <input
                          type="month"
                          value={entry.date.slice(0, 7)}
                          onChange={(e) => updateEntry(entry.id, 'date', e.target.value + '-01')}
                          className="field-input"
                        />
                      </div>

                      <div className="field-group">
                        <label>
                          <Building2 size={14} />
                          Category
                        </label>
                        <select
                          value={entry.category}
                          onChange={(e) => updateEntry(entry.id, 'category', e.target.value as CategoryId)}
                          className="field-select"
                        >
                          {CATEGORIES.map(cat => (
                            <option key={cat.id} value={cat.id}>
                              {cat.emoji} {cat.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="field-group">
                        <label>
                          <Building2 size={14} />
                          Subcategory
                        </label>
                        <select
                          value={entry.subcategory}
                          onChange={(e) => updateEntry(entry.id, 'subcategory', e.target.value)}
                          className="field-select"
                        >
                          {getAvailableSubcategories(entry.category).map(sub => (
                            <option key={sub} value={sub}>
                              {sub}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="field-group">
                        <label>
                          <DollarSign size={14} />
                          Value (€)
                        </label>
                        <input
                          type="number"
                          value={entry.value || ''}
                          onChange={(e) => updateEntry(entry.id, 'value', parseFloat(e.target.value) || 0)}
                          placeholder="0.00"
                          className="field-input"
                          min="0"
                          step="0.01"
                        />
                      </div>

                      <button
                        className="remove-entry-btn"
                        onClick={() => removeEntry(entry.id)}
                        title="Remove entry"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="manual-input-summary">
                <div className="summary-stats">
                  <div className="stat">
                    <span className="stat-label">Entries:</span>
                    <span className="stat-value">{entries.length}</span>
                  </div>
                  <div className="stat">
                    <span className="stat-label">Total Value:</span>
                    <span className="stat-value">{formatCurrencyEU(totalValue)}</span>
                  </div>
                </div>

                <div className="manual-input-save">
                  <button
                    className="btn btn-success"
                    onClick={saveEntries}
                    disabled={!hasValidEntries}
                  >
                    <Plus size={16} />
                    Save {entries.length} Entr{entries.length === 1 ? 'y' : 'ies'}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </GlassCard>
  );
});

export default ManualDataInput;
