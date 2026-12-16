import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { getCircadianPeak } from "../../utils/tauriBridge";
import MobileShell from "../layout/MobileShell";
import BottomSheet from "../layout/BottomSheet";
import MobileTaskCard from "../components/MobileTaskCard";
import MobileTaskInspector from "../components/MobileTaskInspector";
import MobileHabitStrip from "../components/MobileHabitStrip";
import QuickCaptureModal from "../../component/QuickCaptureModal";
import ZenFocusDeck from "../../component/ZenFocusDeck";
import HabitManagerModal from "../../component/HabitManagerModal";
import LabelCustomizerModal from "../../component/LabelCustomizerModal";
import MorningPlanningModal from "../../component/MorningPlanningModal";
import EveningShutdownModal from "../../component/EveningShutdownModal";
import RolloverDiagnosticBanner from "../../component/RolloverDiagnosticBanner";
import OverloadGuardMeter from "../../component/OverloadGuardMeter";

export default function MobileDashboard() {
  const navigate = useNavigate();
  const {
    currentUser,
    authLoading,
    userProfile,
    displayName,
    tasks,
    loadingTasks,
    moveTaskStatus,
    activeTasksCount,
    highImpactCount,
    todayCompletedTasksCount,
    flowVelocityScore,
    timerSeconds,
    timerRunning,
    formattedTimer,
    startTimer,
    pauseTimer,
    resetTimer,
    dailyHighlightTasks,
    runDailyRolloverAndReset,
  } = useApp();

  const [showQuickCapture, setShowQuickCapture] = useState(false);
  const [showZenDeck, setShowZenDeck] = useState(false);
  const [showHabitManager, setShowHabitManager] = useState(false);
  const [showLabelCustomizer, setShowLabelCustomizer] = useState(false);
  const [showMorningPlan, setShowMorningPlan] = useState(false);
  const [showEveningShutdown, setShowEveningShutdown] = useState(false);
  const [inspectedTask, setInspectedTask] = useState(null);
  const [quickMoveTask, setQuickMoveTask] = useState(null);
  const [taskFilter, setTaskFilter] = useState("active"); // "active" | "highlights" | "completed"
  const [circadianInfo, setCircadianInfo] = useState(null);

  useEffect(() => {
    if (!authLoading && !currentUser) {
      const isGuest = localStorage.getItem("successor_guest_session") === "true";
      if (!isGuest) navigate("/", { replace: true });
    }
  }, [authLoading, currentUser, navigate]);

  useEffect(() => {
    const chrono = userProfile?.chronotype || "lark";
    getCircadianPeak(chrono).then(setCircadianInfo).catch(() => {});
  }, [userProfile?.chronotype]);

  const safeTasks = useMemo(() => (Array.isArray(tasks) ? tasks : []), [tasks]);

  const filteredTasks = useMemo(() => {
    if (taskFilter === "highlights") {
      return Array.isArray(dailyHighlightTasks) ? dailyHighlightTasks : [];
    }
    if (taskFilter === "completed") {
      return safeTasks.filter((t) => t.status === "completed" || t.completed);
    }
    return safeTasks.filter((t) => t.status !== "completed" && !t.completed);
  }, [safeTasks, dailyHighlightTasks, taskFilter]);

  const greeting = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return "Good morning";
    if (hr < 17) return "Good afternoon";
    return "Good evening";
  }, []);

  return (
    <MobileShell
      title={`${greeting}, ${displayName?.split(" ")[0] || "Flow"}`}
      subtitle={`${activeTasksCount} active • ${todayCompletedTasksCount} done today`}
      onQuickCapture={() => setShowQuickCapture(true)}
      onOpenZen={() => setShowZenDeck(true)}
    >
      <div className="space-y-4">
        {/* Rollover Diagnostic & Overload Guard */}
        <RolloverDiagnosticBanner />
        <OverloadGuardMeter />

        {/* Ritual Quick Actions (Morning Plan / Evening Shutdown / Rollover / Labels) */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => setShowMorningPlan(true)}
            className="shrink-0 px-3 py-2 rounded-xl bg-primary-fixed/60 text-on-primary-fixed text-xs font-semibold flex items-center gap-1.5 touch-manipulation"
          >
            <span className="material-symbols-outlined text-[16px]">wb_sunny</span>
            Morning Plan
          </button>
          <button
            type="button"
            onClick={() => setShowEveningShutdown(true)}
            className="shrink-0 px-3 py-2 rounded-xl bg-surface-container-high text-on-surface text-xs font-semibold flex items-center gap-1.5 touch-manipulation"
          >
            <span className="material-symbols-outlined text-[16px]">nights_stay</span>
            Shutdown
          </button>
          <button
            type="button"
            onClick={() => runDailyRolloverAndReset?.()}
            className="shrink-0 px-3 py-2 rounded-xl bg-surface-container-high text-on-surface text-xs font-semibold flex items-center gap-1.5 touch-manipulation"
          >
            <span className="material-symbols-outlined text-[16px]">autorenew</span>
            Rollover
          </button>
          <button
            type="button"
            onClick={() => setShowLabelCustomizer(true)}
            className="shrink-0 px-3 py-2 rounded-xl bg-surface-container-high text-on-surface text-xs font-semibold flex items-center gap-1.5 touch-manipulation"
          >
            <span className="material-symbols-outlined text-[16px]">label</span>
            Labels
          </button>
        </div>

        {/* Focus & Circadian Card */}
        <section className="rounded-2xl p-4 bg-gradient-to-br from-primary to-primary-container text-on-primary shadow-md">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-[11px] uppercase tracking-wider opacity-85 font-semibold">
                Deep Work Timer
              </p>
              <p className="font-mono text-3xl font-bold tracking-tight mt-0.5">
                {formattedTimer}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowZenDeck(true)}
              className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1 touch-manipulation"
            >
              <span className="material-symbols-outlined text-[15px]">self_improvement</span>
              Zen Mode
            </button>
          </div>

          {circadianInfo?.window_label && (
            <p className="text-[11px] opacity-90 mb-3 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">schedule</span>
              Peak: {circadianInfo.window_label}
            </p>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => (timerRunning ? pauseTimer() : startTimer())}
              className="flex-1 py-2.5 rounded-xl bg-white text-primary font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-transform touch-manipulation"
            >
              <span className="material-symbols-outlined text-[18px]">
                {timerRunning ? "pause" : "play_arrow"}
              </span>
              {timerRunning ? "Pause Focus" : "Start Focus"}
            </button>
            <button
              type="button"
              onClick={() => resetTimer()}
              aria-label="Reset timer"
              className="py-2.5 px-3.5 rounded-xl bg-white/15 text-white text-xs font-semibold touch-manipulation"
            >
              Reset
            </button>
          </div>
        </section>

        {/* Compact KPI Strip */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl p-3 bg-surface-container-lowest border border-outline-variant/20 text-center">
            <p className="text-lg font-bold text-on-surface">{activeTasksCount}</p>
            <p className="text-[11px] text-on-surface-variant">Active</p>
          </div>
          <div className="rounded-2xl p-3 bg-surface-container-lowest border border-outline-variant/20 text-center">
            <p className="text-lg font-bold text-error">{highImpactCount}</p>
            <p className="text-[11px] text-on-surface-variant">Urgent</p>
          </div>
          <div className="rounded-2xl p-3 bg-surface-container-lowest border border-outline-variant/20 text-center">
            <p className="text-lg font-bold text-secondary">{flowVelocityScore ?? 0}%</p>
            <p className="text-[11px] text-on-surface-variant">Velocity</p>
          </div>
        </div>

        {/* Daily Habits Strip */}
        <MobileHabitStrip onManageHabits={() => setShowHabitManager(true)} />

        {/* Tasks Section */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-['Plus_Jakarta_Sans'] text-sm font-bold text-on-surface">
              Tasks
            </h2>
            <div className="flex bg-surface-container-high p-0.5 rounded-xl text-[11px] font-semibold">
              {[
                { id: "active", label: "Active" },
                { id: "highlights", label: "Highlights" },
                { id: "completed", label: "Done" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTaskFilter(t.id)}
                  className={`px-2.5 py-1 rounded-lg transition-all touch-manipulation ${
                    taskFilter === t.id
                      ? "bg-surface-container-lowest text-primary shadow-xs"
                      : "text-on-surface-variant"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {loadingTasks ? (
            <div className="py-8 text-center text-xs text-on-surface-variant">
              Loading tasks...
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="py-8 px-4 rounded-2xl bg-surface-container-low text-center">
              <p className="text-xs font-medium text-on-surface-variant mb-3">
                No tasks in this view yet.
              </p>
              <button
                type="button"
                onClick={() => setShowQuickCapture(true)}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold"
              >
                + Add Task
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredTasks.map((task) => (
                <MobileTaskCard
                  key={task.id}
                  task={task}
                  showStatusBadge
                  onInspect={(t) => setInspectedTask(t)}
                  onQuickMove={(t) => setQuickMoveTask(t)}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Quick Move Status Bottom Sheet */}
      <BottomSheet
        isOpen={Boolean(quickMoveTask)}
        onClose={() => setQuickMoveTask(null)}
        title="Move Task"
        subtitle={quickMoveTask?.title}
      >
        <div className="grid grid-cols-1 gap-2">
          {[
            { id: "backlog", label: "Backlog" },
            { id: "ready", label: "Ready for Today" },
            { id: "in_progress", label: "In Progress" },
            { id: "review", label: "Review" },
            { id: "completed", label: "Completed" },
          ].map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={async () => {
                await moveTaskStatus(quickMoveTask.id, col.id);
                setQuickMoveTask(null);
              }}
              className={`w-full py-3 px-4 rounded-xl text-left text-sm font-semibold flex items-center justify-between ${
                quickMoveTask?.status === col.id
                  ? "bg-primary-fixed text-on-primary-fixed"
                  : "bg-surface-container-low text-on-surface"
              }`}
            >
              <span>{col.label}</span>
              {quickMoveTask?.status === col.id && (
                <span className="material-symbols-outlined text-[18px]">check</span>
              )}
            </button>
          ))}
        </div>
      </BottomSheet>

      {/* Task Inspector Bottom Sheet */}
      <MobileTaskInspector
        task={inspectedTask}
        isOpen={Boolean(inspectedTask)}
        onClose={() => setInspectedTask(null)}
      />

      {/* Existing Feature Modals */}
      <QuickCaptureModal
        isOpen={showQuickCapture}
        onClose={() => setShowQuickCapture(false)}
      />
      <ZenFocusDeck isOpen={showZenDeck} onClose={() => setShowZenDeck(false)} />
      <HabitManagerModal
        isOpen={showHabitManager}
        onClose={() => setShowHabitManager(false)}
      />
      <LabelCustomizerModal
        isOpen={showLabelCustomizer}
        onClose={() => setShowLabelCustomizer(false)}
      />
      <MorningPlanningModal
        isOpen={showMorningPlan}
        onClose={() => setShowMorningPlan(false)}
      />
      <EveningShutdownModal
        isOpen={showEveningShutdown}
        onClose={() => setShowEveningShutdown(false)}
        onEnterRechargeMode={() => {
          setShowEveningShutdown(false);
          setShowZenDeck(true);
        }}
      />
    </MobileShell>
  );
}
