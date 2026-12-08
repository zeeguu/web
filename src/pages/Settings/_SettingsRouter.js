import { PrivateRoute } from "../../PrivateRoute";
import { Redirect, Switch } from "react-router-dom";
import Settings from "./Pages/Settings";
import ProfileDetails from "./Pages/ProfileDetails";
import LanguageSettings from "./Pages/LanguageSettings";
import FeedPreferences from "./Pages/FeedPreferences";
import FeedView from "./Pages/FeedView";
import ReadingSettings from "./Pages/ReadingSettings";
import PracticeStyle from "./Pages/PracticeStyle";
import MyClassrooms from "./Pages/MyClassrooms/MyClassrooms";
import DeleteAccount from "./Pages/DeleteAccount";
import ChangeEmail from "./Pages/ChangeEmail";
import ChangePassword from "./Pages/ChangePassword";
import ExerciseSchedulingPreferences from "./Pages/ExerciseSchedulingPreferences";
import ActivityTimer from "./Pages/ActivityTimer";
import NotificationSettings from "./Pages/NotificationSettings";
import Labs from "./Pages/Labs";
import Developer from "./Pages/Developer";
import AikiMode from "./Pages/AikiMode";
import DailyGoal from "./Pages/DailyGoal";
import Voices from "./Pages/Voices";
import DailyLessons from "./Pages/DailyLessons";

export default function SettingsRouter({ setUser }) {
  return (
    <Switch>
      <PrivateRoute exact path="/account_settings" setUser={setUser} component={Settings} />

      <PrivateRoute path="/account_settings/profile_details" setUser={setUser} component={ProfileDetails} />

      <PrivateRoute path="/account_settings/change_email" component={ChangeEmail} />

      <PrivateRoute path="/account_settings/change_password" component={ChangePassword} />

      <PrivateRoute path="/account_settings/language_settings" setUser={setUser} component={LanguageSettings} />

      <PrivateRoute path="/account_settings/exercise_types" component={PracticeStyle} />

      <PrivateRoute path="/account_settings/exercise_scheduling" component={ExerciseSchedulingPreferences} />

      <PrivateRoute path="/account_settings/display" component={ActivityTimer} />

      <PrivateRoute path="/account_settings/my_classrooms" component={MyClassrooms} />

      <PrivateRoute path="/account_settings/interests" component={FeedPreferences} />

      <PrivateRoute path="/account_settings/feed_view" component={FeedView} />

      <PrivateRoute path="/account_settings/reading" component={ReadingSettings} />

      <PrivateRoute path="/account_settings/notifications" component={NotificationSettings} />

      <PrivateRoute path="/account_settings/delete_account" component={DeleteAccount} />

      <PrivateRoute path="/account_settings/labs" component={Labs} />

      <PrivateRoute path="/account_settings/developer" component={Developer} />

      <PrivateRoute path="/account_settings/aiki" component={AikiMode} />

      <PrivateRoute path="/account_settings/daily_goal" component={DailyGoal} />

      <PrivateRoute path="/account_settings/voices" component={Voices} />
      <PrivateRoute path="/account_settings/daily_lessons" component={DailyLessons} />
      {/* The old Pace page: the pace is set on the Listen page now */}
      <Redirect from="/account_settings/audio_lessons" to="/daily-audio" />
    </Switch>
  );
}
