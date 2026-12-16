import { getLocalDateString } from "../../context/AppContext";
import { parseNaturalLanguageTask } from "../../utils/taskParser";

const WEEKDAYS = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

function addDays(baseDate, days) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + days);
  return d;
}

function formatShortDate(dateObj) {
  return dateObj.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Parses a spoken voice command into structured task fields compatible with AppContext.createTask:
 * - title (clean task name)
 * - priority ("Urgent" | "Prior" | "Less" | custom)
 * - date ("Today" | "Tomorrow" | "Fri, Dec 18" | "Backlog")
 * - assignedDate ("YYYY-MM-DD" | null)
 * - dueTime (e.g., "5:00 PM" | null)
 * - duration, effort, category, tags, status
 */
export function parseVoiceTaskCommand(rawTranscript = "", customLabels = []) {
  const original = String(rawTranscript || "").trim();
  if (!original) {
    return {
      title: "",
      priority: "Prior",
      date: "Today",
      assignedDate: getLocalDateString(new Date()),
      dueTime: null,
      duration: "30 min",
      effort: "⚡⚡ Med",
      category: "Goal",
      tags: ["#Goal"],
      status: "ready",
    };
  }

  let text = original;

  // 1. Strip spoken command prefixes
  text = text
    .replace(
      /^(?:please\s+)?(?:save|add|create|make|schedule|set|new)\s+(?:a\s+)?(?:new\s+)?(?:task|todo|to-do|reminder)(?:\s+(?:to|called|named|for))?\s*/i,
      ""
    )
    .replace(/^(?:please\s+)?remind\s+me\s+(?:to\s+)?/i, "")
    .trim();

  // 2. Extract Spoken Priority
  let priority = null;

  if (Array.isArray(customLabels)) {
    const customPriorities = customLabels.filter((l) => l.type === "priority");
    for (const p of customPriorities) {
      const regex = new RegExp(`\\b${escapeRegExp(p.name)}\\b`, "i");
      if (regex.test(text)) {
        priority = p.name;
        text = text.replace(regex, " ");
        break;
      }
    }
  }

  const p1VoiceRegex =
    /(?:\b(?:with|as|set\s+to)\s+)?\b(?:p\s*1|priority\s*(?:1|one)|high\s+priority|top\s+priority|urgent|critical|asap|important)\b/i;
  const p2VoiceRegex =
    /(?:\b(?:with|as|set\s+to)\s+)?\b(?:p\s*2|priority\s*(?:2|two)|medium\s+priority|normal\s+priority|prior|strategic|moderate)\b/i;
  const p3VoiceRegex =
    /(?:\b(?:with|as|set\s+to)\s+)?\b(?:p\s*3|priority\s*(?:3|three)|low\s+priority|less\s+priority|less|minor|whenever|maintenance|routine)\b/i;

  if (!priority) {
    if (p1VoiceRegex.test(text)) {
      priority = "Urgent";
      text = text.replace(p1VoiceRegex, " ");
    } else if (p2VoiceRegex.test(text)) {
      priority = "Prior";
      text = text.replace(p2VoiceRegex, " ");
    } else if (p3VoiceRegex.test(text)) {
      priority = "Less";
      text = text.replace(p3VoiceRegex, " ");
    }
  }

  // 3. Extract Spoken Time of Day (e.g., "by 5 pm", "at 10:30 a.m.")
  let dueTime = null;
  const timeRegex =
    /(?:\b(?:at|by|before)\s+)?\b(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)\b/i;
  const timeMatch = text.match(timeRegex);
  if (timeMatch) {
    const hr = timeMatch[1];
    const min = timeMatch[2] || "00";
    const meridiem = timeMatch[3].replace(/\./g, "").toUpperCase();
    dueTime = `${hr}:${min} ${meridiem}`;
    text = text.replace(timeRegex, " ");
  }

  // 4. Extract Spoken Deadline / Date
  const now = new Date();
  let dateLabel = "Today";
  let assignedDate = getLocalDateString(now);
  let status = "ready";

  const dayAfterRegex = /(?:\b(?:by|before|due|deadline|on)\s+)?\bday\s+after\s+tomorrow\b/i;
  const tomorrowRegex = /(?:\b(?:by|before|due|deadline|on)\s+)?\btomorrow\b/i;
  const tonightRegex = /(?:\b(?:by|before|due|deadline|on)\s+)?\b(?:tonight|end\s+of\s+day|eod)\b/i;
  const todayRegex = /(?:\b(?:by|before|due|deadline|on)\s+)?\btoday\b/i;
  const inDaysRegex = /(?:\b(?:by|before|due|deadline|in)\s+)?\bin\s+(\d+)\s+days?\b/i;
  const nextWeekRegex = /(?:\b(?:by|before|due|deadline|on)\s+)?\bnext\s+week\b/i;
  const backlogRegex = /(?:\b(?:in|to)\s+)?\b(?:backlog|later|someday)\b/i;
  const weekdayRegex =
    /(?:\b(?:by|before|due|deadline|on)\s+)?(?:\b(this|next)\s+)?\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i;

  if (dayAfterRegex.test(text)) {
    const target = addDays(now, 2);
    dateLabel = formatShortDate(target);
    assignedDate = getLocalDateString(target);
    text = text.replace(dayAfterRegex, " ");
  } else if (tomorrowRegex.test(text)) {
    const target = addDays(now, 1);
    dateLabel = "Tomorrow";
    assignedDate = getLocalDateString(target);
    text = text.replace(tomorrowRegex, " ");
  } else if (inDaysRegex.test(text)) {
    const m = text.match(inDaysRegex);
    const offset = parseInt(m[1], 10);
    const target = addDays(now, isNaN(offset) ? 1 : offset);
    dateLabel = offset === 1 ? "Tomorrow" : formatShortDate(target);
    assignedDate = getLocalDateString(target);
    text = text.replace(inDaysRegex, " ");
  } else if (nextWeekRegex.test(text)) {
    const target = addDays(now, 7);
    dateLabel = formatShortDate(target);
    assignedDate = getLocalDateString(target);
    text = text.replace(nextWeekRegex, " ");
  } else if (weekdayRegex.test(text)) {
    const m = text.match(weekdayRegex);
    const modifier = (m[1] || "").toLowerCase();
    const targetDayIdx = WEEKDAYS.indexOf(m[2].toLowerCase());
    if (targetDayIdx !== -1) {
      let delta = (targetDayIdx - now.getDay() + 7) % 7;
      if (delta === 0 || modifier === "next") {
        delta = delta === 0 ? 7 : delta;
      }
      const target = addDays(now, delta);
      dateLabel = delta === 1 ? "Tomorrow" : formatShortDate(target);
      assignedDate = getLocalDateString(target);
    }
    text = text.replace(weekdayRegex, " ");
  } else if (tonightRegex.test(text)) {
    dateLabel = "Tonight";
    assignedDate = getLocalDateString(now);
    text = text.replace(tonightRegex, " ");
  } else if (backlogRegex.test(text)) {
    dateLabel = "Backlog";
    assignedDate = null;
    status = "backlog";
    text = text.replace(backlogRegex, " ");
  } else if (todayRegex.test(text)) {
    dateLabel = "Today";
    assignedDate = getLocalDateString(now);
    text = text.replace(todayRegex, " ");
  }

  // 5. Run shared NL parser on remaining text for duration/tags/category/effort
  const nlParsed = parseNaturalLanguageTask(text, customLabels);

  // Clean dangling prepositions left at the end of spoken phrases
  let cleanTitle = (nlParsed.cleanTitle || text)
    .replace(/\s+(?:by|before|due|deadline|on|at|with|as)$/i, "")
    .replace(/\s+/g, " ")
    .trim();

  if (cleanTitle) {
    cleanTitle = cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1);
  }

  const finalPriority = priority || "Prior";

  return {
    title: cleanTitle,
    priority: finalPriority,
    date: dueTime && dateLabel !== "Backlog" ? `${dateLabel} • ${dueTime}` : dateLabel,
    dueDate: dateLabel,
    assignedDate,
    dueTime,
    duration: nlParsed.duration || "30 min",
    effort: nlParsed.effort || "⚡⚡ Med",
    category: nlParsed.category || "Goal",
    tags: nlParsed.tags || ["#Goal"],
    status,
    description: dueTime
      ? `Captured via voice command (Deadline: ${dateLabel} at ${dueTime}).`
      : `Captured via voice command.`,
  };
}
