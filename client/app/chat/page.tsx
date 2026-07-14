"use client";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import {
  FileText,
  Plus,
  Paperclip,
  SendHorizontal,
  Sparkles,
  Bot,
  Trash2,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";

import "highlight.js/styles/github.css";

export default function ChatPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);
  const [uploadedStoredFile, setUploadedStoredFile] = useState<string | null>(null);
  const [activeFile, setActiveFile] = useState<string | null>(null);
  const [activeStoredFile, setActiveStoredFile] = useState<string | null>(null);
  const [showFullscreenPDF, setShowFullscreenPDF] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [documents, setDocuments] = useState<{ name: string; pages: number; storedName: string }[]>([]);
  const [chatMessages, setChatMessages] = useState<Array<{ role: "user" | "assistant"; content: string }>>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const file = searchParams.get("file");
    const storedFile = searchParams.get("storedFile");
    
    console.log("URL Params:", { file, storedFile });
    
    if (file) {
      const decodedFile = decodeURIComponent(file);
      const decodedStoredFile = storedFile ? decodeURIComponent(storedFile) : decodedFile;
      
      console.log("Setting files:", { decodedFile, decodedStoredFile });
      
      setUploadedFile(decodedFile);
      setUploadedStoredFile(decodedStoredFile);
      setActiveFile(decodedFile);
      setActiveStoredFile(decodedStoredFile);
      setChatMessages([]);
      setIsLoading(false);
    } else {
      // No PDF provided, redirect back to home after a short delay
      console.warn("No PDF file found in URL params, redirecting to home");
      const timer = setTimeout(() => {
        router.push("/");
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [searchParams, router]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isSending]);

  const handleDeleteDocument = async (fileName: string, storedName: string) => {
    try {
      await fetch(`http://localhost:8000/pdf/${encodeURIComponent(storedName)}`, {
        method: "DELETE",
      });
    } catch (error) {
      console.error("Failed to delete PDF from backend:", error);
    }

    if (fileName === uploadedFile) {
      setUploadedFile(null);
      setUploadedStoredFile(null);
    } else {
      setDocuments(documents.filter((doc) => doc.name !== fileName));
    }

    if (activeFile === fileName) {
      setActiveFile(null);
      setActiveStoredFile(null);
      setChatMessages([]);
      router.push("/");
    }
  };

  const handleSelectDocument = (name: string, storedName: string) => {
    setActiveFile(name);
    setActiveStoredFile(storedName || name);
    setChatMessages([]);
  };

  const handleSendMessage = async (messageOverride?: string) => {
    const userMsg = (messageOverride ?? inputMessage).trim();

    if (!userMsg || !activeFile || !activeStoredFile || isSending) return;
    setInputMessage("");
    
    // Add user message to chat
    setChatMessages(prev => [...prev, { role: "user", content: userMsg }]);
    setIsSending(true);

    try {
      // Send message to backend chat endpoint
      const queryUrl = `http://localhost:8000/chat?message=${encodeURIComponent(userMsg)}&storedFile=${encodeURIComponent(activeStoredFile)}`;
      console.log("Sending request to:", queryUrl);
      
      const response = await fetch(queryUrl, {
        method: "GET",
      });

      console.log("Response status:", response.status);
      const data = await response.json();
      console.log("Response data:", data);

      if (!response.ok) {
        throw new Error(data.error || data.message || `Chat failed with status ${response.status}`);
      }

      console.log("Chat response:", data);

      // Add assistant response to chat
      setChatMessages(prev => [...prev, { role: "assistant", content: data.message }]);
    } catch (error) {
      console.error("Chat error:", error);
      setChatMessages(prev => [...prev, { 
        role: "assistant", 
        content: `Error: ${error instanceof Error ? error.message : "Unknown error occurred. Please check your backend connection and ensure Qdrant is running."}` 
      }]);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !isSending) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const allDocuments = uploadedFile 
    ? [{ name: uploadedFile, pages: 0, storedName: uploadedStoredFile || uploadedFile }, ...documents]
    : documents;

  // Show loading/redirect message if no file is present
  if (isLoading || !uploadedFile) {
    return (
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        height: "100vh",
        flexDirection: "column",
        gap: "16px",
        backgroundColor: "#f5f5f5",
      }}>
        <div style={{
          textAlign: "center",
          padding: "32px",
          backgroundColor: "#fff",
          borderRadius: "8px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
        }}>
          <FileText size={48} style={{ color: "#4285f4", margin: "0 auto 16px" }} />
          <h2 style={{ margin: "0 0 8px 0", fontSize: "20px", fontWeight: "600", color: "#333" }}>
            No PDF Selected
          </h2>
          <p style={{ margin: "0 0 16px 0", color: "#666", fontSize: "14px" }}>
            Please upload a PDF from the home page to start chatting.
          </p>
          <Link 
            href="/"
            style={{
              display: "inline-block",
              padding: "10px 20px",
              backgroundColor: "#4285f4",
              color: "#fff",
              borderRadius: "6px",
              textDecoration: "none",
              fontWeight: "500",
              fontSize: "14px",
              transition: "background-color 0.2s ease",
            }}
          >
            Go to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", height: "100vh", gap: "16px", padding: "16px" }}>
      {/* Left Sidebar - PDF List and Preview */}
      <aside style={{
        width: "35%",
        display: "flex",
        flexDirection: "column",
        gap: "16px",
        overflowY: "auto",
        paddingRight: "12px",
      }}>
        {/* Document List */}
        <div style={{
          backgroundColor: "#f5f5f5",
          borderRadius: "8px",
          padding: "16px",
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}>
          <h3 style={{ margin: "0 0 12px 0", fontSize: "16px", fontWeight: "600" }}>Your documents</h3>

          {allDocuments.map((doc) => (
            <div
              key={doc.name}
              onClick={() => handleSelectDocument(doc.name, doc.storedName)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "12px",
                borderRadius: "6px",
                cursor: "pointer",
                backgroundColor: activeFile === doc.name ? "#e8f0fe" : "#fff",
                border: activeFile === doc.name ? "1px solid #4285f4" : "1px solid #e0e0e0",
                transition: "all 0.2s ease",
              }}
            >
              <FileText size={18} style={{ color: activeFile === doc.name ? "#4285f4" : "#666" }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ fontSize: "14px", display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {doc.name}
                </strong>
                <small style={{ fontSize: "12px", color: "#999" }}>
                  {doc.pages > 0 ? `${doc.pages} pages` : "ready to chat"}
                </small>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteDocument(doc.name, doc.storedName);
                }}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  padding: "4px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#d32f2f",
                  transition: "color 0.2s ease",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "#b71c1c")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "#d32f2f")}
                title="Delete document"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}

          <Link 
            href="/" 
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              padding: "10px",
              marginTop: "8px",
              borderRadius: "6px",
              backgroundColor: "#4285f4",
              color: "#fff",
              textDecoration: "none",
              fontSize: "14px",
              fontWeight: "500",
              cursor: "pointer",
              border: "none",
              transition: "background-color 0.2s ease",
            }}
          >
            <Plus size={18} />
            Upload new PDF
          </Link>
        </div>

        {/* PDF Preview Section */}
        {activeFile && activeStoredFile && (
          <div style={{
            backgroundColor: "#f5f5f5",
            borderRadius: "8px",
            padding: "16px",
            flex: 1,
            display: "flex",
            flexDirection: "column",
            minHeight: "500px",
          }}>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "12px",
            }}>
              <h4 style={{ margin: "0", fontSize: "14px", fontWeight: "600", color: "#333" }}>
                PDF Preview - {activeStoredFile}
              </h4>
              <button
                onClick={() => setShowFullscreenPDF(true)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "4px",
                  backgroundColor: "#4285f4",
                  color: "#fff",
                  border: "none",
                  fontSize: "12px",
                  fontWeight: "500",
                  cursor: "pointer",
                  transition: "background-color 0.2s ease",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#2b66d3")}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "#4285f4")}
              >
                Fullscreen
              </button>
            </div>
            <div style={{
              flex: 1,
              backgroundColor: "#fff",
              borderRadius: "6px",
              border: "1px solid #e0e0e0",
              overflow: "hidden",
              position: "relative",
            }}>
              <iframe
                src={`http://localhost:8000/uploads/${encodeURIComponent(activeStoredFile)}#toolbar=0`}
                style={{
                  width: "100%",
                  height: "100%",
                  border: "none",
                }}
                title={`PDF Preview - ${activeFile}`}
                onError={() => {
                  console.error(`Failed to load PDF: ${activeStoredFile}`);
                }}
              />
              <div style={{
                position: "absolute",
                bottom: "12px",
                right: "12px",
                fontSize: "11px",
                color: "#999",
                backgroundColor: "rgba(255, 255, 255, 0.8)",
                padding: "4px 8px",
                borderRadius: "4px",
              }}>
                {activeStoredFile}
              </div>
            </div>
          </div>
        )}

        {/* Fullscreen PDF Modal */}
        {showFullscreenPDF && (
          <div style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0, 0, 0, 0.8)",
            zIndex: 1000,
            display: "flex",
            flexDirection: "column",
          }}>
            <div style={{
              padding: "12px 16px",
              backgroundColor: "#333",
              color: "#fff",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}>
              <span style={{ fontSize: "14px", fontWeight: "500" }}>
                {activeFile}
              </span>
              <button
                onClick={() => setShowFullscreenPDF(false)}
                style={{
                  background: "none",
                  border: "none",
                  color: "#fff",
                  fontSize: "24px",
                  cursor: "pointer",
                  padding: "0 8px",
                }}
              >
                ✕
              </button>
            </div>
            <iframe
              src={`http://localhost:8000/uploads/${encodeURIComponent(activeStoredFile)}#toolbar=1`}
              style={{
                flex: 1,
                border: "none",
                width: "100%",
              }}
              title={`Full Preview - ${activeFile}`}
            />
          </div>
        )}
      </aside>

      {/* Right Side - Chat Section */}
      <main style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#f5f5f5",
        borderRadius: "8px",
        overflow: "hidden",
      }}>
        {/* Chat Header */}
        <div style={{
          padding: "16px",
          borderBottom: "1px solid #e0e0e0",
          backgroundColor: "#fff",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}>
          <div>
            <strong style={{ fontSize: "16px" }}>{activeFile || "Select a document"}</strong>
            <p style={{ margin: "4px 0 0 0", fontSize: "12px", color: "#999" }}>
              {activeFile ? "ready to chat" : "No document selected"}
            </p>
          </div>
          {activeFile && (
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 12px",
              backgroundColor: "#e8f0fe",
              borderRadius: "20px",
              fontSize: "12px",
              color: "#4285f4",
              fontWeight: "500",
            }}>
              <Sparkles size={14} />
              AI ready
            </div>
          )}
        </div>

        {/* Chat Messages */}
        <div style={{
          flex: 1,
          overflowY: "auto",
          padding: "16px",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}>
          {chatMessages.length === 0 && (
            <div style={{
              display: "flex",
              gap: "12px",
              alignItems: "flex-start",
            }}>
              <div style={{
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                backgroundColor: "#e8f0fe",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}>
                <Bot size={18} style={{ color: "#4285f4" }} />
              </div>
              <div style={{
                backgroundColor: "#fff",
                padding: "12px 16px",
                borderRadius: "12px",
                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
                maxWidth: "80%",
                fontSize: "14px",
                lineHeight: "1.5",
                color: "#333",
              }}>
                Hi! I&apos;ve read through <strong>{activeFile}</strong>. Ask me anything about its contents — summaries, numbers, sections, or exact wording.
              </div>
            </div>
          )}

          {chatMessages.map((message) => (
            <div
  key={`${message.role}-${message.content}`}
  style={{
    backgroundColor: message.role === "user" ? "#4285f4" : "#fff",
    color: message.role === "user" ? "#fff" : "#333",
    padding: "16px",
    borderRadius: "16px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
    maxWidth: "80%",
    lineHeight: "1.8",
    overflowWrap: "break-word",
  }}
>
  {message.role === "assistant" ? (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeHighlight]}
    >
      {message.content}
    </ReactMarkdown>
  ) : (
    message.content
  )}
</div>
          ))}

          {isSending && (
            <div style={{
              display: "flex",
              gap: "12px",
              alignItems: "flex-start",
            }}>
              <div style={{
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                backgroundColor: "#e8f0fe",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}>
                <Bot size={18} style={{ color: "#4285f4" }} />
              </div>
              <div style={{
                backgroundColor: "#fff",
                padding: "12px 16px",
                borderRadius: "12px",
                boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
                fontSize: "14px",
                color: "#999",
              }}>
                <span style={{ animation: "blink 1.4s infinite" }}>●●●</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Questions */}
        {activeFile && chatMessages.length === 0 && (
          <div style={{
            padding: "0 16px 12px 16px",
            display: "flex",
            gap: "8px",
            flexWrap: "wrap",
          }}>
            <button 
              onClick={() => handleSendMessage("Summarize this document")}
              style={{
                padding: "8px 12px",
                borderRadius: "20px",
                border: "1px solid #e0e0e0",
                backgroundColor: "#fff",
                fontSize: "12px",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#f5f5f5";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "#fff";
              }}
            >
              Summarize this document
            </button>
            <button 
              onClick={() => handleSendMessage("What are the key points?")}
              style={{
                padding: "8px 12px",
                borderRadius: "20px",
                border: "1px solid #e0e0e0",
                backgroundColor: "#fff",
                fontSize: "12px",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#f5f5f5";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "#fff";
              }}
            >
              Key points
            </button>
            <button 
              onClick={() => handleSendMessage("Extract important information")}
              style={{
                padding: "8px 12px",
                borderRadius: "20px",
                border: "1px solid #e0e0e0",
                backgroundColor: "#fff",
                fontSize: "12px",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#f5f5f5";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "#fff";
              }}
            >
              Extract information
            </button>
          </div>
        )}

        {/* Chat Input */}
        <div style={{
          padding: "16px",
          borderTop: "1px solid #e0e0e0",
          backgroundColor: "#fff",
          display: "flex",
          gap: "8px",
          alignItems: "center",
        }}>
          <button
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#666",
              transition: "color 0.2s ease",
            }}
            disabled={!activeFile}
          >
            <Paperclip size={20} />
          </button>
          <input
            type="text"
            placeholder={activeFile ? "Ask anything about this PDF..." : "Select a document to chat"}
            disabled={!activeFile || isSending}
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            style={{
              flex: 1,
              padding: "10px 12px",
              borderRadius: "6px",
              border: "1px solid #e0e0e0",
              fontSize: "14px",
              fontFamily: "inherit",
              opacity: activeFile ? 1 : 0.5,
              cursor: activeFile ? "text" : "not-allowed",
            }}
          />
          <button
            onClick={() => handleSendMessage()}
            style={{
              padding: "8px 16px",
              borderRadius: "6px",
              backgroundColor: activeFile && !isSending ? "#4285f4" : "#ccc",
              color: "#fff",
              border: "none",
              cursor: activeFile && !isSending ? "pointer" : "not-allowed",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: "500",
              transition: "background-color 0.2s ease",
            }}
            disabled={!activeFile || isSending}
          >
            {isSending ? "..." : <SendHorizontal size={18} />}
          </button>
        </div>

        <style>{`
          @keyframes blink {
            0%, 20%, 50%, 80%, 100% {
              opacity: 1;
            }
            40% {
              opacity: 0.5;
            }
            60% {
              opacity: 0.7;
            }
          }
        `}</style>
      </main>
    </div>
  );
}