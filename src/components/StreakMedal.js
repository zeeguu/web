import { useEffect, useRef } from "react";
import CircularProgress from "@mui/material/CircularProgress";
import LocalFireDepartmentIcon from "@mui/icons-material/LocalFireDepartment";
import { streakFireOrange } from "./colors";
import * as s from "./StreakMedal.sc";

const SPARK_COUNT = 10;
// Uneven reach and angle, so the sparks scatter instead of forming a star.
const SPARKS = Array.from({ length: SPARK_COUNT }, (_, i) => ({
  "--angle": `${i * (360 / SPARK_COUNT) + (i % 3) * 7}deg`,
  "--reach": `${1.7 + ((i * 3) % 5) * 0.2}rem`,
}));

// Of the 44 units CircularProgress is drawn in: as wide as ClosedRing's border.
const RING_THICKNESS = 4.1;
const ringSx = { position: "absolute", inset: 0, color: streakFireOrange };
const ringTrackSx = { ...ringSx, color: "var(--streak-banner-border)" };

/**
 * Today's study for one language: its flag (the children) and, beside it, the
 * streak flame. Until the goal is met the flame is grey, and a ring around the
 * flag fills with `percent` (null: no ring). Once `done`, the ring is closed
 * and the flame lit: the flag is the day's medal.
 *
 * `searing` plays the change from the one to the other, once. `onLanded` is
 * called as the medal lands (the moment for the chime), `onSeared` when all is
 * still. With Reduce Motion the ring only glows.
 */
export default function StreakMedal({
  children,
  percent = null,
  done = false,
  searing = false,
  showFlame = true,
  onLanded,
  onSeared,
}) {
  const callbacks = useRef({});
  callbacks.current = { onLanded, onSeared };

  useEffect(() => {
    if (!searing) return;
    const landing = setTimeout(() => callbacks.current.onLanded?.(), s.LANDS_AT_MS);
    const end = setTimeout(() => callbacks.current.onSeared?.(), s.SEARING_MS);
    return () => {
      clearTimeout(landing);
      clearTimeout(end);
    };
  }, [searing]);

  const isMedal = done && !searing;
  const showProgress = !isMedal && (searing || percent !== null);

  return (
    <>
      <s.Medal $searing={searing}>
        {children}
        {showProgress && (
          <>
            <CircularProgress
              variant="determinate"
              value={100}
              size="1.6rem"
              thickness={RING_THICKNESS}
              sx={ringTrackSx}
            />
            {/* Its own transition runs it to the end when the searing starts */}
            <CircularProgress
              variant="determinate"
              value={searing ? 100 : percent}
              size="1.6rem"
              thickness={RING_THICKNESS}
              sx={ringSx}
            />
          </>
        )}
        {(isMedal || searing) && <s.ClosedRing $searing={searing} />}
        {searing && SPARKS.map((style, i) => <s.Spark key={i} style={style} $dark={i % 2 === 0} aria-hidden />)}
      </s.Medal>
      {showFlame && (
        <s.Flame $lit={isMedal} $searing={searing}>
          <LocalFireDepartmentIcon color="inherit" fontSize="inherit" />
        </s.Flame>
      )}
    </>
  );
}
