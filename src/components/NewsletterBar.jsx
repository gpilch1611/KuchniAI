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

  const onSubscribe = async () => {
    await subscribeNewsletter(sess.id);
    const nextSession = await getCurrentUser();
    if (nextSession) setSess(nextSession);
  };

  return (
    <div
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
        <button
          onClick={onSubscribe}
          style={{
            background: `${C.bl}18`,
            color: C.bl,
            border: `1px solid ${C.bl}33`,
            borderRadius: 5,
            padding: "3px 10px",
            fontSize: 11,
            cursor: "pointer",
            fontFamily: FB,
          }}
        >
          Zapisz się → +1 AI/dzień
        </button>
      )}
    </div>
  );
}
