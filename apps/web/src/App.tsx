import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { LandingPage } from "./pages/LandingPage";
import { TenantIntakePage } from "./pages/TenantIntakePage";
import { StaffDashboardPage } from "./pages/StaffDashboardPage";
import { StaffRequestPage } from "./pages/StaffRequestPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/tenant"
        element={
          <Layout>
            <TenantIntakePage />
          </Layout>
        }
      />
      <Route
        path="/staff"
        element={
          <Layout>
            <StaffDashboardPage />
          </Layout>
        }
      />
      <Route
        path="/staff/requests/:id"
        element={
          <Layout>
            <StaffRequestPage />
          </Layout>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
