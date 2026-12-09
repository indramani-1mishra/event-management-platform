import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { DashboardPage } from './pages/DashboardPage';
import { EventFormPage } from './pages/EventFormPage';
import { EventParticipantsPage } from './pages/EventParticipantsPage';
import { EventsPage } from './pages/EventsPage';
import { FormBuilderPage } from './pages/FormBuilderPage';
import { HomePage } from './pages/HomePage';
import { LandingPageBuilderPage } from './pages/LandingPageBuilderPage';
import { LoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';
import { PublicEventPage } from './pages/PublicEventPage';
import { RegisterPage } from './pages/RegisterPage';
import { RegistrationConfirmationPage } from './pages/RegistrationConfirmationPage';
import { TicketCategoriesPage } from './pages/TicketCategoriesPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/event/:slug" element={<PublicEventPage />} />
      <Route path="/event/:slug/confirmation" element={<RegistrationConfirmationPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/events/new" element={<EventFormPage />} />
        <Route path="/events/:id/edit" element={<EventFormPage />} />
        <Route path="/events/:id/landing-page" element={<LandingPageBuilderPage />} />
        <Route path="/events/:id/form" element={<FormBuilderPage />} />
        <Route path="/events/:id/tickets" element={<TicketCategoriesPage />} />
        <Route path="/events/:id/participants" element={<EventParticipantsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
