// Render the policy documents as React elements without inserting raw HTML.
import { Fragment, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import privacy from "../../docs/legal/PRIVACY_POLICY.md?raw";
import terms from "../../docs/legal/TERMS_OF_USE.md?raw";

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean).map((part, i) =>
    part.startsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : part.startsWith("`") ? <code key={i}>{part.slice(1, -1)}</code> : <Fragment key={i}>{part}</Fragment>);
}

export function renderMarkdown(md: string): ReactNode[] {
  const out: ReactNode[] = [];
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) { const level = h[1].length; out.push(level === 1 ? <h1 key={i}>{inline(h[2])}</h1> : level === 2 ? <h2 key={i}>{inline(h[2])}</h2> : <h3 key={i}>{inline(h[2])}</h3>); continue; }
    if (line.startsWith(">")) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) quote.push(lines[i++].replace(/^>\s?/, ""));
      i--; out.push(<p key={i} className="legal-note" role="note">{inline(quote.join(" "))}</p>); continue;
    }
    if (/^\s*-\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*-\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*-\s+/, ""));
      i--; out.push(<ul key={i}>{items.map((t, k) => <li key={k}>{inline(t)}</li>)}</ul>); continue;
    }
    if (line.startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].startsWith("|")) { const cells = lines[i++].split("|").slice(1, -1).map((c) => c.trim()); if (!cells.every((c) => /^-+$/.test(c))) rows.push(cells); }
      i--;
      const [head, ...body] = rows;
      out.push(<div key={i} className="legal-table"><table><thead><tr>{head.map((c, k) => <th key={k} scope="col">{inline(c)}</th>)}</tr></thead><tbody>{body.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}>{inline(c)}</td>)}</tr>)}</tbody></table></div>);
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#|>|\||\s*-\s)/.test(lines[i])) para.push(lines[i++]);
    i--; out.push(<p key={i}>{inline(para.join(" "))}</p>);
  }
  return out;
}

export default function Legal({ doc }: { doc: "privacy" | "terms" }) {
  const isPrivacy = doc === "privacy";
  return (
    <div className="page legal-page">
      <nav className="legal-nav" aria-label="Legal documents">
        <Link className="btn" to="/me"><ArrowLeft size={16} aria-hidden /> Settings</Link>
        <Link className="btn" to={isPrivacy ? "/terms" : "/privacy"}>{isPrivacy ? "Terms of Use" : "Privacy Policy"}</Link>
      </nav>
      <article className="legal">{renderMarkdown(isPrivacy ? privacy : terms)}</article>
    </div>
  );
}
