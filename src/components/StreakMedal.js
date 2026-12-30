import { useEffect, useRef } from "react";
import CircularProgress from "@mui/material/CircularProgress";
import LocalFireDepartmentIcon from "@mui/icons-material/LocalFireDepartment";
import { streakFireOrange } from "./colors";
import * as s from "./StreakMedal.sc";

const SPARK_COUNT = 10;
// Uneven reach and angle, so the sparks scatter instead of forming a star.
const SPARKS = Array.from({ length: SPARK_COUNT }, (_, i) => ({
  "--angle": `${i * (360 / SPARK_COUNT) + (i % 3) * 7}deg`,
  "--reach": `${1.3 + ((i * 3) % 5) * 0.15}rem`,
}));

const ringSx = { position: "absolute", inset: 0, color: streakFireOrange };
const ringTrackSx = { ...ringSx, color: "var(--streak-banner-border)" };

function prefersReducedMotion() {
  return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

/**
 * Today's study for one language, as a flame. Until the goal is met it is grey,
 * inside a ring that fills with `percent` (null: no ring). Once `done` it is a
 * medal: a white flame on solid orange.
 *
 * `searing` plays the change from ring to medal, once. `onLanded` is called as
 * the medal lands (the moment for the chime), `onSeared` when all is still.
 * With reduced motion both are called at once, and only the medal shows.
 */
export default function StreakMedal({ percent = null, done = false, searing = false, onLanded, onSeared }) {
  const callbacks = useRef({});
  callbacks.current = { onLanded, onSeared };
  const animated = searing && !prefersReducedMotion();

  useEffect(() => {
    if (!searing) return;
    const landing = setTimeout(() => callbacks.current.onLanded?.(), animated ? s.LANDS_AT_MS : 0);
    const end = setTimeout(() => callbacks.current.onSeared?.(), animated ? s.SEARING_MS : 0);
    return () => {
      clearTimeout(landing);
      clearTimeout(end);
    };
  }, [searing, animated]);

  const isMedal = (done || searing) && !animated;
  const showRing = !isMedal && (animated || percent !== null);

  return (
    <s.Medal $done={isMedal} $searing={animated}>
      {showRing && (
        <>
          <CircularProgress variant="determinate" value={100} size="1.3rem" thickness={3} sx={ringTrackSx} />
          {/* Its own transition runs it to the end when the searing starts */}
          <CircularProgress
            variant="determinate"
            value={animated ? 100 : percent}
            size="1.3rem"
            thickness={3}
            sx={ringSx}
          />
        </>
      )}
      <LocalFireDepartmentIcon className="flame" color="inherit" fontSize="inherit" />
      {animated && SPARKS.map((style, i) => <s.Spark key={i} style={style} $dark={i % 2 === 0} aria-hidden />)}
    </s.Medal>
  );
}
