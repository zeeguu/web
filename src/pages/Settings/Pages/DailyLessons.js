import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import CardPage from "../../_pages_shared/CardPage";
import Main from "../../_pages_shared/Main.sc";
import SettingsPageHeader from "../SharedComponents/SettingsPageHeader";
import RadioGroup from "../../../components/RadioGroup/RadioGroup";
import FullWidthErrorMsg from "../../../components/FullWidthErrorMsg.sc";
import { setTitle } from "../../../assorted/setTitle";
import { APIContext } from "../../../contexts/APIContext";
import { UserContext } from "../../../contexts/UserContext";
import { SectionHeading, SectionDescription } from "./FeedPreferences.sc";

// Whether a new audio lesson is made every day, for the learned language. A
// standing setting, so here and not on the Listen page, where it sat as a
// Schedule row under the player and read as a fact about the next lesson. Off
// only stops the daily one: a lesson can still be made on the Listen page
// whenever the learner wants. What the lessons are about and their pace stay
// on the Listen page, where the lessons are.
// Daily lessons not set up yet: they are set up on the Listen page, which
// asks what they should be about.
export const SCHEDULES = [
  { value: "off", label: "Off", description: "Make one on the Listen page whenever you want." },
  { value: "daily", label: "Every day", description: "A new lesson is ready for you every day." },
];

export default function DailyLessons() {
  const api = useContext(APIContext);
  const { userDetails } = useContext(UserContext);
  const lang = userDetails?.learned_language;
  const [subscription, setSubscription] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTitle("Daily lessons");
  }, []);

  useEffect(() => {
    if (!lang) return;
    api.getDailySubscription(lang, setSubscription, () => setLoadFailed(true));
  }, [api, lang]);

  // A tap saves at once and shows at once; put back when it could not be
  // saved. One save at a time: a late failure must not undo a later choice.
  function choose(value) {
    const enabled = value === "daily";
    if (saving || enabled === subscription.enabled) return;
    const before = subscription;
    setSaveFailed(false);
    setSaving(true);
    setSubscription({ ...subscription, enabled });
    api.setDailySubscriptionEnabled(
      lang,
      enabled,
      () => setSaving(false),
      () => {
        setSaving(false);
        setSubscription(before);
        setSaveFailed(true);
      },
    );
  }

  const setUp = !!subscription?.lesson_type;
  const notSetUp = (
    <SectionDescription>
      You have not set up daily lessons yet. <Link to="/daily-audio">Set them up on the Listen page</Link>, choosing
      what they are about.
    </SectionDescription>
  );
  const schedule = (
    <RadioGroup
      variant="card"
      name="daily-lessons"
      ariaLabel="A new lesson"
      options={SCHEDULES}
      selectedValue={subscription?.enabled ? "daily" : "off"}
      onChange={(e) => choose(e.target.value)}
      optionId={(option) => `daily-lessons-${option.value}`}
      optionValue={(option) => option.value}
      optionLabel={(option) => option.label}
      optionDescription={(option) => option.description}
    />
  );

  return (
    <CardPage layoutVariant={"card-under-menu"} isTransparent reducedPadding>
      <SettingsPageHeader title="Daily lessons" />
      <Main>
        <SectionHeading>A new audio lesson</SectionHeading>
        {subscription && (setUp ? schedule : notSetUp)}
        {loadFailed && <FullWidthErrorMsg>Couldn't load your daily lessons. Please try again later.</FullWidthErrorMsg>}
        {saveFailed && <FullWidthErrorMsg>Couldn't save this. Please try again.</FullWidthErrorMsg>}
      </Main>
    </CardPage>
  );
}
