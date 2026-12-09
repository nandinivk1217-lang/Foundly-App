import { useState } from 'react';
import { ArrowRight, Compass, FileSearch, PackagePlus, ShieldCheck } from 'lucide-react';
import { ItemCard } from '../components/ItemCard';
import { AppPage, ItemReport } from '../types/foundly';

interface HomePageProps {
  items: ItemReport[];
  loading: boolean;
  onNavigate: (page: AppPage) => void;
  onSelectItem: (item: ItemReport) => void;
}

export function HomePage({ items, loading, onNavigate, onSelectItem }: HomePageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const totalReported = items.length;
  const recoveredCount = items.filter((item) => item.status === 'recovered').length;
  const activeCount = items.filter((item) => item.status === 'active').length;
  const recentItems = items.slice(0, 6);

  return (
    <div className="space-y-20 pb-20">
      {/* Hero Section */}
      <section className="pt-10 sm:pt-14 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left Copy & Actions */}
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <div className="space-y-4">
                <p className="text-sm font-semibold text-indigo-700 tracking-tight">
                  Smart Campus Lost &amp; Found
                </p>
                <h1 className="text-[clamp(2.25rem,4vw,3.75rem)] font-extrabold tracking-tight text-slate-900 leading-[1.08] text-balance font-display">
                  Lost Something? Let&apos;s Find It.
                </h1>
                <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                  Foundly connects students across campus to report misplaced belongings, surface smart item matches automatically, and verify ownership privately before handoff.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('report-lost')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileSearch className="w-4 h-4" />
                  Report Lost Item
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('report-found')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-indigo-900 bg-white border border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50/60 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <PackagePlus className="w-4 h-4 text-indigo-600" />
                  Report Found Item
                </button>
              </div>
            </div>

            {/* Right Hero Visual */}
            <div className="lg:col-span-5">
              <div className="h-full min-h-[260px] lg:min-h-[360px] rounded-2xl overflow-hidden border border-indigo-100 bg-gradient-to-br from-[#f3f0ff] to-[#e0e7ff]">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_campus_foundly_1796832909000.jpg"
                    alt="Students reuniting with campus belongings at Foundly hub"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full p-8 flex flex-col justify-between text-indigo-950">
                    <div className="w-12 h-12 rounded-xl bg-white border border-indigo-100 flex items-center justify-center text-indigo-600">
                      <Compass className="w-6 h-6" />
                    </div>
                    <div className="space-y-2">
                      <div className="text-lg font-bold font-display">Campus Recovery Network</div>
                      <p className="text-sm text-slate-600">
                        Verified student reporting and private claim approvals without exposing personal contact info.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Full-width Live Database Stats Row */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 bg-white border border-indigo-100 rounded-2xl divide-y sm:divide-y-0 sm:divide-x divide-indigo-100">
            <div className="p-6">
              <div className="text-xs font-medium text-slate-500 mb-1">Reported Items</div>
              <div className="text-3xl font-bold text-slate-900 font-display tabular-nums">
                {loading ? '—' : totalReported}
              </div>
              <div className="text-xs text-slate-500 mt-1">Total lost &amp; found campus logs</div>
            </div>
            <div className="p-6">
              <div className="text-xs font-medium text-slate-500 mb-1">Recovered Items</div>
              <div className="text-3xl font-bold text-emerald-700 font-display tabular-nums">
                {loading ? '—' : recoveredCount}
              </div>
              <div className="text-xs text-slate-500 mt-1">Safely returned to owners</div>
            </div>
            <div className="p-6">
              <div className="text-xs font-medium text-slate-500 mb-1">Active Reports</div>
              <div className="text-3xl font-bold text-indigo-700 font-display tabular-nums">
                {loading ? '—' : activeCount}
              </div>
              <div className="text-xs text-slate-500 mt-1">Currently awaiting match or claim</div>
            </div>
          </div>
        </div>
      </section>

      {/* Recently Reported Items */}
      <section className="px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
                Recently Reported Items
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Live reports submitted by students across campus buildings.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:text-indigo-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse All Items
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((idx) => (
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
          ) : recentItems.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentItems.map((item) => (
                <ItemCard key={item.id} item={item} onSelect={onSelectItem} />
              ))}
            </div>
          ) : (
            <div className="bg-white border border-indigo-100 rounded-2xl p-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                <Compass className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-lg font-bold text-slate-900">No campus reports yet</h3>
                <p className="text-sm text-slate-600">
                  Lost or found items reported by students will appear here in real time.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('report-lost')}
                  className="px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl cursor-pointer"
                >
                  Report Lost Item
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('report-found')}
                  className="px-4 py-2.5 text-sm font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-xl cursor-pointer"
                >
                  Report Found Item
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* How It Works (3 Editorial Steps) */}
      <section className="px-4 sm:px-6">
        <div className="max-w-6xl mx-auto bg-white border border-indigo-100 rounded-2xl p-8 sm:p-10 space-y-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
              How Foundly Works
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1.5">
              A straightforward three-step recovery workflow designed for campus trust and privacy.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2 border-t border-indigo-100">
            <div className="space-y-2.5 pt-4">
              <div className="text-sm font-bold text-indigo-700 font-mono tabular-nums">01. Report</div>
              <h3 className="text-lg font-bold text-slate-900">Log Lost or Found Belongings</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Submit item details, colour, campus location, date, and an optional photo while keeping sensitive details private.
              </p>
            </div>

            <div className="space-y-2.5 pt-4">
              <div className="text-sm font-bold text-indigo-700 font-mono tabular-nums">02. Match</div>
              <h3 className="text-lg font-bold text-slate-900">Discover Smart Suggestions</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Foundly compares category, name, colour, description, and location across active reports to surface likely matches.
              </p>
            </div>

            <div className="space-y-2.5 pt-4">
              <div className="text-sm font-bold text-indigo-700 font-mono tabular-nums">03. Recover</div>
              <h3 className="text-lg font-bold text-slate-900">Verify Claims Privately</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Owners submit private proof of ownership to the finder, who approves or rejects the request before arranging handoff.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm text-slate-700">
              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>Only verified students can create reports or submit ownership claims.</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="text-sm font-semibold text-indigo-700 hover:text-indigo-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore Campus Board →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
