import { useCallback, useEffect, useState } from "react";
import Feature from "../features/Feature";

// `userId` gates the status check: without a session the request gets a 401
// (Sentry ZEEGUU-WEB-HZ), the error is swallowed and the popup never shows.
// Hooks mounted in App run before login or signup, so the check has to run
// again once a user is known.
export default function useOnboardingModal(api, messageId, userId) {
  const [open, setOpen] = useState(false);
  const hideOnboardingMessages = Feature.hide_onboarding_messages();

  // Fail-safe default: assume already-shown until the backend says otherwise.
  // This prevents the modal from flashing on initial render before the status
  // check returns.
  const [alreadyShown, setAlreadyShown] = useState(true);

  useEffect(() => {
    if (hideOnboardingMessages || !userId) return;

    // A new user starts unknown, not with the previous user's answer.
    setAlreadyShown(true);

    // `cancelled` guards against the user logging out (or messageId changing)
    // while this network request is still in flight — see the cleanup below.
    let cancelled = false;

    api
      .hasSeenOnboardingMessage(messageId)
      .then((shown) => {
        // Skip the state update if the effect was torn down before we resolved.
        // Otherwise we'd warn about setting state on an unmounted component,
        // or write the wrong message's status into state.
        if (!cancelled) setAlreadyShown(shown);
      })
      .catch(() => {});

    // Cleanup. React calls this when deps change or the component unmounts;
    // we flip the flag so the .then() above becomes a no-op.
    return () => {
      cancelled = true;
    };
  }, [api, messageId, userId, hideOnboardingMessages]);

  const show = useCallback(() => {
    if (hideOnboardingMessages || alreadyShown) return; // no-op: disabled, unknown, or already shown

    setAlreadyShown(true);
    setOpen(true);
    api.markOnboardingMessageShown(messageId).catch(() => {});
  }, [api, messageId, alreadyShown, hideOnboardingMessages]);

  const close = useCallback(() => setOpen(false), []);

  return { open, show, close, alreadyShown };
}
