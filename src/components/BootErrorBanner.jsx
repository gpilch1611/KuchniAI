/**
 * Lightweight prop contract.
 * @param {{C:{rd:string,mu:string,bd:string,dim:string},bootErr?:string|null,bootStatus?:{publicFeed?:string,session?:string,userData?:string}|null,lang?:string,onRetry?:()=>void}} props
 */
export default function BootErrorBanner({ C, bootErr, bootStatus, lang = "pl", onRetry }) {
  const hasIssue = bootErr || Object.values(bootStatus || {}).some((status) => status === "error");
  if (!hasIssue) return null;

  const isEn = lang === "en";
  const fallback = isEn
    ? "A startup issue was detected."
    : "Wykryto problem przy uruchamianiu aplikacji.";
  const sessionLabel = isEn ? "session" : "sesja";
  const dataLabel = isEn ? "data" : "dane";

  return (
    <div
      role="alert"
      aria-live="assertive"
      style={{
        background: `${C.rd}14`,
        color: C.rd,
        borderBottom: `1px solid ${C.rd}33`,
        padding: "6px 12px",
        fontSize: 12,
        textAlign: "center",
      }}
    >
      <div>{bootErr || fallback}</div>
      {bootStatus && (
        <div style={{ fontSize: 11, color: C.mu, marginTop: 4 }}>
          feed: {bootStatus.publicFeed || "?"} • {sessionLabel}: {bootStatus.session || "?"} •{" "}
          {dataLabel}: {bootStatus.userData || "?"}
        </div>
      )}
      {typeof onRetry === "function" && (
        <button
          type="button"
          onClick={onRetry}
          style={{
            marginTop: 8,
            background: C.dim,
            color: C.rd,
            border: `1px solid ${C.bd}`,
            borderRadius: 8,
            fontSize: 11,
            fontWeight: 700,
            padding: "4px 10px",
            cursor: "pointer",
          }}
        >
          {isEn ? "Retry" : "Spróbuj ponownie"}
        </button>
      )}
    </div>
  );
}
