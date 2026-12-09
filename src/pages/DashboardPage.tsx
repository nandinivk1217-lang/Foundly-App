import { FormEvent, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Edit3,
  Inbox,
  Lock,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { findMatchesForUserItems } from '../lib/matching';
import { formatReadableFirestoreError, validateItemForm } from '../lib/validation';
import {
  deleteItemReport,
  markItemRecovered,
  respondToClaim,
  updateItemReport,
  withdrawClaim,
} from '../services/foundlyService';
import { AppPage, ClaimRequest, ITEM_CATEGORIES, ItemCategory, ItemReport } from '../types/foundly';

interface DashboardPageProps {
  user: User | null;
  allItems: ItemReport[];
  submittedClaims: ClaimRequest[];
  incomingClaims: ClaimRequest[];
  loadingClaims: boolean;
  onSelectItem: (item: ItemReport) => void;
  onNavigate: (page: AppPage) => void;
  onRefreshAll: () => Promise<void>;
}

export function DashboardPage({
  user,
  allItems,
  submittedClaims,
  incomingClaims,
  loadingClaims,
  onSelectItem,
  onNavigate,
  onRefreshAll,
}: DashboardPageProps) {
  const [activeTab, setActiveTab] = useState<'reports' | 'matches' | 'claims'>('reports');
  const [editingItem, setEditingItem] = useState<ItemReport | null>(null);
  const [editForm, setEditForm] = useState({
    itemName: '',
    category: 'Other' as ItemCategory,
    description: '',
    colour: '',
    location: '',
    date: '',
    imageUrl: '',
  });
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [claimNotes, setClaimNotes] = useState<Record<string, string>>({});

  const myItems = useMemo(() => {
    if (!user) return [];
    return allItems.filter((item) => item.ownerId === user.uid);
  }, [allItems, user]);

  const myLostItems = myItems.filter((item) => item.reportType === 'lost');
  const myFoundItems = myItems.filter((item) => item.reportType === 'found');

  const smartMatches = useMemo(() => {
    return findMatchesForUserItems(myItems, allItems, 8);
  }, [myItems, allItems]);

  if (!user) {
    return (
      <div className="py-14 px-4 sm:px-6">
        <div className="max-w-lg mx-auto bg-white border border-indigo-100 rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 font-display">Sign In to View My Dashboard</h1>
          <p className="text-sm text-slate-600">
            Manage your lost and found reports, inspect smart match suggestions, and respond to ownership claims.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl cursor-pointer"
          >
            Login / Register
          </button>
        </div>
      </div>
    );
  }

  const openEditModal = (item: ItemReport) => {
    setEditingItem(item);
    setEditForm({
      itemName: item.itemName,
      category: item.category,
      description: item.description,
      colour: item.colour,
      location: item.location,
      date: item.date,
      imageUrl: item.imageUrl,
    });
    setEditErrors({});
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    const errors = validateItemForm(editForm);
    setEditErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setActionBusyId(editingItem.id);
    setFeedback(null);
    try {
      await updateItemReport(editingItem.id, editForm);
      setEditingItem(null);
      await onRefreshAll();
      setFeedback({ type: 'success', message: 'Report updated successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', message: formatReadableFirestoreError(err) });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleMarkRecovered = async (itemId: string) => {
    setActionBusyId(itemId);
    setFeedback(null);
    try {
      await markItemRecovered(itemId);
      await onRefreshAll();
      setFeedback({ type: 'success', message: 'Item marked as Recovered.' });
    } catch (err) {
      setFeedback({ type: 'error', message: formatReadableFirestoreError(err) });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDelete = async (itemId: string) => {
    setActionBusyId(itemId);
    setFeedback(null);
    try {
      await deleteItemReport(itemId);
      setConfirmDeleteId(null);
      await onRefreshAll();
      setFeedback({ type: 'success', message: 'Report deleted.' });
    } catch (err) {
      setFeedback({ type: 'error', message: formatReadableFirestoreError(err) });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleRespondToClaim = async (claim: ClaimRequest, decision: 'Approved' | 'Rejected') => {
    setActionBusyId(claim.id);
    setFeedback(null);
    try {
      const note = claimNotes[claim.id] || '';
      await respondToClaim(claim, decision, note, decision === 'Approved');
      await onRefreshAll();
      setFeedback({
        type: 'success',
        message:
          decision === 'Approved'
            ? 'Claim approved and found item marked as Recovered.'
            : 'Claim marked as Rejected.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: formatReadableFirestoreError(err) });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleWithdrawClaim = async (claimId: string) => {
    setActionBusyId(claimId);
    setFeedback(null);
    try {
      await withdrawClaim(claimId);
      await onRefreshAll();
      setFeedback({ type: 'success', message: 'Claim request withdrawn.' });
    } catch (err) {
      setFeedback({ type: 'error', message: formatReadableFirestoreError(err) });
    } finally {
      setActionBusyId(null);
    }
  };

  const renderReportList = (list: ItemReport[], emptyLabel: string, reportActionPage: AppPage, actionLabel: string) => {
    if (list.length === 0) {
      return (
        <div className="bg-white border border-indigo-100 rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm text-slate-600">{emptyLabel}</p>
          <button
            type="button"
            onClick={() => onNavigate(reportActionPage)}
            className="px-4 py-2 text-sm font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl cursor-pointer"
          >
            {actionLabel}
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {list.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-indigo-100 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>{item.category}</span>
                <span aria-hidden="true">·</span>
                <span>{item.colour}</span>
                <span aria-hidden="true">·</span>
                <span>{item.location}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{item.date}</span>
              </div>
              <button
                type="button"
                onClick={() => onSelectItem(item)}
                className="text-base font-bold text-slate-900 hover:text-indigo-700 text-left cursor-pointer"
              >
                {item.itemName}
              </button>
              <p className="text-sm text-slate-600 line-clamp-1">{item.description}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold mr-2 ${
                  item.status === 'recovered' ? 'text-emerald-700' : 'text-indigo-700'
                }`}
              >
                {item.status === 'recovered' ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Recovered
                  </>
                ) : (
                  <>
                    <Clock className="w-3.5 h-3.5" />
                    Active
                  </>
                )}
              </span>

              {item.status === 'active' && (
                <>
                  <button
                    type="button"
                    disabled={actionBusyId === item.id}
                    onClick={() => openEditModal(item)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={actionBusyId === item.id}
                    onClick={() => handleMarkRecovered(item.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Mark Recovered
                  </button>
                </>
              )}

              {confirmDeleteId === item.id ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={actionBusyId === item.id}
                    onClick={() => handleDelete(item.id)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={actionBusyId === item.id}
                  onClick={() => setConfirmDeleteId(item.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="py-10 sm:py-12 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header & Summary */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
              My Dashboard
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Manage your campus reports, review smart match suggestions, and track ownership claims.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('report-lost')}
              className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl cursor-pointer"
            >
              Report Lost
            </button>
            <button
              type="button"
              onClick={() => onNavigate('report-found')}
              className="px-4 py-2 text-sm font-semibold text-indigo-800 bg-white border border-indigo-200 hover:bg-indigo-50 rounded-xl cursor-pointer"
            >
              Report Found
            </button>
          </div>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-indigo-100 rounded-2xl divide-y sm:divide-y-0 sm:divide-x divide-indigo-100">
          <div className="p-5">
            <div className="text-xs text-slate-500 mb-1">My Lost Reports</div>
            <div className="text-2xl font-bold text-slate-900 font-display tabular-nums">{myLostItems.length}</div>
          </div>
          <div className="p-5">
            <div className="text-xs text-slate-500 mb-1">My Found Reports</div>
            <div className="text-2xl font-bold text-slate-900 font-display tabular-nums">{myFoundItems.length}</div>
          </div>
          <div className="p-5">
            <div className="text-xs text-slate-500 mb-1">Smart Matches</div>
            <div className="text-2xl font-bold text-indigo-700 font-display tabular-nums">{smartMatches.length}</div>
          </div>
          <div className="p-5">
            <div className="text-xs text-slate-500 mb-1">Pending Claims</div>
            <div className="text-2xl font-bold text-slate-900 font-display tabular-nums">
              {submittedClaims.filter((c) => c.status === 'Pending').length +
                incomingClaims.filter((c) => c.status === 'Pending').length}
            </div>
          </div>
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-sm flex items-center gap-2.5 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Section Tabs */}
        <div className="inline-flex flex-wrap gap-1 p-1 bg-[#f3f0ff] rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'reports'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Reports ({myItems.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('matches')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'matches'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Smart Matches ({smartMatches.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('claims')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'claims'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Claims ({submittedClaims.length + incomingClaims.length})
          </button>
        </div>

        {/* Tab Content: Reports */}
        {activeTab === 'reports' && (
          <div className="space-y-8">
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 font-display">My Lost Item Reports</h2>
              {renderReportList(
                myLostItems,
                'You have not submitted any lost item reports yet.',
                'report-lost',
                'Report a Lost Item',
              )}
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900 font-display">My Found Item Reports</h2>
              {renderReportList(
                myFoundItems,
                'You have not submitted any found item reports yet.',
                'report-found',
                'Report a Found Item',
              )}
            </section>
          </div>
        )}

        {/* Tab Content: Smart Matches */}
        {activeTab === 'matches' && (
          <div className="space-y-4">
            <div className="bg-white border border-indigo-100 rounded-xl p-4 text-xs text-slate-600 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <span>
                Smart matching compares category, item name, colour, description, and location across active reports. Suggested matches are automated comparisons and are not guaranteed matches—open any suggestion to verify details and submit a claim.
              </span>
            </div>

            {smartMatches.length === 0 ? (
              <div className="bg-white border border-indigo-100 rounded-2xl p-10 text-center space-y-2">
                <h2 className="text-base font-bold text-slate-900">No suggested matches yet</h2>
                <p className="text-sm text-slate-600">
                  When an active opposite-type campus report resembles one of your active items, it will appear here with a match percentage.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {smartMatches.map((match) => (
                  <div
                    key={`${match.sourceItem.id}_${match.candidateItem.id}`}
                    className="bg-white border border-indigo-100 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>For your {match.sourceItem.reportType} item:</span>
                        <span className="font-semibold text-slate-800">{match.sourceItem.itemName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-semibold text-indigo-700 tabular-nums">
                          {match.score}% match
                        </span>
                      </div>
                      <div className="text-base font-bold text-slate-900">
                        {match.candidateItem.reportType === 'found' ? 'Found: ' : 'Lost: '}
                        {match.candidateItem.itemName}
                      </div>
                      <p className="text-xs text-slate-600">
                        {match.candidateItem.location} · {match.reasons.join(' · ')}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectItem(match.candidateItem)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Inspect &amp; Claim
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab Content: Claims */}
        {activeTab === 'claims' && (
          <div className="space-y-8">
            {loadingClaims ? (
              <div className="bg-white border border-indigo-100 rounded-2xl p-8 text-sm text-slate-500">
                Loading claims...
              </div>
            ) : (
              <>
                {/* Incoming Claims on My Found Items */}
                <section className="space-y-3">
                  <h2 className="text-lg font-bold text-slate-900 font-display">
                    Incoming Claims on My Found Items ({incomingClaims.length})
                  </h2>
                  {incomingClaims.length === 0 ? (
                    <div className="bg-white border border-indigo-100 rounded-2xl p-8 text-center space-y-2">
                      <Inbox className="w-6 h-6 text-indigo-400 mx-auto" />
                      <p className="text-sm text-slate-600">No one has submitted a claim on your found reports yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {incomingClaims.map((claim) => (
                        <div
                          key={claim.id}
                          className="bg-white border border-indigo-100 rounded-2xl p-5 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="text-xs text-slate-500">
                                Claimant: <span className="font-semibold text-slate-800">{claim.claimantName}</span>
                              </div>
                              <div className="text-base font-bold text-slate-900">{claim.itemName}</div>
                            </div>
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-semibold ${
                                claim.status === 'Approved'
                                  ? 'text-emerald-700'
                                  : claim.status === 'Rejected'
                                    ? 'text-red-700'
                                    : 'text-amber-700'
                              }`}
                            >
                              {claim.status === 'Approved' ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : claim.status === 'Rejected' ? (
                                <XCircle className="w-3.5 h-3.5" />
                              ) : (
                                <Clock className="w-3.5 h-3.5" />
                              )}
                              {claim.status}
                            </span>
                          </div>

                          <div className="text-sm text-slate-700 bg-[#faf8ff] border border-indigo-50 rounded-xl p-3.5 space-y-1.5">
                            <div>
                              <span className="text-xs font-semibold text-slate-500 block">Proof of Ownership</span>
                              {claim.proofMessage}
                            </div>
                            <div>
                              <span className="text-xs font-semibold text-slate-500 block">Private Pickup / Contact Note</span>
                              {claim.contactNote}
                            </div>
                          </div>

                          {claim.status === 'Pending' ? (
                            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                              <input
                                type="text"
                                value={claimNotes[claim.id] || ''}
                                onChange={(e) =>
                                  setClaimNotes((prev) => ({ ...prev, [claim.id]: e.target.value }))
                                }
                                placeholder="Optional handoff note or reason (shared privately with claimant)..."
                                className="flex-1 px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                              />
                              <button
                                type="button"
                                disabled={actionBusyId === claim.id}
                                onClick={() => handleRespondToClaim(claim, 'Approved')}
                                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl cursor-pointer whitespace-nowrap"
                              >
                                Approve &amp; Mark Recovered
                              </button>
                              <button
                                type="button"
                                disabled={actionBusyId === claim.id}
                                onClick={() => handleRespondToClaim(claim, 'Rejected')}
                                className="px-4 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-xl cursor-pointer whitespace-nowrap"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            claim.ownerResponseNote && (
                              <p className="text-xs text-slate-600">
                                Your response: <span className="font-medium text-slate-800">{claim.ownerResponseNote}</span>
                              </p>
                            )
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Submitted Claims */}
                <section className="space-y-3">
                  <h2 className="text-lg font-bold text-slate-900 font-display">
                    My Submitted Claim Requests ({submittedClaims.length})
                  </h2>
                  {submittedClaims.length === 0 ? (
                    <div className="bg-white border border-indigo-100 rounded-2xl p-8 text-center space-y-2">
                      <p className="text-sm text-slate-600">You have not submitted any ownership claims yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {submittedClaims.map((claim) => (
                        <div
                          key={claim.id}
                          className="bg-white border border-indigo-100 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="text-base font-bold text-slate-900">{claim.itemName}</div>
                            <p className="text-sm text-slate-600">{claim.proofMessage}</p>
                            {claim.ownerResponseNote && (
                              <p className="text-xs text-indigo-800 bg-indigo-50 px-3 py-1.5 rounded-lg inline-block mt-1">
                                Finder response: {claim.ownerResponseNote}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-semibold ${
                                claim.status === 'Approved'
                                  ? 'text-emerald-700'
                                  : claim.status === 'Rejected'
                                    ? 'text-red-700'
                                    : 'text-amber-700'
                              }`}
                            >
                              {claim.status === 'Approved' ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : claim.status === 'Rejected' ? (
                                <XCircle className="w-3.5 h-3.5" />
                              ) : (
                                <Clock className="w-3.5 h-3.5" />
                              )}
                              {claim.status}
                            </span>

                            {claim.status === 'Pending' && (
                              <button
                                type="button"
                                disabled={actionBusyId === claim.id}
                                onClick={() => handleWithdrawClaim(claim.id)}
                                className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                              >
                                Withdraw
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        )}
      </div>

      {/* Edit Item Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingItem(null)}
        >
          <div
            className="bg-white border border-indigo-100 rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 font-display">Edit Report</h2>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                aria-label="Close edit modal"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Item Name</label>
                <input
                  type="text"
                  value={editForm.itemName}
                  onChange={(e) => setEditForm((p) => ({ ...p, itemName: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
                {editErrors.itemName && <p className="text-xs text-red-600 mt-1">{editErrors.itemName}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={editForm.category}
                    onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value as ItemCategory }))}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl"
                  >
                    {ITEM_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Colour</label>
                  <input
                    type="text"
                    value={editForm.colour}
                    onChange={(e) => setEditForm((p) => ({ ...p, colour: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                  {editErrors.colour && <p className="text-xs text-red-600 mt-1">{editErrors.colour}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Location</label>
                  <input
                    type="text"
                    value={editForm.location}
                    onChange={(e) => setEditForm((p) => ({ ...p, location: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                  {editErrors.location && <p className="text-xs text-red-600 mt-1">{editErrors.location}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={editForm.date}
                    onChange={(e) => setEditForm((p) => ({ ...p, date: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                  {editErrors.date && <p className="text-xs text-red-600 mt-1">{editErrors.date}</p>}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editForm.description}
                  onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
                {editErrors.description && <p className="text-xs text-red-600 mt-1">{editErrors.description}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Image URL (optional)</label>
                <input
                  type="url"
                  value={editForm.imageUrl}
                  onChange={(e) => setEditForm((p) => ({ ...p, imageUrl: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
                {editErrors.imageUrl && <p className="text-xs text-red-600 mt-1">{editErrors.imageUrl}</p>}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionBusyId === editingItem.id}
                  className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl cursor-pointer"
                >
                  {actionBusyId === editingItem.id ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
