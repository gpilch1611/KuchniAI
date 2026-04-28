export function buildNavItems({ lang, sess, profileAvatar }) {
  const discoverLabel = lang === "pl" ? "Odkryj" : "Discover";
  const rankingsLabel = lang === "pl" ? "Rankingi" : "Rankings";
  const myLabel = lang === "pl" ? "Moje" : "My";
  const communityLabel = lang === "pl" ? "Społeczność" : "Community";
  const profileLabel = lang === "pl" ? "Profil" : "Profile";
  const loginLabel = lang === "pl" ? "Zaloguj" : "Login";

  const base = [
    { key: "dis", icon: "🌍", label: discoverLabel },
    { key: "rank", icon: "🏅", label: rankingsLabel },
  ];

  if (!sess) {
    return [...base, { key: "_login", icon: "👤", label: loginLabel }];
  }

  return [
    ...base,
    { key: "my", icon: "📖", label: myLabel },
    { key: "soc", icon: "🏘️", label: communityLabel },
    { key: "prof", icon: profileAvatar || "👤", label: profileLabel },
  ];
}
