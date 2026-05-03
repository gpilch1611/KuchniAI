import { useCallback, useEffect, useState } from "react";
import { FB, FT } from "../../constants.js";
import { profileSetHomeLocation } from "../../services/profile.js";
import { discoverNearbyProfiles, discoverPublicGroupsNearby } from "../../services/social.js";
import { geocodePlaceName } from "../../lib/geocodePlace.js";

export default function NearbyDiscoveryPanel({ C, lang, sess }) {
  const pl = lang === "pl";
  const [radius, setRadius] = useState(50);
  const [profiles, setProfiles] = useState([]);
  const [groups, setGroups] = useState([]);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [homeBusy, setHomeBusy] = useState(false);
  const [placeIn, setPlaceIn] = useState("");
  const [latIn, setLatIn] = useState("");
  const [lngIn, setLngIn] = useState("");
  const [advancedGeo, setAdvancedGeo] = useState(false);
  const [disc, setDisc] = useState(true);
  const [consent, setConsent] = useState(false);

  const refresh = useCallback(async () => {
    if (!sess?.id) return;
    setLoading(true);
    setMsg("");
    try {
      const [p, g] = await Promise.all([
        discoverNearbyProfiles(radius, 50),
        discoverPublicGroupsNearby(radius, 25),
      ]);
      setProfiles(p);
      setGroups(g);
    } catch (e) {
      const code = e?.code;
      if (code === "viewer_no_home_location") {
        setMsg(pl ? "Ustaw najpierw lokalizację „domu” w Ustawieniach." : "Set your home location in Settings first.");
      } else {
        setMsg(String(e?.message || e).slice(0, 200));
      }
      setProfiles([]);
      setGroups([]);
    } finally {
      setLoading(false);
    }
  }, [sess?.id, radius, pl]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const saveHome = async () => {
    let lat;
    let lng;
    if (!advancedGeo) {
      const q = placeIn.trim();
      if (q.length < 2) {
        setMsg(pl ? "Wpisz miasto lub region (np. Kraków)." : "Enter a city or region.");
        return;
      }
      try {
        const g = await geocodePlaceName(q, { lang });
        lat = g.lat;
        lng = g.lng;
      } catch (e) {
        const code = e?.code;
        if (code === "not_found") {
          setMsg(pl ? "Nie znaleziono — sprawdź nazwę lub użyj trybu współrzędnych poniżej." : "Not found — check the name or use coordinates.");
        } else {
          setMsg(String(e?.message || e).slice(0, 180));
        }
        return;
      }
    } else {
      lat = parseFloat(latIn);
      lng = parseFloat(lngIn);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        setMsg(pl ? "Podaj prawidłowe szer. i dł. geograficzną." : "Enter valid latitude and longitude.");
        return;
      }
    }
    setHomeBusy(true);
    setMsg("");
    try {
      await profileSetHomeLocation({ lat, lng, discoverable: disc, consent });
      setMsg(pl ? "✓ Zapisano lokalizację." : "✓ Location saved.");
      await refresh();
    } catch (e) {
      const code = e?.code;
      if (code === "location_cooldown") {
        setMsg(pl ? "Możesz zmienić domowy pin najwcześniej za 7 dni (chyba że jesteś adminem)." : "Home pin can be changed once every 7 days.");
      } else {
        setMsg(String(e?.message || e).slice(0, 180));
      }
    } finally {
      setHomeBusy(false);
    }
  };

  const geoPick = () => {
    if (!navigator.geolocation) {
      setMsg(pl ? "Przeglądarka nie wspiera geolokalizacji." : "Geolocation not supported.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatIn(String(pos.coords.latitude.toFixed(5)));
        setLngIn(String(pos.coords.longitude.toFixed(5)));
        setConsent(true);
      },
      () => setMsg(pl ? "Brak dostępu do lokalizacji." : "Location permission denied."),
      { enableHighAccuracy: false, timeout: 12000 },
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ fontFamily: FT, fontSize: 16, color: C.tx, marginBottom: 4 }}>
        {pl ? "Kucharze w okolicy" : "Chefs nearby"}
      </div>
      <div style={{ fontSize: 12, color: C.mu, lineHeight: 1.5 }}>
        {pl
          ? "Lista uwzględnia tylko osoby z włączonym odkrywaniem; administratorzy, moderatorzy i tier Rodzina są wykluczeni po stronie serwera."
          : "Only discoverable chefs appear; admins, moderators, and Family tier are excluded server-side."}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: C.mu }}>{pl ? "Promień" : "Radius"}</span>
        <input
          type="range"
          min={1}
          max={500}
          value={radius}
          onChange={(e) => setRadius(Number(e.target.value))}
          style={{ width: 160, accentColor: C.am }}
        />
        <span style={{ fontSize: 13, fontWeight: 700, color: C.tx, minWidth: 56 }}>{radius} km</span>
        <button
          type="button"
          onClick={() => void refresh()}
          style={{
            background: `${C.am}18`,
            color: C.am,
            border: `1px solid ${C.am}44`,
            borderRadius: 8,
            padding: "6px 12px",
            cursor: "pointer",
            fontFamily: FB,
            fontWeight: 700,
            fontSize: 12,
          }}
        >
          {loading ? "…" : pl ? "Odśwież" : "Refresh"}
        </button>
      </div>

      <div
        style={{
          background: C.dim,
          border: `1px solid ${C.bd}`,
          borderRadius: 10,
          padding: "10px 12px",
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 700, color: C.tx, marginBottom: 8 }}>
          {pl ? "Ustaw „dom” (wymagane do listy)" : "Set home pin (required for list)"}
        </div>
        {!advancedGeo ? (
          <input
            value={placeIn}
            onChange={(e) => setPlaceIn(e.target.value)}
            placeholder={pl ? "Miasto / region, np. Kraków, Kair…" : "City / region, e.g. Kraków, Cairo…"}
            style={{
              width: "100%",
              boxSizing: "border-box",
              marginBottom: 8,
              background: C.inp,
              color: C.tx,
              border: `1px solid ${C.bd}`,
              borderRadius: 6,
              padding: "8px 10px",
              fontSize: 13,
              fontFamily: FB,
            }}
          />
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
            <input
              value={latIn}
              onChange={(e) => setLatIn(e.target.value)}
              placeholder={pl ? "Szerokość (lat)" : "Latitude"}
              style={{
                flex: "1 1 100px",
                background: C.inp,
                color: C.tx,
                border: `1px solid ${C.bd}`,
                borderRadius: 6,
                padding: "6px 8px",
                fontSize: 12,
                fontFamily: FB,
              }}
            />
            <input
              value={lngIn}
              onChange={(e) => setLngIn(e.target.value)}
              placeholder={pl ? "Długość (lng)" : "Longitude"}
              style={{
                flex: "1 1 100px",
                background: C.inp,
                color: C.tx,
                border: `1px solid ${C.bd}`,
                borderRadius: 6,
                padding: "6px 8px",
                fontSize: 12,
                fontFamily: FB,
              }}
            />
          </div>
        )}
        <button
          type="button"
          onClick={() => setAdvancedGeo((a) => !a)}
          style={{
            background: "transparent",
            border: "none",
            color: C.bl,
            cursor: "pointer",
            fontSize: 11,
            fontFamily: FB,
            textDecoration: "underline",
            marginBottom: 8,
            padding: 0,
          }}
        >
          {advancedGeo
            ? pl
              ? "← Wpisz nazwę miejsca"
              : "← Use place name"
            : pl
              ? "Zaawansowane: współrzędne"
              : "Advanced: coordinates"}
        </button>
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: C.tx, marginBottom: 6 }}>
          <input type="checkbox" checked={disc} onChange={(e) => setDisc(e.target.checked)} />
          {pl ? "Widoczny w odkrywaniu" : "Discoverable"}
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: C.tx, marginBottom: 8 }}>
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          {pl ? "Zgoda na przechowanie lokalizacji (wymagana pierwszy raz)" : "Consent to store location"}
        </label>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={geoPick}
            style={{
              background: `${C.bl}16`,
              color: C.bl,
              border: `1px solid ${C.bl}44`,
              borderRadius: 8,
              padding: "6px 10px",
              cursor: "pointer",
              fontSize: 12,
              fontFamily: FB,
            }}
          >
            📍 {pl ? "Pobierz z GPS" : "Use GPS"}
          </button>
          <button
            type="button"
            disabled={homeBusy}
            onClick={() => void saveHome()}
            style={{
              background: homeBusy ? C.dim : `${C.gr}18`,
              color: homeBusy ? C.mu : C.gr,
              border: `1px solid ${C.gr}44`,
              borderRadius: 8,
              padding: "6px 12px",
              cursor: homeBusy ? "default" : "pointer",
              fontSize: 12,
              fontFamily: FB,
              fontWeight: 700,
            }}
          >
            {homeBusy ? "…" : pl ? "Zapisz dom" : "Save home"}
          </button>
        </div>
      </div>

      {!!msg && (
        <div style={{ fontSize: 12, color: msg.startsWith("✓") ? C.gr : C.rd, lineHeight: 1.4 }}>{msg}</div>
      )}

      <div>
        <div style={{ fontWeight: 700, fontSize: 13, color: C.am, marginBottom: 8 }}>
          {pl ? "Profile" : "Profiles"} ({profiles.length})
        </div>
        {profiles.length === 0 && !loading ? (
          <div style={{ color: C.mu, fontSize: 12 }}>{pl ? "Brak wyników w promieniu." : "No profiles in range."}</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {profiles.map((p) => (
              <div
                key={p.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "8px 10px",
                  background: C.card,
                  border: `1px solid ${C.bd}`,
                  borderRadius: 8,
                }}
              >
                <span style={{ fontWeight: 600, fontSize: 13 }}>{p.username}</span>
                <span style={{ fontSize: 12, color: C.mu }}>
                  ~{typeof p.distanceKm === "number" ? p.distanceKm.toFixed(1) : "?"} km
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <div style={{ fontWeight: 700, fontSize: 13, color: C.bl, marginBottom: 8 }}>
          {pl ? "Grupy z pinezką" : "Pinned groups"} ({groups.length})
        </div>
        {groups.length === 0 && !loading ? (
          <div style={{ color: C.mu, fontSize: 12 }}>{pl ? "Brak grup w promieniu." : "No groups in range."}</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {groups.map((g) => (
              <div
                key={g.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "8px 10px",
                  background: C.card,
                  border: `1px solid ${C.bd}`,
                  borderRadius: 8,
                }}
              >
                <span style={{ fontSize: 13 }}>
                  {g.icon} {g.name}
                </span>
                <span style={{ fontSize: 12, color: C.mu }}>
                  ~{typeof g.distanceKm === "number" ? g.distanceKm.toFixed(1) : "?"} km
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
