import { getViteConfig } from "astro/config";
import "vitest/config";

export default getViteConfig({
	test: {
		coverage: {
			provider: "v8",
			include: ["src/**/*.{astro,js,ts}"],
			reporter: ["text", "lcovonly"],
		},
	},
});
