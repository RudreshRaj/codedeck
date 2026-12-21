import './markdown.css';

// A small Markdown renderer for Claude's replies: paragraphs, headings, lists, code, tables, quotes.
// It builds React elements only, never HTML strings, so nothing in a reply can run as code.

function inline(text, key = 0) {
  const out = [];
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\[([^\]]+)\]\(([^)]+)\))|(\*[^*\s][^*]*\*)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${m.index}`;
    if (m[1]) out.push(<code key={k}>{m[1].slice(1, -1)}</code>);
    else if (m[2]) out.push(<strong key={k}>{m[2].slice(2, -2)}</strong>);
    else if (m[3]) out.push(<span key={k} className="md-link">{m[4]}</span>);
    else if (m[6]) out.push(<em key={k}>{m[6].slice(1, -1)}</em>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

export function Markdown({ text }) {
  const lines = text.split('\n');
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith('```')) {
      const code = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
      i++;
      blocks.push(<pre key={i} className="md-code"><code>{code.join('\n')}</code></pre>);
    } else if (/^#{1,6}\s/.test(line)) {
      blocks.push(<h4 key={i} className="md-h">{inline(line.replace(/^#+\s/, ''), i)}</h4>);
      i++;
    } else if (/^\s*\|/.test(line) && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1] ?? '')) {
      const head = cells(line);
      const rows = [];
      i += 2;
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(cells(lines[i++]));
      blocks.push(
        <div key={i} className="md-table-wrap">
          <table className="md-table">
            <thead><tr>{head.map((c, j) => <th key={j}>{inline(c, j)}</th>)}</tr></thead>
            <tbody>{rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{inline(c, k)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
    } else if (/^\s*([-*]|\d+\.)\s/.test(line)) {
      // Indented items belong to the item above them, as a nested list
      const ordered = /^\s*\d+\./.test(line);
      const base = line.match(/^\s*/)[0].length;
      const items = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s/.test(lines[i])) {
        const indent = lines[i].match(/^\s*/)[0].length;
        const text = lines[i++].replace(/^\s*([-*]|\d+\.)\s/, '');
        if (indent > base && items.length) items.at(-1).children.push(text);
        else items.push({ text, children: [] });
      }
      const List = ordered ? 'ol' : 'ul';
      blocks.push(
        <List key={i} className="md-list">
          {items.map((item, j) => (
            <li key={j}>
              {inline(item.text, j)}
              {item.children.length > 0 && <ul className="md-list">{item.children.map((c, k) => <li key={k}>{inline(c, k)}</li>)}</ul>}
            </li>
          ))}
        </List>,
      );
    } else if (line.startsWith('>')) {
      const quote = [];
      while (i < lines.length && lines[i].startsWith('>')) quote.push(lines[i++].replace(/^>\s?/, ''));
      blocks.push(<blockquote key={i} className="md-quote">{inline(quote.join(' '), i)}</blockquote>);
    } else if (!line.trim()) {
      i++;
    } else {
      const para = [];
      while (i < lines.length && lines[i].trim() && !/^(```|#{1,6}\s|\s*([-*]|\d+\.)\s|>|\s*\|)/.test(lines[i])) para.push(lines[i++]);
      if (!para.length) para.push(lines[i++]);
      blocks.push(<p key={i}>{inline(para.join(' '), i)}</p>);
    }
  }
  return <div className="md">{blocks}</div>;
}
