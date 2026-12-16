import { useState } from 'react';

export function Accordion({ title, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="card">
      <button
        type="button"
        className="accordion-trigger"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <h3>{title}</h3>
        <span className={`accordion-chevron${open ? ' open' : ''}`} aria-hidden="true">▾</span>
      </button>
      {open && <div className="accordion-body">{children}</div>}
    </div>
  );
}
