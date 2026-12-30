const stages = [
	"startup",
	"chrome",
	"socket",
	"create-target",
	"attach-target",
	"routes",
	"navigation",
	"content",
	"accessibility",
	"layout",
	"screenshot",
	"skip-link",
	"incident-link",
	"destinations",
	"fragments",
	"theme",
	"filters",
	"no-script",
	"details",
	"guide-navigation",
] as const;

export function checkpoint(stage: (typeof stages)[number]) {
	if (process.env.BRECHAS_BROWSER_PROGRESS === "1")
		console.log(`browser-step:${stage}`);
}

export function browserProgress() {
	let current: (typeof stages)[number] = "startup";
	let views = 0;
	return {
		record(line: string) {
			const stage = stages.find((name) => line === `browser-step:${name}`);
			if (!stage) return;
			current = stage;
			if (stage === "navigation") views++;
		},
		describe: () => `stage=${current}, views started=${views}`,
	};
}
