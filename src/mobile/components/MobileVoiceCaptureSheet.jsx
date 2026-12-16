import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useApp } from "../../context/AppContext";
import BottomSheet from "../layout/BottomSheet";
import { useVoiceRecognition } from "../hooks/useVoiceRecognition";
import { parseVoiceTaskCommand } from "../utils/voiceParser";
import { speakTaskSaved, speakVoiceback } from "../utils/voiceFeedback";

export default function MobileVoiceCaptureSheet({ isOpen, onClose }) {
  const { createTask, taskLabels, displayName, showToast } = useApp();
  const {
    isSupported,
    isListening,
    transcript,
    interimTranscript,
    isFinal,
    error,
    startListening,
    stopListening,
    resetTranscript,
  } = useVoiceRecognition();

  const [manualText, setManualText] = useState("");
  const [saving, setSaving] = useState(false);
  const autoSavedRef = useRef(false);

  const activeText = useMemo(() => {
    if (manualText.trim()) return manualText;
    return [transcript, interimTranscript].filter(Boolean).join(" ").trim();
  }, [manualText, transcript, interimTranscript]);

  const parsed = useMemo(
    () => parseVoiceTaskCommand(activeText, taskLabels),
    [activeText, taskLabels]
  );

  const handleSaveTask = useCallback(
    async (taskPayload) => {
      if (!taskPayload?.title || saving) return;
      setSaving(true);
      try {
        await createTask(taskPayload);
        speakTaskSaved(displayName);
        showToast?.(`Saved: ${taskPayload.title}`);
        onClose();
      } catch (err) {
        showToast?.("Failed to save voice task");
      } finally {
        setSaving(false);
      }
    },
    [createTask, displayName, onClose, saving, showToast]
  );

  // Start listening when sheet opens
  useEffect(() => {
    if (isOpen) {
      autoSavedRef.current = false;
      setManualText("");
      resetTranscript();
      if (isSupported) {
        startListening();
      }
    } else {
      stopListening();
    }
  }, [isOpen, isSupported, resetTranscript, startListening, stopListening]);

  // Auto-save when final speech recognition result arrives with a valid title
  useEffect(() => {
    if (!isOpen || !isFinal || autoSavedRef.current) return;
    if (parsed.title) {
      autoSavedRef.current = true;
      handleSaveTask(parsed);
    } else {
      const firstName =
        String(displayName || "")
          .trim()
          .split(/\s+/)[0] || "there";
      speakVoiceback(`Sorry ${firstName}, I didn't catch the task name.`);
    }
  }, [isOpen, isFinal, parsed, handleSaveTask, displayName]);

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Voice Task Capture"
      subtitle='Say e.g. "Save task finish report by tomorrow high priority"'
    >
      <div className="space-y-4">
        {/* Pulsing Mic Control */}
        <div className="flex flex-col items-center justify-center py-3">
          <button
            type="button"
            onClick={() => (isListening ? stopListening() : startListening())}
            disabled={!isSupported || saving}
            aria-label={isListening ? "Stop listening" : "Start listening"}
            className={`w-20 h-20 rounded-full flex items-center justify-center transition-all touch-manipulation ${
              isListening
                ? "bg-error text-on-error shadow-lg shadow-error/30 animate-pulse scale-105"
                : "bg-primary text-on-primary shadow-md shadow-primary/25 active:scale-95"
            } disabled:opacity-50`}
          >
            <span className="material-symbols-outlined text-[34px]">
              {isListening ? "graphic_eq" : "mic"}
            </span>
          </button>

          <p className="text-xs font-semibold text-on-surface-variant mt-2.5">
            {saving
              ? "Saving task..."
              : isListening
              ? "Listening... speak your task"
              : isSupported
              ? "Tap microphone to speak"
              : "Speech recognition unavailable in this browser — type below"}
          </p>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="px-3.5 py-2.5 rounded-xl bg-error-container text-on-error-container text-xs font-medium">
            {error}
          </div>
        )}

        {/* Live Transcript / Editable Command Input */}
        <div>
          <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
            Voice Transcript
          </label>
          <textarea
            rows={2}
            value={manualText || activeText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder="Your spoken command will appear here..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/30 text-sm text-on-surface outline-none focus:border-primary resize-none"
          />
        </div>

        {/* Parsed Fields Preview */}
        <div className="rounded-2xl p-3.5 bg-surface-container-low border border-outline-variant/20 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
            Parsed Task Preview
          </p>
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-on-surface-variant">Task:</span>
              <span className="font-semibold text-on-surface truncate">
                {parsed.title || "—"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-on-surface-variant">Deadline:</span>
              <span className="px-2 py-0.5 rounded-md bg-primary-fixed text-on-primary-fixed font-semibold">
                {parsed.date}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-on-surface-variant">Priority:</span>
              <span className="px-2 py-0.5 rounded-md bg-surface-container-highest text-on-surface font-semibold">
                {parsed.priority}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="py-3 px-4 rounded-xl bg-surface-container-high text-on-surface text-xs font-semibold touch-manipulation"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!parsed.title || saving}
            onClick={() => handleSaveTask(parsed)}
            className="flex-1 py-3 px-4 rounded-xl bg-primary text-on-primary text-sm font-semibold shadow-sm disabled:opacity-50 touch-manipulation"
          >
            {saving ? "Saving..." : "Save Task"}
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
