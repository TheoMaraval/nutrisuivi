import { Navigate, Route, Routes } from 'react-router';
import { AccountPage } from '../features/account/AccountPage';
import { ChangePasswordPage } from '../features/account/ChangePasswordPage';
import { EmailLinkPage } from '../features/auth/EmailLinkPage';
import { EMAIL_LINK_PATH } from '../features/auth/emailLink';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage';
import { FavoritesPage } from '../features/favorites/FavoritesPage';
import { FoodsPage } from '../features/foods/FoodsPage';
import { HistoryPage } from '../features/history/HistoryPage';
import { LoginPage } from '../features/auth/LoginPage';
import { NewPasswordPage } from '../features/auth/NewPasswordPage';
import { SignupPage } from '../features/auth/SignupPage';
import { OnboardingPage } from '../features/onboarding/OnboardingPage';
import { PrivacyPage } from '../features/privacy/PrivacyPage';
import { ReportPage } from '../features/report/ReportPage';
import { GoalsSettingsPage } from '../features/settings/GoalsSettingsPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { TrackingSettingsPage } from '../features/settings/TrackingSettingsPage';
import { DayPage } from '../features/today/DayPage';
import { AppShell } from './AppShell';
import { GoalsGate, GuestOnly, RecoveryRedirect, RequireAuth, RequireRecovery } from './guards';
import { ScreenBoundary } from './ScreenBoundary';
import { ScrollToTop } from './ScrollToTop';

export function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<ScreenBoundary />}>
          <Route element={<RecoveryRedirect />}>
            <Route element={<GuestOnly />}>
              <Route path="/connexion" element={<LoginPage />} />
              <Route path="/inscription" element={<SignupPage />} />
              <Route path="/mot-de-passe-oublie" element={<ForgotPasswordPage />} />
            </Route>
            <Route path="/confidentialite" element={<PrivacyPage />} />
            <Route path={EMAIL_LINK_PATH} element={<EmailLinkPage />} />
            <Route element={<RequireAuth />}>
              <Route element={<RequireRecovery />}>
                <Route path="/nouveau-mot-de-passe" element={<NewPasswordPage />} />
              </Route>
              <Route element={<GoalsGate need="no-goals" />}>
                <Route path="/bienvenue" element={<OnboardingPage />} />
              </Route>
              <Route element={<GoalsGate need="goals" />}>
                <Route element={<AppShell />}>
                  <Route path="/" element={<DayPage />} />
                  <Route path="/jour/:date" element={<DayPage />} />
                  <Route path="/historique" element={<HistoryPage />} />
                  <Route path="/bilan" element={<ReportPage />} />
                  <Route path="/reglages" element={<SettingsPage />} />
                  <Route path="/reglages/objectifs" element={<GoalsSettingsPage />} />
                  <Route path="/reglages/suivi" element={<TrackingSettingsPage />} />
                  <Route path="/reglages/aliments" element={<FoodsPage />} />
                  <Route path="/reglages/favoris" element={<FavoritesPage />} />
                  <Route path="/reglages/compte" element={<AccountPage />} />
                  <Route path="/reglages/mot-de-passe" element={<ChangePasswordPage />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Routes>
    </>
  );
}
