import React, { useState, useEffect } from "react";
import { useApp } from "../../context/AppContext";
import BottomSheet from "../layout/BottomSheet";

const STATUS_OPTIONS = [
  { id: "backlog", label: "Backlog" },
  { id: "ready", label: "Ready" },
  { id: "in_progress", label: "In Progress" },
  { id: "review", label: "Review" },
  { id: "completed", label: "Completed" },
];

const PRIORITY_OPTIONS = ["Urgent", "Prior", "Less"];

function normalizePriority(raw = "") {
  const p = raw.toLowerCase();
  if (p.includes("urgent") || p.includes("p1")) return "Urgent";
  if (p.includes("prior") || p.includes("strategic") || p.includes("p2")) return "Prior";
  if (p.includes("less") || p.includes("maintenance") || p.includes("p3")) return "Less";
  return "Prior";
}

export default function MobileTaskInspector({ task, isOpen, onClose }) {
  const {
    updateTask,
    deleteTask,
    moveTaskStatus,
    toggleDailyHighlight,
    autoBreakdownTask,
    taskLabels,
    setActiveSessionTaskId,
    startTimer,
  } = useApp();

  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [duration, setDuration] = useState("30m");
  const [priority, setPriority] = useState("Prior");
  const [category, setCategory] = useState("");
  const [breakingDown, setBreakingDown] = useState(false);

  useEffect(() => {
    if (task) {
      setTitle(task.title || "");
      setNotes(task.notes || task.description || "");
      setDuration(task.duration || "30m");
      setPriority(normalizePriority(task.priority));
      setCategory(task.category || task.label || "");
    }
  }, [task]);

  if (!task) return null;

  const handleSave = async () => {
    await updateTask(task.id, {
      title: title.trim() || task.title,
      notes,
      description: notes,
      duration,
      priority,
      category,
    });
    onClose();
  };

  const handleStatusChange = async (newStatus) => {
    await moveTaskStatus(task.id, newStatus);
  };

  const handleBreakdown = async () => {
    if (!autoBreakdownTask) return;
    setBreakingDown(true);
    try {
      await autoBreakdownTask(task);
      onClose();
    } finally {
      setBreakingDown(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm(`Delete "${task.title}"?`)) {
      await deleteTask(task.id);
      onClose();
    }
  };

  const handleStartFocus = () => {
    setActiveSessionTaskId?.(task.id);
    startTimer?.();
    onClose();
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Task Inspector"
      subtitle={task.status ? `Status: ${task.status.replace("_", " ")}` : undefined}
    >
      <div className="space-y-4">
        {/* Title */}
        <div>
          <label className="block text-xs font-semibold text-on-surface-variant mb-1">
            Task Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-sm font-medium text-on-surface outline-none focus:border-primary"
          />
        </div>

        {/* Status Quick Pills */}
        <div>
          <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
            Move Status
          </label>
          <div className="flex flex-wrap gap-1.5">
            {STATUS_OPTIONS.map((st) => {
              const active = (task.status || "ready") === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleStatusChange(st.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all touch-manipulation ${
                    active
                      ? "bg-primary text-on-primary shadow-xs"
                      : "bg-surface-container-high text-on-surface-variant"
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Priority & Duration */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs font-semibold text-on-surface outline-none"
            >
              {PRIORITY_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              Duration
            </label>
            <input
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 45m, 1.5h"
              className="w-full px-3 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-xs font-semibold text-on-surface outline-none"
            />
          </div>
        </div>

        {/* Label */}
        {Array.isArray(taskLabels) && taskLabels.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1.5">
              Category / Label
            </label>
            <div className="flex flex-wrap gap-1.5">
              {taskLabels.map((lbl) => {
                const name = lbl.name || lbl.label || lbl;
                const active = category === name;
                return (
                  <button
                    key={lbl.id || name}
                    type="button"
                    onClick={() => setCategory(name)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all ${
                      active
                        ? "bg-primary-fixed text-on-primary-fixed ring-1 ring-primary"
                        : "bg-surface-container text-on-surface-variant"
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Notes */}
        <div>
          <label className="block text-xs font-semibold text-on-surface-variant mb-1">
            Notes
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add context, links, or subtasks..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-sm text-on-surface outline-none focus:border-primary resize-none"
          />
        </div>

        {/* Quick Actions Row */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleStartFocus}
            className="py-2.5 px-3 rounded-xl bg-secondary-container text-on-secondary-container text-xs font-bold flex items-center justify-center gap-1.5 touch-manipulation"
          >
            <span className="material-symbols-outlined text-[16px]">play_arrow</span>
            Focus Now
          </button>

          <button
            type="button"
            onClick={() => toggleDailyHighlight?.(task.id)}
            className="py-2.5 px-3 rounded-xl bg-tertiary-fixed/50 text-on-tertiary-fixed text-xs font-bold flex items-center justify-center gap-1.5 touch-manipulation"
          >
            <span className="material-symbols-outlined text-[16px]">
              {task.isDailyHighlight ? "star" : "star_outline"}
            </span>
            {task.isDailyHighlight ? "Highlighted" : "Highlight"}
          </button>
        </div>

        {autoBreakdownTask && (
          <button
            type="button"
            disabled={breakingDown}
            onClick={handleBreakdown}
            className="w-full py-2.5 px-3 rounded-xl bg-surface-container-high text-primary text-xs font-bold flex items-center justify-center gap-1.5 touch-manipulation disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
            {breakingDown ? "Breaking down task..." : "AI Atomic Breakdown"}
          </button>
        )}

        {/* Save & Delete */}
        <div className="flex items-center gap-2.5 pt-2 border-t border-outline-variant/15">
          <button
            type="button"
            onClick={handleDelete}
            className="py-3 px-4 rounded-xl bg-error-container text-on-error-container text-xs font-bold touch-manipulation"
          >
            Delete
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 py-3 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold shadow-sm touch-manipulation"
          >
            Save Changes
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
