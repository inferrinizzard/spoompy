import { createVanillaExtractPlugin } from "@vanilla-extract/next-plugin";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	allowedDevOrigins: ["127.0.0.1"],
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
				hostname: "image-cdn-*.spotifycdn.com",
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

const withVanillaExtract = createVanillaExtractPlugin({
	unstable_turbopack: { mode: "auto" },
});

export default withVanillaExtract(nextConfig);
