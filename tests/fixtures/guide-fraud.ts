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
			],
		},
		{
			title: "Ya bloqueé mi tarjeta",
			steps: [
				{
					action:
						"Presenta un reclamo formal por los cargos que no reconoces ante la entidad que emitió tu tarjeta.",
					appliesTo: "Si hasta ahora solo pediste el bloqueo.",
					primarySources: [
						{ ...sernac, section: "¿Qué hacer ante un fraude? · 2. Reclama" },
					],
				},
				{
					action:
						"Guarda el número de recepción del aviso con la fecha y la hora.",
					appliesTo: "Si la entidad te entregó ese comprobante.",
					primarySources: [
						{ ...fraud, section: "Importante · Número de recepción" },
					],
				},
				{
					action:
						"Consulta en el SERNAC cómo hacer la denuncia y entregar el comprobante a la entidad.",
					appliesTo:
						"Si hubo operaciones que no autorizaste. El bloqueo por sí solo no es una denuncia.",
					primarySources: [
						{
							...fraud,
							section: "¿Qué hacer ante un fraude? · Denuncia y comprobante",
						},
					],
				},
			],
		},
		{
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
