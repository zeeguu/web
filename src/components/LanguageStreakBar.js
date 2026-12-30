import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { APIContext } from "../contexts/APIContext";
import { UserContext } from "../contexts/UserContext";
import useGuardedLanguageSwitch from "../hooks/useGuardedLanguageSwitch";
import useAppVisible from "../hooks/useAppVisible";
import { lightPurple } from "./colors";
import StreakMedal from "./StreakMedal";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import CircularProgress from "@mui/material/CircularProgress";
import styled, { keyframes } from "styled-components";
import { playStreakChime } from "../utils/chimes";
import { noteStreaks } from "../reminder/useStudyReminder";
import useReminderOffer from "../reminder/useReminderOffer";
import { isCountingDown, showsStreakCount, streakCountdownHint, studiedPercent } from "../utils/streakCountdown";

const POLL_FAST_MS = 5_000;
const POLL_SLOW_MS = 60_000;
const ITEM_WIDTH_PX = 84; // approximate width of one language item, three-digit streak included
const MORE_BUTTON_PX = 30;
const BAR_GAP_PX = 6;
const AVATAR_PX = 50; // the top bar's right end: the avatar and its padding
// A switch waits for the server to save it; only a slow one shows a spinner.
const SPINNER_DELAY_MS = 300;
// The bar slides back in for this long (TopBarContainer's transition).
const BAR_REVEAL_MS = 300;
const PULSE_MS = 500;

// A language whose goal was just met: its medal waits until the bar is on
// screen, and is then seared, once.
const WAITING = "waiting";
const SEARING = "searing";

const pulse = keyframes`
  0% { transform: scale(1); }
  50% { transform: scale(1.4); }
  100% { transform: scale(1); }
`;

const Wrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 0.4rem;
`;

const Bar = styled.div`
  display: flex;
  align-items: center;
  gap: 0.4rem;
`;

const MoreButton = styled.button`
  background: none;
  border: none;
  padding: 0.1rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  color: inherit;
  opacity: 0.6;
  flex-shrink: 0;

  &:hover {
    opacity: 1;
  }
`;

const moreIconSx = { fontSize: "1.1rem" };

const LanguageItem = styled.button`
  display: flex;
  align-items: center;
  gap: 0.25rem;
  background: transparent;
  border: none;
  box-shadow: none;
  border-radius: 1rem;
  padding: 0.15rem 0.4rem 0.15rem 0.2rem;
  cursor: pointer;
  transition: background 0.3s, box-shadow 0.3s, opacity 0.3s;
  flex-shrink: 0;

  &:hover {
    opacity: 1;
    background: var(--streak-banner-hover);
  }
`;

const Flag = styled.img`
  width: 1.3rem;
  height: 1.3rem;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid var(--streak-banner-border);
`;

// Takes the flag's place, at the flag's size, so the bar does not shift.
const FlagSpinner = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.3rem;
  height: 1.3rem;
`;

const spinnerSx = { color: "var(--streak-banner-text)" };

const StreakNumber = styled.span`
  font-weight: 700;
  font-size: 0.85rem;
  color: ${({ $practiced }) => ($practiced ? "var(--streak-banner-text)" : "var(--text-faint, #999)")};
  animation: ${({ $justPracticed }) => ($justPracticed ? pulse : "none")} ${PULSE_MS}ms ease-out;
`;

function StreakFlame({ lang, percent, medalPhase, animating, showStreakCount, onLanded, onSeared }) {
  const practiced = lang.practiced_today;
  const waiting = practiced && medalPhase === WAITING;
  return (
    <>
      <StreakMedal
        percent={waiting ? 100 : percent}
        done={practiced && !waiting}
        searing={practiced && medalPhase === SEARING}
        onLanded={onLanded}
        onSeared={onSeared}
      />
      {showStreakCount && (
        <StreakNumber $practiced={practiced} $justPracticed={animating}>
          {lang.daily_streak}
        </StreakNumber>
      )}
    </>
  );
}

// A tap on a language in the bar: on the current one (whose flame carries the
// ring toward today's goal) it opens the languages, on another it switches.
// Logged with where the day stood, so a study can tell whether the ring was
// looked at before or after the goal was met.
export const STREAK_BAR_TAPPED = "STREAK_BAR_TAPPED";

export function streakBarTapDetails(lang, isCurrent) {
  return JSON.stringify({
    current: isCurrent,
    practiced_today: Boolean(lang?.practiced_today),
    ms_to_streak: lang?.ms_to_streak ?? null,
    streak: lang?.daily_streak ?? null,
  });
}

function logStreakBarTap(api, lang, isCurrent) {
  api.logUserActivity(STREAK_BAR_TAPPED, "", lang?.code || "", streakBarTapDetails(lang, isCurrent));
}

function computeMaxSlots(wrapperEl) {
  if (!wrapperEl) return 4;
  const available = wrapperEl.parentElement.clientWidth - wrapperEl.offsetLeft - MORE_BUTTON_PX - AVATAR_PX;
  return Math.max(2, Math.min(4, Math.floor(available / (ITEM_WIDTH_PX + BAR_GAP_PX))));
}

function pickVisible(allLangs, currentCode, maxSlots) {
  // Keep streak-descending order (from API), ensure current language has a slot
  const eligible = allLangs.filter(
    (l) => l.code === currentCode || l.daily_streak >= 1,
  );

  if (eligible.length <= maxSlots) return eligible;

  // Take top N by streak, but guarantee current language
  const top = eligible.slice(0, maxSlots);
  const currentInTop = top.find((l) => l.code === currentCode);
  if (!currentInTop) {
    const currentLang = eligible.find((l) => l.code === currentCode);
    if (currentLang) {
      top[maxSlots - 1] = currentLang; // replace last slot
    }
  }
  return top;
}

// `hidden`: the bar is scrolled out of view.
export default function LanguageStreakBar({ onMultipleLanguages, onOpenModal, hidden = false }) {
  const api = useContext(APIContext);
  const { userDetails, userPreferences } = useContext(UserContext);
  const { requestSwitch, confirmModal, willConfirm } = useGuardedLanguageSwitch();
  const [languageStreaks, setLanguageStreaks] = useState([]);
  const [medalPhases, setMedalPhases] = useState({});
  const [pulsing, setPulsing] = useState(null);
  // What to do as a language's medal lands and once it is still.
  const celebrationsRef = useRef({});
  const appVisible = useAppVisible();
  const onScreen = appVisible && !hidden;
  const onScreenRef = useRef(onScreen);
  onScreenRef.current = onScreen;
  const [switchingTo, setSwitchingTo] = useState(null);
  const [showSpinner, setShowSpinner] = useState(false);
  const [maxSlots, setMaxSlots] = useState(4);
  const prevPracticedRef = useRef({});
  const intervalRef = useRef(null);
  const wrapperRef = useRef(null);
  // The poll below is set up once per language; the offer reads the latest
  // preferences through this ref.
  const { offer, offerModal } = useReminderOffer();
  const offerRef = useRef(offer);
  offerRef.current = offer;
  const showStreakCount = showsStreakCount(userPreferences);
  const showCountRef = useRef(showStreakCount);
  showCountRef.current = showStreakCount;

  const updateSlots = useCallback(() => {
    setMaxSlots(computeMaxSlots(wrapperRef.current));
  }, []);

  useEffect(() => {
    updateSlots();
    window.addEventListener("resize", updateSlots);
    return () => window.removeEventListener("resize", updateSlots);
  }, [updateSlots]);

  // Back on screen: sear the medals that waited, once the bar has slid in.
  useEffect(() => {
    if (!onScreen || !Object.values(medalPhases).includes(WAITING)) return;
    const timer = setTimeout(
      () => setMedalPhases((phases) => Object.fromEntries(Object.keys(phases).map((code) => [code, SEARING]))),
      BAR_REVEAL_MS,
    );
    return () => clearTimeout(timer);
  }, [onScreen, medalPhases]);

  function handleLanded(code) {
    setPulsing(code);
    setTimeout(() => setPulsing(null), PULSE_MS + 100);
    celebrationsRef.current[code]?.onLanded();
  }

  function handleSeared(code) {
    setMedalPhases(({ [code]: _seared, ...others }) => others);
    celebrationsRef.current[code]?.onSeared();
    delete celebrationsRef.current[code];
  }

  // Leaving mid-searing: the goal was still reached, so say so.
  useEffect(
    () => () => {
      Object.values(celebrationsRef.current).forEach(({ onSeared }) => onSeared());
      celebrationsRef.current = {};
    },
    [],
  );

  useEffect(() => {
    // The toast and the reminder offer cover the bar, so they come after the
    // medal. With the bar off screen nothing is there to wait for: they (and
    // the chime) mark the moment, and the medal is seared silently later.
    function celebrate(reached) {
      const lang = reached[0];
      const announce = () => {
        const message = showCountRef.current ? `🔥 ${lang.daily_streak} day streak!` : "🔥 Today's goal reached!";
        toast(message, { autoClose: 3000 });
        offerRef.current(lang.daily_streak);
      };
      // Only the current language is sure to have a place in the bar.
      const seen = onScreenRef.current && lang.code === userDetails.learned_language;
      if (seen) {
        celebrationsRef.current[lang.code] = { onLanded: playStreakChime, onSeared: announce };
      } else {
        playStreakChime();
        announce();
      }
      const phase = seen ? SEARING : WAITING;
      setMedalPhases((phases) => ({ ...phases, ...Object.fromEntries(reached.map((l) => [l.code, phase])) }));
    }

    function setPollingRate(ms) {
      clearInterval(intervalRef.current);
      intervalRef.current = setInterval(fetchStreaks, ms);
    }

    function fetchStreaks() {
      api.getAllLanguageStreaks((data) => {
        if (!data) return;
        noteStreaks(data);
        const prev = prevPracticedRef.current;
        const reached = data.filter((lang) => lang.practiced_today && prev[lang.code] === false);

        const currentPracticed = {};
        data.forEach((lang) => { currentPracticed[lang.code] = lang.practiced_today; });
        prevPracticedRef.current = currentPracticed;

        if (reached.length > 0) celebrate(reached);

        const current = data.find((l) => l.code === userDetails.learned_language);
        if (current?.practiced_today) {
          setPollingRate(POLL_SLOW_MS);
        }

        setLanguageStreaks(data);
        if (onMultipleLanguages) {
          onMultipleLanguages(true);
        }
      });
    }

    fetchStreaks();
    setPollingRate(POLL_FAST_MS);

    return () => clearInterval(intervalRef.current);
  }, [api, userDetails.learned_language]);

  useEffect(() => {
    setShowSpinner(false);
    if (!switchingTo) return;
    const timer = setTimeout(() => setShowSpinner(true), SPINNER_DELAY_MS);
    return () => clearTimeout(timer);
  }, [switchingTo]);

  if (languageStreaks.length === 0) return null;

  const currentCode = switchingTo || userDetails.learned_language;
  const visible = pickVisible(languageStreaks, currentCode, maxSlots);
  const eligible = languageStreaks.filter(
    (l) => l.code === currentCode || l.daily_streak >= 1,
  );
  const hasHiddenStreaks = eligible.length > visible.length;

  function handleClick(langCode) {
    logStreakBarTap(api, languageStreaks.find((l) => l.code === langCode), langCode === currentCode);
    if (langCode === currentCode) {
      onOpenModal();
    } else {
      // Skip optimistic highlight when a confirmation will be shown — the
      // user might cancel, in which case the bar would have been lying.
      if (!willConfirm) setSwitchingTo(langCode);
      requestSwitch(langCode, () => {
        setSwitchingTo(null);
      });
    }
  }

  return (
    <Wrapper ref={wrapperRef}>
      {confirmModal}
      {offerModal}
      <Bar>
        {visible.map((lang) => {
          const isActive = lang.code === currentCode;
          // The ring is on the current language. While a switch is pending the
          // numbers are from before it, so the ring waits for the switch to land.
          const countingDown = isActive && !switchingTo && isCountingDown(lang.practiced_today, lang.ms_to_streak);
          const title = countingDown
            ? `${lang.language}: ${streakCountdownHint(lang.ms_to_streak, lang.daily_streak)}`
            : lang.language;
          return (
            <LanguageItem
              key={lang.code}
              onClick={() => handleClick(lang.code)}
              title={title}
              style={{
                opacity: isActive ? 1 : 0.7,
                background: isActive && visible.length > 1 ? `${lightPurple}33` : "transparent",
                boxShadow: isActive && visible.length > 1 ? `inset 0 0 0 1.5px ${lightPurple}` : "none",
              }}
            >
              {showSpinner && lang.code === switchingTo ? (
                <FlagSpinner role="status" aria-label={`Switching to ${lang.language}`}>
                  <CircularProgress size="1rem" thickness={5} sx={spinnerSx} />
                </FlagSpinner>
              ) : (
                <Flag
                  src={`/static/flags-new/${lang.code}.svg`}
                  alt={lang.language}
                />
              )}
              {(lang.daily_streak >= 1 || isActive) && (
                <StreakFlame
                  lang={lang}
                  percent={countingDown ? studiedPercent(lang.ms_to_streak, userPreferences?.daily_goal_minutes) : null}
                  medalPhase={medalPhases[lang.code]}
                  animating={pulsing === lang.code}
                  showStreakCount={showStreakCount}
                  onLanded={() => handleLanded(lang.code)}
                  onSeared={() => handleSeared(lang.code)}
                />
              )}
            </LanguageItem>
          );
        })}
      </Bar>
      {hasHiddenStreaks && (
        <MoreButton onClick={onOpenModal} title="More languages">
          <MoreHorizIcon sx={moreIconSx} />
        </MoreButton>
      )}
    </Wrapper>
  );
}
