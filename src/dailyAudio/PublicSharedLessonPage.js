import { useContext, useEffect, useState } from "react";
import { androidAppUrl, iosAppUrl } from "../utils/misc/appStoreLinks";
import { useParams } from "react-router-dom";
import styled from "styled-components";
import AppleIcon from "@mui/icons-material/Apple";
import AndroidIcon from "@mui/icons-material/Android";

import { APIContext } from "../contexts/APIContext";
import LoadingAnimation from "../components/LoadingAnimation";
import LessonPlayerCard from "./LessonPlayerCard";
import { languageName } from "../utils/misc/languageCodeToName";
import Button from "../pages/_pages_shared/Button.sc";
import { zeeguuOrange } from "../components/colors";

const PageWrapper = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 16px 48px;
`;

const Brand = styled.a`
  font-weight: 700;
  font-size: 1.4rem;
  color: ${zeeguuOrange};
  text-decoration: none;
  margin-bottom: 16px;
`;

const Card = styled.div`
  width: 100%;
  max-width: 640px;
  background: var(--card-bg);
  border-radius: 16px;
  box-shadow: 0 2px 12px var(--shadow-color);
  padding: 24px;
  margin-bottom: 24px;
`;

// The lesson brings its own card (LessonPlayerCard)
const LessonColumn = styled.div`
  width: 100%;
  max-width: 640px;
  margin-bottom: 24px;
`;

const CTA = styled.div`
  width: 100%;
  max-width: 640px;
  text-align: center;
  color: var(--text-secondary);

  h2 { font-size: 1.2rem; margin: 0 0 8px; }
  p { margin: 0 0 16px; }
`;

const ButtonRow = styled.div`
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
`;

export default function PublicSharedLessonPage() {
  const api = useContext(APIContext);
  const { id: shareUuid } = useParams();

  const [lessonData, setLessonData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.getSharedAudioLesson(
      shareUuid,
      (data) => setLessonData(data),
      (err) => setError(err?.message || "Could not load shared lesson."),
    );
  }, [api, shareUuid]);

  let body;
  if (error) {
    body = (
      <Card>
        <h2>Could not open this lesson</h2>
        <p>{error}</p>
      </Card>
    );
  } else if (!lessonData) {
    body = <LoadingAnimation />;
  } else {
    const lessonLang = lessonData.language_code;
    const lessonLangName = languageName(lessonLang);
    const titleText = lessonData.title || "Shared Audio Lesson";
    const metadata = (
      <>
        Language: <b>{lessonLangName}</b>
        {lessonData.canonical_suggestion && (
          <>
            {" · "}
            {lessonData.lesson_type === "situation" ? "Situation" : "Topic"}:{" "}
            <b>{lessonData.canonical_suggestion}</b>
          </>
        )}
      </>
    );
    body = (
      <>
        <LessonColumn>
          <LessonPlayerCard
            title={titleText}
            metadata={metadata}
            audioProps={{
              src: lessonData.audio_url,
              language: lessonLang,
              title: titleText,
              artist: `${lessonLangName} Audio Lesson`,
            }}
          />
        </LessonColumn>
        <CTA>
          <h2>Want your own personalized {lessonLangName} lessons?</h2>
          <p>Install Zeeguu to generate audio lessons tailored to your level and the words you're learning.</p>
          <ButtonRow>
            <Button
              as="a"
              href={iosAppUrl("shared_lesson")}
              target="_blank"
              rel="noopener noreferrer"
            >
              <AppleIcon />
              iOS
            </Button>
            <Button
              as="a"
              href={androidAppUrl("shared_lesson")}
              target="_blank"
              rel="noopener noreferrer"
            >
              <AndroidIcon />
              Android
            </Button>
          </ButtonRow>
        </CTA>
      </>
    );
  }

  return (
    <PageWrapper>
      <Brand href="/">Zeeguu</Brand>
      {body}
    </PageWrapper>
  );
}
