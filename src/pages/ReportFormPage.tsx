import { ChangeEvent, FormEvent, useState } from 'react';
import { sendEmailVerification, User } from 'firebase/auth';
import { AlertCircle, CheckCircle2, ImagePlus, Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import { formatReadableFirestoreError, validateItemForm } from '../lib/validation';
import { createItemReport, ensureUserProfile, uploadItemPhoto } from '../services/foundlyService';
import { AppPage, ITEM_CATEGORIES, ItemCategory, ItemReport, ReportType } from '../types/foundly';

interface ReportFormPageProps {
  reportType: ReportType;
  user: User | null;
  onRequireAuth: () => void;
  onItemCreated: (item: ItemReport) => void;
  onNavigate: (page: AppPage) => void;
  onUserRefreshed: () => Promise<void>;
}

export function ReportFormPage({
  reportType,
  user,
  onRequireAuth,
  onItemCreated,
  onNavigate,
  onUserRefreshed,
}: ReportFormPageProps) {
  const isLost = reportType === 'lost';
  const today = new Date().toISOString().slice(0, 10);

  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Electronics');
  const [description, setDescription] = useState('');
  const [colour, setColour] = useState('');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState(today);
  const [imageUrl, setImageUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoUploadNote, setPhotoUploadNote] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdItem, setCreatedItem] = useState<ItemReport | null>(null);
  const [verificationMsg, setVerificationMsg] = useState('');

  if (!user) {
    return (
      <div className="py-14 px-4 sm:px-6">
        <div className="max-w-lg mx-auto bg-white border border-indigo-100 rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 font-display">
            Sign In to {isLost ? 'Report a Lost Item' : 'Report a Found Item'}
          </h1>
          <p className="text-sm text-slate-600">
            Student authentication keeps campus reports trustworthy and lets you track matches and manage claims from your dashboard.
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl cursor-pointer"
          >
            Login or Register
          </button>
        </div>
      </div>
    );
  }

  if (!user.emailVerified) {
    return (
      <div className="py-14 px-4 sm:px-6">
        <div className="max-w-lg mx-auto bg-white border border-amber-200 rounded-2xl p-8 space-y-4">
          <div className="flex items-center gap-3 text-amber-800">
            <ShieldAlert className="w-6 h-6 shrink-0" />
            <h1 className="text-lg font-bold font-display">Email Verification Required</h1>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            Your account ({user.email}) needs a verified email before writing reports to Firestore. Click the verification link sent to your inbox, then refresh your status below.
          </p>
          {verificationMsg && (
            <div className="p-3 rounded-xl bg-indigo-50 text-xs text-indigo-800">{verificationMsg}</div>
          )}
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={async () => {
                try {
                  await sendEmailVerification(user);
                  setVerificationMsg('Verification email resent. Please check your inbox or spam folder.');
                } catch (err) {
                  setVerificationMsg(err instanceof Error ? err.message : 'Unable to resend email right now.');
                }
              }}
              className="px-4 py-2 text-sm font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl cursor-pointer"
            >
              Resend Verification Email
            </button>
            <button
              type="button"
              onClick={async () => {
                await onUserRefreshed();
                if (authCheckVerified(user)) {
                  await ensureUserProfile(user);
                } else {
                  setVerificationMsg('Email still shows unverified. Open the link in your inbox first, then click refresh.');
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              I&apos;ve Verified — Refresh
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handlePhotoFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setPhotoUploadNote('');
    setFieldErrors((prev) => ({ ...prev, imageUrl: '' }));
    try {
      const url = await uploadItemPhoto(user.uid, file);
      setImageUrl(url);
      setPhotoUploadNote('Photo uploaded to Firebase Storage.');
    } catch (err) {
      setPhotoUploadNote(
        err instanceof Error
          ? `${err.message} (You can also paste a public HTTPS image URL or leave photo blank.)`
          : 'Unable to upload photo. You can paste an HTTPS image URL or leave blank.',
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const input = {
      itemName,
      category,
      description,
      colour,
      location,
      date,
      imageUrl,
    };

    const errors = validateItemForm(input);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await ensureUserProfile(user);
      const created = await createItemReport(user, reportType, input);
      onItemCreated(created);
      setCreatedItem(created);
      setItemName('');
      setDescription('');
      setColour('');
      setLocation('');
      setImageUrl('');
      setPhotoUploadNote('');
    } catch (err) {
      setSubmitError(formatReadableFirestoreError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (createdItem) {
    return (
      <div className="py-12 px-4 sm:px-6">
        <div className="max-w-xl mx-auto bg-white border border-indigo-100 rounded-2xl p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold text-slate-900 font-display">
              {isLost ? 'Lost Item Reported' : 'Found Item Reported'}
            </h1>
            <p className="text-sm text-slate-600">
              Your report for <span className="font-semibold text-slate-900">{createdItem.itemName}</span> is now live on the campus board and indexed for smart matching.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl cursor-pointer"
            >
              View in My Dashboard
            </button>
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="px-5 py-2.5 text-sm font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-xl cursor-pointer"
            >
              Browse All Items
            </button>
            <button
              type="button"
              onClick={() => setCreatedItem(null)}
              className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Submit Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-10 sm:py-12 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="space-y-1.5">
          <p className="text-sm font-semibold text-indigo-700">
            {isLost ? 'Lost Belonging Report' : 'Found Belonging Report'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">
            {isLost ? 'Report a Lost Item' : 'Report a Found Item'}
          </h1>
          <p className="text-sm text-slate-600">
            {isLost
              ? 'Provide clear visual details so finders can identify your item. Avoid posting private ID numbers or passwords.'
              : 'Share general appearance and location found. Keep one or two identifying details private so the true owner can verify ownership.'}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white border border-indigo-100 rounded-2xl p-6 sm:p-8 space-y-5"
          noValidate
        >
          {submitError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="report-item-name" className="block text-sm font-medium text-slate-800 mb-1">
                Item Name <span className="text-red-500">*</span>
              </label>
              <input
                id="report-item-name"
                type="text"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder={isLost ? 'e.g., Blue Hydro Flask 32oz' : 'e.g., Silver USB-C Charger'}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
              {fieldErrors.itemName && <p className="mt-1 text-xs text-red-600">{fieldErrors.itemName}</p>}
            </div>

            <div>
              <label htmlFor="report-category" className="block text-sm font-medium text-slate-800 mb-1">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                id="report-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {fieldErrors.category && <p className="mt-1 text-xs text-red-600">{fieldErrors.category}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="report-description" className="block text-sm font-medium text-slate-800 mb-1">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              id="report-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                isLost
                  ? 'Describe brand, size, distinct scratches, or stickers (avoid sensitive ID numbers)...'
                  : 'Describe general appearance and condition without revealing secret verification details...'
              }
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
            {fieldErrors.description && <p className="mt-1 text-xs text-red-600">{fieldErrors.description}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="report-colour" className="block text-sm font-medium text-slate-800 mb-1">
                Colour <span className="text-red-500">*</span>
              </label>
              <input
                id="report-colour"
                type="text"
                value={colour}
                onChange={(e) => setColour(e.target.value)}
                placeholder="e.g., Navy Blue"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
              {fieldErrors.colour && <p className="mt-1 text-xs text-red-600">{fieldErrors.colour}</p>}
            </div>

            <div>
              <label htmlFor="report-location" className="block text-sm font-medium text-slate-800 mb-1">
                {isLost ? 'Last Seen Location' : 'Location Found'} <span className="text-red-500">*</span>
              </label>
              <input
                id="report-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Science Library 2nd Floor"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
              {fieldErrors.location && <p className="mt-1 text-xs text-red-600">{fieldErrors.location}</p>}
            </div>

            <div>
              <label htmlFor="report-date" className="block text-sm font-medium text-slate-800 mb-1">
                {isLost ? 'Date Lost' : 'Date Found'} <span className="text-red-500">*</span>
              </label>
              <input
                id="report-date"
                type="date"
                max={today}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
              {fieldErrors.date && <p className="mt-1 text-xs text-red-600">{fieldErrors.date}</p>}
            </div>
          </div>

          {/* Optional Photo */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <label htmlFor="report-photo-url" className="block text-sm font-medium text-slate-800">
              Optional Item Photo
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-xl cursor-pointer whitespace-nowrap shrink-0">
                <ImagePlus className="w-4 h-4" />
                {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingPhoto}
                  onChange={handlePhotoFileChange}
                  className="sr-only"
                />
              </label>
              <input
                id="report-photo-url"
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Or paste an https:// image URL (optional)"
                className="flex-1 px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
            {photoUploadNote && <p className="text-xs text-slate-600">{photoUploadNote}</p>}
            {fieldErrors.imageUrl && <p className="text-xs text-red-600">{fieldErrors.imageUrl}</p>}
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingPhoto}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
            >
              {submitting ? 'Submitting Report...' : isLost ? 'Submit Lost Report' : 'Submit Found Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function authCheckVerified(user: User): boolean {
  return Boolean(user.emailVerified);
}
