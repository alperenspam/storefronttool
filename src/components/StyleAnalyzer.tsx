"use client";

import { useState, useCallback } from "react";
import { Check, Copy, Sparkles, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";

interface StyleAnalyzerProps {
  imageUrls: string[];
  onPromptReady: (prompt: string) => void;
  onBack: () => void;
}

export default function StyleAnalyzer({
  imageUrls,
  onPromptReady,
  onBack,
}: StyleAnalyzerProps) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [fullAnalysis, setFullAnalysis] = useState<string>("");
  const [generationPrompt, setGenerationPrompt] = useState<string>("");
  const [editedPrompt, setEditedPrompt] = useState<string>("");
  const [showFullAnalysis, setShowFullAnalysis] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string>("");

  const analyzeStyle = useCallback(async () => {
    setIsAnalyzing(true);
    setError("");
    
    try {
      const response = await fetch("/api/analyze-style", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrls }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to analyze style");
      }

      setFullAnalysis(data.fullAnalysis);
      setGenerationPrompt(data.generationPrompt);
      setEditedPrompt(data.generationPrompt);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setIsAnalyzing(false);
    }
  }, [imageUrls]);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(editedPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [editedPrompt]);

  const handleContinue = useCallback(() => {
    onPromptReady(editedPrompt);
  }, [editedPrompt, onPromptReady]);

  return (
    <div className="space-y-6">
      {/* Reference Images Preview */}
      <div className="card">
        <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4">
          Reference Screenshots ({imageUrls.length})
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {imageUrls.map((url, index) => (
            <div
              key={index}
              className="aspect-[9/19.5] rounded-lg overflow-hidden border border-[var(--border-color)] bg-[var(--bg-tertiary)]"
            >
              <img
                src={url}
                alt={`Reference ${index + 1}`}
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Analysis Section */}
      {!generationPrompt && !isAnalyzing && (
        <div className="card text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] flex items-center justify-center">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-2">
            Ready to Analyze
          </h3>
          <p className="text-[var(--text-secondary)] mb-6 max-w-md mx-auto">
            AI will analyze these screenshots to extract typography, colors, layout, and overall style.
          </p>
          <button
            onClick={analyzeStyle}
            className="btn-primary px-8 py-3 text-lg"
          >
            <Sparkles className="w-5 h-5 mr-2" />
            Analyze Style with AI
          </button>
        </div>
      )}

      {/* Loading State */}
      {isAnalyzing && (
        <div className="card text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] flex items-center justify-center animate-pulse">
            <Sparkles className="w-8 h-8 text-white animate-spin" />
          </div>
          <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-2">
            Analyzing Style...
          </h3>
          <p className="text-[var(--text-secondary)]">
            GPT-4 Vision is examining your screenshots...
          </p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="card border-[var(--error)] bg-[var(--error)]/10">
          <p className="text-[var(--error)] mb-4">{error}</p>
          <button
            onClick={analyzeStyle}
            className="btn-secondary"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </button>
        </div>
      )}

      {/* Results */}
      {generationPrompt && !isAnalyzing && (
        <>
          {/* Full Analysis (Collapsible) */}
          <div className="card">
            <button
              onClick={() => setShowFullAnalysis(!showFullAnalysis)}
              className="w-full flex items-center justify-between text-left"
            >
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                Full Style Analysis
              </h3>
              {showFullAnalysis ? (
                <ChevronUp className="w-5 h-5 text-[var(--text-secondary)]" />
              ) : (
                <ChevronDown className="w-5 h-5 text-[var(--text-secondary)]" />
              )}
            </button>
            {showFullAnalysis && (
              <div className="mt-4 p-4 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--border-color)]">
                <pre className="whitespace-pre-wrap text-sm text-[var(--text-secondary)] font-mono">
                  {fullAnalysis}
                </pre>
              </div>
            )}
          </div>

          {/* Editable Prompt */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                Generation Prompt
              </h3>
              <div className="flex gap-2">
                <button
                  onClick={handleCopy}
                  className="btn-secondary text-sm px-3 py-1.5"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 mr-1" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-1" />
                      Copy
                    </>
                  )}
                </button>
                <button
                  onClick={analyzeStyle}
                  className="btn-secondary text-sm px-3 py-1.5"
                >
                  <RefreshCw className="w-4 h-4 mr-1" />
                  Re-analyze
                </button>
              </div>
            </div>
            <p className="text-sm text-[var(--text-muted)] mb-3">
              Edit this prompt to fine-tune the style. This will be used when generating your screenshots.
            </p>
            <textarea
              value={editedPrompt}
              onChange={(e) => setEditedPrompt(e.target.value)}
              rows={10}
              className="input font-mono text-sm"
              placeholder="Generation prompt will appear here..."
            />
          </div>

          {/* Actions */}
          <div className="flex gap-4">
            <button onClick={onBack} className="btn-secondary flex-1">
              Back
            </button>
            <button
              onClick={handleContinue}
              disabled={!editedPrompt.trim()}
              className="btn-primary flex-1"
            >
              Continue with This Style
            </button>
          </div>
        </>
      )}

      {/* Initial Actions (before analysis) */}
      {!generationPrompt && !isAnalyzing && (
        <div className="flex gap-4">
          <button onClick={onBack} className="btn-secondary flex-1">
            Back
          </button>
        </div>
      )}
    </div>
  );
}

