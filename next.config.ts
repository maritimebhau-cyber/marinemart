import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: '/subadmin/login', destination: '/subadmin', permanent: true },
      { source: '/superadmin/login', destination: '/superadmin', permanent: true },
    ];
  },
};

export default nextConfig;
