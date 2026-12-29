import type { Guide } from "../../src/domain/guides.ts";

const checkedOn = "2026-12-29";
const afterClick = {
	authority: "Agencia Nacional de Ciberseguridad",
	title: "Ciberconsejos | ¿Y si ya hice clic?",
	url: "https://www.anci.gob.cl/ciberconsejos/ciberconsejos-y-si-ya-hice-clic/",
	checkedOn,
};
const banking = {
	...afterClick,
	section: "Si ingresaste tus datos bancarios",
};
const payments = {
	authority: "Servicio Nacional del Consumidor (SERNAC)",
	title: "¿Qué hacer ante un fraude?",
	url: "https://www.sernac.cl/portal/604/w3-propertyvalue-67674.html",
	section: "Medios de pago, aviso a la empresa financiera y canales de bloqueo",
	checkedOn,
};
const password = {
	...afterClick,
	section: "Si ingresaste tu clave de alguna cuenta",
};

export default {
	title: "Primeros pasos ante una filtración",
	path: "/guias/que-hacer-ante-una-filtracion/",
	scope:
		"Qué hacer si recibiste un aviso de filtración o entregaste información en un sitio sospechoso.",
	situations: [
		{
			title: "Recibí un aviso y no sé si me afecta",
			steps: [
				{
					action:
						"Consulta a la organización en su sitio oficial, sin abrir los enlaces del mensaje.",
					appliesTo:
						"Si dudas del aviso o no sabes qué información pudo quedar expuesta.",
					primarySources: [
						{
							authority: "National Cyber Security Centre (Reino Unido)",
							title: "Data breaches: guidance for individuals and families",
							url: "https://www.ncsc.gov.uk/guidance/data-breaches",
							section: "Actions to take following a breach, punto 1",
							checkedOn,
						},
					],
				},
			],
		},
		{
			title: "Abrí un enlace sospechoso",
			steps: [
				{
					action: "Cierra la página sin ingresar datos ni descargar archivos.",
					appliesTo: "Si abriste el sitio pero no entregaste información.",
					primarySources: [
						{
							authority: "Google Chrome",
							title: "Administra las advertencias sobre sitios no seguros",
							url: "https://support.google.com/chrome/answer/99020?hl=es-419",
							section:
								"Recibe advertencias sobre sitios inseguros y Qué significan las advertencias de sitios no seguros",
							checkedOn,
						},
					],
				},
				{
					action: "Ejecuta un análisis completo con tu antivirus.",
					appliesTo: "Si usaste un computador con antivirus instalado.",
					primarySources: [
						{
							authority: "National Cyber Security Centre (Reino Unido)",
							title: "Phishing scams: If you've shared sensitive information",
							url: "https://www.ncsc.gov.uk/collection/phishing-scams/what-to-do",
							section:
								"You opened a link on your computer, or followed instructions to install software",
							checkedOn,
						},
					],
				},
			],
		},
		{
			title: "Entregué datos de pago",
			steps: [
				{
					action:
						"Avisa de inmediato a la entidad que emitió tu tarjeta o administra tu cuenta bancaria.",
					appliesTo:
						"Esto incluye las tarjetas de prepago. Llama al número de emergencias del sitio oficial de la entidad, sin seguir enlaces del mensaje.",
					primarySources: [
						payments,
						banking,
						{
							authority: "Agencia Nacional de Ciberseguridad",
							title:
								"Ciberconsejos | El fraude de la cuenta bancaria bloqueada",
							url: "https://www.anci.gob.cl/ciberconsejos/ciberconsejos-el-fraude-de-la-cuenta-bancaria-bloqueada/",
							section: "Párrafo final sobre el teléfono de emergencias",
							checkedOn,
						},
					],
				},
				{
					action: "Pide el bloqueo de la tarjeta o cuenta afectada.",
					appliesTo: "Durante ese mismo contacto con la entidad.",
					primarySources: [payments, banking],
				},
				{
					action: "Cambia la clave desde el sitio oficial de la entidad.",
					appliesTo: "Si también entregaste tu clave.",
					primarySources: [password],
				},
				{
					action:
						"Guarda una copia del correo o mensaje de texto sin difundirlo.",
					appliesTo: "Si hubo fraude y ya avisaste a la entidad.",
					primarySources: [
						{
							authority: "Canadian Anti-Fraud Centre (Canadá)",
							title: "What to do if you're a victim of fraud",
							url: "https://antifraudcentre-centreantifraude.ca/scams-fraudes/victim-victime-eng.htm",
							section: "Collect your thoughts",
							checkedOn,
						},
					],
				},
			],
		},
		{
			title: "Entregué una clave",
			steps: [
				{
					action:
						"Cambia de inmediato la clave desde el sitio oficial del servicio.",
					appliesTo: "Si aún puedes entrar a tu cuenta.",
					primarySources: [password],
				},
				{
					action: "Cambia la clave en cada cuenta donde la repetiste.",
					appliesTo: "Usa una clave distinta para cada servicio.",
					primarySources: [password],
				},
			],
		},
	],
	relatedPaths: [
		"/guias/recuperar-proteger-cuentas/",
		"/guias/fraude-financiero/",
	],
} satisfies Pick<
	Guide,
	"title" | "path" | "scope" | "situations" | "relatedPaths"
>;
