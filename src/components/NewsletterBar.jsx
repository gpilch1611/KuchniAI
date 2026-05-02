import { useState } from "react";
import { Btn } from "./ui.jsx";

/**
 * Lightweight prop contract.
 * @param {Object} props
 * @param {{C:Object,FB:string,t:Object}} props.ui Theme + copy tokens.
 * @param {{sess:{id:string,newsletter?:boolean},setSess:Function}} props.session Session snapshot and updater.
 * @param {{subscribeNewsletter:Function,getCurrentUser:Function}} props.actions Newsletter API actions.
 */
export default function NewsletterBar({ ui, session, actions }) {
  const { C, FB, t } = ui;
  const { sess, setSess } = session;
  const { subscribeNewsletter, getCurrentUser } = actions;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");

  const onSubscribe = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setFeedback("");
    try {
      await subscribeNewsletter(sess.id);
      const nextSession = await getCurrentUser();
      if (nextSession) setSess(nextSession);
      setFeedback(t.nlSubbed || "Newsletter enabled.");
    } catch {
      setFeedback(t.genericErr || "Could not subscribe. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      aria-busy={isSubmitting}
      style={{
        background: C.card,
        borderTop: `1px solid ${C.bd}`,
        padding: "6px 14px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexShrink: 0,
      }}
    >
      <span style={{ color: C.mu, fontSize: 11 }}>
        📧 {sess.newsletter ? t.nlSubbed : t.nlSub}
      </span>
      {!sess.newsletter && (
        <Btn
          C={C}
          o={onSubscribe}
          d={isSubmitting}
          bg={`${C.bl}18`}
          fg={C.bl}
          ch={isSubmitting ? "Zapisywanie..." : "Zapisz się → +1 AI/dzień"}
          s={{
            border: `1px solid ${C.bl}33`,
            borderRadius: 5,
            padding: "3px 10px",
            fontSize: 11,
            minHeight: 0,
            fontFamily: FB,
          }}
        />
      )}
      {feedback && (
        <span
          role="status"
          aria-live="polite"
          style={{ color: C.mu, fontSize: 11 }}
        >
          {feedback}
        </span>
      )}
    </div>
  );
}
