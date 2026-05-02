import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Lb, Mdl, Ip } from "./ui.jsx";
import { FT } from "../constants.js";
import { getPrices, savePrices } from "../storage.js";
import { useRegisterLeafOverlay } from "../contexts/OverlayDepthContext.jsx";

export default function CostMdl({ C, t, r, svc, onClose }) {
  const [prices, setPricesState] = useState(getPrices);
  useRegisterLeafOverlay(true);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      const ae = document.activeElement;
      if (
        ae &&
        (ae.tagName === "INPUT" ||
          ae.tagName === "TEXTAREA" ||
          ae.tagName === "SELECT" ||
          ae.isContentEditable)
      )
        return;
      e.preventDefault();
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const sc = svc / (r.portions || 3);
  const upd = (name, val) => {
    const p = { ...getPrices(), [name]: parseFloat(val) || 0 };
    savePrices(p);
    setPricesState({ ...p });
  };
  const total = (r.ingredients || []).reduce(
    (sum, ig) => sum + ((ig.amount * sc) / 100) * (prices[ig.name] || 0),
    0
  );

  const node = (
    <Mdl C={C} o={onClose} ti={t.costT} mW={420} closeAria="Close">
      <div style={{ padding: "14px 16px" }}>
        <div style={{ display: "flex", gap: 10, marginBottom: 14, justifyContent: "center" }}>
          <div
            style={{
              flex: 1,
              background: C.dim,
              borderRadius: 9,
              padding: "11px",
              textAlign: "center",
              border: `1px solid ${C.bd}`,
            }}
          >
            <div style={{ fontFamily: FT, fontSize: 24, color: C.am }}>{total.toFixed(2)} zł</div>
            <div style={{ color: C.mu, fontSize: 11, marginTop: 2 }}>{t.costTotal}</div>
          </div>
          <div
            style={{
              flex: 1,
              background: C.dim,
              borderRadius: 9,
              padding: "11px",
              textAlign: "center",
              border: `1px solid ${C.bd}`,
            }}
          >
            <div style={{ fontFamily: FT, fontSize: 24, color: C.gr }}>
              {svc > 0 ? (total / svc).toFixed(2) : 0} zł
            </div>
            <div style={{ color: C.mu, fontSize: 11, marginTop: 2 }}>{t.costPer}</div>
          </div>
        </div>
        <Lb C={C} ch={t.costSet} />
        <div style={{ maxHeight: 280, overflowY: "auto" }}>
          {(r.ingredients || []).map((ig) => (
            <div
              key={ig.name}
              style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}
            >
              <span
                style={{
                  flex: 1,
                  fontSize: 12,
                  color: C.tx,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {ig.name}
                <span style={{ color: C.mu, fontSize: 10, marginLeft: 4 }}>
                  ({ig.amount}
                  {ig.unit})
                </span>
              </span>
              <Ip
                C={C}
                v={prices[ig.name] || ""}
                o={(e) => upd(ig.name, e.target.value)}
                p="0.00"
                t="number"
                s={{
                  width: 72,
                  minHeight: 34,
                  padding: "4px 7px",
                  fontSize: 12,
                  textAlign: "right",
                }}
              />
              <span style={{ color: C.mu, fontSize: 10, flexShrink: 0, width: 46 }}>
                {t.costUnit}
              </span>
            </div>
          ))}
        </div>
      </div>
    </Mdl>
  );

  if (typeof document === "undefined") return null;
  return createPortal(node, document.body);
}
