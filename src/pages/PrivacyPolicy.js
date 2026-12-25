import PrivacyNotice from "./onboarding/PrivacyNotice";

export default function PrivacyPolicy() {
  return (
    <div style={{ maxWidth: "600px", margin: "40px auto", padding: "0 20px" }}>
      <PrivacyNotice />

      <h3>Connected AI Apps (MCP / OAuth)</h3>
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
    </div>
  );
}
