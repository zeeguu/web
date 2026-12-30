import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { lessonCompletedMessage } from "./audioUtils";

// The end-of-lesson confetti and the toast that says what it is for, on
// screen together: the toast has no timer of its own, it closes when the
// confetti has fallen, and dismissing it ends the confetti. The confetti falls
// from under the toast, so it starts once the toast is there to fall from.
export default function useLessonCelebration() {
  // Which listen is being celebrated; null when none is.
  const [timesListened, setTimesListened] = useState(null);
  const [confettiSource, setConfettiSource] = useState(null);
  const endCelebration = useCallback(() => setTimesListened(null), []);

  useEffect(() => {
    if (timesListened === null) return;
    const toastId = toast(lessonCompletedMessage(timesListened), {
      autoClose: false,
      onOpen: () => setConfettiSource(behindToast(toastId)),
      // Only this listen's: a later one may have started since.
      onClose: () => setTimesListened((current) => (current === timesListened ? null : current)),
    });
    return () => {
      toast.dismiss(toastId);
      setConfettiSource(null);
    };
  }, [timesListened]);

  return { confettiSource, celebrate: setTimesListened, endCelebration };
}

// More than half a piece of confetti, turned any way, so none peeks out.
const HIDDEN_PX = 15;

// The line just above the toast's bottom edge, as react-confetti's
// confettiSource. From the layout offsets: when the toast opens it is still
// sliding in, which getBoundingClientRect of the toast itself would include.
function behindToast(toastId) {
  const toastBox = document.getElementById(toastId);
  const container = toastBox.offsetParent?.getBoundingClientRect() || { left: 0, top: 0 };
  return {
    x: container.left + toastBox.offsetLeft + HIDDEN_PX,
    y: container.top + toastBox.offsetTop + toastBox.offsetHeight - HIDDEN_PX,
    w: Math.max(0, toastBox.offsetWidth - 2 * HIDDEN_PX),
    h: 0,
  };
}
