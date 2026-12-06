import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, Search, X } from 'lucide-react';
import { ItemCard } from '../components/ItemCard';
import { StatusIndicator, formatShortDate } from '../components/StatusIndicator';
import { usePortal } from '../context/PortalContext';
import { CAMPUS_BUILDINGS, ITEM_CATEGORIES } from '../data/sampleItems';
import { CampusBuilding, ItemCategory, ItemStatus, ReportType } from '../types/portal';

type ViewMode = 'grid' | 'table';
type SortOrder = 'newest' | 'oldest';

export const BrowsePage: React.FC = () => {
  const { items, itemsLoading, itemsError } = usePortal();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [typeFilter, setTypeFilter] = useState<'all' | ReportType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ItemStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ItemCategory>('all');
  const [buildingFilter, setBuildingFilter] = useState<'all' | CampusBuilding>('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((item) => {
        if (typeFilter !== 'all' && item.type !== typeFilter) return false;
        if (statusFilter !== 'all' && item.status !== statusFilter) return false;
        if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
        if (buildingFilter !== 'all' && item.location !== buildingFilter) return false;
        if (q) {
          const haystack = [
            item.id,
            item.itemName,
            item.description,
            item.distinguishingFeatures,
            item.location,
            item.locationDetail,
            item.category,
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        return sortOrder === 'newest' ? diff : -diff;
      });
  }, [items, query, typeFilter, statusFilter, categoryFilter, buildingFilter, sortOrder]);

  const hasActiveFilters =
    query.trim() !== '' ||
    typeFilter !== 'all' ||
    statusFilter !== 'all' ||
    categoryFilter !== 'all' ||
    buildingFilter !== 'all';

  const clearFilters = () => {
    setQuery('');
    setTypeFilter('all');
    setStatusFilter('all');
    setCategoryFilter('all');
    setBuildingFilter('all');
    if (searchParams.has('q')) {
      setSearchParams({});
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#00183A] dark:text-[#E3E2E6]">
            Browse Campus Directory
          </h1>
          <p className="mt-1.5 text-sm text-[#44474E] dark:text-[#C4C6CF]">
            Search active lost reports, found items held at campus desks, and verified returns.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex items-center rounded-lg border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#E8EEF7] dark:bg-[#161D2A] p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'grid'
                  ? 'bg-[#FFFFFF] dark:bg-[#232D40] text-[#00183A] dark:text-[#B0C7F7]'
                  : 'text-[#44474E] dark:text-[#C4C6CF]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'table'
                  ? 'bg-[#FFFFFF] dark:bg-[#232D40] text-[#00183A] dark:text-[#B0C7F7]'
                  : 'text-[#44474E] dark:text-[#C4C6CF]'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mt-8 rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#74777F] dark:text-[#8E9099]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by item name, ID, building, or description..."
              aria-label="Filter items by keyword"
              className="w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] py-2.5 pl-10 pr-4 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] placeholder-[#74777F] dark:placeholder-[#8E9099] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
            />
          </div>

          <div
            role="group"
            aria-label="Report type filter"
            className="inline-flex items-center gap-1 rounded-lg border border-[#C4C6CF]/70 dark:border-[#2C384F] bg-[#E8EEF7] dark:bg-[#0F141D] p-1 self-start lg:self-auto"
          >
            {(
              [
                { key: 'all', label: 'All Types' },
                { key: 'lost', label: 'Lost' },
                { key: 'found', label: 'Found' },
              ] as const
            ).map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setTypeFilter(option.key)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  typeFilter === option.key
                    ? 'bg-[#FFFFFF] dark:bg-[#232D40] text-[#00183A] dark:text-[#B0C7F7]'
                    : 'text-[#44474E] dark:text-[#C4C6CF] hover:text-[#1B1B1E] dark:hover:text-[#E3E2E6]'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filter-status" className="block text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] mb-1.5">
              Status
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ItemStatus)}
              className="w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3 py-2 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open / Active</option>
              <option value="pending_claim">Pending Claim</option>
              <option value="returned">Returned</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-category" className="block text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] mb-1.5">
              Category
            </label>
            <select
              id="filter-category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | ItemCategory)}
              className="w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3 py-2 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
            >
              <option value="all">All Categories</option>
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-building" className="block text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] mb-1.5">
              Campus Building
            </label>
            <select
              id="filter-building"
              value={buildingFilter}
              onChange={(e) => setBuildingFilter(e.target.value as 'all' | CampusBuilding)}
              className="w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3 py-2 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
            >
              <option value="all">All Buildings</option>
              {CAMPUS_BUILDINGS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-sort" className="block text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF] mb-1.5">
              Sort Order
            </label>
            <select
              id="filter-sort"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              className="w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#F5F7FB] dark:bg-[#0F141D] px-3 py-2 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
            >
              <option value="newest">Newest Reported</option>
              <option value="oldest">Oldest Reported</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[#44474E] dark:text-[#C4C6CF]">
          <p className="tabular-nums">
            Showing <span className="font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">{filteredItems.length}</span> of{' '}
            <span className="font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">{items.length}</span> records
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 font-semibold text-[#1960A3] dark:text-[#B0C7F7] hover:underline whitespace-nowrap shrink-0"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Results View */}
      {itemsLoading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-80 rounded-xl border border-[#C4C6CF]/60 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] animate-pulse"
            />
          ))}
        </div>
      ) : itemsError ? (
        <div className="mt-8 rounded-xl border border-[#BA1A1A]/40 dark:border-[#FFB4AB]/40 bg-[#FFFFFF] dark:bg-[#161D2A] p-10 text-center">
          <h2 className="font-display text-xl font-semibold text-[#BA1A1A] dark:text-[#FFB4AB]">
            Unable to fetch items from Firestore
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#44474E] dark:text-[#C4C6CF]">
            {itemsError}
          </p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="mt-8 rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-12 text-center">
          <h2 className="font-display text-xl font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
            No matching items found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#44474E] dark:text-[#C4C6CF]">
            Try broadening your search keywords or submit a lost report so campus staff can alert you if a match is turned in.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] px-4 py-2 text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6] hover:bg-[#E8EEF7] dark:hover:bg-[#232D40] transition-colors"
              >
                Reset Search &amp; Filters
              </button>
            )}
            <Link
              to="/report?type=lost"
              className="rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057] hover:bg-[#132D54] dark:hover:bg-[#D3E4FF] transition-colors"
            >
              Submit Lost Report
            </Link>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#C4C6CF]/60 dark:border-[#2C384F] bg-[#F0F4FA] dark:bg-[#1C2434] text-xs font-semibold text-[#44474E] dark:text-[#C4C6CF]">
                <th className="px-4 py-3 whitespace-nowrap">Report ID</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3 whitespace-nowrap">Category</th>
                <th className="px-4 py-3 whitespace-nowrap">Building</th>
                <th className="px-4 py-3 whitespace-nowrap">Date</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C4C6CF]/40 dark:divide-[#2C384F]/70">
              {filteredItems.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-[#F5F7FB] dark:hover:bg-[#1C2434]/60 transition-colors"
                >
                  <td className="px-4 py-3 font-mono text-xs font-medium tabular-nums text-[#44474E] dark:text-[#94ACDA] whitespace-nowrap">
                    {item.id}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/items/${item.id}`}
                      className="font-semibold text-[#1B1B1E] dark:text-[#E3E2E6] hover:text-[#1960A3] dark:hover:text-[#B0C7F7]"
                    >
                      {item.itemName}
                    </Link>
                    <p className="text-xs text-[#44474E] dark:text-[#8E9099] truncate max-w-xs">
                      {item.locationDetail}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#44474E] dark:text-[#C4C6CF] whitespace-nowrap">
                    {item.category}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#1B1B1E] dark:text-[#E3E2E6] whitespace-nowrap">
                    {item.location}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#44474E] dark:text-[#C4C6CF] whitespace-nowrap">
                    {formatShortDate(item.date)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusIndicator status={item.status} type={item.type} />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <Link
                      to={`/items/${item.id}`}
                      className="text-xs font-semibold text-[#1960A3] dark:text-[#B0C7F7] hover:underline"
                    >
                      View Details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
