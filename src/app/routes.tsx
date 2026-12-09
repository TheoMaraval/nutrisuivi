import { Navigate, Route, Routes } from 'react-router';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage';
import { LoginPage } from '../features/auth/LoginPage';
import { NewPasswordPage } from '../features/auth/NewPasswordPage';
import { SignupPage } from '../features/auth/SignupPage';
import { OnboardingPage } from '../features/onboarding/OnboardingPage';
import { ComingSoonPage } from '../features/placeholder/ComingSoonPage';
import { PrivacyPage } from '../features/privacy/PrivacyPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { DayPage } from '../features/today/DayPage';
import { AppShell } from './AppShell';
import { GoalsGate, GuestOnly, RecoveryRedirect, RequireAuth, RequireRecovery } from './guards';
import { ScreenBoundary } from './ScreenBoundary';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<ScreenBoundary />}>
        <Route element={<RecoveryRedirect />}>
          <Route element={<GuestOnly />}>
            <Route path="/connexion" element={<LoginPage />} />
            <Route path="/inscription" element={<SignupPage />} />
            <Route path="/mot-de-passe-oublie" element={<ForgotPasswordPage />} />
          </Route>
          <Route path="/confidentialite" element={<PrivacyPage />} />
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
                <Route
                  path="/historique"
                  element={
                    <ComingSoonPage
                      title="Historique"
                      description="Le calendrier de tes journées arrive dans la prochaine version."
                    />
                  }
                />
                <Route
                  path="/bilan"
                  element={
                    <ComingSoonPage
                      title="Bilan"
                      description="Le bilan de la semaine et du mois arrive dans la prochaine version."
                    />
                  }
                />
                <Route path="/reglages" element={<SettingsPage />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}
