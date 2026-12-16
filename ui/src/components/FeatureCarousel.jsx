import { useEffect, useRef, useState } from 'react';

// Marketing copy only, no mechanism detail (see CLAUDE.md docs rule: no
// security internals in anything user-facing outside docs/).
const SLIDES = [
  {
    title: 'Stop pasting secrets in Slack',
    body: 'Share environment variables with your team through one source of truth, not DMs and screenshots.',
  },
  {
    title: 'Scoped per branch',
    body: 'main, staging, and every feature branch can hold different values, side by side.',
  },
  {
    title: 'Review before it ships',
    body: 'Protected branches route changes through an approval flow, just like a pull request.',
  },
  {
    title: 'Role-based access',
    body: 'Admins and Members, with per-branch overrides for the branches that need extra care.',
  },
  {
    title: 'Import in seconds',
    body: 'Drop in an existing .env or .csv file and your variables are staged for review instantly.',
  },
  {
    title: 'Run it your way',
    body: 'Self-hosted, fully offline, or shared across your team on the LAN. Your data stays yours.',
  },
];

const INTERVAL_MS = 5000;

export function FeatureCarousel() {
  const [index, setIndex] = useState(0);
  const timerRef = useRef(null);

  function restartTimer() {
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setIndex((i) => (i + 1) % SLIDES.length);
    }, INTERVAL_MS);
  }

  useEffect(() => {
    restartTimer();
    return () => clearInterval(timerRef.current);
  }, []);

  function goTo(i) {
    setIndex(i);
    restartTimer();
  }

  const slide = SLIDES[index];

  return (
    <div className="feature-carousel">
      <div className="feature-slide" key={index}>
        <h2>{slide.title}</h2>
        <p>{slide.body}</p>
      </div>
      <div className="feature-dots">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            type="button"
            className={`feature-dot${i === index ? ' active' : ''}`}
            aria-label={`Go to slide ${i + 1}`}
            onClick={() => goTo(i)}
          />
        ))}
      </div>
    </div>
  );
}
