import React from "react";
import { useApp } from "../../context/AppContext";

export default function MobileTaskCard({
  task,
  onInspect,
  onQuickMove,
  showStatusBadge = false,
}) {
  const { toggleTaskCompletion, toggleDailyHighlight, getLabelStyle } = useApp();

  const isCompleted = task.status === "completed" || Boolean(task.completed);
  const labelStyle = getLabelStyle ? getLabelStyle(task.category || task.label) : null;
  const pLower = (task.priority || "").toLowerCase();
  const isUrgent = pLower.includes("urgent") || pLower.includes("p1");
  const isPrior = pLower.includes("prior") || pLower.includes("strategic") || pLower.includes("p2");
  const priorityLabel = isUrgent ? "Urgent" : isPrior ? "Prior" : pLower.includes("less") || pLower.includes("maintenance") || pLower.includes("p3") ? "Less" : task.priority?.split(" ")[0];

  return (
    <div
      onClick={() => onInspect?.(task)}
      className={`rounded-2xl p-3.5 bg-surface-container-lowest border transition-all active:scale-[0.99] touch-manipulation shadow-xs ${
        isCompleted
          ? "border-outline-variant/15 opacity-70"
          : task.isDailyHighlight
          ? "border-tertiary/40 bg-tertiary-fixed/10"
          : "border-outline-variant/25"
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Completion Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleTaskCompletion(task.id);
          }}
          aria-label={isCompleted ? "Mark incomplete" : "Mark complete"}
          className={`mt-0.5 w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
            isCompleted
              ? "bg-secondary border-secondary text-on-secondary"
              : "border-outline-variant hover:border-primary"
          }`}
        >
          {isCompleted && (
            <span className="material-symbols-outlined text-[15px]">check</span>
          )}
        </button>

        {/* Main Content */}
        <div className="flex-1 min-w-0">
          <p
            className={`text-sm font-semibold leading-snug break-words ${
              isCompleted ? "line-through text-on-surface-variant" : "text-on-surface"
            }`}
          >
            {task.title || "Untitled Task"}
          </p>

          {/* Metadata Chips */}
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            {task.priority && (
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                  isUrgent
                    ? "bg-error-container text-on-error-container"
                    : isPrior
                    ? "bg-primary-fixed text-on-primary-fixed"
                    : "bg-surface-container-high text-on-surface-variant"
                }`}
              >
                {priorityLabel}
              </span>
            )}

            {task.duration && (
              <span className="px-2 py-0.5 rounded-md bg-surface-container text-on-surface-variant text-[10px] font-medium">
                {task.duration}
              </span>
            )}

            {(task.category || task.label) && (
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                  labelStyle?.badgeClass ||
                  "bg-surface-container-high text-on-surface-variant"
                }`}
              >
                {task.category || task.label}
              </span>
            )}

            {showStatusBadge && task.status && (
              <span className="px-2 py-0.5 rounded-md bg-surface-container-highest text-on-surface text-[10px] font-semibold capitalize">
                {task.status.replace("_", " ")}
              </span>
            )}
          </div>
        </div>

        {/* Right Quick Actions */}
        <div className="flex items-center gap-1 shrink-0 -mr-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleDailyHighlight?.(task.id);
            }}
            aria-label="Toggle Daily Highlight"
            className={`p-1.5 rounded-full transition-colors ${
              task.isDailyHighlight
                ? "text-tertiary"
                : "text-outline-variant hover:text-on-surface-variant"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">
              {task.isDailyHighlight ? "star" : "star_outline"}
            </span>
          </button>

          {onQuickMove && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickMove(task);
              }}
              aria-label="Move task status"
              className="p-1.5 rounded-full text-on-surface-variant hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined text-[18px]">
                drive_file_move
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
