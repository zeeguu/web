import React, { useContext, useEffect, useState } from "react";
import { APIContext } from "../contexts/APIContext";
import strings from "../i18n/definitions";
import * as s from "./Badges.sc.js";
import { badgeColors } from "./badgeColors";
import Modal from "../components/modal_shared/Modal";
import Header from "../components/modal_shared/Header.sc";
import Main from "../components/modal_shared/Main.sc";

export default function Badges({ username }) {
  const api = useContext(APIContext);

  const iconBasePath = "static/badges/";
  const defaultLogoPath = "static/images/zeeguuLogo.svg";

  const [badgeCategories, setBadgeCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedBadgeCategory, setSelectedBadgeCategory] = useState(null);

  const fetchBadgesCallback = (data) => {
    if (!data || data.error) {
      setError(data?.error || strings.couldNotLoadBadges);
      setIsLoading(false);
      return;
    }

    let hasNewBadges = false;

    const processedBadgeCategories = data.map((badge_category) => {
      const processedBadges = badge_category.badges.map((lvl) => ({
        ...lvl,
        description: lvl.achieved && lvl.achieved_description ? lvl.achieved_description : lvl.unachieved_description,
      }));

      processedBadges.forEach((badge) => {
        if (badge.achieved && !badge.is_shown) hasNewBadges = true;
      });

      return {
        name: badge_category.name,
        current_value: badge_category.current_value,
        badges: processedBadges,
      };
    });

    setBadgeCategories(processedBadgeCategories);

    if (!username && hasNewBadges) {
      api.markAllBadgesSeen();
    }

    setIsLoading(false);
    setError(null);
  };

  useEffect(() => {
    setIsLoading(true);
    setError(null);

    const onLoadError = () => {
      setIsLoading(false);
      setError(strings.couldNotLoadBadges);
    };
    if (username) {
      api.getFriendBadges(username, fetchBadgesCallback, onLoadError);
    } else {
      api.getMyBadges(fetchBadgesCallback, onLoadError);
    }
  }, [api, username]);

  const getIcon = (badge) => (badge.icon_name ? iconBasePath + badge.icon_name : defaultLogoPath);

  const formatDateTime = (iso) =>
    iso
      ? new Date(iso).toLocaleString(undefined, {
          dateStyle: "short",
          timeStyle: "short",
        })
      : "—";

  const getBadgeCategoryMeta = (badgeCategory) => {
    const achievedBadges = badgeCategory.badges.filter((b) => b.achieved);
    const highestAchieved = [...badgeCategory.badges].reverse().find((b) => b.achieved);
    const nextLevel = badgeCategory.badges.find((b) => !b.achieved) || highestAchieved;

    return {
      achievedCount: achievedBadges.length,
      highestAchieved,
      nextLevel,
      currentLevel: highestAchieved || badgeCategory.badges[0],
      hasNewBadge: !username && badgeCategory.badges.some((b) => b.achieved && !b.is_shown),
    };
  };

  return (
    <>
      {isLoading && <p>{strings.loadingBadges}</p>}
      {!isLoading && error && <p style={{ color: "#b00020" }}>{error}</p>}

      {!isLoading && !error && (
        <>
          {badgeCategories.length > 0 ? (
            <s.BadgeContainer>
              {badgeCategories.map((badgeCategory, index) => {
                const meta = getBadgeCategoryMeta(badgeCategory);
                const colors = badgeColors(meta.currentLevel.icon_name);

                return (
                  <s.BadgeCard key={index} onClick={() => setSelectedBadgeCategory(badgeCategory)}>
                    {meta.hasNewBadge && <s.NewTag>{strings.badgeNewTag}</s.NewTag>}
                    <s.BadgePicture>
                      <s.BadgeIcon
                        src={getIcon(meta.currentLevel)}
                        $achieved={meta.achievedCount > 0}
                        alt={badgeCategory.name}
                      />
                    </s.BadgePicture>
                    <s.BadgeText $hasTag={meta.hasNewBadge}>
                      <s.BadgeTitle $achieved={meta.achievedCount > 0} $color={colors.title}>
                        {meta.currentLevel.name}
                      </s.BadgeTitle>
                      <s.CardDescription>{meta.currentLevel.description}</s.CardDescription>
                      {!meta.nextLevel.achieved ? (
                        <s.CardProgress>
                          {/* Earned: the bar is about the next level, so it says which.
                              Not yet: the title is already what it leads to. */}
                          {meta.currentLevel.achieved && (
                            <span>
                              {strings.badgeNext} <b>{meta.nextLevel.name}</b>
                            </span>
                          )}
                          <s.CardProgressCount $besideBar={!meta.currentLevel.achieved}>
                            {badgeCategory.current_value} / {meta.nextLevel.threshold}
                          </s.CardProgressCount>
                          <s.CardProgressBar $besideCount={!meta.currentLevel.achieved}>
                            <s.ProgressFill
                              style={{
                                width: `${(Math.min(badgeCategory.current_value, meta.nextLevel.threshold) / meta.nextLevel.threshold) * 100}%`,
                              }}
                              $isCurrent={true}
                              $color={colors.bar}
                            />
                          </s.CardProgressBar>
                        </s.CardProgress>
                      ) : (
                        <s.AchievedAtBox style={{ alignSelf: "flex-start" }}>
                          {formatDateTime(badgeCategory.badges[badgeCategory.badges.length - 1].achieved_at)}
                        </s.AchievedAtBox>
                      )}
                    </s.BadgeText>
                  </s.BadgeCard>
                );
              })}
            </s.BadgeContainer>
          ) : (
            <p>{strings.noBadgesForUser}</p>
          )}
        </>
      )}
      {selectedBadgeCategory &&
        (() => {
          const meta = getBadgeCategoryMeta(selectedBadgeCategory);

          return (
            <Modal open={!!selectedBadgeCategory} onClose={() => setSelectedBadgeCategory(null)}>
              <Header>
                <s.IconContainer>
                  <s.BadgeIcon
                    src={getIcon(meta.highestAchieved || selectedBadgeCategory.badges[0])}
                    $achieved={!!meta.highestAchieved}
                  />
                </s.IconContainer>
              </Header>

              <Main style={{ gap: "0" }}>
                {selectedBadgeCategory.badges.map((badge, i) => (
                  <s.LevelRow key={i} $achieved={badge.achieved} $isCurrent={badge === meta.nextLevel}>
                    {!username && badge.achieved && !badge.is_shown && <s.NewTag>{strings.badgeNewTag}</s.NewTag>}
                    <s.LevelTitle>{badge.name}</s.LevelTitle>
                    <s.BadgeDescription>{badge.description}</s.BadgeDescription>
                    {badge.achieved ? (
                      <s.AchievedAtBox>{formatDateTime(badge.achieved_at)}</s.AchievedAtBox>
                    ) : (
                      <s.ProgressWrapper>
                        <s.ProgressBar>
                          <s.ProgressFill
                            style={{
                              width: `${(Math.min(selectedBadgeCategory.current_value, badge.threshold) / badge.threshold) * 100}%`,
                            }}
                            $isCurrent={badge === meta.nextLevel}
                            $color={badgeColors(badge.icon_name).bar}
                          />
                        </s.ProgressBar>
                        <s.ProgressText>
                          {selectedBadgeCategory.current_value} / {badge.threshold}
                        </s.ProgressText>
                      </s.ProgressWrapper>
                    )}
                  </s.LevelRow>
                ))}
              </Main>
            </Modal>
          );
        })()}
    </>
  );
}
