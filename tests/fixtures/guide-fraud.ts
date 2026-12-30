import type { Guide } from "../../src/domain/guides.ts";

const checkedOn = "2026-12-29";
const sernac = {
	authority: "Servicio Nacional del Consumidor (SERNAC)",
	title: "Especial Ley de Fraude",
	url: "https://www.sernac.cl/portal/604/w3-propertyname-791.html",
	checkedOn,
};
const fraud = {
	...sernac,
	title: "¿Qué hacer ante un fraude?",
	url: "https://www.sernac.cl/portal/604/w3-propertyvalue-67674.html",
};
const alert = {
	...sernac,
	section: "¿Qué hacer ante un fraude? · 1. Avisa y bloquea",
};
const cmf = {
	authority: "Comisión para el Mercado Financiero (CMF)",
	title: "Protégete de los fraudes financieros",
	url: "https://www.cmfchile.cl/educa/621/w3-article-52008.html",
	checkedOn,
};

export default {
	title: "Fraude y cargos desconocidos",
	path: "/guias/fraude-financiero/",
	scope:
		"Qué hacer si sospechas un fraude con tu tarjeta o ves un cobro que no reconoces.",
	situations: [
		{
			id: "cargo-desconocido",
			title: "Sospecho un fraude o veo un cargo desconocido",
			steps: [
				{
					action:
						"Avisa de inmediato a la entidad que emitió tu tarjeta por su aplicación oficial o por teléfono.",
					appliesTo:
						"Si llamas, usa el número del sitio oficial de la entidad.",
					primarySources: [
						{
							...alert,
							section: `${alert.section}; Angler Phishing · Recomendaciones Clave`,
						},
						{ ...fraud, section: "¿Qué hacer ante un fraude? · Primer paso" },
					],
				},
				{
					action: "Pide el bloqueo de la tarjeta afectada.",
					appliesTo: "En ese mismo contacto con la entidad.",
					primarySources: [alert],
				},
				{
					action:
						"Pide y guarda el número o código de recepción del aviso, con la fecha y la hora.",
					appliesTo:
						"Si no te lo entregan, sigue con el reclamo sin esperar ese código.",
					primarySources: [
						{ ...fraud, section: "Importante · Número de recepción" },
						{
							...sernac,
							section:
								"¿Qué hacer ante un fraude? · 3. Entrega tu comprobante · Importante",
						},
					],
				},
			],
		},
		{
			id: "tarjeta-bloqueada",
			title: "Ya bloqueé mi tarjeta",
			steps: [
				{
					action:
						"Reclama cuanto antes los cargos que no reconoces ante la entidad que emitió tu tarjeta.",
					appliesTo:
						"El bloqueo no reemplaza el reclamo formal. Revisa el plazo para reclamar en el paso 2 del especial del SERNAC.",
					primarySources: [
						{
							...sernac,
							section: "¿Qué hacer ante un fraude? · 2. Reclama",
							inlineLabel: "paso 2 del especial del SERNAC",
						},
					],
				},
				{
					action:
						"Haz la denuncia ante Carabineros, la PDI, el Ministerio Público o un tribunal con competencia penal.",
					appliesTo:
						"Si hubo operaciones que no autorizaste. Una constancia no reemplaza la denuncia.",
					primarySources: [
						{ ...sernac, section: "¿Qué hacer ante un fraude? · 2. Reclama" },
					],
				},
				{
					action:
						"Entrega de inmediato el comprobante de la denuncia a la entidad financiera.",
					appliesTo:
						"Es distinto del código del aviso. Consulta en el paso 3 del especial del SERNAC el plazo de entrega y qué pasa si se vence.",
					primarySources: [
						{
							...sernac,
							section: "¿Qué hacer ante un fraude? · 3. Entrega tu comprobante",
							inlineLabel: "paso 3 del especial del SERNAC",
						},
					],
				},
			],
		},
		{
			id: "respuesta-del-emisor",
			title: "Tengo problemas con la respuesta de la entidad",
			steps: [
				{
					action: "Ingresa un reclamo en el Portal del Consumidor del SERNAC.",
					appliesTo: "Para reclamar en línea con ClaveÚnica o Clave SERNAC.",
					primarySources: [{ ...fraud, section: "Reclamos" }],
				},
			],
		},
		{
			id: "prevencion",
			title: "Quiero prevenir fraudes",
			steps: [
				{
					action: "Escribe la dirección oficial de tu banco en el navegador.",
					appliesTo: "En vez de abrir el enlace de un mensaje.",
					primarySources: [
						{
							...cmf,
							section: "Advertencias sobre Seguridad de la información",
						},
					],
				},
				{
					action: "Activa las notificaciones de compras con tu tarjeta.",
					appliesTo: "Si tu banco ofrece alertas por cada compra.",
					primarySources: [{ ...cmf, section: "Advertencias sobre Crédito" }],
				},
			],
		},
	],
	relatedPaths: [
		"/guias/que-hacer-ante-una-filtracion/",
		"/guias/recuperar-proteger-cuentas/",
	],
} satisfies Pick<
	Guide,
	"title" | "path" | "scope" | "situations" | "relatedPaths"
>;
