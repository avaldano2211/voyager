import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // Address that trips had in the first version.
      { source: "/viaje/:id", destination: "/viaje?id=:id", permanent: false },
    ];
  },
};

export default nextConfig;
