import { useEffect } from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, useLocation } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";

import ExerciseSession from "../../src/exercises/ExerciseSession";
import Congratulations from "../../src/exercises/Congratulations";
import { EXERCISE_TYPES } from "../../src/exercises/ExerciseTypeConstants";
import { APIContext } from "../../src/contexts/APIContext";
import { SpeechContext } from "../../src/contexts/SpeechContext";
import { UserContext } from "../../src/contexts/UserContext";
import { ExercisesCounterContext } from "../../src/exercises/ExercisesCounterContext";
import { ProgressContext } from "../../src/contexts/ProgressContext";

const bookmark = (id, from, to) => ({
  id,
  user_word_id: id * 10,
  from,
  to,
  level: 2,
  cooling_interval: 2,
  context: `context ${id}`,
  context_tokenized: [{ text: from }],
});

const WORDS = [
  bookmark(1, "kaffe", "coffee"),
  bookmark(2, "rugbrød", "rye bread"),
  bookmark(3, "regning", "bill"),
  bookmark(4, "bord", "table"),
];

// Minimal fake exercise that calls onExerciseLoaded and exposes Pass / Miss buttons.
function FakeExercise({
  bookmarksToStudy,
  notifyCorrectAnswer,
  notifyIncorrectAnswer,
  setExerciseType,
  onExerciseLoaded,
}) {
  const target = bookmarksToStudy[0];
  useEffect(() => {
    setExerciseType(EXERCISE_TYPES.multipleChoice);
    onExerciseLoaded();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target.id]);

  return (
    <div>
      <div data-testid="active-word">{target.from}</div>
      <button type="button" onClick={() => notifyCorrectAnswer(target)}>
        Pass
      </button>
      <button type="button" onClick={() => notifyIncorrectAnswer(target, "wrong", true)}>
        Miss
      </button>
    </div>
  );
}

vi.mock("../../src/exercises/assignBookmarksToExercises", () => ({
  assignBookmarksToExercises: vi.fn(),
  assignBookmarksToA0Exercises: vi.fn(),
  buildA0ExerciseSession: vi.fn(),
  sprinkleRecallTests: (exercises) => exercises,
}));
vi.mock("../../src/contexts/FeedbackContext", () => ({
  useFeedbackContext: () => ({ setContextualInfo: () => {} }),
}));
vi.mock("../../src/hooks/useExerciseSession", () => ({
  default: () => ({
    exerciseSessionId: 42,
    getExerciseSessionId: () => 42,
    sessionDuration: 60,
    isTimerActive: false,
  }),
}));
vi.mock("../../src/exercises/exerciseTypes/SolutionFeedbackLinks", () => ({
  default: () => <div>links</div>,
}));
vi.mock("../../src/exercises/ExercisesProgressSummary", () => ({
  default: () => <div>progress</div>,
}));
vi.mock("../../src/words/Word", () => ({
  default: ({ bookmark: b }) => <div>{b.from}</div>,
}));

const speech = { stopAudio: () => {}, speakOut: async () => {} };

function LocationSpy() {
  const location = useLocation();
  return <div data-testid="location-state">{JSON.stringify(location.state || null)}</div>;
}

describe("ExerciseSession in-session retry and missed-word drill", () => {
  let uploadMock;
  let decrementMock;
  let recommendedMock;
  let api;

  beforeEach(async () => {
    vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {}, removeItem: () => {} });
    uploadMock = vi.fn();
    decrementMock = vi.fn();
    recommendedMock = vi.fn((cb) => cb(WORDS));
    api = {
      logUserActivity: vi.fn(),
      uploadExerciseFinalizedData: uploadMock,
      getBookmarksRecommendedForPractice: recommendedMock,
      getDisabledExerciseTypes: (cb) => cb([]),
      getCountOfBookmarksRecommendedForPractice: (cb) => cb(0),
      getNextWordDueTime: (cb) => cb(null),
      KEEP_EXERCISING: "KEEP_EXERCISING",
      COMPLETED_EXERCISES: "COMPLETED_EXERCISES",
      SCHEDULED_EXERCISES_OPEN: "SCHEDULED_EXERCISES_OPEN",
      TO_EXERCISES_AFTER_REVIEW: "TO_EXERCISES_AFTER_REVIEW",
    };

    const { assignBookmarksToExercises } = await import("../../src/exercises/assignBookmarksToExercises");
    assignBookmarksToExercises.mockImplementation((bookmarks) =>
      bookmarks.map((b) => ({
        type: FakeExercise,
        exerciseType: EXERCISE_TYPES.multipleChoice,
        bookmarks: [b],
        testedCount: 1,
      })),
    );
  });

  function renderApp(initialEntries) {
    return render(
      <MemoryRouter initialEntries={initialEntries}>
        <APIContext.Provider value={api}>
          <SpeechContext.Provider value={speech}>
            <UserContext.Provider value={{ userDetails: { name: "Ada", learned_language: "da" }, userPreferences: {} }}>
              <ExercisesCounterContext.Provider
                value={{
                  hasExerciseNotification: true,
                  decrementExerciseCounter: decrementMock,
                  hideExerciseCounter: () => {},
                  updateExercisesCounter: () => {},
                }}
              >
                <ProgressContext.Provider
                  value={{
                    daysPracticed: 1,
                    totalLearned: 0,
                    setTotalLearned: () => {},
                    totalInLearning: 4,
                    setTotalInLearning: () => {},
                    weeklyExercises: 4,
                    setWeeklyExercises: () => {},
                  }}
                >
                  <Route path="/practice" exact>
                    <ExerciseSession />
                  </Route>
                  <Route path="/practice/summary">
                    <Congratulations keepExercisingAction={() => {}} />
                    <LocationSpy />
                  </Route>
                </ProgressContext.Provider>
              </ExercisesCounterContext.Provider>
            </UserContext.Provider>
          </SpeechContext.Provider>
        </APIContext.Provider>
      </MemoryRouter>,
    );
  }

  const nextButton = () => screen.findByRole("button", { name: /next/i });

  it("re-queues a missed word 3 slots ahead with Quick retry badge and is_retry=true", async () => {
    renderApp(["/practice"]);

    // 1. Miss "kaffe"
    expect(await screen.findByTestId("active-word")).toHaveTextContent("kaffe");
    expect(screen.queryByText(/quick retry/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Miss" }));
    fireEvent.click(await nextButton());

    // 2. Pass "rugbrød"
    expect(await screen.findByTestId("active-word")).toHaveTextContent("rugbrød");
    fireEvent.click(screen.getByRole("button", { name: "Pass" }));
    fireEvent.click(await nextButton());

    // 3. Pass "regning"
    expect(await screen.findByTestId("active-word")).toHaveTextContent("regning");
    fireEvent.click(screen.getByRole("button", { name: "Pass" }));
    fireEvent.click(await nextButton());

    // 4. Quick retry of "kaffe" arrives before "bord"
    expect(await screen.findByTestId("active-word")).toHaveTextContent("kaffe");
    expect(screen.getByText(/quick retry/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Pass" }));
    fireEvent.click(await nextButton());

    // 5. Pass "bord"
    expect(await screen.findByTestId("active-word")).toHaveTextContent("bord");
    fireEvent.click(screen.getByRole("button", { name: "Pass" }));
    fireEvent.click(await nextButton());

    // Reached summary with CTA to practice the 1 missed word
    expect(await screen.findByRole("button", { name: /practice 1 missed word/i })).toBeInTheDocument();

    // Check API calls: original 4 exercises had is_retry=false, retry of kaffe had is_retry=true
    const calls = uploadMock.mock.calls;
    expect(calls).toHaveLength(5);
    expect(calls[0][3]).toBe(10); // kaffe initial miss
    expect(calls[0][7]).toBe(false);
    expect(calls[3][3]).toBe(10); // kaffe quick retry
    expect(calls[3][7]).toBe(true);
    // Nav badge counter decremented once per unique word, NOT on the retry
    expect(decrementMock).toHaveBeenCalledTimes(4);
  });

  it("launches a Missed word drill directly from Congratulations without fetching scheduled words", async () => {
    renderApp([
      {
        pathname: "/practice/summary",
        state: {
          isOutOfWordsToday: true,
          totalPracticedBookmarksInSession: 4,
          correctBookmarks: [WORDS[1], WORDS[2]],
          incorrectBookmarks: [WORDS[0], WORDS[3]],
          distractorPool: WORDS,
          exerciseSessionTimer: 90,
        },
      },
    ]);

    const drillBtn = await screen.findByRole("button", { name: /practice 2 missed words/i });
    fireEvent.click(drillBtn);

    expect(await screen.findByTestId("active-word")).toHaveTextContent("kaffe");
    expect(screen.getByText(/missed word drill/i)).toBeInTheDocument();
    expect(recommendedMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Pass" }));
    fireEvent.click(await nextButton());

    expect(await screen.findByTestId("active-word")).toHaveTextContent("bord");
    fireEvent.click(screen.getByRole("button", { name: "Pass" }));
    fireEvent.click(await nextButton());

    await waitFor(() => expect(screen.getByText(/good job/i)).toBeInTheDocument());
    expect(uploadMock).toHaveBeenCalledTimes(2);
    expect(uploadMock.mock.calls.every((args) => args[7] === true)).toBe(true);
    expect(decrementMock).not.toHaveBeenCalled();
  });
});
