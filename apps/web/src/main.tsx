import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

function App() {
  return (
    <main className="shell">
      <p className="eyebrow">COMMUNITY APPEAL HUB · S3T LAB 5</p>
      <h1>Evidence, context, and community review.</h1>
      <p className="intro">
        Starter workspace is ready. The first milestone is the vertical evidence feed and its shared API contract.
      </p>
      <section className="status" aria-labelledby="status-title">
        <h2 id="status-title">Workspace status</h2>
        <p>Web client scaffold is running. API health check:</p>
        <a href="/api/health">Open API health endpoint</a>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
