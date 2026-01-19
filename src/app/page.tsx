"use client";

import { useState, useCallback } from "react";
import ImageUploader from "@/components/ImageUploader";
import MultiImageUploader from "@/components/MultiImageUploader";
import MockupBuilder from "@/components/MockupBuilder";
import LanguageSelector from "@/components/LanguageSelector";
import TextInput from "@/components/TextInput";
import GenerationProgress, {
  GenerationJob,
} from "@/components/GenerationProgress";
import StyleAnalyzer from "@/components/StyleAnalyzer";
import AIEditor from "@/components/AIEditor";
import { getLanguageByCode, POPULAR_LANGUAGES } from "@/lib/languages";
import { parseEmphasis } from "@/lib/translations";

type FlowType = "create-mockup" | "localize-existing" | "clone-style" | "edit-ai";
type Step = "choose" | "upload" | "analyze-style" | "upload-targets" | "mockup" | "configure" | "generate" | "edit-ai";

interface UploadedImage {
  id: string;
  url: string;
  file: File;
  preview: string;
}

interface ImageWithText extends UploadedImage {
  text: string;
}

// Extended job type for multi-image support
interface MultiImageJob extends GenerationJob {
  imageIndex: number;
  imageId: string;
}

export default function Home() {
  const [flowType, setFlowType] = useState<FlowType | null>(null);
  const [currentStep, setCurrentStep] = useState<Step>("choose");
  
  // For mockup flow (single image)
  const [rawScreenshotUrl, setRawScreenshotUrl] = useState<string>("");
  
  // For localize-existing flow (multiple images with individual texts)
  const [imagesWithText, setImagesWithText] = useState<ImageWithText[]>([]);
  
  // For clone-style flow
  const [referenceImages, setReferenceImages] = useState<UploadedImage[]>([]);
  const [targetImages, setTargetImages] = useState<ImageWithText[]>([]);
  const [stylePrompt, setStylePrompt] = useState<string>("");
  
  // Shared: final image to localize (for mockup flow)
  const [imageToLocalize, setImageToLocalize] = useState<string>("");
  const [screenshotText, setScreenshotText] = useState<string>("");
  
  // Localization settings
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(
    POPULAR_LANGUAGES.slice(0, 5)
  );
  
  // Generation
  const [jobs, setJobs] = useState<MultiImageJob[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Current image being viewed/edited
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  
  // For edit-ai flow
  const [aiEditResult, setAiEditResult] = useState<{ originalUrl?: string; resizedUrl?: string } | undefined>();
  const [isAiEditing, setIsAiEditing] = useState(false);

  // Choose flow type
  const handleChooseFlow = (type: FlowType) => {
    setFlowType(type);
    if (type === "edit-ai") {
      setCurrentStep("edit-ai");
    } else {
      setCurrentStep("upload");
    }
  };

  // Reset to start
  const handleReset = () => {
    setFlowType(null);
    setCurrentStep("choose");
    setRawScreenshotUrl("");
    setImagesWithText([]);
    setImageToLocalize("");
    setScreenshotText("");
    setJobs([]);
    setCurrentImageIndex(0);
    setReferenceImages([]);
    setTargetImages([]);
    setStylePrompt("");
    setAiEditResult(undefined);
    setIsAiEditing(false);
  };

  // Flow 1: Mockup - handle raw screenshot upload
  const handleRawScreenshotUpload = useCallback((url: string) => {
    setRawScreenshotUrl(url);
    setCurrentStep("mockup");
  }, []);

  // Flow 1: Mockup - handle mockup completion
  const handleMockupComplete = useCallback((dataUrl: string, text: string) => {
    setImageToLocalize(dataUrl);
    setScreenshotText(text);
    setCurrentStep("configure");
  }, []);

  // Flow 2: Multi-image - handle images change
  const handleImagesChange = useCallback((images: UploadedImage[]) => {
    setImagesWithText(prev => {
      // Keep existing texts for images that are still present
      const newImagesWithText: ImageWithText[] = images.map(img => {
        const existing = prev.find(p => p.id === img.id);
        return {
          ...img,
          text: existing?.text || "",
        };
      });
      return newImagesWithText;
    });
  }, []);

  // Flow 2: Update text for specific image
  const handleImageTextChange = useCallback((imageId: string, text: string) => {
    setImagesWithText(prev => 
      prev.map(img => img.id === imageId ? { ...img, text } : img)
    );
  }, []);

  // Flow 2: Continue to configure
  const handleContinueToConfig = useCallback(() => {
    if (imagesWithText.length > 0) {
      setCurrentImageIndex(0);
      setCurrentStep("configure");
    }
  }, [imagesWithText]);

  // Flow 3: Clone Style - handle reference images
  const handleReferenceImagesChange = useCallback((images: UploadedImage[]) => {
    setReferenceImages(images);
  }, []);

  // Flow 3: Clone Style - continue to style analysis
  const handleContinueToAnalysis = useCallback(() => {
    if (referenceImages.length > 0) {
      setCurrentStep("analyze-style");
    }
  }, [referenceImages]);

  // Flow 3: Clone Style - handle style prompt ready
  const handleStylePromptReady = useCallback((prompt: string) => {
    setStylePrompt(prompt);
    setCurrentStep("upload-targets");
  }, []);

  // Flow 3: Clone Style - handle target images
  const handleTargetImagesChange = useCallback((images: UploadedImage[]) => {
    setTargetImages(prev => {
      const newImagesWithText: ImageWithText[] = images.map(img => {
        const existing = prev.find(p => p.id === img.id);
        return {
          ...img,
          text: existing?.text || "",
        };
      });
      return newImagesWithText;
    });
  }, []);

  // Flow 3: Update text for specific target image
  const handleTargetTextChange = useCallback((imageId: string, text: string) => {
    setTargetImages(prev => 
      prev.map(img => img.id === imageId ? { ...img, text } : img)
    );
  }, []);

  // Flow 3: Continue to configure from targets
  const handleTargetsToConfigure = useCallback(() => {
    if (targetImages.length > 0) {
      setCurrentImageIndex(0);
      setCurrentStep("configure");
    }
  }, [targetImages]);

  // Flow 4: AI Edit - generate with custom prompt and multiple images
  const handleAiEditGenerate = useCallback(async (imageUrls: (string | null)[], prompt: string) => {
    setIsAiEditing(true);
    setAiEditResult(undefined);

    try {
      const response = await fetch("/api/edit-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrls: imageUrls.filter(Boolean), // Remove nulls
          prompt,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Generation failed");
      }

      setAiEditResult({
        originalUrl: data.originalUrl,
        resizedUrl: data.resizedUrl,
      });
    } catch (error) {
      console.error("AI Edit error:", error);
      alert(error instanceof Error ? error.message : "Generation failed");
    } finally {
      setIsAiEditing(false);
    }
  }, []);

  // Start generation for multiple images
  const handleStartGeneration = useCallback(async () => {
    let imagesToProcess: { id: string; url: string; preview: string; text: string }[];
    
    if (flowType === "create-mockup") {
      imagesToProcess = [{ id: "mockup", url: imageToLocalize, preview: imageToLocalize, text: screenshotText }];
    } else if (flowType === "clone-style") {
      imagesToProcess = targetImages.map(img => ({ id: img.id, url: img.url, preview: img.preview, text: img.text }));
    } else {
      imagesToProcess = imagesWithText.map(img => ({ id: img.id, url: img.url, preview: img.preview, text: img.text }));
    }

    // Check if all images have text
    const allHaveText = imagesToProcess.every(img => img.text.trim());
    if (imagesToProcess.length === 0 || !allHaveText || selectedLanguages.length === 0) {
      return;
    }

    setCurrentStep("generate");
    setIsGenerating(true);
    setCurrentImageIndex(0);

    // Create jobs for all images and languages
    const allJobs: MultiImageJob[] = [];
    
    for (let imgIndex = 0; imgIndex < imagesToProcess.length; imgIndex++) {
      const image = imagesToProcess[imgIndex];
      for (const langCode of selectedLanguages) {
        const lang = getLanguageByCode(langCode)!;
        allJobs.push({
          id: `${image.id}-${langCode}-${Date.now()}-${Math.random()}`,
          language: lang,
          status: "pending",
          progress: 0,
          imageIndex: imgIndex,
          imageId: image.id,
        });
      }
    }
    
    setJobs(allJobs);

    // Process jobs sequentially
    for (let i = 0; i < allJobs.length; i++) {
      const job = allJobs[i];
      const image = imagesToProcess[job.imageIndex];
      const { text: cleanText, emphasizedWords } = parseEmphasis(image.text);

      // Upload image to fal storage if it's a data URL
      let uploadedImageUrl = image.url;
      
      if (image.url.startsWith("data:")) {
        try {
          const response = await fetch(image.url);
          const blob = await response.blob();
          const file = new File([blob], "screenshot.jpg", { type: "image/jpeg" });
          
          const formData = new FormData();
          formData.append("file", file);
          
          const uploadResponse = await fetch("/api/upload", {
            method: "POST",
            body: formData,
          });
          
          const uploadData = await uploadResponse.json();
          if (uploadResponse.ok && uploadData.url) {
            uploadedImageUrl = uploadData.url;
          }
        } catch (error) {
          console.error("Failed to upload image:", error);
        }
      }

      setJobs((prev) =>
        prev.map((j) =>
          j.id === job.id ? { ...j, status: "generating", progress: 10 } : j
        )
      );

      try {
        const translationContext =
          emphasizedWords.length > 0
            ? `The key words to emphasize are: ${emphasizedWords.join(", ")}. `
            : "";

        let prompt: string;
        let imageUrls: string[] = [uploadedImageUrl];
        
        if (flowType === "clone-style" && stylePrompt) {
          // For clone-style, use the AI-generated style prompt
          prompt = `${stylePrompt}

NOW APPLY THIS STYLE to create an App Store screenshot.

TEXT TO ADD (in ${job.language.name} / ${job.language.nativeName}): "${cleanText}"
${translationContext}

IMPORTANT REQUIREMENTS:
- Apply the analyzed style exactly as described above
- Replace any existing text with the provided ${job.language.name} text
- Keep the app screenshot content from the provided image
- Position text in the same area as the reference style
- Make it look professional and ready for the App Store
- Ensure text is clearly readable and properly sized
- The final image will be resized to 1242x2688 pixels, so keep text in the upper 60% with generous margins`;
        } else {
          prompt = `Edit this App Store screenshot. Replace the text with ${job.language.name} (${job.language.nativeName}) translation of: "${cleanText}". ${translationContext}Keep the exact same design, layout, colors, and visual style. Only change the text to ${job.language.name}. The text should be clearly readable, properly sized, and fit within the design without being cut off. Make it look professional and ready for the App Store.`;
        }

        setJobs((prev) =>
          prev.map((j) => (j.id === job.id ? { ...j, progress: 30 } : j))
        );

        const response = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageUrl: uploadedImageUrl,
            imageUrls: imageUrls,
            prompt,
            targetLang: job.language.code,
            targetLangName: job.language.name,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Generation failed");
        }

        setJobs((prev) =>
          prev.map((j) =>
            j.id === job.id
              ? { ...j, status: "resizing", progress: 70, resultUrl: data.imageUrl }
              : j
          )
        );

        const resizeResponse = await fetch("/api/generate", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageUrl: data.imageUrl }),
        });

        const resizeData = await resizeResponse.json();

        setJobs((prev) =>
          prev.map((j) =>
            j.id === job.id
              ? {
                  ...j,
                  status: "completed",
                  progress: 100,
                  resizedUrl: resizeResponse.ok
                    ? resizeData.resizedImageUrl
                    : data.imageUrl,
                }
              : j
          )
        );
      } catch (error) {
        setJobs((prev) =>
          prev.map((j) =>
            j.id === job.id
              ? {
                  ...j,
                  status: "error",
                  progress: 0,
                  error: error instanceof Error ? error.message : "Unknown error",
                }
              : j
          )
        );
      }

      if (i < allJobs.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }

    setIsGenerating(false);
  }, [flowType, imageToLocalize, imagesWithText, screenshotText, selectedLanguages]);

  // Retry handler
  const handleRetry = useCallback(
    async (jobId: string) => {
      const job = jobs.find((j) => j.id === jobId);
      if (!job) return;

      const imagesToProcess = flowType === "create-mockup" 
        ? [{ id: "mockup", url: imageToLocalize, text: screenshotText }]
        : imagesWithText.map(img => ({ id: img.id, url: img.url, text: img.text }));

      const image = imagesToProcess[job.imageIndex];
      if (!image) return;

      const { text: cleanText, emphasizedWords } = parseEmphasis(image.text);

      setJobs((prev) =>
        prev.map((j) =>
          j.id === jobId
            ? { ...j, status: "generating", progress: 10, error: undefined }
            : j
        )
      );

      try {
        const translationContext =
          emphasizedWords.length > 0
            ? `The key words to emphasize are: ${emphasizedWords.join(", ")}. `
            : "";

        const prompt = `Edit this App Store screenshot. Replace the text with ${job.language.name} (${job.language.nativeName}) translation of: "${cleanText}". ${translationContext}Keep the exact same design, layout, colors, and visual style. Only change the text to ${job.language.name}. The text should be clearly readable, properly sized, and fit within the design without being cut off. Make it look professional and ready for the App Store.`;

        const response = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageUrl: image.url,
            prompt,
            targetLang: job.language.code,
            targetLangName: job.language.name,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Generation failed");
        }

        setJobs((prev) =>
          prev.map((j) =>
            j.id === jobId
              ? { ...j, status: "resizing", progress: 70, resultUrl: data.imageUrl }
              : j
          )
        );

        const resizeResponse = await fetch("/api/generate", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageUrl: data.imageUrl }),
        });

        const resizeData = await resizeResponse.json();

        setJobs((prev) =>
          prev.map((j) =>
            j.id === jobId
              ? {
                  ...j,
                  status: "completed",
                  progress: 100,
                  resizedUrl: resizeResponse.ok
                    ? resizeData.resizedImageUrl
                    : data.imageUrl,
                }
              : j
          )
        );
      } catch (error) {
        setJobs((prev) =>
          prev.map((j) =>
            j.id === jobId
              ? {
                  ...j,
                  status: "error",
                  progress: 0,
                  error: error instanceof Error ? error.message : "Unknown error",
                }
              : j
          )
        );
      }
    },
    [jobs, flowType, imageToLocalize, imagesWithText, screenshotText]
  );

  const handleDownload = useCallback((job: MultiImageJob) => {
    const url = job.resizedUrl || job.resultUrl;
    if (!url) return;

    const link = document.createElement("a");
    link.href = url;
    link.download = `screenshot-${job.imageIndex + 1}-${job.language.code}-1242x2688.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  const handleDownloadAll = useCallback(() => {
    const completedJobs = jobs.filter((j) => j.status === "completed");
    completedJobs.forEach((job, index) => {
      setTimeout(() => handleDownload(job), index * 500);
    });
  }, [jobs, handleDownload]);

  // Get jobs for current image
  const currentImageJobs = jobs.filter(j => j.imageIndex === currentImageIndex);
  const totalImages = flowType === "create-mockup" ? 1 : flowType === "clone-style" ? targetImages.length : imagesWithText.length;

  // Check if all images have text
  const allImagesHaveText = flowType === "create-mockup" 
    ? screenshotText.trim().length > 0
    : flowType === "clone-style"
    ? targetImages.every(img => img.text.trim().length > 0)
    : imagesWithText.every(img => img.text.trim().length > 0);

  const canGenerate = flowType === "create-mockup" 
    ? (imageToLocalize && screenshotText.trim() && selectedLanguages.length > 0)
    : flowType === "clone-style"
    ? (referenceImages.length > 0 && targetImages.length > 0 && allImagesHaveText && selectedLanguages.length > 0)
    : (imagesWithText.length > 0 && allImagesHaveText && selectedLanguages.length > 0);

  // Dynamic step config based on flow
  const getStepConfig = () => {
    if (flowType === "create-mockup") {
      return [
        { key: "upload", label: "Upload", num: 1 },
        { key: "mockup", label: "Design", num: 2 },
        { key: "configure", label: "Configure", num: 3 },
        { key: "generate", label: "Generate", num: 4 },
      ];
    } else if (flowType === "clone-style") {
      return [
        { key: "upload", label: "Reference", num: 1 },
        { key: "analyze-style", label: "Analyze", num: 2 },
        { key: "upload-targets", label: "Screenshots", num: 3 },
        { key: "configure", label: "Configure", num: 4 },
        { key: "generate", label: "Generate", num: 5 },
      ];
    } else {
      return [
        { key: "upload", label: "Upload", num: 1 },
        { key: "configure", label: "Configure", num: 2 },
        { key: "generate", label: "Generate", num: 3 },
      ];
    }
  };

  const stepConfig = getStepConfig();

  // Get current image for configure step
  const currentConfigImage = flowType === "clone-style" 
    ? targetImages[currentImageIndex] 
    : imagesWithText[currentImageIndex];

  return (
    <main className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 liquid-glass border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center h-20">
            <button onClick={handleReset} className="flex items-center gap-4 hover:opacity-80 transition-opacity">
              <img
                src="/joyolabs-logo (1).png"
                alt="Joyolabs"
                className="w-14 h-14 rounded-xl"
              />
              <h1 className="text-2xl font-bold liquid-glass-text" data-text="Joyolabs Storefront Generator">Joyolabs Storefront Generator</h1>
            </button>
          </div>
          
          {/* Step indicator - below logo when active */}
          {flowType && currentStep !== "choose" && (
            <div className="flex items-center justify-center gap-1 pb-4">
              {stepConfig.map((step, index) => (
                <div key={step.key} className="flex items-center">
                  <div
                    className={`
                      flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm
                      ${
                        currentStep === step.key
                          ? "bg-[var(--accent-glow)] text-[var(--accent-primary)]"
                          : "text-[var(--text-muted)]"
                      }
                    `}
                  >
                    <span
                      className={`
                        w-5 h-5 rounded-full flex items-center justify-center text-xs font-medium
                        ${
                          currentStep === step.key
                            ? "bg-[var(--accent-primary)] text-white"
                            : "bg-[var(--bg-tertiary)]"
                        }
                      `}
                    >
                      {step.num}
                    </span>
                    <span className="hidden md:inline">{step.label}</span>
                  </div>
                  {index < stepConfig.length - 1 && (
                    <div className="w-6 h-px bg-[var(--border-color)] mx-0.5" />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Main content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Step 0: Choose Flow */}
        {currentStep === "choose" && (
          <div className="animate-fade-in">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-[var(--text-primary)] mb-3">
                What would you like to do?
              </h2>
              <p className="text-[var(--text-secondary)] max-w-xl mx-auto">
                Choose how you want to create your localized App Store screenshots.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-7xl mx-auto">
              {/* Option 1: Create Mockup */}
              <button
                onClick={() => handleChooseFlow("create-mockup")}
                className="group liquid-glass liquid-glass-teal p-8 text-left"
              >
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] flex items-center justify-center mb-6">
                  <svg
                    className="w-8 h-8 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-[var(--text-primary)] mb-2 group-hover:text-[var(--accent-primary)]">
                  Create Mockup
                </h3>
                <p className="text-[var(--text-secondary)] mb-4">
                  Upload a raw app screenshot and design a beautiful mockup with device frame, background, and text.
                </p>
                <ul className="space-y-2 text-sm text-[var(--text-muted)]">
                  <li className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-[var(--success)]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    iPhone device frames
                  </li>
                  <li className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-[var(--success)]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Custom backgrounds
                  </li>
                  <li className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-[var(--success)]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Add headline text
                  </li>
                </ul>
              </button>

              {/* Option 2: Localize Existing */}
              <button
                onClick={() => handleChooseFlow("localize-existing")}
                className="group liquid-glass liquid-glass-blue p-8 text-left"
              >
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center mb-6">
                  <svg
                    className="w-8 h-8 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-[var(--text-primary)] mb-2 group-hover:text-[var(--accent-primary)]">
                  Localize Existing
                </h3>
                <p className="text-[var(--text-secondary)] mb-4">
                  Upload up to 8 screenshots at once. Each can have its own text to translate.
                </p>
                <ul className="space-y-2 text-sm text-[var(--text-muted)]">
                  <li className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-[var(--success)]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Up to 8 images at once
                  </li>
                  <li className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-[var(--success)]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Individual text per image
                  </li>
                  <li className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-[var(--success)]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    39 languages
                  </li>
                </ul>
              </button>

              {/* Option 3: Clone Style */}
              <button
                onClick={() => handleChooseFlow("clone-style")}
                className="group liquid-glass liquid-glass-purple p-8 text-left"
              >
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mb-6">
                  <svg
                    className="w-8 h-8 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-[var(--text-primary)] mb-2 group-hover:text-[var(--accent-primary)]">
                  Clone Style
                </h3>
                <p className="text-[var(--text-secondary)] mb-4">
                  Upload reference screenshots to clone their style onto your new screenshots.
                </p>
                <ul className="space-y-2 text-sm text-[var(--text-muted)]">
                  <li className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-[var(--success)]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    AI style analysis
                  </li>
                  <li className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-[var(--success)]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Match fonts & colors
                  </li>
                  <li className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-[var(--success)]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Consistent look
                  </li>
                </ul>
              </button>

              {/* Option 4: Edit with AI */}
              <button
                onClick={() => handleChooseFlow("edit-ai")}
                className="group liquid-glass liquid-glass-orange p-8 text-left"
              >
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center mb-6">
                  <svg
                    className="w-8 h-8 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-[var(--text-primary)] mb-2 group-hover:text-[var(--accent-primary)]">
                  Edit with AI
                </h3>
                <p className="text-[var(--text-secondary)] mb-4">
                  Upload 2 images and write your own prompt. Full control over the AI generation.
                </p>
                <ul className="space-y-2 text-sm text-[var(--text-muted)]">
                  <li className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-[var(--success)]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Custom prompts
                  </li>
                  <li className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-[var(--success)]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Image + reference
                  </li>
                  <li className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-[var(--success)]" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    App Store ready
                  </li>
                </ul>
              </button>
            </div>
          </div>
        )}

        {/* Upload Step */}
        {currentStep === "upload" && (
          <div className="animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-[var(--text-primary)] mb-3">
                {flowType === "create-mockup" 
                  ? "Upload App Screenshot" 
                  : flowType === "clone-style"
                  ? "Upload Reference Screenshots"
                  : "Upload Your Screenshots"}
              </h2>
              <p className="text-[var(--text-secondary)] max-w-xl mx-auto">
                {flowType === "create-mockup"
                  ? "Upload a raw screenshot from your iOS app. We'll help you create a beautiful mockup."
                  : flowType === "clone-style"
                  ? "Upload 1-3 screenshots from an app whose style you want to clone. AI will analyze the font, colors, and layout."
                  : "Upload up to 8 screenshots. Each will have its own text to translate."}
              </p>
            </div>

            {flowType === "create-mockup" ? (
              <div className="max-w-md mx-auto">
                <ImageUploader
                  onUpload={handleRawScreenshotUpload}
                  currentImage={rawScreenshotUrl}
                />
              </div>
            ) : flowType === "clone-style" ? (
              <div className="max-w-4xl mx-auto">
                <MultiImageUploader
                  images={referenceImages}
                  onImagesChange={handleReferenceImagesChange}
                  maxImages={3}
                />
                
                {referenceImages.length > 0 && (
                  <div className="mt-6 text-center">
                    <button
                      onClick={handleContinueToAnalysis}
                      className="btn-primary"
                    >
                      Analyze Style with AI →
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="max-w-4xl mx-auto">
                <MultiImageUploader
                  images={imagesWithText}
                  onImagesChange={handleImagesChange}
                  maxImages={8}
                />
                
                {imagesWithText.length > 0 && (
                  <div className="mt-6 text-center">
                    <button
                      onClick={handleContinueToConfig}
                      className="btn-primary"
                    >
                      Continue with {imagesWithText.length} screenshot{imagesWithText.length > 1 ? 's' : ''} →
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 text-center">
              <button
                onClick={handleReset}
                className="text-sm text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              >
                ← Choose different option
              </button>
            </div>
          </div>
        )}

        {/* Edit with AI Step */}
        {currentStep === "edit-ai" && flowType === "edit-ai" && (
          <div className="animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-[var(--text-primary)] mb-3">
                Edit with AI
              </h2>
              <p className="text-[var(--text-secondary)] max-w-xl mx-auto">
                Upload the image you want to edit and a reference image, then describe your changes.
              </p>
            </div>

            <div className="max-w-5xl mx-auto">
              <AIEditor
                onGenerate={handleAiEditGenerate}
                onBack={handleReset}
                isGenerating={isAiEditing}
                result={aiEditResult}
              />
            </div>
          </div>
        )}

        {/* Analyze Style Step (Clone Style only) */}
        {currentStep === "analyze-style" && flowType === "clone-style" && (
          <div className="animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-[var(--text-primary)] mb-3">
                Analyze Reference Style
              </h2>
              <p className="text-[var(--text-secondary)] max-w-xl mx-auto">
                AI will analyze the typography, colors, layout, and overall aesthetic of your reference screenshots.
              </p>
            </div>

            <div className="max-w-4xl mx-auto">
              <StyleAnalyzer
                imageUrls={referenceImages.map(img => img.url)}
                onPromptReady={handleStylePromptReady}
                onBack={() => setCurrentStep("upload")}
              />
            </div>
          </div>
        )}

        {/* Upload Targets Step (Clone Style only) */}
        {currentStep === "upload-targets" && flowType === "clone-style" && (
          <div className="animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-[var(--text-primary)] mb-3">
                Upload Your Screenshots
              </h2>
              <p className="text-[var(--text-secondary)] max-w-xl mx-auto">
                Now upload your app screenshots. The reference style will be applied to these.
              </p>
            </div>

            {/* Show reference preview */}
            <div className="max-w-4xl mx-auto mb-8">
              <div className="card">
                <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
                  Reference Style ({referenceImages.length} image{referenceImages.length > 1 ? 's' : ''})
                </h3>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {referenceImages.map((img, index) => (
                    <div key={img.id} className="flex-shrink-0 w-16 h-28 rounded-lg overflow-hidden border border-[var(--border-color)]">
                      <img src={img.preview} alt={`Reference ${index + 1}`} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => setCurrentStep("upload")}
                  className="mt-2 text-xs text-[var(--accent-primary)] hover:underline"
                >
                  Change references
                </button>
              </div>
            </div>

            <div className="max-w-4xl mx-auto">
              <MultiImageUploader
                images={targetImages}
                onImagesChange={handleTargetImagesChange}
                maxImages={8}
              />
              
              {targetImages.length > 0 && (
                <div className="mt-6 text-center">
                  <button
                    onClick={handleTargetsToConfigure}
                    className="btn-primary"
                  >
                    Continue with {targetImages.length} screenshot{targetImages.length > 1 ? 's' : ''} →
                  </button>
                </div>
              )}
            </div>

            <div className="mt-6 text-center">
              <button
                onClick={() => setCurrentStep("analyze-style")}
                className="text-sm text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              >
                ← Back to style analysis
              </button>
            </div>
          </div>
        )}

        {/* Mockup Builder */}
        {currentStep === "mockup" && flowType === "create-mockup" && rawScreenshotUrl && (
          <div className="animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-[var(--text-primary)] mb-3">
                Design Your Mockup
              </h2>
              <p className="text-[var(--text-secondary)] max-w-xl mx-auto">
                Customize your screenshot with a device frame, background, and text.
              </p>
            </div>

            <MockupBuilder
              screenshotUrl={rawScreenshotUrl}
              onComplete={handleMockupComplete}
              onBack={() => setCurrentStep("upload")}
            />
          </div>
        )}

        {/* Configure Step */}
        {currentStep === "configure" && (
          <div className="animate-fade-in space-y-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-[var(--text-primary)] mb-3">
                Configure Localization
              </h2>
              <p className="text-[var(--text-secondary)] max-w-xl mx-auto">
                {flowType === "create-mockup"
                  ? "Review your mockup and select target languages."
                  : "Enter the text for each screenshot and select target languages."}
              </p>
            </div>

            {/* Reference preview for clone-style */}
            {flowType === "clone-style" && referenceImages.length > 0 && (
              <div className="card mb-6">
                <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
                  Cloning Style From
                </h3>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {referenceImages.map((img, index) => (
                    <div key={img.id} className="flex-shrink-0 w-20 h-36 rounded-lg overflow-hidden border border-[var(--border-color)]">
                      <img src={img.preview} alt={`Reference ${index + 1}`} className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Multi-image: Image selector tabs */}
            {((flowType === "localize-existing" && imagesWithText.length > 1) || (flowType === "clone-style" && targetImages.length > 1)) && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {(flowType === "clone-style" ? targetImages : imagesWithText).map((img, index) => (
                  <button
                    key={img.id}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`
                      flex-shrink-0 flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-all
                      ${currentImageIndex === index
                        ? "bg-[var(--accent-glow)] border-[var(--accent-primary)] text-[var(--accent-primary)]"
                        : "bg-[var(--bg-tertiary)] border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--border-hover)]"
                      }
                    `}
                  >
                    <div className="w-8 h-14 rounded overflow-hidden bg-[var(--bg-secondary)]">
                      <img src={img.preview} alt="" className="w-full h-full object-cover" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium">Screenshot #{index + 1}</div>
                      <div className="text-xs opacity-70">
                        {img.text ? "✓ Text added" : "No text"}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Preview */}
              <div className="lg:col-span-1">
                <div className="sticky top-24">
                  <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4">
                    {flowType === "create-mockup" 
                      ? "Your Mockup" 
                      : `Screenshot #${currentImageIndex + 1}`}
                  </h3>
                  
                  <div className="aspect-[9/19.5] max-h-[500px] rounded-2xl overflow-hidden bg-[var(--bg-secondary)] border border-[var(--border-color)]">
                    {flowType === "create-mockup" ? (
                      imageToLocalize && (
                        <img
                          src={imageToLocalize}
                          alt="Preview"
                          className="w-full h-full object-contain"
                        />
                      )
                    ) : (
                      currentConfigImage && (
                        <img
                          src={currentConfigImage.preview}
                          alt={`Screenshot ${currentImageIndex + 1}`}
                          className="w-full h-full object-contain"
                        />
                      )
                    )}
                  </div>
                  
                  <button
                    onClick={() => setCurrentStep(flowType === "create-mockup" ? "mockup" : "upload")}
                    className="mt-4 text-sm text-[var(--accent-primary)] hover:underline"
                  >
                    ← {flowType === "create-mockup" ? "Edit mockup" : "Change images"}
                  </button>
                </div>
              </div>

              {/* Configuration */}
              <div className="lg:col-span-2 space-y-6">
                {/* Text input */}
                <div className="card">
                  <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4">
                    {flowType === "create-mockup" 
                      ? "Text to Translate" 
                      : `Text for Screenshot #${currentImageIndex + 1}`}
                  </h3>
                  {flowType === "create-mockup" ? (
                    <div className="p-4 bg-[var(--bg-tertiary)] rounded-xl">
                      <p className="text-[var(--text-primary)]">{screenshotText}</p>
                      <p className="text-xs text-[var(--text-muted)] mt-2">
                        This text will be translated to all selected languages.
                      </p>
                    </div>
                  ) : flowType === "clone-style" ? (
                    currentConfigImage && (
                      <>
                        <TextInput
                          value={currentConfigImage.text}
                          onChange={(text) => handleTargetTextChange(currentConfigImage.id, text)}
                        />
                        <p className="text-xs text-[var(--text-muted)] mt-2">
                          Enter the text you want to appear on this screenshot. The reference style will be applied.
                        </p>
                      </>
                    )
                  ) : (
                    currentConfigImage && (
                      <>
                        <TextInput
                          value={currentConfigImage.text}
                          onChange={(text) => handleImageTextChange(currentConfigImage.id, text)}
                        />
                        <p className="text-xs text-[var(--text-muted)] mt-2">
                          Enter the English text that appears in this screenshot.
                        </p>
                      </>
                    )
                  )}
                </div>

                {/* Text status for all images (multi-image only) */}
                {((flowType === "localize-existing" && imagesWithText.length > 1) || (flowType === "clone-style" && targetImages.length > 1)) && (
                  <div className="card">
                    <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4">
                      Text Status
                    </h3>
                    <div className="space-y-2">
                      {(flowType === "clone-style" ? targetImages : imagesWithText).map((img, index) => (
                        <div 
                          key={img.id}
                          className={`
                            flex items-center justify-between p-3 rounded-lg
                            ${img.text ? "bg-green-500/10" : "bg-yellow-500/10"}
                          `}
                        >
                          <span className="text-sm text-[var(--text-secondary)]">
                            Screenshot #{index + 1}
                          </span>
                          {img.text ? (
                            <span className="text-xs text-green-500 flex items-center gap-1">
                              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                              Text added
                            </span>
                          ) : (
                            <button
                              onClick={() => setCurrentImageIndex(index)}
                              className="text-xs text-yellow-500 hover:underline"
                            >
                              Add text →
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Language selection */}
                <div className="card">
                  <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4">
                    Target Languages
                  </h3>
                  <LanguageSelector
                    selectedLanguages={selectedLanguages}
                    onSelectionChange={setSelectedLanguages}
                  />
                </div>

                {/* Generate button */}
                <div className="flex items-center justify-between p-4 bg-[var(--bg-secondary)] rounded-2xl border border-[var(--border-color)]">
                  <div>
                    <p className="text-[var(--text-primary)] font-medium">
                      Ready to generate?
                    </p>
                    <p className="text-sm text-[var(--text-muted)]">
                      {flowType === "create-mockup" 
                        ? `${selectedLanguages.length} languages selected`
                        : flowType === "clone-style"
                        ? `${targetImages.length} images × ${selectedLanguages.length} languages = ${targetImages.length * selectedLanguages.length} screenshots`
                        : `${imagesWithText.length} images × ${selectedLanguages.length} languages = ${imagesWithText.length * selectedLanguages.length} screenshots`
                      }
                    </p>
                    {!allImagesHaveText && (flowType === "localize-existing" || flowType === "clone-style") && (
                      <p className="text-sm text-yellow-500 mt-1">
                        ⚠️ Some images don&apos;t have text yet
                      </p>
                    )}
                  </div>
                  <button
                    onClick={handleStartGeneration}
                    disabled={!canGenerate}
                    className="btn-primary"
                  >
                    Generate Screenshots
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Generation Progress */}
        {currentStep === "generate" && (
          <div className="animate-fade-in">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-[var(--text-primary)] mb-3">
                {isGenerating ? "Generating Screenshots..." : "Generation Complete"}
              </h2>
              <p className="text-[var(--text-secondary)] max-w-xl mx-auto">
                {isGenerating
                  ? `Processing ${jobs.length} screenshots...`
                  : "Your screenshots are ready! Download them individually or all at once."}
              </p>
            </div>

            {/* Image tabs for multi-image */}
            {totalImages > 1 && (
              <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
                {Array.from({ length: totalImages }).map((_, index) => {
                  const imageJobs = jobs.filter(j => j.imageIndex === index);
                  const completed = imageJobs.filter(j => j.status === "completed").length;
                  const total = imageJobs.length;
                  
                  return (
                    <button
                      key={index}
                      onClick={() => setCurrentImageIndex(index)}
                      className={`
                        flex-shrink-0 px-4 py-2 rounded-lg border text-sm transition-all
                        ${currentImageIndex === index
                          ? "bg-[var(--accent-glow)] border-[var(--accent-primary)] text-[var(--accent-primary)]"
                          : "bg-[var(--bg-tertiary)] border-[var(--border-color)] text-[var(--text-secondary)] hover:border-[var(--border-hover)]"
                        }
                      `}
                    >
                      Screenshot #{index + 1}
                      <span className="ml-2 text-xs opacity-70">
                        ({completed}/{total})
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <GenerationProgress
              jobs={currentImageJobs}
              onRetry={handleRetry}
              onDownload={handleDownload}
              onDownloadAll={handleDownloadAll}
            />

            {/* Download all for all images */}
            {!isGenerating && totalImages > 1 && (
              <div className="mt-6 p-4 bg-[var(--bg-secondary)] rounded-2xl border border-[var(--border-color)] flex items-center justify-between">
                <div>
                  <p className="text-[var(--text-primary)] font-medium">
                    Download All Screenshots
                  </p>
                  <p className="text-sm text-[var(--text-muted)]">
                    {jobs.filter(j => j.status === "completed").length} of {jobs.length} completed
                  </p>
                </div>
                <button
                  onClick={handleDownloadAll}
                  disabled={jobs.filter(j => j.status === "completed").length === 0}
                  className="btn-primary"
                >
                  Download All ({jobs.filter(j => j.status === "completed").length})
                </button>
              </div>
            )}

            {!isGenerating && (
              <div className="mt-8 text-center space-x-4">
                <button
                  onClick={() => {
                    setJobs([]);
                    setCurrentStep("configure");
                  }}
                  className="btn-secondary"
                >
                  ← Back
                </button>
                <button
                  onClick={handleReset}
                  className="btn-secondary"
                >
                  Start New Project
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="mt-auto py-6 border-t border-[var(--border-color)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-[var(--text-muted)]">
            Joyolabs Storefront Generator • Made with ♡ by Alperen
          </p>
        </div>
      </footer>
      </main>
  );
}
