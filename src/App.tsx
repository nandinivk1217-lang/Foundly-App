import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, sendEmailVerification, signOut, User } from 'firebase/auth';
import { AlertCircle, RefreshCw, ShieldAlert } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { ItemDetailModal } from './components/ItemDetailModal';
import { Navbar } from './components/Navbar';
import { auth, testConnection } from './lib/firebase';
import { formatReadableFirestoreError } from './lib/validation';
import { AuthPage } from './pages/AuthPage';
import { BrowsePage } from './pages/BrowsePage';
import { DashboardPage } from './pages/DashboardPage';
import { HomePage } from './pages/HomePage';
import { InfoPage } from './pages/InfoPages';
import { ReportFormPage } from './pages/ReportFormPage';
import { ensureUserProfile, fetchAllItems, fetchUserClaims } from './services/foundlyService';
import { AppPage, ClaimRequest, ItemReport } from './types/foundly';

function FoundlyApp() {
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authVersion, setAuthVersion] = useState(0);

  const [items, setItems] = useState<ItemReport[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [itemsError, setItemsError] = useState('');

  const [submittedClaims, setSubmittedClaims] = useState<ClaimRequest[]>([]);
  const [incomingClaims, setIncomingClaims] = useState<ClaimRequest[]>([]);
  const [loadingClaims, setLoadingClaims] = useState(false);

  const [selectedItem, setSelectedItem] = useState<ItemReport | null>(null);
  const [verifyNotice, setVerifyNotice] = useState('');

  const loadItems = useCallback(async () => {
    setLoadingItems(true);
    setItemsError('');
    try {
      const data = await fetchAllItems();
      setItems(data);
    } catch (err) {
      setItemsError(formatReadableFirestoreError(err));
    } finally {
      setLoadingItems(false);
    }
  }, []);

  const loadClaims = useCallback(async (uid: string) => {
    setLoadingClaims(true);
    try {
      const { submittedClaims: sub, incomingClaims: inc } = await fetchUserClaims(uid);
      setSubmittedClaims(sub);
      setIncomingClaims(inc);
    } catch (err) {
      console.error('Failed to load user claims:', err);
    } finally {
      setLoadingClaims(false);
    }
  }, []);

  useEffect(() => {
    testConnection();
    loadItems();

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (firebaseUser) {
        if (firebaseUser.emailVerified) {
          ensureUserProfile(firebaseUser).catch((err) => {
            console.error('Profile sync warning:', err);
          });
        }
        loadClaims(firebaseUser.uid);
      } else {
        setSubmittedClaims([]);
        setIncomingClaims([]);
      }
    });

    return unsubscribe;
  }, [loadItems, loadClaims]);

  const handleNavigate = (page: AppPage) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    await signOut(auth);
    setSelectedItem(null);
    if (currentPage === 'dashboard') {
      setCurrentPage('home');
    }
  };

  const handleRefreshUser = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    setUser(auth.currentUser);
    setAuthVersion((v) => v + 1);
    if (auth.currentUser.emailVerified) {
      await ensureUserProfile(auth.currentUser);
      setVerifyNotice('');
    }
  };

  const handleRefreshAll = async () => {
    await loadItems();
    if (user) {
      await loadClaims(user.uid);
    }
  };

  const userDisplayName =
    user?.displayName || user?.email?.split('@')[0] || 'Student';

  const existingClaimForSelected = selectedItem
    ? submittedClaims.find((claim) => claim.itemId === selectedItem.id)
    : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-[#faf8ff] text-slate-900" data-auth-version={authVersion}>
      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        user={user}
        userDisplayName={userDisplayName}
        onLogout={handleLogout}
      />

      {/* Email verification prompt for newly registered Email/Password accounts */}
      {authReady && user && !user.emailVerified && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-3">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs sm:text-sm text-amber-950">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                Please verify <span className="font-semibold">{user.email}</span> via the verification link sent to your inbox before creating reports or claims.
                {verifyNotice && <span className="ml-2 font-medium text-indigo-800">{verifyNotice}</span>}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await sendEmailVerification(user);
                    setVerifyNotice('Verification email sent!');
                  } catch (err) {
                    setVerifyNotice(err instanceof Error ? err.message : 'Unable to send email.');
                  }
                }}
                className="px-3 py-1.5 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg cursor-pointer"
              >
                Resend Email
              </button>
              <button
                type="button"
                onClick={handleRefreshUser}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                Refresh Status
              </button>
            </div>
          </div>
        </div>
      )}

      {itemsError && (
        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 pt-4">
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{itemsError}</span>
            </div>
            <button
              type="button"
              onClick={loadItems}
              className="px-3 py-1 text-xs font-semibold bg-white border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            items={items}
            loading={loadingItems}
            onNavigate={handleNavigate}
            onSelectItem={(item) => setSelectedItem(item)}
          />
        )}

        {currentPage === 'browse' && (
          <BrowsePage
            items={items}
            loading={loadingItems}
            onSelectItem={(item) => setSelectedItem(item)}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'report-lost' && (
          <ReportFormPage
            reportType="lost"
            user={user}
            onRequireAuth={() => handleNavigate('auth')}
            onItemCreated={(created) => setItems((prev) => [created, ...prev])}
            onNavigate={handleNavigate}
            onUserRefreshed={handleRefreshUser}
          />
        )}

        {currentPage === 'report-found' && (
          <ReportFormPage
            reportType="found"
            user={user}
            onRequireAuth={() => handleNavigate('auth')}
            onItemCreated={(created) => setItems((prev) => [created, ...prev])}
            onNavigate={handleNavigate}
            onUserRefreshed={handleRefreshUser}
          />
        )}

        {currentPage === 'dashboard' && (
          <DashboardPage
            user={user}
            allItems={items}
            submittedClaims={submittedClaims}
            incomingClaims={incomingClaims}
            loadingClaims={loadingClaims}
            onSelectItem={(item) => setSelectedItem(item)}
            onNavigate={handleNavigate}
            onRefreshAll={handleRefreshAll}
          />
        )}

        {currentPage === 'auth' && (
          <AuthPage
            onSuccess={() => {
              handleNavigate('dashboard');
            }}
          />
        )}

        {(currentPage === 'about' || currentPage === 'contact' || currentPage === 'privacy') && (
          <InfoPage page={currentPage} onNavigate={handleNavigate} />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      <ItemDetailModal
        item={selectedItem}
        allItems={items}
        user={user}
        existingClaimByUser={existingClaimForSelected}
        onClose={() => setSelectedItem(null)}
        onSelectItem={(nextItem) => setSelectedItem(nextItem)}
        onRequireAuth={() => {
          setSelectedItem(null);
          handleNavigate('auth');
        }}
        onClaimCreated={(claim) => {
          setSubmittedClaims((prev) => [claim, ...prev]);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FoundlyApp />
    </ErrorBoundary>
  );
}
