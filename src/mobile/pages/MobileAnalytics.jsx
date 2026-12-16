import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { exportNativeReport } from "../../utils/tauriBridge";
import MobileShell from "../layout/MobileShell";
import QuickCaptureModal from "../../component/QuickCaptureModal";
import ZenFocusDeck from "../../component/ZenFocusDeck";

export default function MobileAnalytics() {
  const navigate = useNavigate();
  const {
    currentUser,
    authLoading,
    displayName,
    flowVelocityScore,
    completedTasksCount,
    activeTasksCount,
    totalTasksCount,
    highImpactCount,
    habitsCount,
    completedHabitsCount,
    deepWorkHours,
    onTimeRate,
    categoryBreakdown,
    weeklyRhythmData,
    showToast,
  } = useApp();

  const [showQuickCapture, setShowQuickCapture] = useState(false);
  const [showZenDeck, setShowZenDeck] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!authLoading && !currentUser) {
      const isGuest = localStorage.getItem("successor_guest_session") === "true";
      if (!isGuest) navigate("/", { replace: true });
    }
  }, [authLoading, currentUser, navigate]);

  const handleExportReport = async () => {
    setExporting(true);
    try {
      const dateStr = new Date().toISOString().split("T")[0];
      const content = [
        `# Successor Executive Report (${dateStr})`,
        `User: ${displayName}`,
        `Flow Velocity: ${flowVelocityScore ?? 0}%`,
        `Deep Work Hours: ${deepWorkHours ?? 0}h`,
        `On-Time Completion Rate: ${onTimeRate ?? 0}%`,
        `Tasks: ${completedTasksCount} completed / ${activeTasksCount} active (${totalTasksCount} total)`,
        `P1 High-Impact Active: ${highImpactCount}`,
        `Habits Completed Today: ${completedHabitsCount}/${habitsCount}`,
      ].join("\n");

      await exportNativeReport(`successor-report-${dateStr}.md`, content, "markdown");
      showToast?.("Executive report exported");
    } catch (err) {
      showToast?.("Export failed");
    } finally {
      setExporting(false);
    }
  };

  const safeCategories = Array.isArray(categoryBreakdown) ? categoryBreakdown : [];
  const safeWeekly = Array.isArray(weeklyRhythmData) ? weeklyRhythmData : [];
  const maxWeeklyVal = Math.max(
    1,
    ...safeWeekly.map((d) => Number(d.completed || d.count || d.value || 0))
  );

  return (
    <MobileShell
      title="Analytics"
      subtitle="Velocity & Flow Telemetry"
      onQuickCapture={() => setShowQuickCapture(true)}
      onOpenZen={() => setShowZenDeck(true)}
      headerRight={
        <button
          type="button"
          disabled={exporting}
          onClick={handleExportReport}
          className="px-2.5 py-1.5 rounded-full bg-surface-container-high text-on-surface text-xs font-semibold flex items-center gap-1 touch-manipulation disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[15px]">download</span>
          Export
        </button>
      }
    >
      <div className="space-y-4">
        {/* Hero Velocity Card */}
        <section className="rounded-2xl p-4 bg-gradient-to-br from-primary to-primary-container text-on-primary shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider opacity-85 font-semibold">
                Flow Velocity Score
              </p>
              <p className="text-4xl font-bold mt-1">{flowVelocityScore ?? 0}%</p>
            </div>
            <div className="text-right text-xs opacity-90 space-y-1">
              <p>{deepWorkHours ?? 0}h Deep Work</p>
              <p>{onTimeRate ?? 0}% On-Time</p>
            </div>
          </div>
        </section>

        {/* 2x2 KPI Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl p-3.5 bg-surface-container-lowest border border-outline-variant/20">
            <p className="text-xs text-on-surface-variant font-medium">Completed Tasks</p>
            <p className="text-2xl font-bold text-secondary mt-1">{completedTasksCount}</p>
            <p className="text-[11px] text-on-surface-variant mt-0.5">
              of {totalTasksCount} total
            </p>
          </div>
          <div className="rounded-2xl p-3.5 bg-surface-container-lowest border border-outline-variant/20">
            <p className="text-xs text-on-surface-variant font-medium">Active Queue</p>
            <p className="text-2xl font-bold text-primary mt-1">{activeTasksCount}</p>
            <p className="text-[11px] text-error mt-0.5">{highImpactCount} urgent</p>
          </div>
          <div className="rounded-2xl p-3.5 bg-surface-container-lowest border border-outline-variant/20">
            <p className="text-xs text-on-surface-variant font-medium">Habits Today</p>
            <p className="text-2xl font-bold text-on-surface mt-1">
              {completedHabitsCount}/{habitsCount}
            </p>
            <p className="text-[11px] text-on-surface-variant mt-0.5">Daily consistency</p>
          </div>
          <div className="rounded-2xl p-3.5 bg-surface-container-lowest border border-outline-variant/20">
            <p className="text-xs text-on-surface-variant font-medium">Deep Work</p>
            <p className="text-2xl font-bold text-tertiary mt-1">{deepWorkHours ?? 0}h</p>
            <p className="text-[11px] text-on-surface-variant mt-0.5">Logged focus</p>
          </div>
        </div>

        {/* Weekly Rhythm Bar Chart */}
        <section className="rounded-2xl p-4 bg-surface-container-lowest border border-outline-variant/20 space-y-3">
          <h2 className="font-['Plus_Jakarta_Sans'] text-sm font-bold text-on-surface">
            Weekly Rhythm
          </h2>
          {safeWeekly.length === 0 ? (
            <p className="text-xs text-on-surface-variant py-4 text-center">
              Complete tasks to populate your weekly rhythm.
            </p>
          ) : (
            <div className="flex items-end justify-between gap-2 h-32 pt-2">
              {safeWeekly.map((day, idx) => {
                const val = Number(day.completed || day.count || day.value || 0);
                const pct = Math.max(8, Math.round((val / maxWeeklyVal) * 100));
                return (
                  <div key={day.day || idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] font-bold text-on-surface-variant">{val}</span>
                    <div className="w-full bg-surface-container-low rounded-t-lg flex items-end h-20 overflow-hidden">
                      <div
                        style={{ height: `${pct}%` }}
                        className="w-full bg-primary rounded-t-lg transition-all"
                      />
                    </div>
                    <span className="text-[10px] font-semibold text-on-surface-variant">
                      {day.day || day.label || `D${idx + 1}`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Category Breakdown */}
        <section className="rounded-2xl p-4 bg-surface-container-lowest border border-outline-variant/20 space-y-3">
          <h2 className="font-['Plus_Jakarta_Sans'] text-sm font-bold text-on-surface">
            Category Breakdown
          </h2>
          {safeCategories.length === 0 ? (
            <p className="text-xs text-on-surface-variant py-2">No categorized tasks yet.</p>
          ) : (
            <div className="space-y-2.5">
              {safeCategories.map((cat, idx) => (
                <div key={cat.name || cat.label || idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-on-surface">
                      {cat.name || cat.label || "General"}
                    </span>
                    <span className="text-on-surface-variant font-medium">
                      {cat.count || 0} ({cat.percentage || 0}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-surface-container-low overflow-hidden">
                    <div
                      style={{ width: `${Math.min(100, cat.percentage || 0)}%` }}
                      className="h-full rounded-full bg-primary"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <QuickCaptureModal
        isOpen={showQuickCapture}
        onClose={() => setShowQuickCapture(false)}
      />
      <ZenFocusDeck isOpen={showZenDeck} onClose={() => setShowZenDeck(false)} />
    </MobileShell>
  );
}
