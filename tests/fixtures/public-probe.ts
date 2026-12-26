// Disposable endpoint for inspecting the entire public representation.
import {
	getPublicRegistry,
	type PublicRegistry,
} from "../../src/registry/public";

export async function GET() {
	const registry: PublicRegistry = await getPublicRegistry();
	return Response.json(registry);
}
