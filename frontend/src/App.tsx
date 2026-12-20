import { ChangeEvent, useState } from 'react';
import { Activity, CheckCircle2, Cpu, LoaderCircle, ScanLine, Sparkles, Upload } from 'lucide-react';

type UploadResult = { format: string; width: number; height: number; message: string };

export default function App() {
  const [preview, setPreview] = useState<string>();
  const [result, setResult] = useState<UploadResult>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setResult(undefined);
    setError('');
    setPreview(URL.createObjectURL(file));
    if (file.size > 10 * 1024 * 1024) { setError('Images must be 10 MB or smaller.'); return; }
    setBusy(true);
    const body = new FormData();
    body.append('file', file);
    try {
      const response = await fetch('http://localhost:8000/api/analyze', { method: 'POST', body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail ?? 'Upload failed. Please try again.');
      setResult(data as UploadResult);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Could not reach the API. Is the backend running?');
    } finally { setBusy(false); }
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
        <div className="upload-card">
          {preview ? <img className="preview" src={preview} alt="Selected circuit diagram" /> : <div className="upload-icon"><ScanLine size={25} /></div>}
          <h2>{result ? 'Diagram received' : 'Start with a circuit diagram'}</h2>
          <p>{result ? `${result.format} · ${result.width} × ${result.height} px` : 'Choose a clear image of your circuit to get started.'}</p>
          <label className="upload-button">{busy ? <LoaderCircle className="spin" size={17} /> : result ? <CheckCircle2 size={17} /> : <Upload size={17} />}{busy ? 'Uploading…' : result ? 'Choose another image' : 'Choose an image'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFile} disabled={busy} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          {result && <p className="success">{result.message}</p>}
          <div className="supported"><Cpu size={15} /> PNG, JPEG, or WebP · Up to 10 MB</div>
        </div>
        <div className="footnote">AI analysis can make mistakes. Always verify circuit decisions before building.</div>
      </section>
    </main>
  );
}
