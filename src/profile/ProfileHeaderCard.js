import { useEffect, useRef, useState } from "react";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import EditIcon from "@mui/icons-material/Edit";
import {
  validatedAvatarBackgroundColor,
  validatedAvatarCharacterColor,
  validatedAvatarCharacterId,
} from "./avatarOptions";
import Stack from "@mui/material/Stack";
import DynamicFlagImage from "../components/DynamicFlagImage";
import * as s from "./ProfileHeaderCard.sc";
import LocalFireDepartmentIcon from "@mui/icons-material/LocalFireDepartment";
import { streakFireOrange } from "../components/colors";
import { AvatarBackground, EditAvatarButton, LanguageOverflowBubble } from "./UserProfile.sc";
import AvatarArtwork from "./AvatarArtwork";
import { FriendActionButtons } from "./FriendActionButtons";

function formatDate(date) {
  return date ? new Date(date).toLocaleDateString() : "-";
}

export function ProfileHeaderCard({
  isOwnProfile,
  profileData,
  activeLanguages,
  onOpenLanguagesModal,
  onEditAvatar,
  onSaveUsername,
  friendActionHandlers,
  isPendingFriendAction,
}) {
  const maxVisibleLanguages = 3;
  const visibleLanguages = activeLanguages.slice(0, maxVisibleLanguages);
  const overflowCount = Math.max(0, activeLanguages.length - maxVisibleLanguages);
  const avatarCharacterId = validatedAvatarCharacterId(profileData?.user_avatar?.image_name);
  const avatarCharacterColor = validatedAvatarCharacterColor(profileData?.user_avatar?.character_color);
  const avatarBackgroundColor = validatedAvatarBackgroundColor(profileData?.user_avatar?.background_color);
  const friendship = profileData?.friendship;
  const isFriendAccepted = friendship?.is_accepted === true;
  const friendStreakValue = friendship?.friend_streak ?? 0;

  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [usernameDraft, setUsernameDraft] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [isSavingUsername, setIsSavingUsername] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isEditingUsername && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditingUsername]);

  useEffect(() => {
    setIsEditingUsername(false);
    setUsernameError("");
    setIsSavingUsername(false);
  }, [isOwnProfile, profileData?.username]);

  const startEditingUsername = () => {
    if (!isOwnProfile || !onSaveUsername) return;
    setUsernameDraft(profileData?.username ?? "");
    setUsernameError("");
    setIsEditingUsername(true);
  };

  const cancelEditingUsername = () => {
    setIsEditingUsername(false);
    setUsernameError("");
  };

  const submitUsername = (e) => {
    e.preventDefault();
    const trimmed = usernameDraft.trim();
    if (!trimmed) {
      setUsernameError("Please provide a username.");
      return;
    }
    if (trimmed === profileData?.username) {
      setIsEditingUsername(false);
      setUsernameError("");
      return;
    }
    setIsSavingUsername(true);
    setUsernameError("");
    onSaveUsername(
      trimmed,
      () => {
        setIsSavingUsername(false);
        setIsEditingUsername(false);
      },
      (error) => {
        setIsSavingUsername(false);
        setUsernameError(error || "Unable to update username.");
      },
    );
  };

  return (
    <s.HeaderCard>
      <AvatarBackground
        className={isOwnProfile ? "clickable" : undefined}
        onClick={isOwnProfile ? onEditAvatar : undefined}
        $backgroundColor={avatarBackgroundColor}
      >
        <AvatarArtwork imageName={avatarCharacterId} color={avatarCharacterColor} />
        {isOwnProfile && (
          <EditAvatarButton type="button" aria-label="Change avatar">
            <EditIcon sx={{ fontSize: "1rem" }} />
          </EditAvatarButton>
        )}
      </AvatarBackground>

      <div style={{ minWidth: 0, maxWidth: "100%" }}>
        <div className="name-wrapper">
          {isEditingUsername ? (
            <s.UsernameEditForm onSubmit={submitUsername}>
              <div className="edit-row">
                <s.UsernameInput
                  ref={inputRef}
                  type="text"
                  value={usernameDraft}
                  maxLength={50}
                  disabled={isSavingUsername}
                  aria-label="Username"
                  aria-invalid={Boolean(usernameError)}
                  aria-describedby={usernameError ? "profile-username-error" : undefined}
                  onChange={(e) => {
                    setUsernameDraft(e.target.value);
                    if (usernameError) setUsernameError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") cancelEditingUsername();
                  }}
                />
                <s.InlineEditButton type="submit" aria-label="Save username" disabled={isSavingUsername}>
                  <CheckIcon sx={{ fontSize: "1rem" }} />
                </s.InlineEditButton>
                <s.InlineEditButton
                  type="button"
                  aria-label="Cancel editing username"
                  disabled={isSavingUsername}
                  onClick={cancelEditingUsername}
                >
                  <CloseIcon sx={{ fontSize: "1rem" }} />
                </s.InlineEditButton>
              </div>
              {usernameError && (
                <s.UsernameError id="profile-username-error" role="alert">
                  {usernameError}
                </s.UsernameError>
              )}
            </s.UsernameEditForm>
          ) : isOwnProfile ? (
            <div className="username-row">
              <h2
                className={isOwnProfile && onSaveUsername ? "username editable" : "username"}
                onClick={isOwnProfile && onSaveUsername ? startEditingUsername : undefined}
              >
                {profileData?.username ?? "-"}
              </h2>
              {isOwnProfile && onSaveUsername && (
                <s.InlineEditButton type="button" aria-label="Change username" onClick={startEditingUsername}>
                  <EditIcon sx={{ fontSize: "0.95rem" }} />
                </s.InlineEditButton>
              )}
            </div>
          ) : null /* a friend's is above the tabs */}
          {profileData?.name && <h2 className="display-name">({profileData.name})</h2>}
        </div>

        <div className="meta">
          {visibleLanguages.length > 0 ? (
            <>
              {visibleLanguages.map((languageInfo, index) => (
                <span
                  className="flag-image-wrapper"
                  key={`${languageInfo.code}-${index}`}
                  onClick={onOpenLanguagesModal}
                >
                  <DynamicFlagImage languageCode={languageInfo.code} />
                </span>
              ))}
              {overflowCount > 0 && (
                <LanguageOverflowBubble $isSmallSized={false} onClick={onOpenLanguagesModal}>
                  +{overflowCount}
                </LanguageOverflowBubble>
              )}
            </>
          ) : (
            "-"
          )}
        </div>

        {/* your own is under your activity */}
        {!isOwnProfile && (
          <div className="meta">
            <span className="label">Member since:</span>
            {formatDate(profileData?.created_at)}
          </div>
        )}

        {!isOwnProfile && isFriendAccepted && (
          <>
            <div className="meta">
              <span className="label">Friends since:</span>
              {formatDate(profileData?.friendship?.created_at)}
            </div>
            <s.StatsRow>
              <div className="stat">
                <div className="stat-streak-wrapper">
                  <Stack direction="row" spacing={-1.2} alignItems="center">
                    <LocalFireDepartmentIcon
                      sx={{
                        color: streakFireOrange,
                        fontSize: "1.2rem",
                        filter:
                          "drop-shadow(2px 0 0 var(--streak-banner-border)) drop-shadow(0 2px 0 var(--streak-banner-border))",
                      }}
                    />
                    <LocalFireDepartmentIcon sx={{ color: streakFireOrange, fontSize: "1.2rem" }} />
                  </Stack>
                  <span className="stat-value">{friendStreakValue}</span>
                  <span className="stat-label">day friend streak</span>
                </div>
              </div>
            </s.StatsRow>
          </>
        )}
      </div>

      {!isOwnProfile && (
        <FriendActionButtons
          profileData={profileData}
          friendship={friendship}
          isFriendAccepted={isFriendAccepted}
          friendActionHandlers={friendActionHandlers}
          isPendingFriendAction={isPendingFriendAction}
        />
      )}
    </s.HeaderCard>
  );
}
