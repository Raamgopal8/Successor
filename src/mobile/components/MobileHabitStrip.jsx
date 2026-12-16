import React from "react";
import { useApp } from "../../context/AppContext";

export default function MobileHabitStrip({ onManageHabits }) {
  const { habits, loadingHabits, toggleHabit, refillHabitShield } = useApp();
  const safeHabits = Array.isArray(habits) ? habits : [];

  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h2 className="font-['Plus_Jakarta_Sans'] text-sm font-bold text-on-surface">
          Daily Habits ({safeHabits.filter((h) => h.completedToday).length}/{safeHabits.length})
        </h2>
        <button
          type="button"
          onClick={onManageHabits}
          className="text-xs font-semibold text-primary px-2 py-1 rounded-lg hover:bg-primary-fixed/40 touch-manipulation"
        >
          Manage
        </button>
      </div>

      {loadingHabits ? (
        <div className="py-4 text-xs text-on-surface-variant">Loading habits...</div>
      ) : safeHabits.length === 0 ? (
        <button
          type="button"
          onClick={onManageHabits}
          className="w-full py-4 rounded-2xl border border-dashed border-outline-variant/50 text-xs font-semibold text-on-surface-variant flex items-center justify-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[18px]">add_circle</span>
          Add your first habit
        </button>
      ) : (
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {safeHabits.map((habit) => {
            const done = Boolean(habit.completedToday);
            return (
              <div
                key={habit.id}
                onClick={() => toggleHabit(habit.id)}
                className={`min-w-[152px] max-w-[175px] shrink-0 rounded-2xl p-3 border transition-all active:scale-95 touch-manipulation ${
                  done
                    ? "bg-secondary-container/40 border-secondary/40"
                    : "bg-surface-container-lowest border-outline-variant/25"
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center ${
                      done
                        ? "bg-secondary text-on-secondary"
                        : "bg-surface-container-high text-on-surface-variant"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px]">
                      {done ? "check" : "bolt"}
                    </span>
                  </span>

                  <div className="flex items-center gap-1 text-[11px] font-bold text-tertiary">
                    <span>🔥 {habit.streak || 0}</span>
                    {habit.shieldCount > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          refillHabitShield?.(habit.id);
                        }}
                        title="Habit Shield"
                        className="text-primary"
                      >
                        🛡️{habit.shieldCount}
                      </button>
                    )}
                  </div>
                </div>

                <p
                  className={`text-xs font-semibold truncate ${
                    done ? "text-on-secondary-container" : "text-on-surface"
                  }`}
                >
                  {habit.title || habit.name || "Habit"}
                </p>
                <p className="text-[10px] text-on-surface-variant capitalize mt-0.5">
                  {habit.frequency || "daily"}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
