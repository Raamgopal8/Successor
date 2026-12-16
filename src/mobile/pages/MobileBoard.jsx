import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import MobileShell from "../layout/MobileShell";
import BottomSheet from "../layout/BottomSheet";
import MobileTaskCard from "../components/MobileTaskCard";
import MobileTaskInspector from "../components/MobileTaskInspector";
import QuickCaptureModal from "../../component/QuickCaptureModal";
import ZenFocusDeck from "../../component/ZenFocusDeck";
import AiGoalPlannerModal from "../../component/AiGoalPlannerModal";
import LabelCustomizerModal from "../../component/LabelCustomizerModal";
import OverloadGuardMeter from "../../component/OverloadGuardMeter";

const COLUMNS = [
  { id: "backlog", title: "Backlog" },
  { id: "ready", title: "Ready" },
  { id: "in_progress", title: "In Progress" },
  { id: "review", title: "Review" },
  { id: "completed", title: "Done" },
];

export default function MobileBoard() {
  const navigate = useNavigate();
  const {
    currentUser,
    authLoading,
    tasks,
    moveTaskStatus,
    deleteCompletedTasks,
    completedTasksCount,
  } = useApp();

  const [activeColumn, setActiveColumn] = useState("ready");
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [inspectedTask, setInspectedTask] = useState(null);
  const [quickMoveTask, setQuickMoveTask] = useState(null);

  const [showQuickCapture, setShowQuickCapture] = useState(false);
  const [showZenDeck, setShowZenDeck] = useState(false);
  const [showAiPlanner, setShowAiPlanner] = useState(false);
  const [showLabelCustomizer, setShowLabelCustomizer] = useState(false);

  useEffect(() => {
    if (!authLoading && !currentUser) {
      const isGuest = localStorage.getItem("successor_guest_session") === "true";
      if (!isGuest) navigate("/", { replace: true });
    }
  }, [authLoading, currentUser, navigate]);

  const safeTasks = useMemo(() => (Array.isArray(tasks) ? tasks : []), [tasks]);

  const tasksByColumn = useMemo(() => {
    const grouped = {
      backlog: [],
      ready: [],
      in_progress: [],
      review: [],
      completed: [],
    };
    const q = searchQuery.trim().toLowerCase();

    for (const t of safeTasks) {
      if (q && !(t.title || "").toLowerCase().includes(q)) continue;
      if (priorityFilter !== "all") {
        const p = (t.priority || "").toLowerCase();
        if (priorityFilter === "urgent" && !p.includes("urgent") && !p.includes("p1")) continue;
        if (priorityFilter === "prior" && !p.includes("prior") && !p.includes("strategic") && !p.includes("p2")) continue;
        if (priorityFilter === "less" && !p.includes("less") && !p.includes("maintenance") && !p.includes("p3")) continue;
      }
      const status = t.completed ? "completed" : t.status || "ready";
      if (grouped[status]) grouped[status].push(t);
      else grouped.ready.push(t);
    }
    return grouped;
  }, [safeTasks, searchQuery, priorityFilter]);

  const currentTasks = tasksByColumn[activeColumn] || [];

  const handleClearCompleted = async () => {
    const count = tasksByColumn.completed.length;
    if (count === 0) return;
    if (
      window.confirm(
        `Permanently delete ${count} completed task${count > 1 ? "s" : ""}? (Total completed count of ${completedTasksCount} will be preserved).`
      )
    ) {
      await deleteCompletedTasks();
    }
  };

  return (
    <MobileShell
      title="Kanban Board"
      subtitle={`${safeTasks.length} total tasks`}
      onQuickCapture={() => setShowQuickCapture(true)}
      onOpenZen={() => setShowZenDeck(true)}
      headerRight={
        <button
          type="button"
          onClick={() => setShowAiPlanner(true)}
          className="px-2.5 py-1.5 rounded-full bg-primary-fixed text-on-primary-fixed text-xs font-bold flex items-center gap-1 touch-manipulation"
        >
          <span className="material-symbols-outlined text-[15px]">auto_awesome</span>
          AI Plan
        </button>
      }
    >
      <div className="space-y-3.5">
        <OverloadGuardMeter />

        {/* Search & Filter Row */}
        <div className="flex items-center gap-2">
          <div className="flex-1 relative">
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search board tasks..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/25 text-xs text-on-surface outline-none focus:border-primary"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowLabelCustomizer(true)}
            aria-label="Customize Labels"
            className="p-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant/25 text-on-surface-variant"
          >
            <span className="material-symbols-outlined text-[18px]">label</span>
          </button>
        </div>

        {/* Priority Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: "all", label: "All Priorities" },
            { id: "urgent", label: "Urgent" },
            { id: "prior", label: "Prior" },
            { id: "less", label: "Less" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setPriorityFilter(f.id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all touch-manipulation ${
                priorityFilter === f.id
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-high text-on-surface-variant"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Column Switcher Tabs */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1 border-b border-outline-variant/15">
          {COLUMNS.map((col) => {
            const active = activeColumn === col.id;
            const count = tasksByColumn[col.id]?.length || 0;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => setActiveColumn(col.id)}
                className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all touch-manipulation ${
                  active
                    ? "bg-primary text-on-primary shadow-xs"
                    : "bg-surface-container-low text-on-surface-variant"
                }`}
              >
                <span>{col.title}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                    active ? "bg-white/20 text-white" : "bg-surface-container-highest"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Clear Completed Action */}
        {activeColumn === "completed" && currentTasks.length > 0 && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleClearCompleted}
              className="px-3 py-1.5 rounded-lg bg-error-container text-on-error-container text-xs font-bold flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[15px]">delete_sweep</span>
              Clear Completed ({currentTasks.length})
            </button>
          </div>
        )}

        {/* Active Column Task Cards */}
        {currentTasks.length === 0 ? (
          <div className="py-10 px-4 rounded-2xl bg-surface-container-low text-center">
            <p className="text-xs text-on-surface-variant mb-3">
              No tasks in {COLUMNS.find((c) => c.id === activeColumn)?.title}.
            </p>
            <button
              type="button"
              onClick={() => setShowQuickCapture(true)}
              className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold"
            >
              + Create Task
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {currentTasks.map((task) => (
              <MobileTaskCard
                key={task.id}
                task={task}
                onInspect={(t) => setInspectedTask(t)}
                onQuickMove={(t) => setQuickMoveTask(t)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Quick Move Status Bottom Sheet */}
      <BottomSheet
        isOpen={Boolean(quickMoveTask)}
        onClose={() => setQuickMoveTask(null)}
        title="Move to Column"
        subtitle={quickMoveTask?.title}
      >
        <div className="grid grid-cols-1 gap-2">
          {COLUMNS.map((col) => (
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
              <span>{col.title}</span>
              {quickMoveTask?.status === col.id && (
                <span className="material-symbols-outlined text-[18px]">check</span>
              )}
            </button>
          ))}
        </div>
      </BottomSheet>

      <MobileTaskInspector
        task={inspectedTask}
        isOpen={Boolean(inspectedTask)}
        onClose={() => setInspectedTask(null)}
      />

      <QuickCaptureModal
        isOpen={showQuickCapture}
        onClose={() => setShowQuickCapture(false)}
      />
      <ZenFocusDeck isOpen={showZenDeck} onClose={() => setShowZenDeck(false)} />
      <AiGoalPlannerModal
        isOpen={showAiPlanner}
        onClose={() => setShowAiPlanner(false)}
      />
      <LabelCustomizerModal
        isOpen={showLabelCustomizer}
        onClose={() => setShowLabelCustomizer(false)}
      />
    </MobileShell>
  );
}
