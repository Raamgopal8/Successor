import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import MobileLogin from "../mobile/pages/MobileLogin";
import MobileLoadingScreen from "../mobile/pages/MobileLoadingScreen";
import MobileDashboard from "../mobile/pages/MobileDashboard";
import MobileBoard from "../mobile/pages/MobileBoard";
import MobileAnalytics from "../mobile/pages/MobileAnalytics";
import MobileProfile from "../mobile/pages/MobileProfile";
import Privacy from "../component/privacy";
import Terms from "../component/terms";

export default function MobileRoutes() {
  return (
    <Routes>
      <Route path="/" element={<MobileLogin />} />
      <Route path="/app" element={<MobileLogin />} />
      <Route path="/loading" element={<MobileLoadingScreen />} />
      <Route path="/dashboard" element={<MobileDashboard />} />
      <Route path="/board" element={<MobileBoard />} />
      <Route path="/analytics" element={<MobileAnalytics />} />
      <Route path="/profile" element={<MobileProfile />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
