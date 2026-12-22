import { PrivateRoute } from "../PrivateRoute";
import { Redirect, Switch } from "react-router-dom";
import UserProfile from "./UserProfile";
import { OWN_PROFILE_TAB_PATH, USER_PROFILE_TAB_PATH } from "./profileTabRoutes";

export default function ProfileRouter() {
  return (
    // No column of its own: the profile uses Settings' CardPage frame, which
    // sets the width (inside a narrower column its max-width: 80% shrinks it).
    <Switch>
      <PrivateRoute exact path="/profile" component={UserProfile} />
      <PrivateRoute exact path={OWN_PROFILE_TAB_PATH} component={UserProfile} />
      {/* Where someone else's profile used to be: links to it still work. */}
      <Redirect from="/profile/:friendUsername/:profileTab" to="/user/:friendUsername/:profileTab" />
      <Redirect from="/profile/:friendUsername" to="/user/:friendUsername" />

      <PrivateRoute exact path={USER_PROFILE_TAB_PATH} component={UserProfile} />
      <PrivateRoute exact path="/user/:friendUsername" component={UserProfile} />
      {/* Leaderboards exist only on your own profile, so any other tab slug
          falls back to that user's Overview. */}
      <Redirect from="/user/:friendUsername/:profileTab" to="/user/:friendUsername" />
      <Redirect from="/user" to="/profile" />
    </Switch>
  );
}
