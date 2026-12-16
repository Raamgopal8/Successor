import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { useViewportMode } from "../hooks/useViewportMode";
import {
  getStoredGCalAuth,
  requestGCalAccessToken,
  disconnectGCal,
} from "../../services/googleCalendar";
import { getNativeSystemInfo, getNativeDeviceUuid } from "../../utils/tauriBridge";
import {
  isVoicebackEnabled,
  setVoicebackEnabled,
  speakTaskSaved,
} from "../utils/voiceFeedback";
import MobileShell from "../layout/MobileShell";
import BottomSheet from "../layout/BottomSheet";
import QuickCaptureModal from "../../component/QuickCaptureModal";
import ZenFocusDeck from "../../component/ZenFocusDeck";
import LabelCustomizerModal from "../../component/LabelCustomizerModal";
import HabitManagerModal from "../../component/HabitManagerModal";

export default function MobileProfile() {
  const navigate = useNavigate();
  const {
    currentUser,
    authLoading,
    userProfile,
    displayName,
    displayTitle,
    avatarUrl,
    saveUserProfile,
    logout,
    showToast,
  } = useApp();

  const { uiPreference, setUiMode } = useViewportMode();

  const [showQuickCapture, setShowQuickCapture] = useState(false);
  const [showZenDeck, setShowZenDeck] = useState(false);
  const [showLabelCustomizer, setShowLabelCustomizer] = useState(false);
  const [showHabitManager, setShowHabitManager] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);

  const [editName, setEditName] = useState(displayName || "");
  const [editTitle, setEditTitle] = useState(displayTitle || "");
  const [chronotype, setChronotype] = useState(userProfile?.chronotype || "lark");

  const [gcalConnected, setGcalConnected] = useState(false);
  const [voicebackOn, setVoicebackOn] = useState(isVoicebackEnabled);
  const [systemInfo, setSystemInfo] = useState(null);
  const [deviceUuid, setDeviceUuid] = useState(null);

  useEffect(() => {
    if (!authLoading && !currentUser) {
      const isGuest = localStorage.getItem("successor_guest_session") === "true";
      if (!isGuest) navigate("/", { replace: true });
    }
  }, [authLoading, currentUser, navigate]);

  useEffect(() => {
    setEditName(displayName || "");
    setEditTitle(displayTitle || "");
    setChronotype(userProfile?.chronotype || "lark");
  }, [displayName, displayTitle, userProfile?.chronotype]);

  useEffect(() => {
    const auth = getStoredGCalAuth();
    setGcalConnected(Boolean(auth?.accessToken));
    getNativeSystemInfo().then(setSystemInfo).catch(() => {});
    getNativeDeviceUuid().then(setDeviceUuid).catch(() => {});
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    await saveUserProfile?.({
      displayName: editName.trim() || displayName,
      displayTitle: editTitle.trim(),
      chronotype,
    });
    setShowEditProfile(false);
    showToast?.("Profile updated");
  };

  const handleChronotypeChange = async (next) => {
    setChronotype(next);
    await saveUserProfile?.({ chronotype: next });
    showToast?.(`Chronotype set to ${next}`);
  };

  const handleToggleGCal = async () => {
    if (gcalConnected) {
      disconnectGCal();
      setGcalConnected(false);
      showToast?.("Google Calendar disconnected");
    } else {
      try {
        await requestGCalAccessToken(currentUser?.email || "");
        setGcalConnected(true);
        showToast?.("Google Calendar connected");
      } catch (err) {
        showToast?.("Google Calendar connection cancelled");
      }
    }
  };

  const handleLogout = async () => {
    await logout?.();
    navigate("/", { replace: true });
  };

  return (
    <MobileShell
      title="Profile & Settings"
      subtitle={currentUser?.email || "Workstation"}
      onQuickCapture={() => setShowQuickCapture(true)}
      onOpenZen={() => setShowZenDeck(true)}
    >
      <div className="space-y-4">
        {/* User Card */}
        <section className="rounded-2xl p-4 bg-surface-container-lowest border border-outline-variant/20 flex items-center gap-3.5">
          <img
            src={avatarUrl}
            alt={displayName}
            className="w-14 h-14 rounded-2xl object-cover bg-primary-fixed shrink-0"
          />
          <div className="flex-1 min-w-0">
            <h2 className="font-['Plus_Jakarta_Sans'] text-base font-bold text-on-surface truncate">
              {displayName}
            </h2>
            <p className="text-xs text-on-surface-variant truncate">
              {displayTitle || currentUser?.email || "Successor Member"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowEditProfile(true)}
            className="px-3 py-1.5 rounded-xl bg-surface-container-high text-xs font-semibold text-on-surface touch-manipulation"
          >
            Edit
          </button>
        </section>

        {/* Circadian Chronotype */}
        <section className="rounded-2xl p-4 bg-surface-container-lowest border border-outline-variant/20 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
            Circadian Chronotype
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "lark", label: "Morning Lark", icon: "wb_sunny" },
              { id: "falcon", label: "Midday Falcon", icon: "light_mode" },
              { id: "owl", label: "Night Owl", icon: "nights_stay" },
            ].map((c) => {
              const active = chronotype === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleChronotypeChange(c.id)}
                  className={`py-2.5 px-2 rounded-xl text-center border transition-all touch-manipulation ${
                    active
                      ? "bg-primary-fixed text-on-primary-fixed border-primary/40 font-bold"
                      : "bg-surface-container-low text-on-surface-variant border-transparent font-medium"
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px] block mb-0.5">
                    {c.icon}
                  </span>
                  <span className="text-[11px] block leading-tight">{c.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Workspace & Integrations */}
        <section className="rounded-2xl bg-surface-container-lowest border border-outline-variant/20 divide-y divide-outline-variant/15 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowLabelCustomizer(true)}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left touch-manipulation"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-primary text-[20px]">label</span>
              <div>
                <p className="text-sm font-semibold text-on-surface">Custom Task Labels</p>
                <p className="text-xs text-on-surface-variant">Manage categories &amp; colors</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant text-[18px]">
              chevron_right
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowHabitManager(true)}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left touch-manipulation"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-secondary text-[20px]">bolt</span>
              <div>
                <p className="text-sm font-semibold text-on-surface">Habit Manager</p>
                <p className="text-xs text-on-surface-variant">Frequencies &amp; streak shields</p>
              </div>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant text-[18px]">
              chevron_right
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleGCal}
            className="w-full px-4 py-3.5 flex items-center justify-between text-left touch-manipulation"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-tertiary text-[20px]">
                calendar_month
              </span>
              <div>
                <p className="text-sm font-semibold text-on-surface">Google Calendar</p>
                <p className="text-xs text-on-surface-variant">
                  {gcalConnected ? "Connected" : "Tap to connect"}
                </p>
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                gcalConnected
                  ? "bg-secondary-container text-on-secondary-container"
                  : "bg-surface-container-high text-on-surface-variant"
              }`}
            >
              {gcalConnected ? "Synced" : "Off"}
            </span>
          </button>
        </section>

        {/* Voice & Audio Feedback */}
        <section className="rounded-2xl p-4 bg-surface-container-lowest border border-outline-variant/20 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-on-surface">
                Voice Command Voiceback
              </h3>
              <p className="text-xs text-on-surface-variant">
                Speaks &ldquo;Ok {displayName?.split(/\s+/)[0] || "there"}, task saved&rdquo;
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !voicebackOn;
                setVoicebackOn(next);
                setVoicebackEnabled(next);
                showToast?.(next ? "Voiceback enabled" : "Voiceback muted");
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors touch-manipulation ${
                voicebackOn
                  ? "bg-secondary-container text-on-secondary-container"
                  : "bg-surface-container-high text-on-surface-variant"
              }`}
            >
              {voicebackOn ? "On" : "Muted"}
            </button>
          </div>
          <button
            type="button"
            onClick={() => speakTaskSaved(displayName)}
            className="w-full py-2.5 rounded-xl bg-surface-container-low text-primary text-xs font-semibold flex items-center justify-center gap-1.5 touch-manipulation"
          >
            <span className="material-symbols-outlined text-[16px]">volume_up</span>
            Test Voiceback
          </button>
        </section>

        {/* UI Mode Switcher */}
        <section className="rounded-2xl p-4 bg-surface-container-lowest border border-outline-variant/20 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
              Interface Mode
            </h3>
            <span className="text-[11px] text-on-surface-variant capitalize">
              Current: {uiPreference}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {["auto", "mobile", "desktop"].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setUiMode(mode)}
                className={`py-2 rounded-xl text-xs font-semibold capitalize touch-manipulation ${
                  uiPreference === mode
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-high text-on-surface-variant"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </section>

        {/* System Diagnostics */}
        {systemInfo && (
          <section className="rounded-2xl p-4 bg-surface-container-low text-xs text-on-surface-variant space-y-1">
            <p className="font-semibold text-on-surface">Device Info</p>
            <p>
              Platform: {systemInfo.os} ({systemInfo.arch})
            </p>
            {deviceUuid && <p className="truncate">Device ID: {deviceUuid}</p>}
          </section>
        )}

        {/* Legal & Logout */}
        <div className="flex items-center justify-center gap-4 text-xs text-on-surface-variant pt-1">
          <Link to="/privacy">Privacy Policy</Link>
          <span>•</span>
          <Link to="/terms">Terms of Service</Link>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full py-3.5 rounded-2xl bg-error-container text-on-error-container font-bold text-sm touch-manipulation"
        >
          Sign Out
        </button>
      </div>

      {/* Edit Profile Bottom Sheet */}
      <BottomSheet
        isOpen={showEditProfile}
        onClose={() => setShowEditProfile(false)}
        title="Edit Profile"
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              Display Name
            </label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              Role / Focus Title
            </label>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              placeholder="e.g. Product Engineer"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-sm outline-none focus:border-primary"
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-primary text-on-primary font-semibold text-sm"
          >
            Save Profile
          </button>
        </form>
      </BottomSheet>

      <QuickCaptureModal
        isOpen={showQuickCapture}
        onClose={() => setShowQuickCapture(false)}
      />
      <ZenFocusDeck isOpen={showZenDeck} onClose={() => setShowZenDeck(false)} />
      <LabelCustomizerModal
        isOpen={showLabelCustomizer}
        onClose={() => setShowLabelCustomizer(false)}
      />
      <HabitManagerModal
        isOpen={showHabitManager}
        onClose={() => setShowHabitManager(false)}
      />
    </MobileShell>
  );
}
