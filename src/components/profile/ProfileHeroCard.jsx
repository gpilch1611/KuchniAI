import { BADGES, PERK_BADGES, FT } from "../../constants.js";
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
  groupNames = [],
  onRecipesClick,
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

  return (
    <>
      <style>{`@keyframes profileHeroIn{0%{opacity:.86;transform:translateY(8px) scale(.99)}100%{opacity:1;transform:translateY(0) scale(1)}}
@keyframes profileHeroFrameEmber{0%,100%{filter:brightness(1) drop-shadow(0 0 6px rgba(248,113,113,.35))}50%{filter:brightness(1.02) drop-shadow(0 0 18px rgba(248,113,113,.55))}}
@keyframes profileHeroFrameNeon{0%,100%{filter:brightness(1) drop-shadow(0 0 8px rgba(34,211,238,.4))}50%{filter:brightness(1.03) drop-shadow(0 0 22px rgba(34,211,238,.65))}}
@keyframes profileHeroFrameAurora{0%,100%{filter:brightness(1) drop-shadow(0 0 10px rgba(167,139,250,.35)) drop-shadow(0 0 18px rgba(52,211,153,.2))}50%{filter:brightness(1.02) drop-shadow(0 0 20px rgba(192,132,252,.5)) drop-shadow(0 0 14px rgba(56,189,248,.25))}}
@keyframes profileHeroFrameChrono{0%,100%{filter:brightness(1) drop-shadow(0 0 10px rgba(250,204,21,.35))}50%{filter:brightness(1.04) drop-shadow(0 0 24px rgba(253,224,71,.55))}}
@keyframes profileHeroFrameSapphire{0%,100%{filter:brightness(1) drop-shadow(0 0 10px rgba(59,130,246,.4))}50%{filter:brightness(1.03) drop-shadow(0 0 22px rgba(96,165,250,.6))}}
@keyframes profileHeroFrameHolo{0%{filter:drop-shadow(0 0 14px rgba(244,114,182,.45)) drop-shadow(0 0 18px rgba(59,130,246,.35))}33%{filter:drop-shadow(0 0 16px rgba(52,211,153,.5)) drop-shadow(0 0 20px rgba(167,139,250,.4))}66%{filter:drop-shadow(0 0 18px rgba(250,204,21,.45)) drop-shadow(0 0 16px rgba(236,72,153,.4))}100%{filter:drop-shadow(0 0 14px rgba(244,114,182,.45)) drop-shadow(0 0 18px rgba(59,130,246,.35))}}
@keyframes profileHeroFrameRose{0%,100%{filter:brightness(1) drop-shadow(0 0 8px rgba(251,113,133,.4))}50%{filter:brightness(1.02) drop-shadow(0 0 20px rgba(251,113,133,.58))}}`}</style>
      <div
        style={{
          background: themeBg || C.card,
          border: `${frameBorderW}px solid ${frameBorderColor}`,
          borderRadius: 16,
          padding: compact ? "16px 14px" : "28px 30px",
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
          }}
        />
      )}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: themeBg ? "linear-gradient(180deg, rgba(255,255,255,0.08), rgba(0,0,0,0.25))" : "none",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(120deg, rgba(255,255,255,0.13) 0%, rgba(255,255,255,0) 38%)",
          pointerEvents: "none",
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
          }}
        >
          {d.e}
        </span>
      ))}
      <div style={{ position: "relative", zIndex: 1 }}>
        <div style={{ fontSize: compact ? 54 : 72, lineHeight: 1.1, marginBottom: compact ? 8 : 10 }}>
          {meta.avatar || "👨‍🍳"}
        </div>
        <div
          style={{
            fontFamily: FT,
            fontSize: compact ? 20 : 26,
            fontWeight: 700,
            color: meta.color || C.am,
            textShadow: themeBg ? "0 1px 10px rgba(0,0,0,0.45)" : "none",
            ...nickAnim,
            marginBottom: 4,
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
        {statusChips.length > 0 && (
          <div style={{ display: "flex", justifyContent: "center", gap: 7, rowGap: 6, flexWrap: "wrap", marginBottom: 8 }}>
            {statusChips.map((chip) => (
              <span key={chip.key} style={getStatusChipStyle(chip)}>
                {chip.label}
              </span>
            ))}
          </div>
        )}
        {!!meta.profileMilestone && (
          <div
            style={{
              color: themeBg ? "rgba(255,255,255,0.82)" : C.am,
              fontSize: compact ? 10 : 11,
              maxWidth: 460,
              margin: "0 auto 4px",
              lineHeight: 1.4,
              fontWeight: 700,
            }}
          >
            🏁 {meta.profileMilestone}
          </div>
        )}
        {!!meta.bio && (
          <div
            style={{
              color: themeBg ? "rgba(255,255,255,0.86)" : C.mu,
              fontSize: compact ? 12 : 13,
              maxWidth: 460,
              margin: "6px auto",
              lineHeight: 1.6,
              textShadow: themeBg ? "0 1px 6px rgba(0,0,0,0.36)" : "none",
            }}
          >
            {meta.bio}
          </div>
        )}
        {!!meta.proIntro && (
          <div
            style={{
              color: themeBg ? "rgba(255,255,255,0.92)" : C.tx,
              fontSize: compact ? 11 : 12,
              maxWidth: 420,
              margin: "4px auto 2px",
              lineHeight: 1.5,
              fontStyle: "italic",
            }}
          >
            ✨ {meta.proIntro}
          </div>
        )}
        {socialItems.length > 0 && (
          <div style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
            {socialItems.map((link) => (
              <a
                key={link.id}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                style={{
                  fontSize: 11,
                  color: themeBg ? "rgba(255,255,255,0.92)" : C.bl,
                  textDecoration: "none",
                  background: themeBg ? "rgba(0,0,0,0.25)" : `${C.bl}14`,
                  border: `1px solid ${themeBg ? "rgba(255,255,255,0.2)" : C.bl + "44"}`,
                  borderRadius: 999,
                  padding: "2px 8px",
                }}
              >
                {link.icon} {link.label}
              </a>
            ))}
          </div>
        )}
        {groupNames.length > 0 && (
          <div style={{ display: "flex", justifyContent: "center", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
            {groupNames.slice(0, 4).map((name) => (
              <span
                key={name}
                style={{
                  fontSize: 10,
                  color: themeBg ? "rgba(255,255,255,0.88)" : C.tx,
                  background: themeBg ? "rgba(0,0,0,0.22)" : C.dim,
                  border: `1px solid ${themeBg ? "rgba(255,255,255,0.18)" : C.bd}`,
                  borderRadius: 999,
                  padding: "2px 8px",
                }}
              >
                👥 {name}
              </span>
            ))}
          </div>
        )}
        {(meta.pinnedBadges || []).length > 0 && (
          <div style={{ display: "flex", justifyContent: "center", gap: 6, marginTop: 8, marginBottom: 4 }}>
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
        )}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3,minmax(0,1fr))",
            gap: compact ? 8 : 10,
            marginTop: compact ? 10 : 18,
          }}
        >
          {[
            [stats.recipes, pl ? "Przepisy" : "Recipes", themeBg ? "#ffd700" : C.am],
            [stats.likes, pl ? "Polubienia" : "Likes", themeBg ? "#ff9ca6" : C.rd],
            [stats.rating, pl ? "Śr. ocena" : "Avg. rating", themeBg ? "#93f0a8" : C.gr],
          ].map(([v, lb, c], idx) => (
            <div
              key={lb}
              onClick={idx === 0 && typeof onRecipesClick === "function" ? onRecipesClick : undefined}
              style={{
                background: accentStyle.chipBg || (themeBg ? "rgba(0,0,0,0.22)" : C.dim),
                border: `1px solid ${accentStyle.chipBd || (themeBg ? "rgba(255,255,255,0.18)" : C.bd)}`,
                borderRadius: 10,
                padding: compact ? "8px 6px" : "10px 8px",
                textAlign: "center",
                cursor: idx === 0 && typeof onRecipesClick === "function" ? "pointer" : "default",
              }}
            >
              <div style={{ fontFamily: FT, fontSize: compact ? 20 : 24, color: c, fontWeight: 700 }}>{v}</div>
              <div style={{ color: accentStyle.chipTx || (themeBg ? "rgba(255,255,255,0.66)" : C.mu), fontSize: compact ? 10 : 11 }}>
                {lb}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
    </>
  );
}
