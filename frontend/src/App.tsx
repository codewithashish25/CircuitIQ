import { ChangeEvent, DragEvent, useState } from 'react';
import { Activity, CheckCircle2, Cpu, Download, LoaderCircle, ScanLine, Sparkles, Upload } from 'lucide-react';

type UploadResult = { filename: string; format: string; width: number; height: number; analysis: { is_circuit_diagram: boolean; summary: string; explanation: string; components: { name: string; value?: string; confidence: number; evidence: string }[]; connections: { description: string; confidence: number; evidence: string }[]; concerns: { title: string; explanation: string; confidence: number; evidence: string }[]; limitations: string[] } };
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export default function App() {
  const [preview, setPreview] = useState<string>();
  const [result, setResult] = useState<UploadResult>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function uploadFile(file?: File) {
    if (!file) return;
    setResult(undefined);
    setError('');
    setPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
    if (file.size > 10 * 1024 * 1024) { setError('Images must be 10 MB or smaller.'); return; }
    setBusy(true);
    const body = new FormData();
    body.append('file', file);
    try {
      const response = await fetch(`${API_BASE_URL}/api/analyze`, { method: 'POST', body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail ?? 'Upload failed. Please try again.');
      setResult(data as UploadResult);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Could not reach the API. Is the backend running?');
    } finally { setBusy(false); }
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    void uploadFile(event.target.files?.[0]);
    event.target.value = '';
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    void uploadFile(event.dataTransfer.files[0]);
  }

  function downloadReport() {
    if (!result) return;
    const report = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(report);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${result.filename.replace(/\.[^.]+$/, '')}-circuitiq-report.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="CircuitIQ home"><span className="brand-mark"><Activity size={19} /></span><span>Circuit<span className="brand-accent">IQ</span></span></a>
        <span className="status"><span className="status-dot" /> AI circuit analysis</span>
      </header>
      <section className="hero" id="home">
        <div className="eyebrow"><Sparkles size={15} /> A clearer view of your circuit</div>
        <h1>Make sense of<br /><span>every connection.</span></h1>
        <p className="intro">Upload a circuit diagram to identify its components, understand how it works, and spot areas that may need a closer look.</p>
        <div className="upload-card" onDragOver={(event) => event.preventDefault()} onDrop={handleDrop}>
          {preview ? <img className="preview" src={preview} alt="Selected circuit diagram" /> : <div className="upload-icon"><ScanLine size={25} /></div>}
          <h2>{result ? 'Diagram received' : 'Start with a circuit diagram'}</h2>
          <p>{result ? `${result.filename} · ${result.format} · ${result.width} × ${result.height} px` : 'Choose a clear image of your circuit to get started.'}</p>
          <label className="upload-button">{busy ? <LoaderCircle className="spin" size={17} /> : result ? <CheckCircle2 size={17} /> : <Upload size={17} />}{busy ? 'Uploading…' : result ? 'Choose another image' : 'Choose an image'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFile} disabled={busy} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          {result && <p className="success">{result.analysis.is_circuit_diagram ? 'Analysis complete.' : 'Image reviewed.'}</p>}
          <div className="supported"><Cpu size={15} /> PNG, JPEG, or WebP · Up to 10 MB · Drop an image here</div>
        </div>
        {result && <section className="results" aria-live="polite">
          <div className="result-heading"><h2>{result.analysis.is_circuit_diagram ? result.analysis.summary : 'This may not be a circuit diagram'}</h2><button className="download-button" onClick={downloadReport}><Download size={15} /> Save report</button></div>
          <p>{result.analysis.explanation}</p>
          {result.analysis.is_circuit_diagram && <><h3>Components</h3>
          {result.analysis.components.length ? <ul>{result.analysis.components.map((item, index) => <li key={`${item.name}-${index}`}><strong>{item.name}{item.value ? ` · ${item.value}` : ''}</strong><span>{Math.round(item.confidence * 100)}% confidence</span><small>{item.evidence}</small></li>)}</ul> : <p>No components could be confidently identified.</p>}
          <h3>Visible connections</h3>
          {result.analysis.connections.length ? <ul>{result.analysis.connections.map((item, index) => <li key={`connection-${index}`}><strong>{item.description}</strong><span>{Math.round(item.confidence * 100)}% confidence</span><small>{item.evidence}</small></li>)}</ul> : <p>No connections could be confidently identified.</p>}
          <h3>Possible review points</h3>
          {result.analysis.concerns.length ? <ul>{result.analysis.concerns.map((item, index) => <li key={`${item.title}-${index}`}><strong>{item.title}</strong><span>{Math.round(item.confidence * 100)}% confidence</span><small>{item.explanation} {item.evidence}</small></li>)}</ul> : <p>No specific concerns identified.</p>}</>}
          {result.analysis.limitations.length > 0 && <p className="muted">Limitations: {result.analysis.limitations.join(' ')}</p>}
        </section>}
        <div className="footnote">AI analysis can make mistakes. Always verify circuit decisions before building.</div>
      </section>
    </main>
  );
}
