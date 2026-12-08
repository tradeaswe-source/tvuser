import { Routes, Route, useLocation, Navigate } from "react-router-dom";
import { useState, useEffect, lazy, Suspense } from "react";
import { useUserAuth } from './context/UserAuthContext';
import axios from 'axios';
import { API_BASE_URL } from './api/config';
import { paintMode, getMode } from './lib/theme';

// Mobile Components
const HomeDashboardMobile = lazy(() => import("./components/home/HomeDashboard"));
const SettingsProfileMobile = lazy(() => import("./components/profile/SettingsProfile"));
import TopNavBarMobile from "./components/navigation/TopNavBar";
import TradeUIMobile from "./components/trade/TradeUI";
import MarketSection from "./components/trade/MarketSection/MarketSection";
const SupportMobile = lazy(() => import("./components/support/Support"));
const OpenSupportMobile = lazy(() => import("./components/support/OpenSupport"));
import SideBarMobile from "./components/sidebar/SideBar";
import DesktopSidebar from "./components/desktop/DesktopSidebar";
const NotificationMobile = lazy(() => import("./components/notification/index"));
const DepositeStageMobile = lazy(() => import("./components/wallet/DepositChooser"));
const WalletPage = lazy(() => import("./components/wallet/WalletPage"));
const CryptoDeposit = lazy(() => import("./components/wallet/CryptoDeposit"));
const Convert = lazy(() => import("./components/wallet/Convert"));
const WithdrawPage = lazy(() => import("./components/withdrawal/withdrawalsystem/WithdrawalSystem"));
const TransactionHistoryMobile = lazy(() => import("./components/transactionhistory/TransactionHistoryScreen"));
const AccountUpgradeMobile = lazy(() => import("./components/accountupgrade/AccountUpgrade1"));
const AccountReferralMobile = lazy(() => import("./components/referrals/AccountReferral1"));
const CopyTradingMobile = lazy(() => import("./components/copytrade/CopyTrading"));
const CopyTradingPositions = lazy(() => import("./components/copytrade/CopyTradingPositions"));
import MiningMobile from "./components/mining/Mining";

// Desktop Components
import HomeDashboardDesktop from "./desktopcomponents/home/HomeDashboard1";
import SettingsProfileDesktop from "./desktopcomponents/profile/ProfileInformation";
import TradeUIDesktop from "./desktopcomponents/trade/TradingActivities";
import MarketSectionDesktop from "./components/trade/MarketSection/MarketSection";
import SupportDesktop from "./desktopcomponents/support/SupportTicket";
import DepositeStageDesktop from "./desktopcomponents/Deposite/PaymentMethod";
import WithdrawDesktop from "./desktopcomponents/withdraw/SelectWithdrawalMethod";
import NotificationDesktop from "./desktopcomponents/notification/Notification";
import TransactionHistoryDesktop from "./desktopcomponents/transactionhistory/TransactionHistory";
import AccountUpgradeDesktop from "./desktopcomponents/upgradeaccount/UpgradeAccount";
import AccountReferralDesktop from "./desktopcomponents/referrals/Referrals";
import OpenSupportDesktop from "./desktopcomponents/support/OpenSupportDesktop";
import CopyTradingDesktop from "./components/copytrade/CopyTrading";
import CopyTradingPositionsDesktop from "./components/copytrade/CopyTradingPositions";
const TraderProfile = lazy(() => import("./components/copytrade/TraderProfile"));
import MiningDesktop from "./components/mining/Mining";
const SignalPackage1 = lazy(() => import("./components/signals/SignalPackage1"));

// Trading & mining
const LiveTrading = lazy(() => import("./components/trading/LiveTrading"));
const TradingHub = lazy(() => import("./components/trading/TradingHub"));
const MiningPage = lazy(() => import("./components/mining/MiningPage"));

// Wealth products
const Investing = lazy(() => import("./components/products/Investing"));
const Assets = lazy(() => import("./components/products/Assets"));
const Nfts = lazy(() => import("./components/products/Nfts"));
import { BrandLogo } from "./lib/useBrand";
const Staking = lazy(() => import("./components/products/Staking"));
const RealEstate = lazy(() => import("./components/products/RealEstate"));
const RealEstateProject = lazy(() => import("./components/products/RealEstateProject"));
const ColdStorage = lazy(() => import("./components/products/ColdStorage"));
const Cards = lazy(() => import("./components/products/Cards"));
const CardActivation = lazy(() => import("./components/products/Cards").then((m) => ({ default: m.CardActivation })));
const Rewards = lazy(() => import("./components/products/Rewards"));
const SmartTrader = lazy(() => import("./components/products/SmartTrader"));
const WalletConnect = lazy(() => import("./components/products/WalletConnect"));

// Layouts
import DesktopLayout from "./desktopcomponents/DesktopLayout";
import { SidebarProvider } from "./context/SidebarContext";
import { UserAuthProvider } from './context/UserAuthContext';
import { BalanceProvider } from './context/BalanceContext';
import { NotificationProvider } from './context/NotificationContext';
import UserPopupHandler from './components/UserPopupHandler';
import Navbar from "./Navbar";
import VerificationStatusModal from './components/VerificationStatusModal';
import BlockedNoticeModal from './components/BlockedNoticeModal';
import { LimitBanner, LiveNotificationBanner } from './components/notice/AppNotices';

import PackageUpgradeModal from './components/PackageUpgradeModal';
const PaymentSystem = lazy(() => import("./components/subscribe/PaymentSystem"));
const PaymentSystemSignal = lazy(() => import("./components/subscribe/PaymentSystemSignal"));

// Auth Pages
const LoginPage = lazy(() => import("./desktopcomponents/authpages/loginpage/LoginScreen"));
const ForgotPasswordPage = lazy(() => import("./desktopcomponents/authpages/loginpage/ForgotPassword"));
const Landing = lazy(() => import("./landing/Landing"));
const BlogIndex = lazy(() => import("./landing/Blog").then((m) => ({ default: m.BlogIndex })));
const BlogPostPage = lazy(() => import("./landing/Blog").then((m) => ({ default: m.BlogPostPage })));
const HelpIndex = lazy(() => import("./landing/Help").then((m) => ({ default: m.HelpIndex })));
const HelpCategoryPage = lazy(() => import("./landing/Help").then((m) => ({ default: m.HelpCategoryPage })));
const SignupPage = lazy(() => import("./desktopcomponents/authpages/signup/SignUpForm"));
const WelcomePage = lazy(() => import("./desktopcomponents/authpages/welcome/InputDesign"));

/** Branded full-screen state for app start-up and sign-out (same look as the sign-in pages). */
function FullScreenStatus({ text }) {
  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-5 bg-[var(--page)] text-zinc-100">
      <span className="relative flex items-center justify-center w-16 h-16">
        <span className="absolute inset-0 rounded-full border-2 border-white/10 border-t-blue-500 animate-spin" />
        <BrandLogo square className="w-8 h-8" />
      </span>
      {text && <p className="text-[14px] font-medium text-neutral-300">{text}</p>}
    </div>
  );
}

/** Shown in the page area while a page's code downloads (first visit only; then it is cached). */
function PageLoading() {
  return (
    <div className="flex-1 min-h-[60vh] flex items-center justify-center" role="status" aria-label="Loading">
      <span className="w-8 h-8 rounded-full border-2 border-white/10 border-t-blue-500 animate-spin" />
    </div>
  );
}

function AppContent() {
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState({
    emailRequested: false,
    phoneRequested: false
  });
  // One shell for every screen size: the mobile layout (the desktop shell is retired).
  const [isMobile, setIsMobile] = useState(true);
  const [showPackagePopup, setShowPackagePopup] = useState(false);
  // Only one dialog at a time: admin popups first, then the package upgrade, then email/phone checks.
  const [popupsActive, setPopupsActive] = useState(false);

  const location = useLocation();
  const { user, loading, error, token, loggingOut } = useUserAuth();

  const [prevPackage, setPrevPackage] = useState(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [newPackage, setNewPackage] = useState(null);
  const { refreshUser } = useUserAuth();
  





  useEffect(() => {
    if (!user) return;
  
    if (prevPackage && user.accountType !== prevPackage) {
      setNewPackage(user.accountType);
      setShowUpgradeModal(true);
    }
  
    // Update stored package for future comparisons
    if (user.accountType) {
      setPrevPackage(user.accountType);
    }
  }, [user?.accountType]);



  useEffect(() => {
    if (!user || !token) return;
  
    const sendVisit = async () => {
      try {
        await axios.post(`${API_BASE_URL}/history/record`, {
          url: window.location.pathname,
          timestamp: new Date().toISOString()
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } catch (err) {
        console.error("Failed to record page visit:", err);
      }
    };
  
    sendVisit();
  }, [location.pathname]);

  useEffect(() => {
    const handleResize = () => setIsMobile(true);
    window.addEventListener("resize", handleResize);

    if (user?.verification) {
      const { emailVerified, phoneVerified, emailVerificationToken, phoneVerificationCode } = user.verification;
      const emailReq = emailVerificationToken && !emailVerified;
      const phoneReq = phoneVerificationCode && !phoneVerified;
      if (emailReq || phoneReq) {
        setVerificationStatus({ emailRequested: emailReq, phoneRequested: phoneReq });
        setShowVerificationModal(true);
      }
    }

    return () => window.removeEventListener("resize", handleResize);
  }, [user]);

  useEffect(() => {
    if (user) {
      console.log("User isOnline status:", user.isOnline);
    }
  }, [user]);


useEffect(() => {
  console.log("Checking package popup conditions...");
  if (!user || !user.pendingPackage?._id) return;

  const seen = localStorage.getItem(`seenPackage_${user.pendingPackage._id}`);
  console.log("Package ID:", user.pendingPackage._id);
  console.log("Seen in localStorage:", seen);
  console.log("Payment started:", user.packagePaymentStarted);

  // SHOW popup only if not seen and not started
  if (user.pendingPackage && !user.packagePaymentStarted) {
    setShowPackagePopup(true);
  } else {
    setShowPackagePopup(false); // Ensure modal is closed
  }
}, [user]);





  const isAuthRoute = ['/auth', '/signup', '/welcome', '/forgot-password'].includes(location.pathname);
  const isSignupRoute = location.pathname === '/signup';
  const isWelcomeRoute = location.pathname === '/welcome';
  // Light mode is for the signed-in app; public pages (landing, blog, help, sign-in) stay dark.
  const publicPage = !token || isAuthRoute || ['/', '/landing'].includes(location.pathname)
    || location.pathname.startsWith('/blog') || location.pathname.startsWith('/help');
  useEffect(() => { paintMode(getMode(), { force: publicPage }); }, [publicPage]);

  // 1. Global loading first
  if (loading.global) return <FullScreenStatus />;

 

  if (loggingOut) return <FullScreenStatus text="Signing you out…" />;
  

  // Public landing at "/" for everyone (and "/landing"); the dashboard lives at /dashboard.
  if (location.pathname === '/' || location.pathname === '/landing') {
    return <Landing />;
  }
  // Public blog (no login needed), styled like the landing page.
  if (location.pathname === '/blog' || location.pathname === '/blog/') return <BlogIndex />;
  if (location.pathname.startsWith('/blog/')) {
    return <Routes><Route path="/blog/:slug" element={<BlogPostPage />} /></Routes>;
  }
  // Public Help Center (FAQ), same look.
  if (location.pathname === '/help' || location.pathname === '/help/') return <HelpIndex />;
  if (location.pathname.startsWith('/help/')) {
    return <Routes><Route path="/help/:slug" element={<HelpCategoryPage />} /></Routes>;
  }

  if (!token && !isAuthRoute && !loggingOut) {
    return <Navigate to="/auth" replace />;
  }
  
  

  if (token && isAuthRoute && !isSignupRoute && !isWelcomeRoute) {
    return <Navigate to="/dashboard" replace />;
  }

  if (isAuthRoute) {
    return (
      <Routes>
        <Route path="/auth" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/welcome" element={<WelcomePage />} />
      </Routes>
    );
  }

  return (
    <SidebarProvider>
      {user?.status === 'Inactive' && (
    <BlockedNoticeModal reason={user?.blockReason || 'Your account has been restricted temporarily.'} />
  )}
      <LiveNotificationBanner />
      {isMobile ? (
        <>
          <VerificationStatusModal
            show={showVerificationModal && !popupsActive && !(showPackagePopup && user?.pendingPackage)}
            onClose={() => setShowVerificationModal(false)}
            emailRequested={verificationStatus.emailRequested}
            phoneRequested={verificationStatus.phoneRequested}
          />

          <PackageUpgradeModal
            show={showPackagePopup && !popupsActive}
            onClose={() => {
              if (user?.pendingPackage?._id) {
                localStorage.setItem(`seenPackage_${user.pendingPackage._id}`, 'true');
              }
              setShowPackagePopup(false);
            }}
            newPackage={user?.pendingPackage}
          />


          <UserPopupHandler onActiveChange={setPopupsActive} />
          <Navbar />
          <SideBarMobile />
          {/* Desktop only (1024px+): the inset sidebar; .tv-shell shifts the content by --sb-w. Phones are unchanged. */}
          <DesktopSidebar />
          <div className="tv-shell">
          <TopNavBarMobile />
          <LimitBanner info={user?.thresholdInfo} />
          <section key={location.pathname} className="flex flex-col overflow-y-auto min-h-screen bg-neutral-900 page-enter app-main">
            <Suspense fallback={<PageLoading />}><Routes>{appRoutes()}</Routes></Suspense>
          </section>
          </div>
        </>
      ) : (
        <>
         <VerificationStatusModal
            show={showVerificationModal && !popupsActive && !(showPackagePopup && user?.pendingPackage)}
            onClose={() => setShowVerificationModal(false)}
            emailRequested={verificationStatus.emailRequested}
            phoneRequested={verificationStatus.phoneRequested}
          />

          <PackageUpgradeModal
            show={showPackagePopup && !popupsActive}
            onClose={() => {
              if (user?.pendingPackage?._id) {
                localStorage.setItem(`seenPackage_${user.pendingPackage._id}`, 'true');
              }
              setShowPackagePopup(false);
            }}
            newPackage={user?.pendingPackage}
          />

        <Routes>
          
          <Route path="/" element={<DesktopLayout />}>
            {appRoutes()}
          </Route>
        </Routes>
        </>
      )}
    </SidebarProvider>
  );
}

// One route list for every screen size: the mobile pages, made responsive.
function appRoutes() {
  return (
    <>
      <Route path="/dashboard" element={<HomeDashboardMobile />} />
      <Route path="/payment" element={<PaymentSystem />} />
      <Route path="/signal-payment" element={<PaymentSystemSignal />} />
      <Route path="/settings" element={<SettingsProfileMobile />} />
      <Route path="/trade" element={<TradingHub />} />
      <Route path="/trademain" element={<LiveTrading />} />
      <Route path="/markets/:category" element={<LiveTrading />} />
      <Route path="/nfts" element={<Nfts />} />
      <Route path="/copytrade" element={<CopyTradingMobile />} />
      <Route path="/copy-positions" element={<CopyTradingPositions />} />
      <Route path="/copytrade/trader/:traderId" element={<TraderProfile />} />
      <Route path="/mining" element={<MiningPage />} />
      <Route path="/support" element={<SupportMobile />} />
      <Route path="/opensupport" element={<OpenSupportMobile />} />
      <Route path="/notification" element={<NotificationMobile />} />
      <Route path="/deposite" element={<DepositeStageMobile />} />
      <Route path="/deposit/crypto" element={<CryptoDeposit />} />
      <Route path="/wallet" element={<WalletPage />} />
      <Route path="/convert" element={<Convert />} />
      <Route path="/withdraw" element={<WithdrawPage />} />
      <Route path="/transactionhistory" element={<TransactionHistoryMobile />} />
      <Route path="/accountupgrade" element={<AccountUpgradeMobile />} />
      <Route path="/referrals" element={<AccountReferralMobile />} />
      <Route path="/signal-packages" element={<SignalPackage1 />} />
      <Route path="/assets" element={<Assets />} />
      <Route path="/invest" element={<Investing />} />
      <Route path="/staking" element={<Staking />} />
      <Route path="/real-estate" element={<RealEstate />} />
      <Route path="/real-estate/:id" element={<RealEstateProject />} />
      <Route path="/cold-storage" element={<ColdStorage />} />
      <Route path="/cards" element={<Cards />} />
      <Route path="/rewards" element={<Rewards />} />
      <Route path="/cards/activate/:id" element={<CardActivation />} />
      <Route path="/ai-trader" element={<SmartTrader />} />
      <Route path="/wallets" element={<WalletConnect />} />
      {/* Old or mistyped links (e.g. /login) land on the dashboard instead of an empty page. */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </>
  );
}

function App() {
  return (
    <UserAuthProvider>
      <BalanceProvider>
        <NotificationProvider>
          <Suspense fallback={<FullScreenStatus />}><AppContent /></Suspense>
        </NotificationProvider>
      </BalanceProvider>
    </UserAuthProvider>
  );
}

export default App;