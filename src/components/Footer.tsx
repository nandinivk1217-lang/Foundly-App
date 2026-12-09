import { Compass } from 'lucide-react';
import { AppPage } from '../types/foundly';

interface FooterProps {
  onNavigate: (page: AppPage) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-indigo-100 bg-white mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-2 text-slate-900 font-bold font-display text-lg cursor-pointer"
          >
            <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <Compass className="w-4 h-4" />
            </span>
            Foundly
          </button>
          <p className="text-sm text-slate-600">
            Smart Campus Lost &amp; Found — helping students reunite with their belongings safely.
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-6 text-sm font-medium text-slate-600" aria-label="Footer navigation">
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className="hover:text-indigo-700 transition-colors cursor-pointer"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="hover:text-indigo-700 transition-colors cursor-pointer"
          >
            Contact
          </button>
          <button
            type="button"
            onClick={() => onNavigate('privacy')}
            className="hover:text-indigo-700 transition-colors cursor-pointer"
          >
            Privacy
          </button>
        </nav>
      </div>
    </footer>
  );
}
