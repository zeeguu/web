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
import { CHARACTERS, isCharacter } from "../../../dailyAudio/characters";

// The voices in the audio lessons. The one setting of the lessons in the app's
// Settings: what they are about, their pace, and when they come are set on the
// Listen page (its settings card), where the lessons are. Who the learner
// speaks as is asked when they set up their lessons at A0, the only level
// whose lessons give them a role, and changed here. Shown at every level: it
// is about the learner, who may be A0 in one language and A2 in another.
// Later also the teacher's voice.
export default function Voices() {
  const api = useContext(APIContext);
  const { userPreferences, setUserPreferences } = useContext(UserContext);
  const [error, setError] = useState(false);

  useEffect(() => {
    setTitle("Voices");
  }, []);

  const character = isCharacter(userPreferences?.audio_lesson_character) ? userPreferences.audio_lesson_character : null;

  // A tap saves at once; when it cannot (the preferences are not loaded yet,
  // or the API refused), the learner is told
  function choose(value) {
    setError(false);
    const sent = savePreferences({
      api,
      preferences: userPreferences,
      setUserPreferences,
      changes: { audio_lesson_character: value },
      onFailed: () => setError(true),
    });
    if (!sent) setError(true);
  }

  return (
    <CardPage layoutVariant={"card-under-menu"} isTransparent reducedPadding>
      <SettingsPageHeader title="Voices" />
      <Main>
        <SectionHeading>In the dialogues you speak as</SectionHeading>
        <SectionDescription>
          In many languages the words you say depend on it. For now only A0 lessons give you a part in the
          dialogue, so this is used there only.
        </SectionDescription>
        <RadioGroup
          variant="card"
          name="character"
          ariaLabel="In the dialogues you speak as"
          options={CHARACTERS}
          selectedValue={character}
          onChange={(e) => choose(e.target.value)}
          optionId={(option) => `character-${option.value}`}
          optionValue={(option) => option.value}
          optionLabel={(option) => option.label}
        />
        {error && <FullWidthErrorMsg>Couldn't save this. Please try again.</FullWidthErrorMsg>}
      </Main>
    </CardPage>
  );
}
