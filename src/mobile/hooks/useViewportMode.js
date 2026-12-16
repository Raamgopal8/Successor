import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "successor_ui_mode"; // "auto" | "mobile" | "desktop"

function isNativeMobileUA() {
  if (typeof navigator === "undefined") return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
}

export function getUiModePreference() {
  try {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const queryUi = params.get("ui");
      if (queryUi === "mobile" || queryUi === "desktop" || queryUi === "auto") {
        localStorage.setItem(STORAGE_KEY, queryUi);
        return queryUi;
      }
      return localStorage.getItem(STORAGE_KEY) || "auto";
    }
  } catch (_) {}
  return "auto";
}

export function setUiModePreference(mode) {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
    window.dispatchEvent(new CustomEvent("successor-ui-mode-change", { detail: mode }));
  } catch (_) {}
}

/**
 * Determines whether to render the dedicated Mobile UI Version.
 * - Explicit override (?ui=mobile / ?ui=desktop or localStorage) takes precedence.
 * - Otherwise, activates when viewport width <= 767px or on mobile UA.
 */
export function useViewportMode() {
  const computeIsMobile = useCallback(() => {
    const pref = getUiModePreference();
    if (pref === "mobile") return true;
    if (pref === "desktop") return false;
    if (typeof window === "undefined") return false;
    return window.matchMedia("(max-width: 767px)").matches || isNativeMobileUA();
  }, []);

  const [isMobile, setIsMobile] = useState(computeIsMobile);
  const [uiPreference, setUiPreference] = useState(getUiModePreference);

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 767px)");
    const handleUpdate = () => {
      setUiPreference(getUiModePreference());
      setIsMobile(computeIsMobile());
    };

    mql.addEventListener("change", handleUpdate);
    window.addEventListener("successor-ui-mode-change", handleUpdate);
    return () => {
      mql.removeEventListener("change", handleUpdate);
      window.removeEventListener("successor-ui-mode-change", handleUpdate);
    };
  }, [computeIsMobile]);

  return {
    isMobile,
    uiPreference,
    setUiMode: setUiModePreference,
  };
}
