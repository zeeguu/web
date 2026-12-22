import ActivityOverview from "../words/sessionHistory/ActivityOverview";
import EmptyState from "../components/EmptyState";
import strings from "../i18n/definitions";
import * as s from "./ProfileActivity.sc";

// Your activity, on the Overview tab of your own profile: the year of days with the weekly bars
// under it, and a way to the sessions themselves on My Activity. Under it, since
// when you have been at it (`memberSince`, the account's creation date).
export default function ProfileActivity({ memberSince }) {
  const since = memberSince && (
    <s.MemberSince>
      {strings.memberSince} {new Date(memberSince).toLocaleDateString([], { month: "long", year: "numeric" })}
    </s.MemberSince>
  );
  return (
    <ActivityOverview
      empty={
        <>
          <EmptyState message={strings.noActivityYet} fillHeight={false} />
          {since && <s.Footer>{since}</s.Footer>}
        </>
      }
    >
      <s.Footer>
        {since}
        <s.HistoryLink to="/activity-history">{strings.seeDetailedHistory} ›</s.HistoryLink>
      </s.Footer>
    </ActivityOverview>
  );
}
