import "./App.css";
import "./mobile/mobile.css";
import React from "react";
import { BrowserRouter as Router } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import { isTauriApp } from "./services/updaterService";
import { useViewportMode } from "./mobile/hooks/useViewportMode";
import DesktopRoutes from "./routes/DesktopRoutes";
import WebRoutes from "./routes/WebRoutes";
import MobileRoutes from "./routes/MobileRoutes";

function App() {
  const isDesktop = isTauriApp();
  const { isMobile } = useViewportMode();

  return (
    <AppProvider>
      <Router>
        {isMobile ? <MobileRoutes /> : isDesktop ? <DesktopRoutes /> : <WebRoutes />}
      </Router>
    </AppProvider>
  );
}

export default App;
