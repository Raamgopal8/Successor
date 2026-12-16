import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  onAuthStateChanged,
  GoogleAuthProvider,
  GithubAuthProvider,
  updateProfile,
} from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "../../firebase";
import logo from "../../assets/logo.png";
import BottomSheet from "../layout/BottomSheet";

export default function MobileLogin() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("signin");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [quickLoggingIn, setQuickLoggingIn] = useState(false);

  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [resetError, setResetError] = useState("");

  const saveWorkstationToken = async (user, shouldRemember) => {
    if (shouldRemember && user) {
      try {
        await setPersistence(auth, browserLocalPersistence);
        const token = await user.getIdToken(true);
        const expiry = Date.now() + 30 * 24 * 60 * 60 * 1000;
        localStorage.setItem("successor_workstation_token", token);
        localStorage.setItem("successor_token_expiry", expiry.toString());
        localStorage.setItem("successor_remember_me", "true");
        if (user.email) {
          localStorage.setItem("successor_saved_email", user.email);
        }
      } catch (err) {
        console.warn("Could not save workstation token:", err);
      }
    } else {
      try {
        await setPersistence(auth, browserSessionPersistence);
      } catch (err) {
        console.warn("Could not set session persistence:", err);
      }
      localStorage.removeItem("successor_workstation_token");
      localStorage.removeItem("successor_token_expiry");
      localStorage.removeItem("successor_remember_me");
    }
  };

  useEffect(() => {
    const savedRemember = localStorage.getItem("successor_remember_me");
    if (savedRemember !== null) setRememberMe(savedRemember === "true");

    const savedEmail = localStorage.getItem("successor_saved_email");
    if (savedEmail) setEmail(savedEmail);

    const token = localStorage.getItem("successor_workstation_token");
    const expiry = localStorage.getItem("successor_token_expiry");
    const isTokenValid = token && (!expiry || Date.now() < Number(expiry));
    const isGuest = localStorage.getItem("successor_guest_session") === "true";

    if ((savedRemember === "true" && isTokenValid) || isGuest) {
      setQuickLoggingIn(true);
      const unsub = onAuthStateChanged(auth, async (user) => {
        if (user || isGuest) {
          try {
            if (user) {
              const freshToken = await user.getIdToken();
              localStorage.setItem("successor_workstation_token", freshToken);
            }
            navigate("/loading");
          } catch (_) {
            navigate("/loading");
          }
        } else {
          setQuickLoggingIn(false);
        }
      });
      return () => unsub();
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!email || !password) {
      setError("Please fill in both email and password.");
      return;
    }

    setLoading(true);
    try {
      let loggedInUser;
      if (tab === "signin") {
        const userCred = await signInWithEmailAndPassword(auth, email.trim(), password);
        loggedInUser = userCred.user;
      } else {
        const userCred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        loggedInUser = userCred.user;
        if (displayName.trim()) {
          await updateProfile(loggedInUser, { displayName: displayName.trim() });
        }
        await setDoc(
          doc(db, "users", loggedInUser.uid),
          {
            uid: loggedInUser.uid,
            email: loggedInUser.email,
            displayName: displayName.trim() || loggedInUser.email.split("@")[0],
            createdAt: new Date().toISOString(),
          },
          { merge: true }
        );
      }
      await saveWorkstationToken(loggedInUser, rememberMe);
      navigate("/loading");
    } catch (err) {
      const friendlyMessage =
        err.code === "auth/invalid-credential" ||
        err.code === "auth/user-not-found" ||
        err.code === "auth/wrong-password"
          ? "Invalid email or password."
          : err.code === "auth/email-already-in-use"
          ? "This email is already registered."
          : err.code === "auth/weak-password"
          ? "Password should be at least 6 characters."
          : err.message || "Authentication failed.";
      setError(friendlyMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (providerType) => {
    setError("");
    setLoading(true);
    try {
      const provider =
        providerType === "google" ? new GoogleAuthProvider() : new GithubAuthProvider();
      const res = await signInWithPopup(auth, provider);
      const user = res.user;
      await setDoc(
        doc(db, "users", user.uid),
        {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || user.email?.split("@")[0] || "User",
          avatarUrl: user.photoURL || "",
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      await saveWorkstationToken(user, rememberMe);
      navigate("/loading");
    } catch (err) {
      setError(err.message || `Failed to sign in with ${providerType}.`);
    } finally {
      setLoading(false);
    }
  };

  const handleSendResetEmail = async (e) => {
    e.preventDefault();
    setResetError("");
    setResetSuccess(false);
    const cleanEmail = resetEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setResetError("Please enter your registered email address.");
      return;
    }
    setResetLoading(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setResetSuccess(true);
    } catch (err) {
      setResetError(err.message || "Failed to send reset email.");
    } finally {
      setResetLoading(false);
    }
  };

  if (quickLoggingIn) {
    return (
      <div className="mobile-shell flex flex-col items-center justify-center px-6">
        <img src={logo} alt="Successor" className="w-14 h-14 rounded-2xl mb-4 animate-pulse" />
        <p className="text-sm font-semibold text-on-surface">Restoring session...</p>
      </div>
    );
  }

  return (
    <div className="mobile-shell flex flex-col justify-between px-5 py-8 pt-safe pb-safe max-w-md mx-auto">
      <div>
        {/* Brand Header */}
        <div className="flex items-center gap-3 mb-6">
          <img src={logo} alt="Successor" className="w-11 h-11 rounded-2xl shadow-sm" />
          <div>
            <h1 className="font-['Plus_Jakarta_Sans'] text-xl font-bold text-on-surface">
              Successor
            </h1>
            <p className="text-xs text-on-surface-variant">
              Personal Productivity &amp; Flow
            </p>
          </div>
        </div>

        {/* Segmented Tab Switch */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-surface-container-high mb-5">
          <button
            type="button"
            onClick={() => {
              setTab("signin");
              setError("");
            }}
            className={`py-2.5 rounded-xl text-sm font-semibold transition-all touch-manipulation ${
              tab === "signin"
                ? "bg-surface-container-lowest text-primary shadow-sm"
                : "text-on-surface-variant"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("signup");
              setError("");
            }}
            className={`py-2.5 rounded-xl text-sm font-semibold transition-all touch-manipulation ${
              tab === "signup"
                ? "bg-surface-container-lowest text-primary shadow-sm"
                : "text-on-surface-variant"
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-error-container text-on-error-container text-xs font-medium">
            {error}
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {tab === "signup" && (
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full px-3.5 py-3 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm text-on-surface focus:border-primary outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              autoComplete="email"
              className="w-full px-3.5 py-3 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm text-on-surface focus:border-primary outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-on-surface-variant">
                Password
              </label>
              {tab === "signin" && (
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email.trim());
                    setResetError("");
                    setResetSuccess(false);
                    setShowForgotModal(true);
                  }}
                  className="text-xs font-semibold text-primary"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete={tab === "signin" ? "current-password" : "new-password"}
                className="w-full px-3.5 py-3 pr-11 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm text-on-surface focus:border-primary outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-on-surface-variant"
                aria-label="Toggle password visibility"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {showPassword ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-on-surface-variant py-1">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 accent-primary rounded"
            />
            Keep me signed in on this device
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-primary text-on-primary font-semibold text-sm shadow-md shadow-primary/25 active:scale-[0.99] transition-transform disabled:opacity-60 touch-manipulation"
          >
            {loading
              ? "Please wait..."
              : tab === "signin"
              ? "Sign In to Successor"
              : "Create Workspace"}
          </button>
        </form>

        {/* OAuth Providers */}
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-outline-variant/30" />
          <span className="text-[11px] font-medium text-on-surface-variant uppercase">
            or continue with
          </span>
          <div className="h-px flex-1 bg-outline-variant/30" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={() => handleOAuth("google")}
            className="py-3 px-4 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm font-semibold text-on-surface flex items-center justify-center gap-2 active:scale-[0.98] touch-manipulation"
          >
            Google
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleOAuth("github")}
            className="py-3 px-4 rounded-xl bg-surface-container-lowest border border-outline-variant/40 text-sm font-semibold text-on-surface flex items-center justify-center gap-2 active:scale-[0.98] touch-manipulation"
          >
            GitHub
          </button>
        </div>
      </div>

      {/* Legal Footer */}
      <footer className="mt-8 pt-4 border-t border-outline-variant/20 flex items-center justify-center gap-4 text-xs text-on-surface-variant">
        <Link to="/privacy" className="hover:text-primary">
          Privacy Policy
        </Link>
        <span>•</span>
        <Link to="/terms" className="hover:text-primary">
          Terms of Service
        </Link>
      </footer>

      {/* Forgot Password Bottom Sheet */}
      <BottomSheet
        isOpen={showForgotModal}
        onClose={() => setShowForgotModal(false)}
        title="Reset Password"
        subtitle="We'll send a password recovery link to your email"
      >
        <form onSubmit={handleSendResetEmail} className="space-y-4">
          {resetError && (
            <div className="p-3 rounded-xl bg-error-container text-on-error-container text-xs font-medium">
              {resetError}
            </div>
          )}
          {resetSuccess ? (
            <div className="p-3 rounded-xl bg-secondary-container text-on-secondary-container text-xs font-medium">
              Password reset link sent to <strong>{resetEmail}</strong>. Check your inbox.
            </div>
          ) : (
            <>
              <input
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full px-3.5 py-3 rounded-xl bg-surface-container-low border border-outline-variant/40 text-sm outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={resetLoading}
                className="w-full py-3 rounded-xl bg-primary text-on-primary font-semibold text-sm disabled:opacity-60"
              >
                {resetLoading ? "Sending..." : "Send Reset Link"}
              </button>
            </>
          )}
        </form>
      </BottomSheet>
    </div>
  );
}
