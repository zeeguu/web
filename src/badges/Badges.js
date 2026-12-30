import React, { useContext, useEffect, useState } from "react";
import { APIContext } from "../contexts/APIContext";
import strings from "../i18n/definitions";
import * as s from "./Badges.sc.js";
import { badgeColors } from "./badgeColors";
import { badgeLabel } from "./badgeLabel";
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
        // Of a friend we get only the levels earned, and how many there are.
        // An API that does not send that yet: unknown, so no total is shown.
        levelCount: badge_category.level_count ?? (username ? null : processedBadges.length),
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

  const levelText = (achievedCount, levelCount) => {
    if (achievedCount === 0) return strings.badgeNotYet;
    const level = `${strings.badgeLevel} ${achievedCount}`;
    return levelCount ? `${level} / ${levelCount}` : level;
  };

  const percentOf = (value, threshold) => (Math.min(value, threshold) / threshold) * 100;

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
                  <s.BadgeCard
                    key={index}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedBadgeCategory(badgeCategory)}
                    onKeyDown={(e) => {
                      if (e.key !== "Enter" && e.key !== " ") return;
                      e.preventDefault(); // Space would scroll the page
                      setSelectedBadgeCategory(badgeCategory);
                    }}
                  >
                    {meta.hasNewBadge && <s.NewTag>{strings.badgeNewTag}</s.NewTag>}
                    <s.BadgePicture>
                      <s.BadgeIcon src={getIcon(meta.currentLevel)} $achieved={meta.achievedCount > 0} alt="" />
                    </s.BadgePicture>
                    <s.BadgeText $hasTag={meta.hasNewBadge}>
                      <s.BadgeLabel>{badgeLabel(meta.currentLevel.icon_name, badgeCategory.name)}</s.BadgeLabel>
                      <s.BadgeTitle $achieved={meta.achievedCount > 0} $color={colors.title}>
                        {meta.currentLevel.name}
                      </s.BadgeTitle>
                      <s.CardDescription>{meta.currentLevel.description}</s.CardDescription>
                      {/* Which levels are earned, and roughly how far the next one is.
                          The numbers are a tap away, with the levels. */}
                      <s.CardLevels>
                        {badgeCategory.badges.map((badge, i) => (
                          <s.LevelSquare key={i}>
                            {badge.achieved && <s.LevelSquareFill $percent={100} $color={colors.bar} />}
                            {!badge.achieved && badge === meta.nextLevel && (
                              <s.LevelSquareFill
                                $percent={percentOf(badgeCategory.current_value, badge.threshold)}
                                $color={colors.bar}
                                $isPartial
                              />
                            )}
                          </s.LevelSquare>
                        ))}
                        {Array.from(
                          { length: Math.max(0, badgeCategory.levelCount - badgeCategory.badges.length) },
                          (_, i) => (
                            <s.LevelSquare key={`not-sent-${i}`} />
                          ),
                        )}
                        <s.CardLevelCount>{levelText(meta.achievedCount, badgeCategory.levelCount)}</s.CardLevelCount>
                      </s.CardLevels>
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
                <s.PopUpLabel>{badgeLabel(meta.currentLevel.icon_name, selectedBadgeCategory.name)}</s.PopUpLabel>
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
                            $percent={percentOf(selectedBadgeCategory.current_value, badge.threshold)}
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
