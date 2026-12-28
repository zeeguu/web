import KioskLayout from "../kiosk/KioskLayout";
import { HeroIllustration, InfoPageContainer } from "./InfoPage.sc";

export default function ConnectorsDocs() {
  return (
    <KioskLayout>
      <InfoPageContainer>
        <HeroIllustration>
          <img
            src="/static/images/elephants/elephant-connector-amber.png"
            alt="Zeeguu elephant connecting two puzzle pieces"
          />
        </HeroIllustration>

        <h1>Zeeguu AI Connector (MCP)</h1>

        <p>
          <a href="https://zeeguu.org">Zeeguu</a> is primarily designed for reading, listening, and
          spaced-repetition vocabulary practice. When you also want to practice dialogues or spoken
          conversations, Zeeguu lets you connect your account to AI assistants like Claude (and other
          MCP-compatible tools) so your personal vocabulary and practice schedule travel with you and
          stay in sync.
        </p>

        <h2>How to Connect</h2>
        <ol>
          <li>
            Make sure you have a verified Zeeguu account at{" "}
            <a href="https://zeeguu.org">zeeguu.org</a>.
          </li>
          <li>
            In Claude, open <strong>Settings &rarr; Connectors</strong> and choose{" "}
            <strong>Zeeguu</strong> from the directory (or add the remote MCP server URL{" "}
            <code>https://zeeguu.org/mcp</code>).
          </li>
          <li>Sign in to Zeeguu if prompted and click <strong>Allow</strong> on the consent screen.</li>
        </ol>

        <h2>Available Tools</h2>
        <ul>
          <li>
            <strong>Get due words</strong> (<code>get_due_words</code>, read-only): Fetches the words
            and expressions currently due in your Zeeguu spaced-repetition schedule, along with their
            translations, example sentences, and learning levels.
          </li>
          <li>
            <strong>Report practice results</strong> (<code>report_practice</code>, write): Records
            practice outcomes (<code>correct</code>, <code>correct_with_hint</code>,{" "}
            <code>wrong</code>, or <code>too_easy</code>) in either <code>production</code> or{" "}
            <code>recognition</code> mode so your Zeeguu schedule updates automatically.
          </li>
          <li>
            <strong>Add word to study</strong> (<code>add_word</code>, write): Saves a new word or
            multi-word expression from conversation—with translation and optional example context—to
            your Zeeguu study list.
          </li>
        </ul>

        <h2>Example Prompts</h2>
        <ul>
          <li>
            <em>&ldquo;Fetch 5 of my due Zeeguu words and drill me on them, then report my results.&rdquo;</em>
          </li>
          <li>
            <em>
              &ldquo;Add &lsquo;Man skal ikke skue hunden på hårene&rsquo; (&lsquo;Don&rsquo;t judge a
              book by its cover&rsquo;) to my Zeeguu study list.&rdquo;
            </em>
          </li>
        </ul>

        <h2>Security, Permissions &amp; Revoking Access</h2>
        <ul>
          <li>
            <strong>Protocol:</strong> OAuth 2.1 Authorization Code flow with mandatory PKCE (
            <code>S256</code>) over HTTPS.
          </li>
          <li>
            <strong>Scoped access:</strong> Connected apps receive an opaque bearer token scoped only
            to reading and updating your vocabulary (<code>read</code> and <code>write</code>). They
            cannot change your password, email address, or delete your account.
          </li>
          <li>
            <strong>Session lifetime:</strong> Tokens expire automatically after 30 days of
            inactivity.
          </li>
          <li>
            <strong>Disconnecting:</strong> You can disconnect Zeeguu at any time inside your AI
            client, or revoke all connected app tokens immediately by changing or resetting your
            Zeeguu password.
          </li>
        </ul>

        <h2>Privacy &amp; Support</h2>
        <p>
          See our <a href="/privacy">Privacy Policy</a> for details on how Zeeguu stores and protects
          your data. For questions or support, email{" "}
          <a href="mailto:zeeguu.team@gmail.com">zeeguu.team@gmail.com</a>.
        </p>
      </InfoPageContainer>
    </KioskLayout>
  );
}
