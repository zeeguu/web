import React, { useContext, useEffect, useState } from "react";
import { useHistory, useParams } from "react-router-dom";
import { setTitle } from "../assorted/setTitle";
import LocalStorage from "../assorted/LocalStorage";
import { saveSharedUserInfo } from "../utils/cookies/userInfo";
import { UserContext } from "../contexts/UserContext";
import strings from "../i18n/definitions";
import { APIContext } from "../contexts/APIContext";
import Friends from "../friends/Friends";
import { FriendRequestContext } from "../contexts/FriendRequestContext";
import Badges from "../badges/Badges";
import * as s from "./UserProfile.sc";
import { RaisedCard } from "../components/RaisedCard.sc";
import { BadgeCounterContext } from "../contexts/BadgeCounterContext";
import LoadingAnimation from "../components/LoadingAnimation";
import CardPage from "../pages/_pages_shared/CardPage";
import PageTitle from "../pages/_pages_shared/PageTitle.sc";
import BackArrow from "../pages/Settings/SharedComponents/BackArrow";
import Leaderboards from "../leaderboards/Leaderboards";
import useFriendActions from "../hooks/useFriendActions";
import { ProfileHeaderCard } from "./ProfileHeaderCard";
import { ProfileTabs } from "./ProfileTabs";
import SwipeableTabContent from "./SwipeableTabContent";
import { UnfriendConfirmModal } from "./UnfriendConfirmModal";
import { LanguagesModal } from "./LanguagesModal";
import AvatarPickerModal from "./AvatarPickerModal";
import ProfileActivity from "./ProfileActivity";
import { defaultProfileTab, PROFILE_TABS, profileTabPath, userProfilePath } from "./profileTabRoutes";

export default function UserProfile() {
  const api = useContext(APIContext);
  const history = useHistory();
  const [profileData, setProfileData] = useState(null);
  const { userDetails, setUserDetails } = useContext(UserContext);
  const [activeLanguages, setActiveLanguages] = useState([]);
  const [languagesModalOpen, setLanguagesModalOpen] = useState(false);
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const { hasFriendRequestNotification } = useContext(FriendRequestContext);
  const { hasBadgeNotification } = useContext(BadgeCounterContext);
  const { friendUsername, profileTab } = useParams();
  const [isOwnProfile, setIsOwnProfile] = useState(!friendUsername);
  const isBareOwnProfile = !friendUsername && !profileTab;
  const activeTab = profileTab ?? defaultProfileTab(false);
  const [loadingProfileDetails, setLoadingProfileDetails] = useState(true);
  const [friendDetailsError, setFriendDetailsError] = useState(null);
  const [unfriendModalOpen, setUnfriendModalOpen] = useState(false);
  const friendship = profileData?.friendship;
  const isFriendAccepted = friendship?.is_accepted === true;
  const { unfriend, sendFriendRequest, cancelFriendRequest, acceptFriendRequest, rejectFriendRequest } =
    useFriendActions();
  const [isPendingFriendAction, setIsPendingFriendAction] = useState(false);

  useEffect(() => {
    loadProfile();
    // Only reload/fetch when the route target or API changes — syncing own
    // userDetails updates happens in the effect below without unmounting the card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, friendUsername]);

  // Bare /profile: ask once whether new badges wait, then go to the tab that
  // decides, so it cannot change under the reader (the shared count is from
  // the page before, and changes again as the badges get seen).
  useEffect(() => {
    if (!isBareOwnProfile) return;
    let left = false;
    const goToTab = (hasNewBadges) => {
      if (!left) history.replace(profileTabPath(undefined, defaultProfileTab(true, hasNewBadges)));
    };
    api.getUnseenBadgeCount(
      (count) => goToTab(count >= 1),
      () => goToTab(false),
    );
    return () => {
      left = true;
    };
  }, [api, history, isBareOwnProfile]);

  useEffect(() => {
    if (!friendUsername && userDetails) {
      setProfileData(userDetails);
    }
  }, [friendUsername, userDetails]);

  const loadProfile = () => {
    resetProfileState();

    if (!api) return;

    if (!friendUsername) {
      setIsOwnProfile(true);
      updateProfileView(userDetails, null, strings.titleOwnProfile);
      api.getMyLanguageStreakHistory(activeLanguagesCallback);
      return;
    }

    setIsOwnProfile(false);
    setFriendDetailsError(null);
    api.getFriendDetails(friendUsername, (data) => {
      if (!data || data.error) {
        updateProfileView({}, data?.error || "Failed to fetch profile.", strings.titleUserProfileDefault);
        setLoadingProfileDetails(false);
        return;
      }

      const isSameUser = data.username === userDetails?.username;
      if (isSameUser) {
        handleUserProfileNavigation(null);
      } else {
        updateProfileView(data, null, `${data.username}'s ${strings.titleUserProfilePostfix}`);
        api.getFriendLanguageStreakHistory(friendUsername, activeLanguagesCallback);
      }
    });
  };

  const resetProfileState = () => {
    setProfileData(null);
    setActiveLanguages([]);
    setLoadingProfileDetails(true);
    setFriendDetailsError(null);
  };

  const updateProfileView = (updatedProfileData, errorMsg, title) => {
    setProfileData(updatedProfileData);
    setFriendDetailsError(errorMsg);
    setTitle(title);
  };

  const activeLanguagesCallback = (data) => {
    setLoadingProfileDetails(false);
    if (!data) {
      setActiveLanguages([]);
      return;
    }
    setActiveLanguages(data);
  };

  const handleUserProfileNavigation = (target) => {
    setLoadingProfileDetails(true);
    history.push(target ? userProfilePath(target) : "/profile");
  };

  const updateProfileFriendship = (newFriendship) => {
    setProfileData((prev) => ({ ...prev, friendship: newFriendship }));
  };

  const handleUnfriend = () => {
    doFriendAction(unfriend, () => {
      setUnfriendModalOpen(false);
      loadProfile();
    });
  };

  const handleSendFriendRequest = () => {
    doFriendAction(sendFriendRequest, () => {
      updateProfileFriendship({ is_accepted: false, sender_username: userDetails.username });
    });
  };

  const handleCancelFriendRequest = () => {
    doFriendAction(cancelFriendRequest, () => {
      updateProfileFriendship(null);
    });
  };

  const handleAcceptFriendRequest = () => {
    doFriendAction(acceptFriendRequest, () => {
      loadProfile();
    });
  };

  const handleRejectFriendRequest = () => {
    doFriendAction(rejectFriendRequest, () => {
      updateProfileFriendship(null);
    });
  };

  const doFriendAction = (actionFn, onSuccess) => {
    setIsPendingFriendAction(true);
    actionFn({
      username: friendUsername,
      onSuccess: onSuccess,
      onError: (message) => setFriendDetailsError(message),
      onFinally: () => setIsPendingFriendAction(false),
    });
  };

  const friendActionHandlers = {
    onUnfriend: () => setUnfriendModalOpen(true),
    onAdd: handleSendFriendRequest,
    onCancel: handleCancelFriendRequest,
    onAccept: handleAcceptFriendRequest,
    onReject: handleRejectFriendRequest,
  };

  const isLoading = loadingProfileDetails || isBareOwnProfile;

  // Someone who isn't a friend (yet) has no tabs, only the Overview card.
  const hasTabs = isOwnProfile || isFriendAccepted;

  const tabs = [
    { key: PROFILE_TABS.OVERVIEW, label: strings.profileOverview },
    { key: PROFILE_TABS.BADGES, label: strings.profileBadges, hasNews: isOwnProfile && hasBadgeNotification },
    { key: PROFILE_TABS.FRIENDS, label: strings.friends, hasNews: isOwnProfile && hasFriendRequestNotification },
    ...(isOwnProfile ? [{ key: PROFILE_TABS.LEADERBOARDS, label: strings.profileRanking }] : []),
  ].map((tab) => ({ ...tab, link: profileTabPath(friendUsername, tab.key) }));

  const renderTabContent = () => {
    if (hasTabs && activeTab === PROFILE_TABS.BADGES) {
      return <Badges username={friendUsername} />;
    }

    if (hasTabs && activeTab === PROFILE_TABS.FRIENDS) {
      return (
        <RaisedCard>
          <Friends friendUsername={friendUsername} navigationHandler={handleUserProfileNavigation} />
        </RaisedCard>
      );
    }

    if (hasTabs && activeTab === PROFILE_TABS.LEADERBOARDS) {
      return (
        <RaisedCard>
          <Leaderboards navigationHandler={handleUserProfileNavigation} isStudent={profileData?.is_student} />
        </RaisedCard>
      );
    }

    return (
      <>
        <ProfileHeaderCard
          isOwnProfile={isOwnProfile}
          profileData={profileData}
          activeLanguages={activeLanguages}
          onOpenLanguagesModal={() => setLanguagesModalOpen(true)}
          onEditAvatar={() => setAvatarPickerOpen(true)}
          onSaveUsername={handleSaveUsername}
          friendActionHandlers={friendActionHandlers}
          isPendingFriendAction={isPendingFriendAction}
        />
        {isOwnProfile && (
          <RaisedCard>
            <ProfileActivity memberSince={profileData?.created_at} />
          </RaisedCard>
        )}
      </>
    );
  };

  const handleSaveUsername = (newUsername, onSuccess, onError) => {
    api.saveUserDetails(
      { username: newUsername },
      (error) => {
        const message =
          typeof error === "string" && error.trim() ? error : "Unable to update username. Please try again.";
        onError(message);
      },
      () => {
        setUserDetails((prev) => {
          const updated = { ...prev, username: newUsername };
          LocalStorage.setUserInfo(updated);
          saveSharedUserInfo(updated);
          return updated;
        });
        onSuccess();
      },
    );
  };

  return (
    // Settings' page frame. Your own profile starts with its tabs, as Words
    // does: it is reached from anywhere, and the menu is always there. A
    // friend's is reached from a list you want back to, so it has a back arrow
    // (tap or swipe right); opened directly there is no history, so back falls
    // back to the feed.
    <CardPage layoutVariant={"card-under-menu"} isTransparent reducedPadding>
      <s.ProfileWrapper>
        {friendUsername && (
          <s.FriendNameRow>
            <s.BackArrowSlot>
              <BackArrow func={() => (history.length > 1 ? history.goBack() : history.push("/articles"))} />
            </s.BackArrowSlot>
            <PageTitle>{profileData?.username || friendUsername}</PageTitle>
          </s.FriendNameRow>
        )}

        {isLoading && (
          <LoadingAnimation delay={0}>
            <p>Loading {!isOwnProfile ? "friend" : ""} profile...</p>
          </LoadingAnimation>
        )}

        {!isOwnProfile && friendDetailsError && <s.ErrorText>{friendDetailsError}</s.ErrorText>}

        {!isLoading && !friendDetailsError && (
          <>
            {hasTabs && <ProfileTabs tabs={tabs} activeTab={activeTab} />}

            {isOwnProfile ? (
              <SwipeableTabContent tabPaths={tabs.map((tab) => tab.link)}>{renderTabContent()}</SwipeableTabContent>
            ) : (
              renderTabContent()
            )}

            <UnfriendConfirmModal
              open={unfriendModalOpen}
              onClose={() => setUnfriendModalOpen(false)}
              onConfirm={handleUnfriend}
              displayName={profileData?.name ?? profileData?.username}
              isPendingConfirm={isPendingFriendAction}
            />

            <LanguagesModal
              open={languagesModalOpen}
              onClose={() => setLanguagesModalOpen(false)}
              isOwnProfile={isOwnProfile}
              profileData={profileData}
              activeLanguages={activeLanguages}
            />

            {isOwnProfile && <AvatarPickerModal open={avatarPickerOpen} onClose={() => setAvatarPickerOpen(false)} />}
          </>
        )}
      </s.ProfileWrapper>
    </CardPage>
  );
}
