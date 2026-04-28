/**
 * Lightweight prop contract.
 * @param {{C:{rd:string},bootErr?:string|null}} props
 */
export default function BootErrorBanner({ C, bootErr }) {
  if (!bootErr) return null;

  return (
    <div
      style={{
        background: `${C.rd}14`,
        color: C.rd,
        borderBottom: `1px solid ${C.rd}33`,
        padding: "6px 12px",
        fontSize: 12,
        textAlign: "center",
      }}
    >
      {bootErr}
    </div>
  );
}
