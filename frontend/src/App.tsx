import { Activity, Cpu, ScanLine, Sparkles } from 'lucide-react';

export default function App() {
  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="CircuitIQ home">
          <span className="brand-mark"><Activity size={19} /></span>
          <span>Circuit<span className="brand-accent">IQ</span></span>
        </a>
        <span className="status"><span className="status-dot" /> AI circuit analysis</span>
      </header>

      <section className="hero" id="home">
        <div className="eyebrow"><Sparkles size={15} /> A clearer view of your circuit</div>
        <h1>Make sense of<br /><span>every connection.</span></h1>
        <p className="intro">Upload a circuit diagram to identify its components, understand how it works, and spot areas that may need a closer look.</p>

        <div className="upload-card">
          <div className="upload-icon"><ScanLine size={25} /></div>
          <h2>Your analysis workspace is taking shape</h2>
          <p>The image upload and analysis flow is the next build step.</p>
          <div className="supported"><Cpu size={15} /> Component recognition · Circuit explanation · Design review</div>
        </div>
        <div className="footnote">AI analysis can make mistakes. Always verify circuit decisions before building.</div>
      </section>
    </main>
  );
}
