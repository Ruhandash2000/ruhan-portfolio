/* Native <dialog> modal hosting the lazy-loaded mini iPhone Socials mockup */
import { useCallback, useEffect, useRef, useState } from 'react';
import { getSocialById } from '../../data/socials.js';
import { setLenisPaused } from '../../hooks/useSmoothScroll.js';
import { PhoneMockup } from './PhoneMockup.jsx';
import { CloseIcon } from './SocialIcons.jsx';
import './socials.css';

export default function SocialsModal({ initialPlatformId, onClose }) {
  const dialogRef = useRef(null);
  const closedRef = useRef(false);
  const scrollStateRef = useRef({ htmlOverflow: '', bodyOverflow: '', scrollY: 0 });
  const [history, setHistory] = useState(() => [initialPlatformId]);
  const [announcement, setAnnouncement] = useState('');

  const currentId = history[history.length - 1];
  const platform = getSocialById(currentId);

  const restoreScroll = useCallback(() => {
    setLenisPaused('socials', false);
    const { htmlOverflow, bodyOverflow, scrollY } = scrollStateRef.current;
    document.documentElement.style.overflow = htmlOverflow;
    document.body.style.overflow = bodyOverflow;
    if (window.scrollY !== scrollY) {
      window.scrollTo(0, scrollY);
    }
  }, []);

  const handleClose = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
    restoreScroll();
    onClose();
  }, [onClose, restoreScroll]);

  useEffect(() => {
    closedRef.current = false;
    scrollStateRef.current = {
      htmlOverflow: document.documentElement.style.overflow,
      bodyOverflow: document.body.style.overflow,
      scrollY: window.scrollY,
    };

    setLenisPaused('socials', true);
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    const dialog = dialogRef.current;
    if (dialog && !dialog.open && typeof dialog.showModal === 'function') {
      dialog.showModal();
    }

    const initialPlatform = getSocialById(initialPlatformId);
    if (initialPlatform) {
      setAnnouncement(`${initialPlatform.label} preview opened`);
    }

    return () => {
      if (dialog && dialog.open) {
        dialog.close();
      }
      restoreScroll();
    };
  }, [initialPlatformId, restoreScroll]);

  const handleSelectPlatform = useCallback((nextId) => {
    const nextPlatform = getSocialById(nextId);
    if (!nextPlatform) return;
    setHistory((prev) => {
      if (prev[prev.length - 1] === nextId) return prev;
      return [...prev, nextId];
    });
    setAnnouncement(`Switched to ${nextPlatform.label} preview`);
  }, []);

  const handleBack = useCallback(() => {
    if (history.length <= 1) {
      handleClose();
      return;
    }
    const prevId = history[history.length - 2];
    const prevPlatform = getSocialById(prevId);
    setHistory((prev) => prev.slice(0, -1));
    if (prevPlatform) {
      setAnnouncement(`Returned to ${prevPlatform.label} preview`);
    }
  }, [handleClose, history]);

  const handleBackdropClick = (event) => {
    if (event.target === dialogRef.current) {
      handleClose();
    }
  };

  const handleCancel = (event) => {
    event.preventDefault();
    handleClose();
  };

  if (!platform) return null;

  return (
    <dialog
      ref={dialogRef}
      className="socials-dialog"
      aria-label="Social profiles phone preview"
      onClick={handleBackdropClick}
      onCancel={handleCancel}
    >
      <div className="socials-dialog__shell">
        <button
          type="button"
          className="socials-dialog__close"
          onClick={handleClose}
          aria-label="Close socials modal"
        >
          <CloseIcon />
        </button>

        <PhoneMockup
          platform={platform}
          canGoBack={history.length > 1}
          onBack={handleBack}
          onSelectPlatform={handleSelectPlatform}
        />

        <span className="socials-sr-only" role="status" aria-live="polite">
          {announcement}
        </span>
      </div>
    </dialog>
  );
}
