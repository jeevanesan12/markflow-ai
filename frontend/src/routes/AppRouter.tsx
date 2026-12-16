import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AnalyticsPage } from "../pages/analytics/AnalyticsPage";
import { ApprovalsPage } from "../pages/approvals/ApprovalsPage";
import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";
import { BrandDnaPage } from "../pages/brand/BrandDnaPage";
import { CalendarPage } from "../pages/calendar/CalendarPage";
import { CampaignsPage } from "../pages/campaigns/CampaignsPage";
import { DashboardPage } from "../pages/dashboard/DashboardPage";
import { LandingPage } from "../pages/LandingPage";
import { SettingsPage } from "../pages/settings/SettingsPage";
import { ProtectedRoute } from "./ProtectedRoute";

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/brand-dna" element={<BrandDnaPage />} />
          <Route path="/campaigns" element={<CampaignsPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/approvals" element={<ApprovalsPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
