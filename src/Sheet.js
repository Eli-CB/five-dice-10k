import React, { useEffect, useRef } from "react";

// A full-screen page over the game, closed by its button or Escape.
export const Sheet = ({ label, onClose, children }) => {
  const closeButton = useRef(null);

  useEffect(() => {
    const opener = document.activeElement;
    closeButton.current.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (opener) opener.focus();
    };
  }, [onClose]);

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={label}>
      <div className="sheetBody">{children}</div>
      <div className="actions">
        <button
          type="button"
          ref={closeButton}
          className="main"
          onClick={onClose}
        >
          Close
        </button>
      </div>
    </div>
  );
};
