import { Navigate, Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { AdminLayout } from './components/admin/AdminLayout';
import { RequireAdmin } from './components/RequireAdmin';
import { RequireAuth } from './components/RequireAuth';
import { BookingDetailPage } from './pages/BookingDetailPage';
import { CenterDetailPage } from './pages/CenterDetailPage';
import { CentersPage } from './pages/CentersPage';
import { HallDetailPage } from './pages/HallDetailPage';
import { HallsPage } from './pages/HallsPage';
import { LoyaltyPage } from './pages/LoyaltyPage';
import { LoginPage } from './pages/LoginPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { OffersPage } from './pages/OffersPage';
import { PassesPage } from './pages/PassesPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { SectionDetailPage } from './pages/SectionDetailPage';
import { SectionsPage } from './pages/SectionsPage';
import { TrainerDetailPage } from './pages/TrainerDetailPage';
import { TrainersPage } from './pages/TrainersPage';
import { AdminBookingDetailPage } from './pages/admin/AdminBookingDetailPage';
import { AdminBookingsPage } from './pages/admin/AdminBookingsPage';
import { AdminCentersPage } from './pages/admin/AdminCentersPage';
import { AdminCustomersPage } from './pages/admin/AdminCustomersPage';
import { AdminHallsPage } from './pages/admin/AdminHallsPage';
import { AdminPlansPage } from './pages/admin/AdminPlansPage';
import { AdminPromotionsPage } from './pages/admin/AdminPromotionsPage';
import { AdminSectionsPage } from './pages/admin/AdminSectionsPage';
import { AdminSlotsPage } from './pages/admin/AdminSlotsPage';
import { AdminTrainersPage } from './pages/admin/AdminTrainersPage';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<SectionsPage />} />
        <Route path="sections/:id" element={<SectionDetailPage />} />
        <Route path="halls" element={<HallsPage />} />
        <Route path="halls/:id" element={<HallDetailPage />} />
        <Route path="trainers" element={<TrainersPage />} />
        <Route path="trainers/:id" element={<TrainerDetailPage />} />
        <Route path="centers" element={<CentersPage />} />
        <Route path="centers/:id" element={<CenterDetailPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route element={<RequireAuth />}>
          <Route path="profile" element={<ProfilePage />} />
          <Route path="bookings" element={<MyBookingsPage />} />
          <Route path="bookings/:id" element={<BookingDetailPage />} />
          <Route path="passes" element={<PassesPage />} />
          <Route path="loyalty" element={<LoyaltyPage />} />
          <Route path="offers" element={<OffersPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route element={<RequireAdmin />}>
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="slots" replace />} />
              <Route path="centers" element={<AdminCentersPage />} />
              <Route path="halls" element={<AdminHallsPage />} />
              <Route path="trainers" element={<AdminTrainersPage />} />
              <Route path="sections" element={<AdminSectionsPage />} />
              <Route path="slots" element={<AdminSlotsPage />} />
              <Route path="plans" element={<AdminPlansPage />} />
              <Route path="promotions" element={<AdminPromotionsPage />} />
              <Route path="customers" element={<AdminCustomersPage />} />
              <Route path="bookings" element={<AdminBookingsPage />} />
              <Route path="bookings/:id" element={<AdminBookingDetailPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
