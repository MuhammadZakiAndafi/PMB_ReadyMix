import React, { useState } from 'react';
import { Search, Filter, X, ChevronDown } from 'lucide-react';

/**
 * Reusable TableFilter component
 * @param {Object} props
 * @param {string} props.searchValue - Current search value
 * @param {function} props.onSearchChange - Search change handler
 * @param {string} props.searchPlaceholder - Search input placeholder
 * @param {Array} props.filters - Array of filter configs: { key, label, options: [{value, label}], value, onChange }
 * @param {string} props.dateFrom - Date from value
 * @param {function} props.onDateFromChange
 * @param {string} props.dateTo - Date to value
 * @param {function} props.onDateToChange
 * @param {boolean} props.showDateFilter - Whether to show date range filter (default true)
 * @param {function} props.onReset - Reset all filters
 */
export default function TableFilter({
    searchValue = '',
    onSearchChange,
    searchPlaceholder = 'Cari berdasarkan ID, nama, atau proyek...',
    filters = [],
    dateFrom = '',
    onDateFromChange,
    dateTo = '',
    onDateToChange,
    showDateFilter = true,
    onReset
}) {
    const [expanded, setExpanded] = useState(false);
    const hasActiveFilters = searchValue || dateFrom || dateTo || filters.some(f => f.value);

    return (
        <div className="mb-6">
            {/* Search Bar + Toggle */}
            <div className="flex gap-3 items-center">
                <div className="flex-1 relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                        type="text"
                        value={searchValue}
                        onChange={e => onSearchChange(e.target.value)}
                        placeholder={searchPlaceholder}
                        className="w-full pl-11 pr-4 py-3 border-2 border-gray-200 rounded-xl bg-white text-sm font-bold text-gray-900 focus:outline-none focus:border-amber-500 transition-colors placeholder:text-gray-400 placeholder:font-medium"
                    />
                    {searchValue && (
                        <button onClick={() => onSearchChange('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                            <X className="w-4 h-4" />
                        </button>
                    )}
                </div>
                <button
                    onClick={() => setExpanded(!expanded)}
                    className={`flex items-center gap-2 px-5 py-3 rounded-xl border-2 text-xs font-black uppercase tracking-widest transition-all ${expanded || hasActiveFilters
                        ? 'bg-amber-50 border-amber-400 text-amber-800'
                        : 'bg-white border-gray-200 text-gray-600 hover:border-gray-400'}`}
                >
                    <Filter className="w-4 h-4" />
                    Filter
                    <ChevronDown className={`w-3 h-3 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                </button>
                {hasActiveFilters && (
                    <button
                        onClick={onReset}
                        className="flex items-center gap-1 px-4 py-3 rounded-xl border-2 border-red-200 bg-red-50 text-red-600 text-xs font-black uppercase tracking-widest hover:bg-red-100 transition-all"
                    >
                        <X className="w-3 h-3" /> Reset
                    </button>
                )}
            </div>

            {/* Expanded Filter Panel */}
            {expanded && (
                <div className="mt-3 p-4 bg-gray-50 border-2 border-gray-200 rounded-xl animate-fade-in">
                    <div className="flex flex-wrap gap-4 items-end">
                        {/* Date Range */}
                        {showDateFilter && (
                            <div className="flex gap-3 items-end">
                                <div>
                                    <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Dari Tanggal</label>
                                    <input
                                        type="date"
                                        value={dateFrom}
                                        onChange={e => onDateFromChange(e.target.value)}
                                        className="px-3 py-2 border-2 border-gray-200 rounded-lg text-sm font-bold text-gray-900 bg-white focus:outline-none focus:border-amber-500 transition-colors"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Sampai Tanggal</label>
                                    <input
                                        type="date"
                                        value={dateTo}
                                        onChange={e => onDateToChange(e.target.value)}
                                        className="px-3 py-2 border-2 border-gray-200 rounded-lg text-sm font-bold text-gray-900 bg-white focus:outline-none focus:border-amber-500 transition-colors"
                                    />
                                </div>
                            </div>
                        )}

                        {/* Dynamic Filters */}
                        {filters.map(filter => (
                            <div key={filter.key}>
                                <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">{filter.label}</label>
                                <select
                                    value={filter.value}
                                    onChange={e => filter.onChange(e.target.value)}
                                    className="px-3 py-2 border-2 border-gray-200 rounded-lg text-sm font-bold text-gray-900 bg-white focus:outline-none focus:border-amber-500 transition-colors min-w-[160px]"
                                >
                                    <option value="">Semua</option>
                                    {filter.options.map(opt => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

/**
 * Apply filters to data array
 * @param {Array} data
 * @param {Object} filterConfig - { search, searchKeys: [], dateFrom, dateTo, dateKey, filters: [{key, value}] }
 */
export function applyFilters(data, filterConfig) {
    let result = [...data];

    // Search filter
    if (filterConfig.search) {
        const q = filterConfig.search.toLowerCase();
        result = result.filter(item =>
            (filterConfig.searchKeys || []).some(key => {
                const val = item[key];
                return val && String(val).toLowerCase().includes(q);
            })
        );
    }

    // Date range filter
    if (filterConfig.dateFrom && filterConfig.dateKey) {
        const from = new Date(filterConfig.dateFrom);
        from.setHours(0, 0, 0, 0);
        result = result.filter(item => {
            const d = new Date(item[filterConfig.dateKey]);
            return d >= from;
        });
    }
    if (filterConfig.dateTo && filterConfig.dateKey) {
        const to = new Date(filterConfig.dateTo);
        to.setHours(23, 59, 59, 999);
        result = result.filter(item => {
            const d = new Date(item[filterConfig.dateKey]);
            return d <= to;
        });
    }

    // Dropdown filters
    if (filterConfig.filters) {
        for (const f of filterConfig.filters) {
            if (f.value) {
                result = result.filter(item => String(item[f.key]) === String(f.value));
            }
        }
    }

    return result;
}
