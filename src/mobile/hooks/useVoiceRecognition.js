import { useState, useRef, useEffect, useCallback } from "react";

function getSpeechRecognitionCtor() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function useVoiceRecognition() {
  const RecognitionCtor = getSpeechRecognitionCtor();
  const isSupported = Boolean(RecognitionCtor);

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [isFinal, setIsFinal] = useState(false);
  const [error, setError] = useState("");

  const recognitionRef = useRef(null);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch (_) {}
    setIsListening(false);
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript("");
    setInterimTranscript("");
    setIsFinal(false);
    setError("");
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError("Voice recognition is not supported on this browser/device.");
      return false;
    }

    try {
      recognitionRef.current?.abort?.();
    } catch (_) {}

    setError("");
    setTranscript("");
    setInterimTranscript("");
    setIsFinal(false);

    const recognition = new Ctor();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const piece = res[0]?.transcript || "";
        if (res.isFinal) {
          finalText += piece;
        } else {
          interimText += piece;
        }
      }

      if (finalText) {
        setTranscript(finalText.trim());
        setInterimTranscript("");
        setIsFinal(true);
      } else {
        setInterimTranscript(interimText.trim());
      }
    };

    recognition.onerror = (event) => {
      const code = event?.error || "unknown";
      if (code === "not-allowed" || code === "service-not-allowed") {
        setError("Microphone permission denied. Please enable mic access.");
      } else if (code === "no-speech") {
        setError("No speech detected. Tap the mic and try again.");
      } else if (code === "network") {
        setError("Network error during speech recognition.");
      } else if (code !== "aborted") {
        setError(`Voice error: ${code}`);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      return true;
    } catch (err) {
      setError("Could not start microphone.");
      setIsListening(false);
      return false;
    }
  }, []);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort?.();
      } catch (_) {}
    };
  }, []);

  return {
    isSupported,
    isListening,
    transcript,
    interimTranscript,
    isFinal,
    error,
    startListening,
    stopListening,
    resetTranscript,
  };
}
