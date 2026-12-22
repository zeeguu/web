import { NavLink } from "react-router-dom";
import NotificationIcon from "./NotificationIcon";
import { TabDot } from "./TopTabs.sc";

// hasDot: something new waits behind the tab, without saying how much of it.
// replace: switching tabs replaces the history entry instead of adding one.
function TopTab({
  id,
  text,
  link,
  isActive,
  hasNotification,
  notificationText,
  action,
  onClick,
  isDropdown,
  replace = false,
  hasDot = false,
}) {
  if (isDropdown) {
    return (
      <>
        <button
          id={id}
          className={isActive ? "headmenuTab icon-active" : "headmenuTab icon-inactive"}
          onClick={onClick}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: 0,
            font: "inherit",
            color: "inherit",
          }}
        >
          {text}
          {hasNotification && <NotificationIcon text={notificationText} />}
        </button>
        {action}
      </>
    );
  }

  return (
    <>
      <NavLink
        id={id}
        className={(isActive) => (isActive ? "headmenuTab icon-active" : "headmenuTab icon-inactive")}
        to={link}
        exact
        replace={replace}
        isActive={isActive}
      >
        {text}
        {hasNotification && <NotificationIcon text={notificationText} />}
        {hasDot && <TabDot role="img" aria-label="New" />}
      </NavLink>
      {action}
    </>
  );
}

export { TopTab };
