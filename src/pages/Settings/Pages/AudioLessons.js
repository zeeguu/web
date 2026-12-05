import { useContext, useEffect, useState } from "react";
import CardPage from "../../_pages_shared/CardPage";
import Main from "../../_pages_shared/Main.sc";
import SettingsPageHeader from "../SharedComponents/SettingsPageHeader";
import RadioGroup from "../../../components/RadioGroup/RadioGroup";
import FullWidthErrorMsg from "../../../components/FullWidthErrorMsg.sc";
import { setTitle } from "../../../assorted/setTitle";
import { APIContext } from "../../../contexts/APIContext";
import { UserContext } from "../../../contexts/UserContext";
import { SectionHeading, SectionDescription } from "./FeedPreferences.sc";
import { savePreferences } from "../../../utils/preferences/savePreferences";
import { isA0Learner } from "../../../utils/misc/userCefrLevel";

// The pace of the audio lessons: how lessons are said, set once and rarely
// changed. What the daily lessons are about, whether they come every day, and
// at A0 who the learner speaks as, are chosen in the Daily lessons dialog on the
// Listen page instead; the settings card there opens both. The answers after a
// lesson ("Too fast", "Too much") move these a step, so this page also shows
// where they left them. Each step says what the learner will hear, in seconds
// and times at their level, as the API labels it (GET audio_lesson_settings).

// api: lesson_tuning.LESSON_MINUTES_CHOICES. A setting of A0 lessons only:
// above A0 the lesson's length follows from its dialogue.
const LESSON_MINUTES = ["5", "10", "15", "20", "25"];



const capitalized = (text) => text.charAt(0).toUpperCase() + text.slice(1);

function Setting({ name, heading, description, options, value, onChange }) {
  return (
    <>
      <SectionHeading>{heading}</SectionHeading>
      {description && <SectionDescription>{description}</SectionDescription>}
      <RadioGroup
        variant="card"
        name={name}
        ariaLabel={heading}
        options={options}
        selectedValue={value}
        onChange={(e) => onChange(e.target.value)}
        optionId={(option) => `${name}-${option.value}`}
        optionValue={(option) => option.value}
        optionLabel={(option) => option.label}
        optionDescription={(option) => option.description}
      />
    </>
  );
}

export default function AudioLessons() {
  const api = useContext(APIContext);
  const { userDetails, userPreferences, setUserPreferences } = useContext(UserContext);
  const a0 = isA0Learner(userDetails);
  const [error, setError] = useState(false);
  // null until loaded; stays null with an API from before the endpoint
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    setTitle("Pace");
    api.getAudioLessonSettings(setSettings, () => {});
  }, [api]);

  // A step of a setting from the endpoint: shown at once, then saved. A failed
  // save puts the step back, unless another tap changed it meanwhile.
  function choose(setting, key, value) {
    const before = settings[setting].value;
    const withValue = (current, v) => ({ ...current, [setting]: { ...current[setting], value: v } });
    const putBack = () =>
      setSettings((current) => (current[setting].value === value ? withValue(current, before) : current));
    setSettings((current) => withValue(current, value));
    if (!save(key, value, putBack)) putBack();
  }

  // false when nothing was sent (the preferences are not loaded yet): then
  // the learner is told, rather than shown a step that was not saved
  function save(key, value, onFailed) {
    setError(false);
    const sent = savePreferences({
      api,
      preferences: userPreferences,
      setUserPreferences,
      changes: { [key]: value },
      onFailed: () => {
        onFailed?.();
        setError(true);
      },
    });
    if (!sent) setError(true);
    return sent;
  }

  return (
    <CardPage layoutVariant={"card-under-menu"} isTransparent reducedPadding>
      <SettingsPageHeader title="Pace" />
      <Main>
        <SectionDescription>
          {a0
            ? "How long lessons are, how long you get to answer, and how often words come back."
            : "How long you get to answer, and how often answers are said."}
        </SectionDescription>


        {settings && (
          <>
            <Setting
              name="answer-time"
              heading="Time to answer"
              description="How long the lesson waits for you to say the answer, before it says it: short answers get the lower number, long ones the higher."
              options={settings.answer_time.choices}
              value={settings.answer_time.value}
              onChange={(value) => choose("answer_time", "audio_lesson_answer_time", value)}
            />
            <Setting
              name="repetition"
              heading="Repetition"
              options={settings.repetition.choices.map((choice) => ({ ...choice, label: capitalized(choice.label) }))}
              value={settings.repetition.value}
              onChange={(value) => choose("repetition", "audio_lesson_repetition", value)}
            />
          </>
        )}

        {a0 && userPreferences?.audio_lesson_minutes && (
          <Setting
            name="lesson-length"
            heading="Lesson length"
            options={LESSON_MINUTES.map((minutes) => ({ value: minutes, label: `About ${minutes} minutes` }))}
            value={userPreferences.audio_lesson_minutes}
            onChange={(value) => save("audio_lesson_minutes", value)}
          />
        )}


        {error && <FullWidthErrorMsg>Couldn't save this. Please try again.</FullWidthErrorMsg>}
      </Main>
    </CardPage>
  );
}
