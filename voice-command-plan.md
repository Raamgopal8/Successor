# Successor Mobile — Voice Command Task Capture & Voiceback Plan

> **Goal:** Allow mobile users to create and save tasks hands-free using spoken voice commands, automatically parse **task name**, **deadline**, and **priority**, save via the existing `AppContext.createTask()` pipeline, and respond with **real spoken voiceback** (e.g. `"Ok <username>, task saved"`).

---

## 1. End-to-End User Flow

1. **Trigger:** User taps the **Mic button** in `MobileShell` (positioned next to the `+` Quick Capture FAB, or inside `MobileDashboard` / `MobileBoard`).
2. **Listening State (`MobileVoiceCaptureSheet`):**
   - Requests microphone access via `SpeechRecognition` / `webkitSpeechRecognition`.
   - Displays an animated listening indicator + live interim transcript as the user speaks (e.g., *"Save task finish quarterly report by tomorrow high priority"*).
3. **Voice Parsing (`parseVoiceTaskCommand`):**
   - Strips spoken trigger phrases (*"save task"*, *"add task"*, *"create task"*, *"remind me to"*).
   - Extracts **Priority** (*"high priority"*, *"urgent"*, *"priority 1"*, *"medium"*, *"low"*, etc.).
   - Extracts **Deadline** (*"today"*, *"tonight"*, *"tomorrow"*, *"by Friday"*, *"next Monday"*, *"in 3 days"*, *"by 5 pm"*, *"end of day"*).
   - Extracts clean **Task Name** from the remaining text.
4. **Live Preview & Save:**
   - Displays parsed chips (**Task Name**, **Deadline**, **Priority**) in the bottom sheet.
   - Automatically saves via `createTask(...)` in `AppContext.jsx` once speech finalizes (with a brief cancel/edit option, or manual "Save Now" button).
5. **Real Voiceback (TTS):**
   - Speaks confirmation using the Web Speech `SpeechSynthesis` API:
     - Default: `"Ok ${firstName}, task saved"` (with optional detail mode: `"Ok ${firstName}, saved ${title} for ${dueDate}"`).
   - Also triggers `showToast(...)` so feedback is visible even if device volume is muted.

---

## 2. File Structure

```text
src/
├── utils/
│   └── taskParser.js                      # Existing NL parser (shared; add optional voice helper or keep separate)
└── mobile/
    ├── utils/
    │   ├── voiceParser.js                 # NEW: Spoken-language parser (task name, deadline, priority)
    │   └── voiceFeedback.js               # NEW: Real TTS voiceback wrapper (window.speechSynthesis)
    ├── hooks/
    │   └── useVoiceRecognition.js         # NEW: SpeechRecognition hook (interim/final transcript, errors, mic state)
    ├── components/
    │   └── MobileVoiceCaptureSheet.jsx    # NEW: Bottom-sheet UI with waveform, live transcript & parsed chips
    ├── layout/
    │   └── MobileShell.jsx                # UPDATE: Add Mic FAB / trigger for MobileVoiceCaptureSheet
    └── pages/
        └── MobileProfile.jsx              # UPDATE: Add Voiceback on/off toggle & Test Voice button
```

---

## 3. Voice Parsing Logic (`src/mobile/utils/voiceParser.js`)

Builds on `parseNaturalLanguageTask` in `src/utils/taskParser.js`, adding spoken-English normalization so natural speech works reliably:

### 3.1 Command Prefix Stripping
Remove leading filler/command phrases (case-insensitive) before parsing:
- `^(please\s+)?(save|add|create|make|schedule|set|new)\s+(a\s+)?(new\s+)?(task|todo|to-do|reminder)(\s+(to|called|named|for))?\s*`
- `^(please\s+)?remind\s+me\s+(to\s+)?`

### 3.2 Priority Extraction
Map spoken phrases to Successor's exact priority strings (matching `AppContext.jsx` & `taskParser.js`):
- **`P1 Urgent & High Impact`**:
  - `\b(p\s*1|priority\s*(1|one)|high\s*priority|urgent|critical|asap|top\s*priority|important)\b`
- **`P2 Strategic`**:
  - `\b(p\s*2|priority\s*(2|two)|medium\s*priority|normal\s*priority|strategic|moderate)\b`
- **`P3 Maintenance`**:
  - `\b(p\s*3|priority\s*(3|three)|low\s*priority|minor|whenever|maintenance|routine)\b`
- Also check `taskLabels` custom priorities from `AppContext`.
- Strip matched connector words like `"with"`, `"as"`, `"set to"` adjacent to the priority token.
- Default fallback if none spoken: `"P2 Strategic"` (or `"P1 Urgent & High Impact"` if urgent keywords appear).

### 3.3 Deadline Extraction (Mapped to `dueDate`, `date`, & `assignedDate`)
Compute both human-readable `date` (`"Today"`, `"Tomorrow"`, `"Fri, Dec 18"`, etc.) and ISO `assignedDate` (`YYYY-MM-DD` via `getLocalDateString`) so `createTask()` stores accurate scheduling metadata:
- **Relative days:**
  - `today` / `end of day` / `eod` / `tonight` -> `today` (`assignedDate = todayStr`)
  - `tomorrow` -> `today + 1 day` (`date = "Tomorrow"`)
  - `day after tomorrow` -> `today + 2 days`
  - `in (\d+) days?` -> `today + N days`
  - `next week` -> `today + 7 days`
- **Weekdays:**
  - `(by|on|this|next)?\s*(monday|tuesday|wednesday|thursday|friday|saturday|sunday)` -> resolves to the upcoming matching weekday `YYYY-MM-DD`.
- **Time of day (optional):**
  - `(at|by|before)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)` -> appended to `dueTime` / task description or deadline badge.
- **Explicit deadline prefix cleanup:**
  - Strip trailing/leading connectors (`"by"`, `"before"`, `"due"`, `"deadline"`, `"on"`) left behind after removing the date phrase.

### 3.4 Clean Task Name Extraction
- Collapse whitespace and capitalize the first character of the remaining text.
- Example:
  - Input: *"Save task prepare sprint demo by tomorrow high priority"*
  - Output:
    - `title`: `"Prepare sprint demo"`
    - `priority`: `"P1 Urgent & High Impact"`
    - `date`: `"Tomorrow"`
    - `assignedDate`: `"2026-12-17"`
    - `status`: `"ready"`

---

## 4. Real Voiceback (Text-to-Speech) (`src/mobile/utils/voiceFeedback.js`)

Uses the native browser/WebView `window.speechSynthesis` API (`SpeechSynthesisUtterance`):

```js
export function speakVoiceback(text, { rate = 1.02, pitch = 1.0, enabled = true } = {}) {
  if (!enabled || typeof window === "undefined" || !("speechSynthesis" in window)) {
    return false;
  }
  window.speechSynthesis.cancel(); // Avoid overlapping queued speech
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = rate;
  utterance.pitch = pitch;
  window.speechSynthesis.speak(utterance);
  return true;
}
```

### Personalized Confirmation Messages
- Derive `firstName` from `displayName` in `AppContext.jsx` (fallback: `"there"`).
- **On Save Success:** `"Ok ${firstName}, task saved"` (e.g., `"Ok Raam, task saved"`).
- **On Empty/Unclear Speech:** `"Sorry ${firstName}, I didn't catch the task name. Please try again."`
- **User Setting:** Stored in `localStorage` (`successor_voiceback_enabled`, default `"true"`) and configurable in `MobileProfile.jsx`.

---

## 5. Speech Recognition Hook (`src/mobile/hooks/useVoiceRecognition.js`)

- Detects `window.SpeechRecognition || window.webkitSpeechRecognition`.
- Configures:
  - `continuous = false`
  - `interimResults = true`
  - `lang = "en-US"`
- Exposes `{ isSupported, isListening, transcript, interimTranscript, error, startListening, stopListening, resetTranscript }`.
- Handles common mobile errors cleanly:
  - `not-allowed` / `service-not-allowed`: Prompts user to allow microphone permission.
  - `no-speech`: Prompts user to tap mic and speak again.
  - Unsupported WebView fallback: Shows a friendly message and lets user type or switch to `QuickCaptureModal`.

---

## 6. UI Integration

1. **`MobileVoiceCaptureSheet.jsx`:**
   - Uses `BottomSheet.jsx`.
   - Shows pulsing microphone button, live transcript box, and real-time parsed preview pills (`Task`, `Deadline`, `Priority`).
   - Auto-saves when `isFinal` transcript produces a valid task name (or user taps **Save Task** / **Edit**).
   - Triggers `createTask(...)` -> `speakVoiceback("Ok ${firstName}, task saved")` -> `showToast(...)` -> closes sheet.
2. **`MobileShell.jsx`:**
   - Add a Mic button (`mic` Material Symbol) directly above or beside the `+` FAB so voice task capture is one tap away from `Today`, `Board`, `Stats`, and `Profile`.
3. **`MobileProfile.jsx`:**
   - Add a **Voice & Audio** card with:
     - Toggle: **Spoken Voiceback** (`"Ok <username>, task saved"`).
     - Button: **Test Voiceback** to preview speech output.

---

## 7. Phased Implementation & Verification Checklist

- [ ] **Step 1:** Implement `src/mobile/utils/voiceParser.js` and `src/mobile/utils/voiceFeedback.js`.
- [ ] **Step 2:** Implement `src/mobile/hooks/useVoiceRecognition.js`.
- [ ] **Step 3:** Build `src/mobile/components/MobileVoiceCaptureSheet.jsx` and wire Mic trigger into `MobileShell.jsx`.
- [ ] **Step 4:** Add Voiceback toggle & test control to `MobileProfile.jsx`.
- [ ] **Step 5:** Verify `npm run build` passes and test voice parsing + `SpeechSynthesis` voiceback across sample commands:
  - *"Add task buy groceries tomorrow low priority"* -> `title: "Buy groceries"`, `date: "Tomorrow"`, `priority: "P3 Maintenance"` -> speaks `"Ok <username>, task saved"`.
  - *"Save task deploy hotfix by Friday urgent"* -> `title: "Deploy hotfix"`, `priority: "P1 Urgent & High Impact"`, `assignedDate: <next Friday>` -> speaks `"Ok <username>, task saved"`.
  - *"Remind me to call Alex at 5 pm today"* -> `title: "Call Alex"`, `date: "Today"`, `dueTime: "5 pm"` -> speaks `"Ok <username>, task saved"`.
