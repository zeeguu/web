import ActivityOverview from "../words/sessionHistory/ActivityOverview";
import strings from "../i18n/definitions";
import * as s from "./ProfileActivity.sc";

// Your activity, on the Overview tab of your own profile: the year of days
// with the weekly bars under it. Under it, since when you have been at it
// (`memberSince`, the account's creation date), and a way to the sessions
// themselves on My Activity.
export default function ProfileActivity({ memberSince }) {
  const since = memberSince && (
    <s.MemberSince>
      {strings.memberSince} {new Date(memberSince).toLocaleDateString([], { month: "long", year: "numeric" })}
    </s.MemberSince>
  );
  return (
    <ActivityOverview>
      <s.Footer>
        {since}
        <s.HistoryLink to="/activity-history">{strings.seeDetailedHistory} ›</s.HistoryLink>
      </s.Footer>
    </ActivityOverview>
  );
}
