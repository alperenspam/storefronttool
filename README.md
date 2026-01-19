# 🚀 Joyolabs Storefront Generator

AI-powered App Store screenshot generator and localizer. Create beautiful mockups, localize existing screenshots to 39+ languages, clone styles from reference images, and edit with custom AI prompts.

![Next.js](https://img.shields.io/badge/Next.js-15-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8)
![fal.ai](https://img.shields.io/badge/fal.ai-Nano%20Banana-orange)
![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4o-green)

## ✨ Features

### 1. 🎨 Create Mockup
Upload a raw app screenshot and design a beautiful mockup with:
- iPhone device frame
- Custom gradient backgrounds
- Headline text overlay

### 2. 🌍 Localize Existing
Batch localize up to 8 screenshots at once:
- Individual text input per image
- Support for 39 languages
- RTL language support (Arabic, Hebrew)
- App Store ready dimensions (1242x2688)

### 3. 🎭 Clone Style
Upload reference screenshots to clone their style:
- AI-powered style analysis (GPT-4o Vision)
- Extracts fonts, colors, layouts
- Generates matching prompts
- Apply style to new screenshots

### 4. ✏️ Edit with AI
Full control with custom prompts and up to 3 images:
- Use `@img1`, `@img2`, `@img3` tags to reference images
- Write any custom prompt
- AI understands context from multiple images
- Perfect for complex edits

## 🛠️ Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS 4
- **AI Image Generation:** [fal.ai](https://fal.ai) (Nano Banana Pro)
- **AI Style Analysis:** OpenAI GPT-4o Vision
- **Image Processing:** Sharp
- **Icons:** Lucide React

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/alperenspam/storefronttool.git
cd storefronttool

# Install dependencies
npm install

# Create environment file
cp .env.example .env.local

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🔑 Environment Variables

Create a `.env.local` file in the root directory with the following keys:

```env
# Required: fal.ai API Key for image generation
# Get it from: https://fal.ai/dashboard/keys
FAL_KEY=your_fal_api_key_here

# Required: OpenAI API Key for style analysis (Clone Style feature)
# Get it from: https://platform.openai.com/api-keys
OPENAI_API_KEY=your_openai_api_key_here
```

### Getting API Keys

| Service | Purpose | Get Key |
|---------|---------|---------|
| **fal.ai** | AI image generation (Nano Banana Pro) | [fal.ai/dashboard/keys](https://fal.ai/dashboard/keys) |
| **OpenAI** | Style analysis with GPT-4o Vision | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) |

## 🚀 Deployment (Vercel)

1. Push your code to GitHub
2. Import project in [Vercel](https://vercel.com)
3. Add environment variables in Vercel Dashboard:
   - `FAL_KEY`
   - `OPENAI_API_KEY`
4. Deploy!

```bash
# Or deploy with Vercel CLI
npm i -g vercel
vercel
```

## 📁 Project Structure

```
storefrontgen/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── analyze-style/   # GPT-4o style analysis
│   │   │   ├── edit-ai/         # Custom AI editing
│   │   │   ├── generate/        # Image generation
│   │   │   ├── translate/       # Text translation
│   │   │   └── upload/          # Image upload to fal.ai
│   │   ├── globals.css          # Global styles & theme
│   │   ├── layout.tsx           # Root layout
│   │   └── page.tsx             # Main page
│   ├── components/
│   │   ├── AIEditor.tsx         # Edit with AI component
│   │   ├── ImageUploader.tsx    # Single image upload
│   │   ├── MultiImageUploader.tsx # Multi-image upload
│   │   ├── StyleAnalyzer.tsx    # Style analysis UI
│   │   └── ...
│   └── lib/
│       ├── languages.ts         # Supported languages
│       └── translations.ts      # UI translations
├── public/
│   └── joyolabs-logo (1).png    # Logo
├── .env.local                   # Environment variables (create this)
├── package.json
└── README.md
```

## 🎯 App Store Dimensions

All generated images are optimized for iOS App Store:
- **Resolution:** 1242 x 2688 pixels
- **Aspect Ratio:** ~1:2.16
- **Format:** JPEG (90% quality)

## 🌐 Supported Languages

Arabic, Chinese (Simplified & Traditional), Czech, Danish, Dutch, English, Finnish, French, German, Greek, Hebrew, Hindi, Hungarian, Indonesian, Italian, Japanese, Korean, Malay, Norwegian, Polish, Portuguese, Romanian, Russian, Slovak, Spanish, Swedish, Thai, Turkish, Ukrainian, Vietnamese, and more...

## 📄 License

MIT License - feel free to use this project for your own purposes.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

Made with ♡ by Alperen
