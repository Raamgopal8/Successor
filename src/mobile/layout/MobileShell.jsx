import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import logo from "../../assets/logo.png";
import { useApp } from "../../context/AppContext";
import MobileVoiceCaptureSheet from "../components/MobileVoiceCaptureSheet";

const NAV_ITEMS = [
  { path: "/dashboard", label: "Today", icon: "dashboard" },
  { path: "/board", label: "Board", icon: "view_kanban" },
  { path: "/analytics", label: "Stats", icon: "insights" },
  { path: "/profile", label: "Profile", icon: "person" },
];

export default function MobileShell({
  title = "Successor",
  subtitle,
  onQuickCapture,
  onOpenZen,
  headerRight,
  showFab = true,
  children,
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const [showVoiceCapture, setShowVoiceCapture] = useState(false);
  const {
    formattedTimer,
    timerRunning,
    startTimer,
    pauseTimer,
    flowVelocityScore,
    globalToast,
  } = useApp();

  return (
    <div className="mobile-shell flex flex-col w-full text-on-surface">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 bg-surface-container-low/95 backdrop-blur-md border-b border-outline-variant/15 pt-safe">
        <div className="flex items-center justify-between h-14 px-4 max-w-lg mx-auto">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={logo}
              alt="Successor"
              className="w-7 h-7 rounded-lg object-contain shrink-0"
            />
            <div className="min-w-0">
              <h1 className="font-['Plus_Jakarta_Sans'] text-base font-bold text-on-surface leading-tight truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-[11px] text-on-surface-variant leading-tight truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerRight}

            {/* Focus Timer Pill */}
            <button
              type="button"
              onClick={() => (onOpenZen ? onOpenZen() : timerRunning ? pauseTimer() : startTimer())}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold transition-all active:scale-95 touch-manipulation ${
                timerRunning
                  ? "bg-primary text-on-primary shadow-sm"
                  : "bg-surface-container-high text-on-surface"
              }`}
              title="Focus Timer"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  timerRunning ? "bg-secondary-fixed animate-pulse" : "bg-outline"
                }`}
              />
              <span className="font-mono tabular-nums">{formattedTimer}</span>
            </button>

            {/* Velocity Pill */}
            <div className="hidden xs:flex items-center gap-1 px-2 py-1 rounded-full bg-secondary-container/60 text-on-secondary-container text-[11px] font-bold">
              <span>{flowVelocityScore ?? 0}%</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-lg mx-auto px-4 pt-4 mobile-content-pad">
        {children}
      </main>

      {/* Global Toast */}
      {globalToast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-inverse-surface text-inverse-on-surface text-xs font-medium shadow-lg max-w-[90vw] text-center pointer-events-none">
          {typeof globalToast === "string" ? globalToast : globalToast.message}
        </div>
      )}

      {/* Floating Action Buttons: Voice Capture (Mic) + Quick Capture (+) */}
      {showFab && (
        <div
          style={{ bottom: "calc(4.75rem + env(safe-area-inset-bottom, 0px))" }}
          className="fixed right-4 z-40 flex flex-col items-center gap-2.5"
        >
          <button
            type="button"
            onClick={() => setShowVoiceCapture(true)}
            aria-label="Voice Command Task"
            className="w-12 h-12 rounded-2xl bg-secondary text-on-secondary shadow-lg shadow-secondary/30 flex items-center justify-center active:scale-95 transition-transform touch-manipulation"
          >
            <span className="material-symbols-outlined text-[22px]">mic</span>
          </button>

          {onQuickCapture && (
            <button
              type="button"
              onClick={onQuickCapture}
              aria-label="Quick Capture Task"
              className="w-14 h-14 rounded-2xl bg-primary text-on-primary shadow-lg shadow-primary/30 flex items-center justify-center active:scale-95 transition-transform touch-manipulation"
            >
              <span className="material-symbols-outlined text-[26px]">add</span>
            </button>
          )}
        </div>
      )}

      <MobileVoiceCaptureSheet
        isOpen={showVoiceCapture}
        onClose={() => setShowVoiceCapture(false)}
      />

      {/* Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 inset-x-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md border-t border-outline-variant/20 pb-safe"
      >
        <div className="grid grid-cols-4 h-16 max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const active = location.pathname === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`flex flex-col items-center justify-center gap-0.5 touch-manipulation transition-colors ${
                  active
                    ? "text-primary font-semibold"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[22px] px-3 py-0.5 rounded-full transition-colors ${
                    active ? "bg-primary-fixed text-on-primary-fixed" : ""
                  }`}
                >
                  {item.icon}
                </span>
                <span className="text-[11px] leading-none">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
