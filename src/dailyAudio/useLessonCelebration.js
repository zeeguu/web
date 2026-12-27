import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { lessonCompletedMessage } from "./audioUtils";

// The end-of-lesson confetti and the toast that says what it is for, on
// screen together: the toast has no timer of its own, it closes when the
// confetti has fallen, and dismissing it ends the confetti.
export default function useLessonCelebration() {
  // Which listen is being celebrated; null when none is.
  const [timesListened, setTimesListened] = useState(null);
  const endCelebration = useCallback(() => setTimesListened(null), []);

  useEffect(() => {
    if (timesListened === null) return;
    const toastId = toast(lessonCompletedMessage(timesListened), {
      autoClose: false,
      // Only this listen's: a later one may have started since.
      onClose: () => setTimesListened((current) => (current === timesListened ? null : current)),
    });
    return () => toast.dismiss(toastId);
  }, [timesListened]);

  return { celebrating: timesListened !== null, celebrate: setTimesListened, endCelebration };
}
