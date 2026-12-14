import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import RoleRoute from './routes/RoleRoute';

// Landing Pages
import Home from './pages/landing/Home';
import FeaturesPage from './pages/landing/FeaturesPage';
import SecurityPage from './pages/landing/SecurityPage';
import FAQPage from './pages/landing/FAQPage';
import HowItWorksPage from './pages/landing/HowItWorksPage';
import AboutPage from './pages/landing/AboutPage';
import ReportPage from './pages/landing/ReportPage';
import AnonymousReport from './pages/landing/AnonymousReport';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import VerifyEmail from './pages/auth/VerifyEmail';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

// Reporter Pages
import ReporterDashboard from './pages/reporter/ReporterDashboard';
import SubmitReport from './pages/reporter/SubmitReport';
import MyReports from './pages/reporter/MyReports';
import Counselling from './pages/reporter/Counselling';
import Feedback from './pages/reporter/Feedback';

// Counsellor Pages
import CounsellorDashboard from './pages/counsellor/CounsellorDashboard';
import CaseManagement from './pages/counsellor/CaseManagement';
import CaseDetails from './pages/counsellor/CaseDetails';
import CaseReport from './pages/counsellor/CaseReport';
import CaseReportPrint from './pages/counsellor/CaseReportPrint';
import CounsellingManagement from './pages/counsellor/CounsellingManagement';
import MyNotes from './pages/counsellor/MyNotes';

// Coordinator Pages
import CoordinatorDashboard from './pages/coordinator/CoordinatorDashboard';
import CaseCoordination from './pages/coordinator/CaseCoordination';
import Analytics from './pages/coordinator/Analytics';
import Notifications from './pages/shared/Notifications';
import AuditLog from './pages/coordinator/AuditLog';
import CounsellorManagement from './pages/coordinator/CounsellorManagement';
import ReporterManagement from './pages/coordinator/ReporterManagement';
import CounsellingCoordination from './pages/coordinator/CounsellingCoordination';
import CounsellingTeam from './pages/CounsellingTeam';
import TeamManagement from './pages/coordinator/TeamManagement';
import FeedbackManagement from './pages/coordinator/FeedbackManagement';
import DocumentRepository from './pages/coordinator/DocumentRepository';

// Layout
import MainLayout from './layouts/MainLayout';

function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public Landing Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/security" element={<SecurityPage />} />
        <Route path="/faq" element={<FAQPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/report" element={<ReportPage />} />
        <Route path="/anonymous-report" element={<AnonymousReport />} />
        <Route path="/counselling-team" element={<CounsellingTeam />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          {/* Reporter Routes */}
          <Route
            path="reporter"
            element={
              <RoleRoute roles={['reporter']}>
                <ReporterDashboard />
              </RoleRoute>
            }
          />
          <Route
            path="reporter/submit-report"
            element={
              <RoleRoute roles={['reporter']}>
                <SubmitReport />
              </RoleRoute>
            }
          />
          <Route
            path="reporter/my-reports"
            element={
              <RoleRoute roles={['reporter']}>
                <MyReports />
              </RoleRoute>
            }
          />
          <Route
            path="reporter/counselling"
            element={
              <RoleRoute roles={['reporter']}>
                <Counselling />
              </RoleRoute>
            }
          />
          <Route
            path="reporter/feedback"
            element={
              <RoleRoute roles={['reporter']}>
                <Feedback />
              </RoleRoute>
            }
          />

          {/* Counsellor Routes */}
          <Route
            path="counsellor"
            element={
              <RoleRoute roles={['counsellor', 'coordinator']}>
                <CounsellorDashboard />
              </RoleRoute>
            }
          />
          <Route
            path="counsellor/cases"
            element={
              <RoleRoute roles={['counsellor', 'coordinator']}>
                <CaseManagement />
              </RoleRoute>
            }
          />
          <Route
            path="counsellor/cases/:id"
            element={
              <RoleRoute roles={['counsellor', 'coordinator']}>
                <CaseDetails />
              </RoleRoute>
            }
          />
          <Route
            path="counsellor/cases/:id/report/:reportId/print"
            element={
              <RoleRoute roles={['counsellor', 'coordinator']}>
                <CaseReportPrint />
              </RoleRoute>
            }
          />
          <Route
            path="counsellor/cases/:id/report/:reportId"
            element={
              <RoleRoute roles={['counsellor', 'coordinator']}>
                <CaseReport />
              </RoleRoute>
            }
          />
          <Route
            path="counsellor/counselling"
            element={
              <RoleRoute roles={['counsellor']}>
                <CounsellingManagement />
              </RoleRoute>
            }
          />
          <Route
            path="counsellor/notes"
            element={
              <RoleRoute roles={['counsellor']}>
                <MyNotes />
              </RoleRoute>
            }
          />
          <Route
            path="counsellor/documents"
            element={
              <RoleRoute roles={['counsellor']}>
                <DocumentRepository />
              </RoleRoute>
            }
          />

          {/* Coordinator Routes */}
          <Route
            path="coordinator"
            element={
              <RoleRoute roles={['coordinator']}>
                <CoordinatorDashboard />
              </RoleRoute>
            }
          />
          <Route
            path="coordinator/coordination"
            element={
              <RoleRoute roles={['coordinator']}>
                <CaseCoordination />
              </RoleRoute>
            }
          />
          <Route
            path="coordinator/team"
            element={
              <RoleRoute roles={['coordinator']}>
                <TeamManagement />
              </RoleRoute>
            }
          />
          <Route
            path="coordinator/counselling"
            element={
              <RoleRoute roles={['coordinator']}>
                <CounsellingCoordination />
              </RoleRoute>
            }
          />
          <Route
            path="coordinator/feedback"
            element={
              <RoleRoute roles={['coordinator']}>
                <FeedbackManagement />
              </RoleRoute>
            }
          />
          <Route
            path="coordinator/documents"
            element={
              <RoleRoute roles={['coordinator']}>
                <DocumentRepository />
              </RoleRoute>
            }
          />
          <Route
            path="coordinator/analytics"
            element={
              <RoleRoute roles={['coordinator']}>
                <Analytics />
              </RoleRoute>
            }
          />

          {/* Shared: notifications for every authenticated role */}
          <Route
            path="notifications"
            element={
              <RoleRoute roles={['reporter', 'counsellor', 'coordinator']}>
                <Notifications />
              </RoleRoute>
            }
          />
          <Route
            path="coordinator/counsellors"
            element={
              <RoleRoute roles={['coordinator']}>
                <CounsellorManagement />
              </RoleRoute>
            }
          />
          <Route
            path="coordinator/reporters"
            element={
              <RoleRoute roles={['coordinator']}>
                <ReporterManagement />
              </RoleRoute>
            }
          />
          <Route
            path="coordinator/audit-log"
            element={
              <RoleRoute roles={['coordinator']}>
                <AuditLog />
              </RoleRoute>
            }
          />
        </Route>

        {/* Legacy route redirects */}
        <Route path="/reporter" element={<Navigate to="/dashboard/reporter" replace />} />
        <Route path="/counsellor" element={<Navigate to="/dashboard/counsellor" replace />} />
        <Route path="/coordinator" element={<Navigate to="/dashboard/coordinator" replace />} />

        {/* Catch all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;
