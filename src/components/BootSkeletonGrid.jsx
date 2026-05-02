/**
 * Pełnoekranowy placeholder podczas bootstrapu aplikacji.
 * Nadrzędny komponent może przekazać też `bootStatus` (na przyszły pasek postępu).
 */
export default function BootSkeletonGrid({ C, lang = "pl" }) {
  const label = lang === "pl" ? "Ładowanie aplikacji" : "Loading application";
  return (
    <div
      style={{ background: C.bg, minHeight: "100vh" }}
      aria-busy="true"
      aria-live="polite"
      aria-label={label}
    />
  );
}
