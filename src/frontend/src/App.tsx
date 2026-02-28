import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { BookOpen, Loader2, LogIn } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { useInternetIdentity } from "./hooks/useInternetIdentity";
import MeetingDetail from "./pages/MeetingDetail";
import MeetingsList from "./pages/MeetingsList";

type View = { type: "list" } | { type: "meeting"; meetingId: bigint };

export default function App() {
  const [view, setView] = useState<View>({ type: "list" });
  const { identity, isInitializing, login, isLoggingIn } =
    useInternetIdentity();

  const isAuthenticated = !!identity && !identity.getPrincipal().isAnonymous();

  // ── Full-screen loading while checking stored identity ───────────────────
  if (isInitializing) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
            <BookOpen className="h-6 w-6 text-primary" />
          </div>
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  // ── Login gate for unauthenticated users ─────────────────────────────────
  if (!isAuthenticated) {
    return (
      <>
        <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
          {/* Background decoration */}
          <div
            className="absolute inset-0 overflow-hidden pointer-events-none"
            aria-hidden="true"
          >
            <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-section-treasures via-section-apply to-section-living" />
            <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-primary/4 blur-3xl" />
            <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-accent/4 blur-3xl" />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="relative z-10 flex flex-col items-center gap-8 max-w-sm w-full text-center"
          >
            {/* App icon */}
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
                <BookOpen className="h-8 w-8 text-primary-foreground" />
              </div>

              {/* Eyebrow */}
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-muted-foreground font-display">
                JW Chairman Tool
              </p>
            </div>

            {/* Heading + description */}
            <div className="space-y-3">
              <h1 className="text-3xl font-bold text-foreground tracking-tight leading-none font-display">
                Midweek Chairman
                <br />
                <span className="text-primary">Outline</span>
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Sign in to access your private meeting outlines, timers, and
                notes.
              </p>
            </div>

            {/* Sign in button */}
            <div className="w-full space-y-3">
              <Button
                type="button"
                onClick={login}
                disabled={isLoggingIn}
                size="lg"
                className="w-full gap-2 font-semibold"
              >
                {isLoggingIn ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in…
                  </>
                ) : (
                  <>
                    <LogIn className="h-4 w-4" />
                    Sign in with Internet Identity
                  </>
                )}
              </Button>

              <p className="text-[11px] text-muted-foreground/70 leading-relaxed px-2">
                Your data is private and tied to your identity — no one else can
                see your meetings.
              </p>
            </div>

            {/* Footer */}
            <p className="text-[11px] text-muted-foreground/50 mt-4">
              © {new Date().getFullYear()} · Built with{" "}
              <a
                href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-muted-foreground transition-colors"
              >
                caffeine.ai
              </a>
            </p>
          </motion.div>
        </div>
        <Toaster position="bottom-right" richColors />
      </>
    );
  }

  // ── Authenticated app ────────────────────────────────────────────────────
  return (
    <>
      {view.type === "list" ? (
        <MeetingsList
          onSelectMeeting={(id) => setView({ type: "meeting", meetingId: id })}
        />
      ) : (
        <MeetingDetail
          meetingId={view.meetingId}
          onBack={() => setView({ type: "list" })}
        />
      )}
      <Toaster position="bottom-right" richColors />
    </>
  );
}
