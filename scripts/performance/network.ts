import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";

export type NetworkEvent = {
	method: string;
	params: {
		requestId: string;
		type?: string;
		request?: { url: string };
		initiator?: { type: string };
		response?: {
			status: number;
			fromDiskCache?: boolean;
			fromServiceWorker?: boolean;
		};
		dataLength?: number;
		encodedDataLength?: number;
	};
};

export function networkSample(origin: string) {
	let lastActivity = performance.now();
	let invalid = false;
	const requests = new Map<
		string,
		{ type?: string; favicon: boolean; decoded: number; transferred?: number }
	>();
	return {
		record({ method, params }: NetworkEvent) {
			const { requestId } = params;
			if (
				method === "Network.webSocketCreated" ||
				method === "Network.webTransportCreated"
			)
				invalid = true;
			if (method === "Network.requestWillBeSent" && params.request) {
				const url = new URL(params.request.url);
				if (["data:", "blob:"].includes(url.protocol)) return;
				invalid ||=
					url.origin !== origin ||
					Boolean(url.search) ||
					requests.has(requestId);
				requests.set(requestId, {
					type: params.type,
					favicon:
						url.pathname === "/favicon.svg" &&
						params.type === "Other" &&
						params.initiator?.type === "other",
					decoded: 0,
				});
				lastActivity = performance.now();
				return;
			}
			const request = requests.get(requestId);
			if (!request) return;
			if (method === "Network.responseReceived" && params.response) {
				const { status, fromDiskCache, fromServiceWorker } = params.response;
				invalid ||=
					status !== 200 || Boolean(fromDiskCache || fromServiceWorker);
				request.type = params.type;
			} else if (method === "Network.dataReceived") {
				request.decoded += params.dataLength ?? 0;
			} else if (method === "Network.loadingFinished") {
				request.transferred = params.encodedDataLength;
				lastActivity = performance.now();
			} else if (
				method === "Network.loadingFailed" ||
				method === "Network.requestServedFromCache"
			) {
				invalid = true;
			}
		},
		snapshot() {
			assert(!invalid, "Network policy or response failed");
			const totals = {
				requests: requests.size,
				faviconRequests: 0,
				transferBytes: 0,
				scriptBytes: 0,
				indexBytes: 0,
			};
			for (const { type, favicon, decoded, transferred } of requests.values()) {
				assert(transferred !== undefined, "Incomplete network sample");
				totals.transferBytes += transferred;
				if (favicon) totals.faviconRequests++;
				if (type === "Script") totals.scriptBytes += decoded;
				if (type === "Document") totals.indexBytes += decoded;
			}
			return totals;
		},
		async settle(quietFrom = lastActivity) {
			const started = performance.now();
			do {
				assert(!invalid, "Network policy or response failed");
				if (
					performance.now() - Math.max(lastActivity, quietFrom) >= 600 &&
					[...requests.values()].every(
						({ transferred }) => transferred !== undefined,
					)
				)
					return;
				await wait(50);
			} while (performance.now() - started < 20_000);
			throw new Error("Network did not settle");
		},
	};
}
