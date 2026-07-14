"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Upload,
  ArrowRight,
  ShieldCheck,
  Zap,
  FileText,
  UploadCloud,
  MessageCircle,
  FileSearch,
  Brain,
  ScanLine,
  Shield,
  Sparkle,
  LayoutDashboard,
} from "lucide-react";
import { useRef, useState } from "react";


export default function HomePage() {

  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [uploading, setUploading] = useState(false);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setUploading(true);
    const formData = new FormData();

    formData.append("pdf", file);

    try {
      const response = await fetch("http://localhost:8000/upload/pdf", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Upload failed with status ${response.status}`);
      }

      const data = await response.json();

      console.log("Upload response:", data);

      if (!data.storedFilename) {
        console.warn("Warning: storedFilename not received from backend");
      }

      // Redirect to chat page with both original filename and stored filename
      const params = new URLSearchParams({
        file: data.filename || file.name,
        storedFile: data.storedFilename || data.filename || file.name,
      });
      console.log("Redirecting with params:", params.toString());
      
      // Small delay to ensure backend has written the file
      await new Promise(resolve => setTimeout(resolve, 500));
      
      router.push(`/chat?${params.toString()}`);
    } catch (error) {
      console.error("Upload failed:", error);
      alert("Failed to upload PDF. Please try again.");
      setUploading(false);
    }
  };

  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow">
              <Sparkles size={16} aria-hidden="true" /> Instant answers from your documents
            </span>
            <h1>Chat with any PDF using AI.</h1>
            <p className="lead">
              Upload a PDF and get instant, trustworthy answers from its contents. Summarize long
              reports, extract key details, and ask anything without losing context.
            </p>
            <div className="hero-actions">
              <input
                type="file"
                accept=".pdf"
                ref={fileInputRef}
                onChange={handleFileChange}
                hidden
              />

              <button
                className="btn btn-primary"
                onClick={handleUploadClick}
                disabled={uploading}
              >
                <Upload size={20} />
                {uploading ? "Uploading..." : "Upload PDF"}
              </button>

              <Link className="btn btn-secondary" href="/chat">
                <ArrowRight size={18} />
                Open Chat
              </Link>
            </div>
            <div className="trust" aria-label="Product highlights">
              <span>
                <ShieldCheck size={16} aria-hidden="true" />
                Secure upload
              </span>
              <span>
                <Zap size={16} aria-hidden="true" />
                Instant parsing
              </span>
              <span>
                <FileText size={16} aria-hidden="true" />
                Ready for document Q&amp;A
              </span>
            </div>
          </div>

          {/* <div className="panel upload-card" id="upload">
              <div className="upload-zone">
                <div>
                  <div className="upload-top">
                    <strong>Start with one PDF</strong>
                    <span className="badge">Coming soon</span>
                  </div>
                  <p className="small" style={{ margin: "10px 0 0" }}>
                    Drag and drop your document or choose a file to begin. The chat workspace
                    becomes your central reading and Q&amp;A space after upload.
                  </p>
                </div>
                <div className="doc-preview" aria-label="Upload preview card">
                  <div className="doc-meta">
                    <strong>Annual-report.pdf</strong>
                    <small>PDF • 24 pages • parsed in seconds</small>
                  </div>
                  <div className="mini-bars" aria-hidden="true">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
                <div className="drop-action">
                  <label className="btn btn-primary file-input">
                    <UploadCloud size={18} aria-hidden="true" />
                    Choose PDF
                    <input type="file" accept=".pdf,application/pdf" aria-label="Choose a PDF file" />
                  </label>
                  <Link className="btn btn-secondary" href="/chat">
                    <MessageCircle size={18} aria-hidden="true" />
                    Go to Chat
                  </Link>
                </div>
                <p className="small">
                  By continuing, you can move directly into the chat page once your file is ready.
                </p>
              </div>
            </div> */}
        </div>
      </section>

      {/* Upload requirements */}
      <section className="section section-alt upload-requirements">
        <div className="container grid-2">
          <div>
            <h2>What works best</h2>
            <p className="section-lead">
              IntelliDocs is built for clear, structured documents and quick navigation from
              upload to conversation.
            </p>
            <ul>
              <li>Best for reports, contracts, manuals, research papers, proposals, and guides.</li>
              <li>Supports standard PDF files with readable text and logical page structure.</li>
              <li>Great for asking about summaries, definitions, dates, sections, and exact wording.</li>
              <li>Optimized for a smooth handoff into the chat workspace after parsing.</li>
            </ul>
          </div>
          <div
            className="feature"
            style={{ background: "linear-gradient(180deg,#fff,rgba(243,239,255,.82))" }}
          >
            <div className="icon-wrap">
              <FileSearch size={22} aria-hidden="true" />
            </div>
            <h3>Upload requirements</h3>
            <p>
              Use a single PDF for the cleanest results. Large or image-heavy files may take
              longer to parse, but the experience stays simple and guided.
            </p>
            <p className="small">
              Tip: rename your file with a descriptive title before uploading to keep your
              workspace organized.
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="section">
        <div className="container">
          <h2>Why teams and individuals use it</h2>
          <p className="section-lead">
            A premium, minimal workflow that keeps the document at the center and the answer only
            one question away.
          </p>
          <div className="grid-3">
            <article className="feature">
              <div className="icon-wrap">
                <Brain size={22} aria-hidden="true" />
              </div>
              <h3>Ask anything, instantly</h3>
              <p>
                Turn dense PDFs into a conversational workspace where you can ask follow-up
                questions, confirm details, and move faster.
              </p>
            </article>
            <article className="feature">
              <div className="icon-wrap">
                <ScanLine size={22} aria-hidden="true" />
              </div>
              <h3>Extract the right details</h3>
              <p>
                Find policy terms, key numbers, clauses, dates, and sections without manually
                searching through pages.
              </p>
            </article>
            <article className="feature">
              <div className="icon-wrap">
                <Shield size={22} aria-hidden="true" />
              </div>
              <h3>Secure by design</h3>
              <p>
                The experience is focused on one file at a time, with a clear upload path and a
                workspace designed for trust and clarity.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* States */}
      <section className="section section-alt">
        <div className="container">
          <h2>Upload, validate, and parse states</h2>
          <p className="section-lead">
            Users should always know what is happening next. These states make the journey feel
            fast and dependable.
          </p>
          <div className="states">
            <div className="state-card">
              <div className="status">
                <span className="dot"></span>Upload ready
              </div>
              <h3>Choose a file and begin</h3>
              <p>Clear call-to-action buttons keep the first step obvious on desktop and mobile.</p>
            </div>
            <div className="state-card">
              <div className="status">
                <span className="dot warn"></span>Validation in progress
              </div>
              <h3>File checks happen immediately</h3>
              <p>Confirm the document type and size before handing it off to the chat workspace.</p>
            </div>
            <div className="state-card">
              <div className="status">
                <span className="dot neutral"></span>Parsing ready
              </div>
              <h3>Move into the chat experience</h3>
              <p>
                Once the PDF is ready, the /chat page becomes the center of reading, asking, and
                reviewing.
              </p>
            </div>
          </div>
        </div>
      </section>


      {/* Pricing / CTA */}
      <section className="section section-alt">
        <div className="container grid-2">
          <div className="pricing-card">
            <h2 style={{ marginBottom: "10px" }}>Start free with a simple workflow</h2>
            <p className="section-lead" style={{ marginBottom: "18px" }}>
              No clutter, no confusing setup. Upload one PDF and move into the chat experience
              when you&rsquo;re ready.
            </p>
            <div className="grid-2" style={{ gap: "14px" }}>
              <div className="feature" style={{ boxShadow: "none" }}>
                <strong>1. Upload PDF</strong>
                <p className="small">Select a file from your device and begin the parsing flow.</p>
              </div>
              <div className="feature" style={{ boxShadow: "none" }}>
                <strong>2. Open Chat</strong>
                <p className="small">Ask questions, summarize, and extract key facts from the document.</p>
              </div>
            </div>
          </div>
          <div className="cta-banner">
            <h2>Ready to ask your PDF anything?</h2>
            <p>
              Start with your first upload, then continue in the chat workspace where the document
              becomes the center of the conversation.
            </p>
            <div className="hero-actions" style={{ marginTop: "18px" }}>
              <a className="btn btn-primary" href="#upload">
                <Upload size={18} aria-hidden="true" />
                Upload PDF
              </a>
              <Link className="btn btn-secondary" href="/chat">
                <ArrowRight size={18} aria-hidden="true" />
                Open Chat
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section">
        <div className="container">
          <h2>Frequently asked questions</h2>
          <p className="section-lead">Quick answers about the upload flow and what happens next.</p>
          <div className="grid-2">
            <article className="faq-item">
              <h3>What happens after I upload a PDF?</h3>
              <p>
                You&rsquo;ll move into the chat workspace where the document is ready for asking
                questions, summarizing, and extracting details.
              </p>
            </article>
            <article className="faq-item">
              <h3>What kinds of PDFs work best?</h3>
              <p>
                Text-based documents with clear structure work best, including reports, proposals,
                manuals, and research papers.
              </p>
            </article>
            <article className="faq-item">
              <h3>Can I ask follow-up questions?</h3>
              <p>
                Yes. The experience is designed for natural follow-up so you can continue exploring
                the same document context.
              </p>
            </article>
            <article className="faq-item">
              <h3>Is the upload flow simple?</h3>
              <p>
                Yes. The landing page keeps the main action obvious and then guides you into the
                chat page after upload.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="section section-alt">
        <div className="container">
          <div className="cta-banner">
            <h2>Upload once. Start asking immediately.</h2>
            <p>
              IntelliDocs helps you summarize, extract, and understand documents with a focused,
              modern workflow built for speed and trust.
            </p>
            <div className="hero-actions" style={{ marginTop: "18px" }}>
              <a className="btn btn-primary" href="#upload">
                <Sparkle size={18} aria-hidden="true" />
                Start Asking
              </a>
              <Link className="btn btn-secondary" href="/chat">
                <LayoutDashboard size={18} aria-hidden="true" />
                View PDF
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}