import { BrowserRouter, Route, Routes } from "react-router-dom";

import { AuthProvider } from "./auth/AuthProvider";
import { ProtectedRoute } from "./routes/ProtectedRoute";
import { AdminRoute } from "./routes/AdminRoute";
import { AppLayout } from "./components/AppLayout";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { EventsPage } from "./pages/EventsPage";
import { BookingsPage } from "./pages/BookingsPage";
import { AdminEventsPage } from "./pages/AdminEventsPage";
import { AdminEventFormPage } from "./pages/AdminEventFormPage";
import { NotFoundPage } from "./pages/NotFoundPage";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<EventsPage />} />
              <Route path="/bookings" element={<BookingsPage />} />
            </Route>
          </Route>

          <Route element={<AdminRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/admin" element={<AdminEventsPage />} />
              <Route
                path="/admin/events/new"
                element={<AdminEventFormPage mode="create" />}
              />
              <Route
                path="/admin/events/:id/edit"
                element={<AdminEventFormPage mode="edit" />}
              />
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
