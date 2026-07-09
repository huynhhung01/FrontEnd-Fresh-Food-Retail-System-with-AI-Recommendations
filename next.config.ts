import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  webpack: (config, { isServer }) => {
    // Suppress Ant Design v5 React 19 compatibility warning
    config.ignoreWarnings = [
      ...(config.ignoreWarnings || []),
      {
        module: /node_modules\/antd\//,
        message: /antd.*React/,
      },
    ];
    return config;
  },
};

export default nextConfig;
