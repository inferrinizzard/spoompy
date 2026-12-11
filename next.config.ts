import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	compiler: {
		styledComponents: true,
	},
	images: {
		remotePatterns: [
			{
				protocol: "https",
				hostname: "i.scdn.co",
				port: "",
				pathname: "/image/**",
			},
			{
				protocol: "https",
				hostname: "mosaic.scdn.co",
				port: "",
				pathname: "/**",
			},
		],
	},
	env: {
		mock: "true",
	},
};

export default nextConfig;
