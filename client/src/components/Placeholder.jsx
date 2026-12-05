// Temporary box telling teammates what goes on each page. Delete once the page is built.
export default function Placeholder({ owner, tasks }) {
  return (
    <div style={{ border: '2px dashed var(--border)', borderRadius: 'var(--radius)', padding: 20, background: '#fff' }}>
      <p style={{ fontWeight: 700, marginBottom: 6 }}>To build here · {owner}</p>
      <ul style={{ margin: 0, paddingLeft: 20 }} className="muted">
        {tasks.map((t) => <li key={t}>{t}</li>)}
      </ul>
    </div>
  );
}