import { FormEvent, useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Palette,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { findMatchesForItem } from '../lib/matching';
import { formatReadableFirestoreError, validateClaimForm } from '../lib/validation';
import { createClaimRequest } from '../services/foundlyService';
import { ClaimRequest, ItemReport } from '../types/foundly';
import { CategoryVisualIcon } from './ItemCard';

interface ItemDetailModalProps {
  item: ItemReport | null;
  allItems: ItemReport[];
  user: User | null;
  existingClaimByUser?: ClaimRequest;
  onClose: () => void;
  onSelectItem: (item: ItemReport) => void;
  onRequireAuth: () => void;
  onClaimCreated: (claim: ClaimRequest) => void;
}

export function ItemDetailModal({
  item,
  allItems,
  user,
  existingClaimByUser,
  onClose,
  onSelectItem,
  onRequireAuth,
  onClaimCreated,
}: ItemDetailModalProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [proofMessage, setProofMessage] = useState('');
  const [contactNote, setContactNote] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [claimSubmitted, setClaimSubmitted] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    setProofMessage('');
    setContactNote('');
    setFormErrors({});
    setSubmitError('');
    setClaimSubmitted(false);
  }, [item?.id]);

  const suggestedMatches = useMemo(() => {
    if (!item || item.status !== 'active') return [];
    return findMatchesForItem(item, allItems, 3);
  }, [item, allItems]);

  if (!item) return null;

  const isOwner = Boolean(user && user.uid === item.ownerId);
  const canSubmitClaim =
    item.reportType === 'found' &&
    item.status === 'active' &&
    Boolean(user) &&
    Boolean(user?.emailVerified) &&
    !isOwner &&
    !existingClaimByUser &&
    !claimSubmitted;

  const handleClaimSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }

    const errors = validateClaimForm(proofMessage, contactNote);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      const created = await createClaimRequest(user, item, proofMessage, contactNote);
      onClaimCreated(created);
      setClaimSubmitted(true);
    } catch (err) {
      setSubmitError(formatReadableFirestoreError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-detail-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-indigo-100 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur px-6 py-4 border-b border-indigo-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <span className={item.reportType === 'lost' ? 'text-amber-700 font-semibold' : 'text-indigo-700 font-semibold'}>
              {item.reportType === 'lost' ? 'Lost Report' : 'Found Report'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{item.category}</span>
            <span aria-hidden="true">·</span>
            <span className={`inline-flex items-center gap-1 font-semibold ${item.status === 'recovered' ? 'text-emerald-700' : 'text-indigo-700'}`}>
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
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close item details"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Image */}
          <div className="aspect-[16/9] rounded-xl overflow-hidden bg-gradient-to-br from-[#f3f0ff] to-[#eef2ff] border border-indigo-100">
            {item.imageUrl && !imgFailed ? (
              <img
                src={item.imageUrl}
                alt={item.itemName}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-indigo-600">
                <CategoryVisualIcon category={item.category} className="w-10 h-10" />
                <span className="text-xs font-medium text-indigo-900/70">No photo provided for this {item.category}</span>
              </div>
            )}
          </div>

          {/* Core Info */}
          <div>
            <h2 id="item-detail-title" className="text-2xl font-bold text-slate-900 font-display mb-2">
              {item.itemName}
            </h2>
            <p className="text-slate-700 leading-relaxed whitespace-pre-line">{item.description}</p>
          </div>

          {/* Structured Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-indigo-100 text-sm">
            <div>
              <div className="text-xs text-slate-500 flex items-center gap-1 mb-1">
                <MapPin className="w-3.5 h-3.5" />
                Location
              </div>
              <div className="font-medium text-slate-900">{item.location}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500 flex items-center gap-1 mb-1">
                <Calendar className="w-3.5 h-3.5" />
                {item.reportType === 'lost' ? 'Date Lost' : 'Date Found'}
              </div>
              <div className="font-medium text-slate-900 tabular-nums">{item.date}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500 flex items-center gap-1 mb-1">
                <Palette className="w-3.5 h-3.5" />
                Colour
              </div>
              <div className="font-medium text-slate-900">{item.colour}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500 flex items-center gap-1 mb-1">
                <UserIcon className="w-3.5 h-3.5" />
                Reported By
              </div>
              <div className="font-medium text-slate-900 truncate">{item.ownerName}</div>
            </div>
          </div>

          {/* Privacy Assurance */}
          <div className="flex items-start gap-2.5 text-xs text-slate-600 bg-[#faf8ff] border border-indigo-100 rounded-xl p-3.5">
            <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <span>
              Student email addresses and private contact details are never shown publicly. Claim verification happens securely between the claimant and finder.
            </span>
          </div>

          {/* Smart Suggested Matches */}
          {item.status === 'active' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  Smart Suggested Matches
                </h3>
                <span className="text-xs text-slate-500">Automated comparison · Not guaranteed</span>
              </div>

              {suggestedMatches.length > 0 ? (
                <div className="space-y-2">
                  {suggestedMatches.map((match) => (
                    <button
                      key={match.candidateItem.id}
                      type="button"
                      onClick={() => onSelectItem(match.candidateItem)}
                      className="w-full text-left p-3.5 rounded-xl border border-indigo-100 hover:border-indigo-300 bg-[#faf8ff] hover:bg-indigo-50/40 transition-colors flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                          <span className="truncate">{match.candidateItem.itemName}</span>
                          <span className="text-indigo-700 font-mono text-xs tabular-nums shrink-0">
                            {match.score}% match
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5 truncate">
                          {match.candidateItem.location} · {match.reasons.slice(0, 2).join(' · ')}
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-indigo-600 shrink-0" />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  No strong {item.reportType === 'lost' ? 'found' : 'lost'} item matches detected yet. Check back as new campus reports arrive.
                </p>
              )}
            </div>
          )}

          {/* Claim Request Section (for Found Active Items) */}
          {item.reportType === 'found' && item.status === 'active' && (
            <div className="pt-4 border-t border-indigo-100 space-y-4">
              <h3 className="text-base font-bold text-slate-900">Claim This Found Item</h3>

              {!user ? (
                <div className="p-4 rounded-xl bg-[#faf8ff] border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-sm text-slate-700">
                    Sign in with your student account to submit an ownership claim.
                  </p>
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Login to Claim
                  </button>
                </div>
              ) : !user.emailVerified ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
                  Please verify your email address before submitting a claim request.
                </div>
              ) : isOwner ? (
                <p className="text-sm text-slate-600">
                  You reported this found item. Review incoming claims in your Dashboard.
                </p>
              ) : existingClaimByUser || claimSubmitted ? (
                <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 text-sm text-indigo-950 space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                    Claim Request Submitted
                  </div>
                  <p className="text-slate-700">
                    Current status: <span className="font-semibold">{existingClaimByUser?.status || 'Pending'}</span>. Check My Dashboard for updates from the finder.
                  </p>
                </div>
              ) : canSubmitClaim ? (
                <form onSubmit={handleClaimSubmit} className="space-y-4">
                  {submitError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <div>
                    <label htmlFor="claim-proof" className="block text-sm font-medium text-slate-800 mb-1">
                      Proof of Ownership <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      id="claim-proof"
                      rows={3}
                      value={proofMessage}
                      onChange={(e) => setProofMessage(e.target.value)}
                      placeholder="Describe specific identifying marks, stickers, wallpaper, contents, or serial details only the owner would know..."
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                    {formErrors.proofMessage && (
                      <p className="mt-1 text-xs text-red-600">{formErrors.proofMessage}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="claim-contact" className="block text-sm font-medium text-slate-800 mb-1">
                      Preferred Campus Pickup / Contact Note <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="claim-contact"
                      type="text"
                      value={contactNote}
                      onChange={(e) => setContactNote(e.target.value)}
                      placeholder="e.g., Available near Student Union desk after 2 PM or reach via campus email"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    />
                    {formErrors.contactNote && (
                      <p className="mt-1 text-xs text-red-600">{formErrors.contactNote}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                  >
                    {submitting ? 'Submitting Claim...' : 'Submit Claim Request'}
                  </button>
                </form>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
