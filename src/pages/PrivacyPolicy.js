import PrivacyNotice from "./onboarding/PrivacyNotice";
import KioskLayout from "../kiosk/KioskLayout";
import { HeroIllustration, InfoPageContainer } from "./InfoPage.sc";

export default function PrivacyPolicy() {
  return (
    <KioskLayout>
      <InfoPageContainer>
        <HeroIllustration>
          <img
            src="/static/images/elephants/elephant-privacy-amber.png"
            alt="Zeeguu elephant holding a protective privacy shield"
          />
        </HeroIllustration>

        <PrivacyNotice />

        <h2>Connected AI Apps (MCP / OAuth)</h2>
        <p>
          If you choose to connect your Zeeguu account to an external AI assistant (such as Claude)
          via OAuth, you explicitly approve the permissions on a consent screen before any data is
          shared. Connected apps can only access the vocabulary tools you authorize (reading words due
          for practice, saving new words, and recording practice results) and cannot modify your
          account credentials or delete your account.
        </p>
        <p>
          Data sent to an external AI assistant during a conversation is handled under that
          assistant&rsquo;s privacy policy. Connection tokens expire after 30 days of inactivity and
          can be revoked at any time by disconnecting the app in your AI client or changing your
          Zeeguu password. See <a href="/connectors">zeeguu.org/connectors</a> for details.
        </p>
      </InfoPageContainer>
    </KioskLayout>
  );
}
