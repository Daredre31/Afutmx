import { Route, Routes } from "react-router-dom";
import { LoginPage } from "./features/auth/LoginPage";
import { ProtectedRoute } from "./features/auth/ProtectedRoute";
import { AppLayout } from "./layouts/AppLayout";
import { NotFoundPage } from "./pages/NotFoundPage";
import { SessionsPage } from "./features/sessions/SessionsPage";
import { SessionPage } from "./features/sessions/SessionPage";
import { ReportsPage } from "./features/reports/ReportsPage";
import { HomePage } from "./features/home/HomePage";
import { CoursesPage } from "./features/courses/CoursesPage";
import { StudentsPage } from "./features/students/StudentsPage";
import { ImportPage } from "./features/students/ImportPage";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/sessions" element={<SessionsPage />} />
          <Route path="/sessions/:id" element={<SessionPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/students/import" element={<ImportPage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
