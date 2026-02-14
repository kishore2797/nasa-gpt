import { useState } from 'react';

function App() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);

  const handleSearch = async (e) => {
    e?.preventDefault();
    const r = await fetch('/api/nasagpt/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    setResults(await r.json());
  };

  return (
    <div style={{ padding: '2rem', maxWidth: 700, margin: '0 auto' }}>
      <header style={{ marginBottom: '2rem', borderBottom: '2px solid #fc3d21', paddingBottom: '1rem' }}>
        <h1 style={{ margin: 0 }}>🔍 NASA-GPT / Earth Copilot</h1>
        <p style={{ margin: '0.25rem 0 0', color: '#8b92a8' }}>AI-powered search for NASA Technical Reports & Earth Science data</p>
      </header>

      <form onSubmit={handleSearch} style={{ marginBottom: '2rem' }}>
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search NASA data (e.g. Mars rover, PIXL, climate)..."
          style={{ width: '100%', padding: '0.75rem', background: '#12162e', border: '1px solid #1e2749', borderRadius: 4, color: '#e8eaed', fontSize: 16 }}
        />
        <button type="submit" style={{ marginTop: '0.5rem', padding: '0.5rem 1rem', background: '#0b3d91', color: 'white', border: 'none', borderRadius: 4, cursor: 'pointer' }}>Search</button>
      </form>

      {results.length > 0 && (
        <section>
          <h3>Results</h3>
          {results.map(d => (
            <div key={d.id} style={{ background: '#12162e', border: '1px solid #1e2749', borderRadius: 6, padding: '1rem', marginBottom: '0.5rem' }}>
              <strong>{d.title}</strong>
              <div style={{ fontSize: '0.85rem', color: '#8b92a8' }}>{d.id} · {d.type} · {d.year} · Relevance: {d.relevance}%</div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

export default App;
