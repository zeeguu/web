import ActivityOverview from "../words/sessionHistory/ActivityOverview";
import EmptyState from "../components/EmptyState";
import strings from "../i18n/definitions";
import * as s from "./ProfileActivity.sc";

// The Activity tab of your own profile: the year of days with the weekly bars
// under it, and a way to the sessions themselves on My Activity.
export default function ProfileActivity() {
  return (
    <ActivityOverview empty={<EmptyState message={strings.noActivityYet} fillHeight={false} />}>
      <s.SeeMore to="/activity-history">{strings.seeMore} ›</s.SeeMore>
    </ActivityOverview>
  );
}
