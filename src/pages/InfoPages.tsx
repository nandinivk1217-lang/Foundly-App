import { ArrowLeft, Mail, ShieldCheck } from 'lucide-react';
import { AppPage } from '../types/foundly';

interface InfoPageProps {
  page: 'about' | 'contact' | 'privacy';
  onNavigate: (page: AppPage) => void;
}

export function InfoPage({ page, onNavigate }: InfoPageProps) {
  return (
    <div className="py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto bg-white border border-indigo-100 rounded-2xl p-6 sm:p-10 space-y-6">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </button>

        {page === 'about' && (
          <div className="space-y-4">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">About Foundly</h1>
            <p className="text-slate-700 leading-relaxed">
              Foundly is a campus community lost-and-found platform built to replace scattered bulletin boards and social media posts with a structured, searchable, and privacy-conscious recovery hub.
            </p>
            <p className="text-slate-700 leading-relaxed">
              Students can log misplaced or found belongings in seconds, browse active campus listings, review automated smart match suggestions, and verify ownership privately before returning items.
            </p>
          </div>
        )}

        {page === 'contact' && (
          <div className="space-y-4">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">Contact Campus Support</h1>
            <p className="text-slate-700 leading-relaxed">
              Need help recovering a high-value item, ID card, or keys? Reach out to your Campus Student Services desk or Campus Security Lost &amp; Found office for in-person assistance.
            </p>
            <div className="p-4 rounded-xl bg-[#faf8ff] border border-indigo-100 flex items-center gap-3 text-sm text-slate-800">
              <Mail className="w-5 h-5 text-indigo-600 shrink-0" />
              <span>campus-support@foundly.edu · Student Union Ground Floor Desk (Mon–Fri, 8:30 AM – 6:00 PM)</span>
            </div>
          </div>
        )}

        {page === 'privacy' && (
          <div className="space-y-4">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 font-display">Privacy &amp; Safety</h1>
            <div className="p-4 rounded-xl bg-[#faf8ff] border border-indigo-100 flex items-start gap-3 text-sm text-slate-700">
              <ShieldCheck className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
              <span>
                Foundly isolates student email addresses in protected user documents and never exposes private contact details or passwords in public item listings.
              </span>
            </div>
            <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700">
              <li>Only verified authenticated students can publish item reports or submit ownership claims.</li>
              <li>Claim verification messages and pickup notes are visible strictly to the claimant and the finder.</li>
              <li>Reporters can edit or delete their own reports at any time from My Dashboard.</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
