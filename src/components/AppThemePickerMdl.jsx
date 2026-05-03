import ModalFrame from "./ModalFrame.jsx";
import AppThemePickerContent from "./AppThemePickerContent.jsx";

const Mdl = ModalFrame;

export default function AppThemePickerMdl({ C, lang, tier, shopSnapshot, appTheme, onPick, onClose }) {
  const pl = lang === "pl";
  return (
    <Mdl C={C} o={onClose} ti={pl ? "Motyw aplikacji" : "App theme"} mW={420}>
      <div style={{ padding: "12px 14px 16px" }}>
        <AppThemePickerContent
          C={C}
          lang={lang}
          tier={tier}
          shopSnapshot={shopSnapshot}
          appTheme={appTheme}
          onPick={onPick}
          onCloseAfterPick
          onClose={onClose}
        />
      </div>
    </Mdl>
  );
}
