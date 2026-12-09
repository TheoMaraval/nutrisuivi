import { Navigate, Route, Routes } from 'react-router';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage';
import { LoginPage } from '../features/auth/LoginPage';
import { NewPasswordPage } from '../features/auth/NewPasswordPage';
import { SignupPage } from '../features/auth/SignupPage';
import { OnboardingPage } from '../features/onboarding/OnboardingPage';
import { PrivacyPage } from '../features/privacy/PrivacyPage';
import { TodayPreview } from '../features/today/TodayPreview';
import {
  GuestOnly,
  RecoveryRedirect,
  RequireAuth,
  RequireGoals,
  RequireNoGoals,
  RequireRecovery,
} from './guards';

export function AppRoutes() {
  return (
    <Routes>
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
          <Route element={<RequireNoGoals />}>
            <Route path="/bienvenue" element={<OnboardingPage />} />
          </Route>
          <Route element={<RequireGoals />}>
            <Route path="/" element={<TodayPreview />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
