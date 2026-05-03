import { BADGES, FB, PERK_BADGES, FT } from "../../constants.js";
import {
  getProfileThemeMeta,
  normalizeExtUrl,
  PROF_ANIM_STYLE,
  PROFILE_ACCENT_STYLES,
  PROFILE_FRAME_STYLES,
} from "../../lib/profilePageThemes.js";
import { normalizeProfileMeta } from "../../utils/coreHelpers.js";

/**
 * Hero header for user profile (stats grid, theme background, chips, social links).
 * Single centered column; compact uses slightly tighter spacing.
 * Optional `heroActions` renders a CTA row (e.g. Follow, DM) — groups are not shown on the hero.
 */
export default function ProfileHeroCard({
  C,
  lang,
  username,
  profile,
  stats,
  compact,
  tierLabel,
  tierColor,
  isAdmin = false,
  isModerator = false,
  isFamily = false,
  streak = null,
  seasonRankLabel = "",
  followerCount = null,
  heroActions = null,
}) {
  const meta = normalizeProfileMeta(profile || {});
  const themeMeta = getProfileThemeMeta(meta.profileTheme);
  const themeBg = themeMeta.bg || null;
  const decor = themeMeta.decor || [];
  const nickAnim = PROF_ANIM_STYLE[meta.animation || "none"] || {};
  const frameStyle = PROFILE_FRAME_STYLES[meta.frameStyle || "none"] || PROFILE_FRAME_STYLES.none;
  const accentStyle = PROFILE_ACCENT_STYLES[meta.accentStyle || "none"] || PROFILE_ACCENT_STYLES.none;
  const emblemMap = { none: null, season: "🍃" };
  const pl = lang === "pl";
  const unlockedPerkBadges = (meta.unlockedBadges || [])
    .map((k) => PERK_BADGES.find((b) => b.unlockKey === k))
    .filter(Boolean);
  const allBadges = [...BADGES, ...unlockedPerkBadges];
  const safeStreak = Number.isFinite(Number(streak)) ? Math.max(0, Number(streak)) : null;
  const social = meta.socialLinks || {};
  const socialItems = [
    social.instagram ? { id: "ig", label: "Instagram", icon: "📷", href: normalizeExtUrl(social.instagram) } : null,
    social.tiktok ? { id: "tt", label: "TikTok", icon: "🎵", href: normalizeExtUrl(social.tiktok) } : null,
    social.youtube ? { id: "yt", label: "YouTube", icon: "▶️", href: normalizeExtUrl(social.youtube) } : null,
    social.facebook ? { id: "fb", label: "Facebook", icon: "📘", href: normalizeExtUrl(social.facebook) } : null,
    social.x ? { id: "x", label: "X", icon: "𝕏", href: normalizeExtUrl(social.x) } : null,
    social.website ? { id: "web", label: pl ? "Strona" : "Website", icon: "🔗", href: normalizeExtUrl(social.website) } : null,
  ].filter(Boolean);

  const statusChips = [
    isAdmin ? { key: "admin", label: "ADMIN", bg: `${C.rd}22`, color: C.rd, border: `1px solid ${C.rd}44` } : null,
    isModerator && !isAdmin ? { key: "mod", label: "MOD", bg: `${C.am}22`, color: C.am, border: `1px solid ${C.am}44` } : null,
    isFamily && !isAdmin ? { key: "family", label: "FAMILY", bg: "#c084fc22", color: "#c084fc", border: "1px solid #c084fc66" } : null,
    tierLabel
      ? {
          key: "tier",
          label: tierLabel,
          bg: `${tierColor || C.mu}22`,
          color: tierColor || C.mu,
          border: `1px solid ${tierColor || C.mu}44`,
        }
      : null,
    safeStreak !== null
      ? {
          key: "streak",
          label: `🔥 ${safeStreak} ${pl ? "dni" : "days"}`,
          bg: `${C.am}22`,
          color: C.am,
          border: `1px solid ${C.am}44`,
        }
      : null,
    seasonRankLabel
      ? {
          key: "season",
          label: `🏅 ${seasonRankLabel}`,
          bg: `${C.bl}1f`,
          color: C.bl,
          border: `1px solid ${C.bl}4d`,
        }
      : null,
  ].filter(Boolean);

  const getStatusChipStyle = (chip) => {
    const tierLabelLc = String(chip?.label || "").toLowerCase();
    const isPremiumTier =
      chip.key === "tier" &&
      (tierLabelLc.includes("pro") || tierLabelLc.includes("premium") || tierLabelLc.includes("family"));
    return {
      background: isPremiumTier
        ? "linear-gradient(135deg, rgba(250,204,21,0.2), rgba(244,114,182,0.18))"
        : chip.bg,
      color: isPremiumTier ? "#fcd34d" : chip.color,
      border: isPremiumTier ? "1px solid rgba(252,211,77,0.55)" : chip.border,
      borderRadius: 999,
      padding: compact ? "3px 10px" : "3px 11px",
      fontSize: compact ? 9 : 10,
      fontWeight: 800,
      letterSpacing: "0.02em",
      lineHeight: 1.15,
      boxShadow: isPremiumTier ? "0 2px 10px rgba(252,211,77,0.2)" : "none",
      backdropFilter: "blur(2px)",
    };
  };

  const frameBorderW = Math.min(6, Math.max(1, Number(frameStyle.borderWidth) || 1));
  const frameBorderColor = frameStyle.borderColor || (themeBg ? "rgba(255,215,120,0.5)" : C.am + "66");
  const frameShadow =
    frameStyle.boxShadow || "0 16px 36px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.06)";
  const frameMotion = frameStyle.animation
    ? `profileHeroIn .35s ease-out, ${frameStyle.animation}`
    : "profileHeroIn .35s ease-out";

  const linkBtnStyle = {
    fontSize: 11,
    color: themeBg ? "rgba(255,255,255,0.92)" : C.bl,
    textDecoration: "none",
    background: themeBg ? "rgba(0,0,0,0.25)" : `${C.bl}14`,
    border: `1px solid ${themeBg ? "rgba(255,255,255,0.2)" : C.bl + "44"}`,
    borderRadius: 999,
    padding: "2px 8px",
  };

  const cardPadding = compact ? "14px 12px" : "22px 24px";

  const chipRowStyle = {
    display: "flex",
    justifyContent: "center",
    gap: 7,
    rowGap: 8,
    flexWrap: "wrap",
    marginBottom: 8,
  };

  const statsGrid = stats ? (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(3,minmax(0,1fr))",
        gap: compact ? 8 : 10,
        marginTop: compact ? 10 : 14,
        width: "100%",
      }}
    >
      {[
        [stats.recipes, pl ? "Przepisy" : "Recipes", themeBg ? "#ffd700" : C.am],
        [stats.likes, pl ? "Polubienia" : "Likes", themeBg ? "#ff9ca6" : C.rd],
        [stats.rating, pl ? "Śr. ocena" : "Avg. rating", themeBg ? "#93f0a8" : C.gr],
      ].map(([v, lb, c]) => (
        <div
          key={lb}
          style={{
            background: accentStyle.chipBg || (themeBg ? "rgba(0,0,0,0.22)" : C.dim),
            border: `1px solid ${accentStyle.chipBd || (themeBg ? "rgba(255,255,255,0.18)" : C.bd)}`,
            borderRadius: 10,
            padding: compact ? "8px 6px" : "10px 8px",
            textAlign: "center",
            cursor: "default",
          }}
        >
          <div style={{ fontFamily: FT, fontSize: compact ? 20 : 24, color: c, fontWeight: 700 }}>{v}</div>
          <div style={{ color: accentStyle.chipTx || (themeBg ? "rgba(255,255,255,0.66)" : C.mu), fontSize: compact ? 10 : 11 }}>
            {lb}
          </div>
        </div>
      ))}
    </div>
  ) : null;

  const badgeRow = (meta.pinnedBadges || []).length > 0 && (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        gap: 6,
        marginTop: compact ? 8 : 0,
        marginBottom: 2,
        flexWrap: "wrap",
      }}
    >
      {(meta.pinnedBadges || []).map((id) => {
        const b = allBadges.find((x) => x.id === id);
        return b ? (
          <span
            key={id}
            title={b.name}
            style={{
              fontSize: compact ? 20 : 22,
              filter: `drop-shadow(0 0 6px ${themeBg ? "rgba(255,255,255,0.6)" : C.am + "88"})`,
            }}
          >
            {b.icon}
          </span>
        ) : null;
      })}
    </div>
  );

  const milestoneBlock = meta.profileMilestone ? (
    <div
      style={{
        color: themeBg ? "rgba(255,255,255,0.82)" : C.am,
        fontSize: compact ? 10 : 11,
        maxWidth: compact ? 460 : "none",
        margin: "0 auto 4px",
        lineHeight: 1.4,
        fontWeight: 700,
        textAlign: "center",
      }}
    >
      🏁 {meta.profileMilestone}
    </div>
  ) : null;

  const bioBlock = meta.bio ? (
    <div
      style={{
        color: themeBg ? "rgba(255,255,255,0.86)" : C.mu,
        fontSize: compact ? 12 : 13,
        maxWidth: compact ? 460 : "none",
        margin: "6px auto",
        lineHeight: 1.6,
        textShadow: themeBg ? "0 1px 6px rgba(0,0,0,0.36)" : "none",
        textAlign: "center",
      }}
    >
      {meta.bio}
    </div>
  ) : null;

  const introBlock = meta.proIntro ? (
    <div
      style={{
        color: themeBg ? "rgba(255,255,255,0.92)" : C.tx,
        fontSize: compact ? 11 : 12,
        maxWidth: compact ? 420 : "none",
        margin: "4px auto 2px",
        lineHeight: 1.5,
        fontStyle: "italic",
        textAlign: "center",
      }}
    >
      ✨ {meta.proIntro}
    </div>
  ) : null;

  const socialBlock =
    socialItems.length > 0 ? (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: 8,
          flexWrap: "wrap",
          marginTop: 6,
        }}
      >
        {socialItems.map((link) => (
          <a key={link.id} href={link.href} target="_blank" rel="noreferrer" style={linkBtnStyle}>
            {link.icon} {link.label}
          </a>
        ))}
      </div>
    ) : null;

  const followerLine =
    typeof followerCount === "number" ? (
      <div
        style={{
          fontSize: compact ? 11 : 12,
          color: themeBg ? "rgba(255,255,255,0.78)" : C.mu,
          fontFamily: FB,
          fontWeight: 600,
          marginTop: -2,
          marginBottom: 4,
          textAlign: "center",
        }}
      >
        {pl ? `${followerCount} obserwujących` : `${followerCount} followers`}
      </div>
    ) : null;

  const nickBlock = (
    <div
      style={{
        fontFamily: FT,
        fontSize: compact ? 20 : 26,
        fontWeight: 700,
        color: meta.color || C.am,
        textShadow: themeBg ? "0 1px 10px rgba(0,0,0,0.45)" : "none",
        ...nickAnim,
        marginBottom: 6,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
      }}
    >
      <span>{username}</span>
      {emblemMap[meta.profileEmblem || "none"] && (
        <span
          title={pl ? "Sezonowy emblemat" : "Seasonal emblem"}
          style={{ fontSize: compact ? 16 : 18, filter: "drop-shadow(0 0 6px rgba(255,255,255,0.4))" }}
        >
          {emblemMap[meta.profileEmblem || "none"]}
        </span>
      )}
    </div>
  );

  const chipsRow =
    statusChips.length > 0 ? (
      <div style={chipRowStyle}>
        {statusChips.map((chip) => (
          <span key={chip.key} style={getStatusChipStyle(chip)}>
            {chip.label}
          </span>
        ))}
      </div>
    ) : null;

  const heroActionsRow =
    heroActions != null ? (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          flexWrap: "wrap",
          gap: 8,
          marginTop: 10,
          marginBottom: 4,
        }}
      >
        {heroActions}
      </div>
    ) : null;

  const avatarEl = (
    <div style={{ fontSize: compact ? 54 : 72, lineHeight: 1.1, marginBottom: compact ? 8 : 10 }}>
      {meta.avatar || "👨‍🍳"}
    </div>
  );

  return (
      <div
        style={{
          background: themeBg || C.card,
          border: `${frameBorderW}px solid ${frameBorderColor}`,
          borderRadius: 16,
          padding: cardPadding,
          textAlign: "center",
          position: "relative",
          overflow: "hidden",
          boxShadow: frameShadow,
          animation: frameMotion,
        }}
      >
        {!themeBg && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `radial-gradient(ellipse at 50% 0%, ${C.am}15, transparent 70%)`,
              pointerEvents: "none",
              zIndex: 0,
            }}
          />
        )}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: themeBg ? "linear-gradient(180deg, rgba(255,255,255,0.08), rgba(0,0,0,0.25))" : "none",
            pointerEvents: "none",
            zIndex: 0,
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(120deg, rgba(255,255,255,0.13) 0%, rgba(255,255,255,0) 38%)",
            pointerEvents: "none",
            zIndex: 0,
          }}
        />
        {decor.map((d, i) => (
          <span
            key={i}
            aria-hidden="true"
            style={{
              position: "absolute",
              top: d.t,
              left: d.l,
              right: d.r,
              bottom: d.b,
              fontSize: d.fs,
              opacity: d.op,
              transform: `rotate(${d.ro || 0}deg)`,
              pointerEvents: "none",
              userSelect: "none",
              lineHeight: 1,
              zIndex: 0,
            }}
          >
            {d.e}
          </span>
        ))}
        <div style={{ position: "relative", zIndex: 1, maxWidth: 720, margin: "0 auto", width: "100%" }}>
          <>
            {avatarEl}
            {nickBlock}
            {followerLine}
            {chipsRow}
            {heroActionsRow}
            {milestoneBlock}
            {bioBlock}
            {introBlock}
            {socialBlock}
            {badgeRow}
            {statsGrid}
          </>
        </div>
      </div>
  );
}
