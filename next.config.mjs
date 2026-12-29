/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
  outputFileTracingIncludes: {
    "/api/redeem/download": ["./private/vellora-hotel-booking-v1.0.zip"],
  },
};
export default nextConfig;
