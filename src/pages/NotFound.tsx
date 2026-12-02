// A page that doesn't exist (audit F18): say so, instead of silently sending people to Home.
import { Link } from "react-router-dom";
import { useEffect, useRef } from "react";

export default function NotFound() {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  return (
    <div className="page error-page">
      <div className="error-card">
        <p className="eyebrow">404</p>
        <h1 ref={heading} tabIndex={-1}>This page <em className="accent-serif">isn’t here</em></h1>
        <p>The address may be mistyped, or the page has moved. Everything you saved is still on this device.</p>
        <div className="error-actions">
          <Link className="btn primary" to="/">Go to Home</Link>
          <Link className="btn" to="/read">Open the Reader</Link>
          <Link className="btn" to="/library">Browse the Library</Link>
        </div>
      </div>
    </div>
  );
}
