import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Clock, Phone, Search } from 'lucide-react';
import { ItemCard } from '../components/ItemCard';
import { usePortal } from '../context/PortalContext';
import { CAMPUS_DESKS, HERO_CAMPUS_IMAGE } from '../data/sampleItems';

type HomeFilterTab = 'all' | 'lost' | 'found' | 'returned';

export const HomePage: React.FC = () => {
  const { items, itemsLoading, itemsError, stats } = usePortal();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<HomeFilterTab>('all');

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (trimmed) {
      navigate(`/browse?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/browse');
    }
  };

  const recentItems = useMemo(() => {
    return items
      .filter((item) => {
        if (activeTab === 'returned') return item.status === 'returned';
        if (activeTab === 'lost') return item.type === 'lost' && item.status !== 'returned';
        if (activeTab === 'found') return item.type === 'found' && item.status !== 'returned';
        return true;
      })
      .slice(0, 6);
  }, [items, activeTab]);

  return (
    <div>
      {/* Hero Section: Two-column asymmetric split with balanced image height */}
      <section className="mx-auto max-w-7xl px-4 pt-10 pb-10 sm:px-6 lg:px-8 lg:pt-14">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          <div className="flex flex-col justify-between gap-8 lg:col-span-6 py-2">
            <div className="space-y-5">
              <p className="text-sm font-semibold text-[#1960A3] dark:text-[#A2C9FF]">
                Campus Property Recovery Portal
              </p>
              <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.1] tracking-tight text-[#00183A] dark:text-[#E3E2E6] text-balance">
                Lost Today, Found Tomorrow.
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-[#44474E] dark:text-[#C4C6CF]">
                Search items turned in across campus buildings, file a missing property report in seconds, and verify ownership for pickup at the nearest campus desk.
              </p>

              {/* Integrated quick search bar */}
              <form
                onSubmit={handleHeroSearch}
                className="flex flex-col gap-2.5 sm:flex-row sm:items-center pt-1"
              >
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#74777F] dark:text-[#8E9099]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search headphones, ID cards, Library..."
                    aria-label="Search lost and found items"
                    className="w-full rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] py-2.5 pl-10 pr-4 text-sm text-[#1B1B1E] dark:text-[#E3E2E6] placeholder-[#74777F] dark:placeholder-[#8E9099] focus:border-[#1960A3] dark:focus:border-[#B0C7F7] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057] hover:bg-[#132D54] dark:hover:bg-[#D3E4FF] transition-colors whitespace-nowrap shrink-0"
                >
                  Search Portal
                </button>
              </form>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2">
              <Link
                to="/report?type=lost"
                className="inline-flex items-center gap-2 rounded-lg border border-[#C4C6CF] dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] px-4 py-2.5 text-sm font-semibold text-[#1B1B1E] dark:text-[#E3E2E6] hover:bg-[#E8EEF7] dark:hover:bg-[#1C2434] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Submit Lost Report</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/report?type=found"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1960A3] dark:text-[#A2C9FF] hover:underline whitespace-nowrap shrink-0"
              >
                <span>I Found an Item</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-64 sm:h-80 lg:h-full min-h-[300px] overflow-hidden rounded-2xl border border-[#C4C6CF]/70 dark:border-[#2C384F] bg-[#161D2A]">
              <img
                src={HERO_CAMPUS_IMAGE}
                alt="Main campus building exterior with white dome entrance, lawn, and fountain"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0E15]/85 via-[#0A0E15]/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 text-[#FFFFFF]">
                <p className="text-xs font-medium text-[#D7E3FF]">
                  From Where It Lost &amp; Campus Safety Network
                </p>
                <p className="mt-1 font-display text-lg font-semibold">
                  From Where It Lost Reception pickup desk open Monday through Friday.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column Campus Recovery Metrics Strip */}
        <div className="mt-10 grid grid-cols-2 divide-y divide-[#C4C6CF]/60 dark:divide-[#2C384F] rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] sm:grid-cols-4 sm:divide-y-0 sm:divide-x">
          <div className="p-5 sm:p-6">
            <p className="text-xs font-medium text-[#44474E] dark:text-[#C4C6CF]">
              Active Lost Reports
            </p>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#BA1A1A] dark:text-[#FFB4AB]">
              {stats.lostCount}
            </p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="text-xs font-medium text-[#44474E] dark:text-[#C4C6CF]">
              Found Items Held
            </p>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#1960A3] dark:text-[#A2C9FF]">
              {stats.foundCount}
            </p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="text-xs font-medium text-[#44474E] dark:text-[#C4C6CF]">
              Pending Verification
            </p>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#9A5B00] dark:text-[#FBBF24]">
              {stats.pendingClaimsCount}
            </p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="text-xs font-medium text-[#44474E] dark:text-[#C4C6CF]">
              Returned to Owners
            </p>
            <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#157347] dark:text-[#6DD58C]">
              {stats.returnedCount}
            </p>
          </div>
        </div>
      </section>

      {/* Recent Campus Listings with live segmented filter */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#00183A] dark:text-[#E3E2E6]">
              Recent Campus Listings
            </h2>
            <p className="mt-1 text-sm text-[#44474E] dark:text-[#C4C6CF]">
              Latest items reported missing or turned in across campus facilities.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Filter recent listings"
              className="inline-flex items-center gap-1 rounded-lg border border-[#C4C6CF]/70 dark:border-[#2C384F] bg-[#E8EEF7] dark:bg-[#161D2A] p-1"
            >
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'lost', label: 'Lost Items' },
                  { key: 'found', label: 'Found Items' },
                  { key: 'returned', label: 'Returned' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === tab.key
                      ? 'bg-[#FFFFFF] dark:bg-[#232D40] text-[#00183A] dark:text-[#B0C7F7]'
                      : 'text-[#44474E] dark:text-[#C4C6CF] hover:text-[#1B1B1E] dark:hover:text-[#E3E2E6]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <Link
              to="/browse"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#1960A3] dark:text-[#B0C7F7] hover:underline whitespace-nowrap shrink-0"
            >
              <span>View All ({stats.totalCount})</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {itemsLoading ? (
          <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 rounded-xl border border-[#C4C6CF]/60 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] animate-pulse"
              />
            ))}
          </div>
        ) : itemsError ? (
          <div className="mt-8 rounded-xl border border-[#BA1A1A]/40 dark:border-[#FFB4AB]/40 bg-[#FFFFFF] dark:bg-[#161D2A] p-8 text-center">
            <p className="font-display text-lg font-semibold text-[#BA1A1A] dark:text-[#FFB4AB]">
              Could not load listings from Firestore
            </p>
            <p className="mt-1.5 text-sm text-[#44474E] dark:text-[#C4C6CF]">
              {itemsError}
            </p>
          </div>
        ) : recentItems.length === 0 ? (
          <div className="mt-8 rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-10 text-center">
            <p className="font-display text-lg font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
              No items logged yet
            </p>
            <p className="mt-1.5 text-sm text-[#44474E] dark:text-[#C4C6CF]">
              Sign in and submit the first Lost or Found report to populate the campus directory.
            </p>
            <Link
              to="/report"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#00183A] dark:bg-[#B0C7F7] px-4 py-2 text-sm font-semibold text-[#FFFFFF] dark:text-[#173057]"
            >
              Submit Report
            </Link>
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {recentItems.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* Editorial Workflow + Campus Recovery Desks */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 border-t border-[#C4C6CF]/50 dark:border-[#2C384F]">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#00183A] dark:text-[#E3E2E6]">
                How Campus Recovery Works
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#44474E] dark:text-[#C4C6CF]">
                Every submission receives a tracked report ID and maps directly to an official campus verification desk.
              </p>
            </div>

            <ol className="divide-y divide-[#C4C6CF]/50 dark:divide-[#2C384F] border-t border-b border-[#C4C6CF]/50 dark:border-[#2C384F]">
              <li className="py-4">
                <h3 className="font-display text-base font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
                  01. Log a Lost or Found Report
                </h3>
                <p className="mt-1 text-sm text-[#44474E] dark:text-[#C4C6CF]">
                  Include the campus building, room or quad area, and one distinguishing detail such as a sticker or serial number.
                </p>
              </li>
              <li className="py-4">
                <h3 className="font-display text-base font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
                  02. Submit Ownership Verification
                </h3>
                <p className="mt-1 text-sm text-[#44474E] dark:text-[#C4C6CF]">
                  Spot your property in the found directory? Submit a claim with your student ID and matching proof to reserve it.
                </p>
              </li>
              <li className="py-4">
                <h3 className="font-display text-base font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
                  03. Pick Up at a Campus Desk
                </h3>
                <p className="mt-1 text-sm text-[#44474E] dark:text-[#C4C6CF]">
                  Bring your campus ID card to the assigned pickup location and mark the listing as returned.
                </p>
              </li>
            </ol>
          </div>

          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#00183A] dark:text-[#E3E2E6]">
              Campus Recovery Desks
            </h2>
            <p className="mt-2 text-sm text-[#44474E] dark:text-[#C4C6CF]">
              Drop off found items or verify identity to collect held belongings at our staffed campus reception desk.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 max-w-md">
              {CAMPUS_DESKS.map((desk) => (
                <div
                  key={desk.building}
                  className="flex flex-col justify-between rounded-xl border border-[#C4C6CF]/80 dark:border-[#2C384F] bg-[#FFFFFF] dark:bg-[#161D2A] p-5"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#1960A3] dark:text-[#A2C9FF]">
                      <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{desk.building}</span>
                    </div>
                    <h3 className="mt-2.5 font-display text-base font-semibold text-[#1B1B1E] dark:text-[#E3E2E6]">
                      {desk.deskName}
                    </h3>
                    <p className="mt-1 text-xs text-[#44474E] dark:text-[#C4C6CF]">
                      {desk.room}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-[#C4C6CF]/40 dark:border-[#2C384F] space-y-1.5 text-xs text-[#44474E] dark:text-[#C4C6CF]">
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{desk.hours}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono tabular-nums">
                      <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{desk.phone}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
