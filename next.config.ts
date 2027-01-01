import type { NextConfig } from 'next';

// What the assistant's voice reads from the disk; Next.js can't tell it from the code. Only these
// files of ONNX Runtime: a function on Vercel may weigh 250 MB, and the voice takes most of it.
const VOICE_FILES = [
  './voice/*',
  './src/lib/assistant/voice/stress-uk.br',
  './node_modules/onnxruntime-node/bin/napi-v6/linux/x64/libonnxruntime.so.1',
  './node_modules/onnxruntime-node/bin/napi-v6/linux/x64/onnxruntime_binding.node',
];

// Built and served by Vercel (no static export): pages are prerendered at build time,
// and proxy.ts keeps English URLs prefix-free.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The two routes that speak; other routes would only get heavier.
  outputFileTracingIncludes: {
    '/api/assistant/route': VOICE_FILES,
    '/api/assistant/intro/*/route': VOICE_FILES,
  },
  // 90 is for the small project thumbnails (archive rows, archive link), which look soft at 75.
  images: { qualities: [75, 90] },
  experimental: {
    // [lang] is the root layout, so unmatched URLs need app/global-not-found.tsx for a styled 404.
    globalNotFound: true,
  },
};

export default nextConfig;
