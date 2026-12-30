export type LoadSample = {
	transferBytes: number;
	requests: number;
	jsBytes: number;
	loadMs: number;
};

export type SearchSample = LoadSample & {
	indexBytes: number;
	queryRequests: number;
	resultMs: number;
};

type Summary = Record<string, { median: number; min: number; max: number }>;

export function summarize(samples: LoadSample[] | SearchSample[]): Summary {
	if (!samples.length) throw new Error("No samples");
	return Object.fromEntries(
		Object.keys(samples[0]).map((metric) => {
			const values = samples.map(
				(sample) => (sample as SearchSample)[metric as keyof SearchSample],
			);
			if (!values.every((value) => Number.isFinite(value) && value >= 0))
				throw new Error(`Invalid sample: ${metric}`);
			values.sort((a, b) => a - b);
			const middle = Math.floor(values.length / 2);
			return [
				metric,
				{
					median:
						values.length % 2
							? values[middle]
							: (values[middle - 1] + values[middle]) / 2,
					min: values[0],
					max: values[values.length - 1],
				},
			];
		}),
	);
}

export function violations(
	label: string,
	summary: Summary,
	limits: LoadSample | SearchSample,
) {
	return Object.entries(limits).flatMap(([metric, limit]) => {
		const entry = summary[metric];
		if (!entry || !Number.isFinite(entry.max) || entry.min < 0)
			return [`${label}: falta una medición válida de ${metric}`];
		const observed = metric.endsWith("Ms") ? entry.median : entry.max;
		return observed > limit
			? [`${label}: ${metric} ${observed.toFixed(2)} > ${limit}`]
			: [];
	});
}

export const readingBudget = {
	transferBytes: 80_000,
	requests: 8,
	jsBytes: 8_000,
	loadMs: 2000,
};

export const searchBudgets = {
	2: {
		...readingBudget,
		indexBytes: 40_000,
		queryRequests: 0,
		resultMs: 250,
	},
	300: {
		...readingBudget,
		transferBytes: 100_000,
		loadMs: 3500,
		indexBytes: 800_000,
		queryRequests: 0,
		resultMs: 500,
	},
	3000: {
		...readingBudget,
		transferBytes: 200_000,
		loadMs: 12000,
		indexBytes: 7_500_000,
		queryRequests: 0,
		resultMs: 2000,
	},
} satisfies Record<number, SearchSample>;
