import path from "node:path";

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: path.resolve("."),
  serverExternalPackages: ["pdfkit"],
  outputFileTracingIncludes: {
    "/api/v3/pdf-lead": ["./public/images/shacho-karte-logo.png","./node_modules/@expo-google-fonts/noto-sans-jp/400Regular/NotoSansJP_400Regular.ttf"]
  }
};

export default nextConfig;
