import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { ItemCard } from '../components/ItemCard';
import { AppPage, ITEM_CATEGORIES, ItemCategory, ItemReport, ReportType } from '../types/foundly';

interface BrowsePageProps {
  items: ItemReport[];
  loading: boolean;
  onSelectItem: (item: ItemReport) => void;
  onNavigate: (page: AppPage) => void;
}

export function BrowsePage({ items, loading, onSelectItem, onNavigate }: BrowsePageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ReportType>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ItemCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'recovered'>('all');

  const filteredItems = useMemo(() => {
    const queryText = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== 'all' && item.reportType !== typeFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;

      if (!queryText) return true;
      return (
        item.itemName.toLowerCase().includes(queryText) ||
        item.description.toLowerCase().includes(queryText) ||
        item.location.toLowerCase().includes(queryText) ||
        item.colour.toLowerCase().includes(queryText)
      );
    });
  }, [items, searchQuery, typeFilter, categoryFilter, statusFilter]);

  const clearFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setStatusFilter('all');
  };

  return (
    <div className="py-10 sm:py-12 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
              Browse Campus Items
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Search live lost and found reports across campus. Click any item to inspect details, smart matches, or submit a claim.
            </p>
          </div>
          <div className="text-sm font-medium text-slate-600 tabular-nums shrink-0">
            Showing {filteredItems.length} of {items.length} reports
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="bg-white border border-indigo-100 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {/* Search input */}
            <div className="lg:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by item name, description, colour, or location..."
                aria-label="Search campus items"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            {/* Report type segmented control */}
            <div className="lg:col-span-3 flex items-center gap-1 p-1 bg-[#f3f0ff] rounded-xl">
              {(['all', 'lost', 'found'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(type)}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    typeFilter === type
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {type === 'all' ? 'All' : type === 'lost' ? 'Lost' : 'Found'}
                </button>
              ))}
            </div>

            {/* Category select */}
            <div className="lg:col-span-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | ItemCategory)}
                aria-label="Filter by category"
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="all">All Categories</option>
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Status select */}
            <div className="lg:col-span-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'recovered')}
                aria-label="Filter by status"
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="recovered">Recovered</option>
              </select>
            </div>
          </div>
        </div>

        {/* Results */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="bg-white border border-indigo-100 rounded-2xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-indigo-50" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-1/2 bg-slate-100 rounded" />
                  <div className="h-5 w-3/4 bg-slate-200 rounded" />
                  <div className="h-4 w-full bg-slate-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => (
              <ItemCard key={item.id} item={item} onSelect={onSelectItem} />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-indigo-100 rounded-2xl p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <SlidersHorizontal className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h2 className="text-lg font-bold text-slate-900">
                {items.length === 0 ? 'No items have been reported yet' : 'No matching items found'}
              </h2>
              <p className="text-sm text-slate-600">
                {items.length === 0
                  ? 'Be the first to report a lost or found belonging on campus.'
                  : 'Try adjusting your search keywords or resetting the active filters.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {items.length > 0 ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-4 py-2 text-sm font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl cursor-pointer"
                >
                  Clear All Filters
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('report-lost')}
                  className="px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl cursor-pointer"
                >
                  Report an Item
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
