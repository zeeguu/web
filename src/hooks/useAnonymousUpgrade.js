import { useState, useEffect, useContext } from "react";
import { useHistory, useLocation } from "react-router-dom";
import { UserContext } from "../contexts/UserContext";
import LocalStorage from "../assorted/LocalStorage";
import { ANON_LIMIT_EVENT } from "../utils/rateLimitNotice";

// Of the anonymous users who never upgraded (Feb-Oct 2026), 3 of 194 ever
// reached 50 saved words and 39 came back after 3+ days; 76 reached 10 words
// or came back on a later day. Lower than that and the prompt arrives before
// there is any progress to save.
const BOOKMARK_THRESHOLD = 10;
const DAYS_THRESHOLD = 1;

// Settings paths that should trigger upgrade prompt for anonymous users
const SETTINGS_PATHS_THAT_TRIGGER = [
  "/account_settings/profile_details",
  "/account_settings/language_settings",
  "/account_settings/exercise_types",
  "/account_settings/exercise_scheduling",
  "/account_settings/interests",
];

// Profile paths that should trigger upgrade prompt for anonymous users
const PROFILE_PATHS_THAT_TRIGGER = [
  "/profile",
  "/user",
];

/**
 * Hook to manage anonymous user upgrade prompts.
 *
 * Triggers upgrade prompt when:
 * - User has saved BOOKMARK_THRESHOLD+ bookmarks, OR
 * - User comes back on a later calendar day, OR
 * - User visits settings pages (they want to customize = invested)
 * - User visits profile page
 *
 * Returns:
 * - shouldShowUpgrade: boolean - whether to show the upgrade modal
 * - triggerReason: "bookmarks" | "days" | "settings" | "profile" | null - why the prompt was triggered
 * - bookmarkCount: number - current bookmark count
 * - dismissUpgrade: function - call to dismiss (won't show again this session)
 * - checkUpgradeTrigger: function - manually check if upgrade should be shown
 */
export default function useAnonymousUpgrade() {
  const { userDetails } = useContext(UserContext);
  const location = useLocation();
  const history = useHistory();
  const [shouldShowUpgrade, setShouldShowUpgrade] = useState(false);
  const [triggerReason, setTriggerReason] = useState(null);
  const [customMessage, setCustomMessage] = useState(null);
  const [hasChecked, setHasChecked] = useState(false);
  const [settingsPromptShown, setSettingsPromptShown] = useState(false);
  // Track bookmarks added this session (added to server count)
  const [sessionBookmarks, setSessionBookmarks] = useState(0);

  const serverBookmarkCount = userDetails?.bookmark_count || 0;
  const bookmarkCount = serverBookmarkCount + sessionBookmarks;
  const isAnonymous = userDetails?.is_anonymous || false;

  function checkUpgradeTrigger(reason = null, message = null) {
    // Don't show if not anonymous
    if (!isAnonymous) {
      setShouldShowUpgrade(false);
      return;
    }

    // If a specific reason is provided, use it
    if (reason) {
      setTriggerReason(reason);
      setCustomMessage(message);
      setShouldShowUpgrade(true);
      return;
    }

    // Check bookmark threshold
    if (bookmarkCount >= BOOKMARK_THRESHOLD) {
      setTriggerReason("bookmarks");
      setShouldShowUpgrade(true);
      return;
    }

    // Check days threshold
    const daysSinceFirstUse = LocalStorage.getDaysSinceFirstUse();
    if (daysSinceFirstUse >= DAYS_THRESHOLD) {
      setTriggerReason("days");
      setShouldShowUpgrade(true);
      return;
    }

    setShouldShowUpgrade(false);
  }

  function dismissUpgrade() {
    setShouldShowUpgrade(false);
    setCustomMessage(null);
    // Note: The modal component handles setting the dismissed flag in LocalStorage
  }

  // Check on mount and when userDetails changes
  useEffect(() => {
    if (userDetails && !hasChecked) {
      checkUpgradeTrigger();
      setHasChecked(true);
    }
  }, [userDetails, hasChecked]);

  // Re-check when bookmark count changes (user saved a new word)
  useEffect(() => {
    if (hasChecked && isAnonymous && bookmarkCount >= BOOKMARK_THRESHOLD) {
      checkUpgradeTrigger();
    }
  }, [bookmarkCount]);

  // Check when navigating to settings pages
  useEffect(() => {
    if (!isAnonymous || settingsPromptShown) return;

    const isSettingsPage = SETTINGS_PATHS_THAT_TRIGGER.some((path) => location.pathname === path);

    if (isSettingsPage) {
      // Small delay so page renders first
      const timer = setTimeout(() => {
        setSettingsPromptShown(true);
        checkUpgradeTrigger("settings");
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [location.pathname, isAnonymous, settingsPromptShown]);

  // Check when navigating to profile page
  useEffect(() => {
    if (!isAnonymous) return;

    const isProfilePage = PROFILE_PATHS_THAT_TRIGGER.some(
      (path) => location.pathname === path || location.pathname.startsWith(path + "/"),
    );

    if (isProfilePage) {
      const timer = setTimeout(() => {
        history.push("/");
        checkUpgradeTrigger("profile");
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [location.pathname, isAnonymous]);

  // Listen for bookmark creation events
  useEffect(() => {
    if (!isAnonymous) return;

    const handleBookmarkCreated = () => {
      setSessionBookmarks((prev) => prev + 1);
    };

    window.addEventListener("zeeguu-bookmark-created", handleBookmarkCreated);
    return () => {
      window.removeEventListener("zeeguu-bookmark-created", handleBookmarkCreated);
    };
  }, [isAnonymous]);

  // Listen for guest rate-limit events from the API client (HTTP 429 with reason="anon_limit")
  useEffect(() => {
    if (!isAnonymous) return;

    const handleAnonLimitHit = (event) => {
      const msg = event?.detail?.message || null;
      setTriggerReason("anon_limit");
      setCustomMessage(msg);
      setShouldShowUpgrade(true);
    };

    window.addEventListener(ANON_LIMIT_EVENT, handleAnonLimitHit);
    return () => {
      window.removeEventListener(ANON_LIMIT_EVENT, handleAnonLimitHit);
    };
  }, [isAnonymous]);

  return {
    shouldShowUpgrade,
    triggerReason,
    customMessage,
    bookmarkCount,
    dismissUpgrade,
    checkUpgradeTrigger,
    isAnonymous,
  };
}
