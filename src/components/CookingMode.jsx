import { useState, useEffect } from "react";
import { FT, FB } from "../constants.js";
import { formatSecondsToClock } from "../utils/coreHelpers.js";

export default function CookingMode({ C, t, r, onClose, lang = "pl" }) {
  const [step, setStep] = useState(0);
  const [sec, setSec] = useState(0);
  const [run, setRun] = useState(false);

  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [run]);

  const steps = (r.steps || []).filter((s) => s.trim());
  const go = (i) => {
    setStep(i);
    setSec(0);
    setRun(false);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.95)",
        zIndex: 2000,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          padding: "16px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderBottom: "1px solid #ffffff18",
        }}
      >
        <span
          style={{
            color: "#fff",
            fontFamily: FT,
            fontSize: 17,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            maxWidth: "60%",
          }}
        >
          {r.title}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.cookEnd}
          style={{
            background: "none",
            border: "1px solid #ffffff44",
            color: "#fff",
            borderRadius: 8,
            padding: "6px 14px",
            cursor: "pointer",
            fontFamily: FB,
            fontSize: 13,
          }}
        >
          {t.cookEnd}
        </button>
      </div>
      <div
        style={{
          display: "flex",
          gap: 5,
          marginBottom: 24,
          flexWrap: "wrap",
          justifyContent: "center",
        }}
        role="tablist"
        aria-label={lang === "pl" ? "Kroki przepisu" : "Recipe steps"}
      >
        {steps.map((_, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={i === step}
            aria-label={
              lang === "pl" ? `Krok ${i + 1} z ${steps.length}` : `Step ${i + 1} of ${steps.length}`
            }
            onClick={() => go(i)}
            style={{
              width: i === step ? 32 : 10,
              height: 10,
              borderRadius: 5,
              background: i === step ? C.am : i < step ? `${C.gr}88` : "#ffffff22",
              transition: "all .3s",
              cursor: "pointer",
              border: "none",
              padding: 0,
              flexShrink: 0,
            }}
          />
        ))}
      </div>
      <div
        style={{
          maxWidth: 640,
          width: "100%",
          textAlign: "center",
          padding: "0 12px",
          marginBottom: 32,
        }}
      >
        <div
          style={{
            color: C.am,
            fontSize: 12,
            marginBottom: 14,
            fontFamily: FB,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          {t.cookStep} {step + 1} {t.cookOf} {steps.length}
        </div>
        <div style={{ color: "#fff", fontSize: 22, lineHeight: 1.7, fontFamily: FT }}>
          {steps[step] || "—"}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 36 }}>
        <button
          type="button"
          onClick={() => setRun((prevRun) => !prevRun)}
          style={{
            background: run ? "#f8717122" : "#f59e0b22",
            color: run ? "#f87171" : C.am,
            border: `1px solid ${run ? "#f8717155" : "#f59e0b55"}`,
            borderRadius: 8,
            padding: "8px 18px",
            cursor: "pointer",
            fontFamily: FB,
            fontSize: 14,
          }}
        >
          {run ? t.cookPause : t.cookTimer}
        </button>
        <span
          style={{
            color: "#fff",
            fontSize: 22,
            fontFamily: "monospace",
            minWidth: 60,
            textAlign: "center",
          }}
        >
          {formatSecondsToClock(sec)}
        </span>
        <button
          type="button"
          onClick={() => {
            setSec(0);
            setRun(false);
          }}
          style={{
            background: "none",
            border: "1px solid #ffffff22",
            color: "#ffffff66",
            borderRadius: 8,
            padding: "8px 12px",
            cursor: "pointer",
            fontFamily: FB,
            fontSize: 12,
          }}
        >
          {t.cookReset || "Reset"}
        </button>
      </div>
      <div style={{ display: "flex", gap: 12 }}>
        <button
          type="button"
          onClick={() => go(step - 1)}
          disabled={step === 0}
          style={{
            background: "none",
            border: "1px solid #ffffff33",
            color: step === 0 ? "#ffffff22" : "#fff",
            borderRadius: 10,
            padding: "12px 26px",
            cursor: step === 0 ? "default" : "pointer",
            fontFamily: FB,
            fontSize: 15,
            transition: "opacity .2s",
          }}
        >
          {t.cookPrev}
        </button>
        {step < steps.length - 1 ? (
          <button
            type="button"
            onClick={() => go(step + 1)}
            style={{
              background: C.am,
              color: "#000",
              border: "none",
              borderRadius: 10,
              padding: "12px 30px",
              cursor: "pointer",
              fontFamily: FB,
              fontSize: 15,
              fontWeight: 700,
            }}
          >
            {t.cookNext}
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "#4ade80",
              color: "#000",
              border: "none",
              borderRadius: 10,
              padding: "12px 30px",
              cursor: "pointer",
              fontFamily: FB,
              fontSize: 15,
              fontWeight: 700,
            }}
          >
            {t.cookDone}
          </button>
        )}
      </div>
    </div>
  );
}
