import type { Guide } from "../../src/domain/guides.ts";

const checkedOn = "2026-12-29";
const malware = {
	authority: "National Cyber Security Centre (Nueva Zelanda)",
	title: "Remove malware from your device",
	url: "https://www.ownyouronline.govt.nz/personal/get-protected/guides/removing-malware-from-your-device/",
	checkedOn,
};
const malwareTypes = {
	authority: malware.authority,
	title: "Malware",
	url: "https://www.ownyouronline.govt.nz/personal/know-the-risks/common-risks-and-threats/malware/",
	checkedOn,
};
const scan = {
	authority: "National Cyber Security Centre (Reino Unido)",
	title: "Phishing scams: If you've shared sensitive information",
	url: "https://www.ncsc.gov.uk/collection/phishing-scams/what-to-do",
	section:
		"You opened a link on your computer, or followed instructions to install software",
	checkedOn,
};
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
const apple = {
	authority: "Apple",
	title:
		"Reconoce y evita las trampas de ingeniería social, como mensajes de suplantación de identidad (phishing), llamadas de soporte técnico falsas y otras estafas",
	url: "https://support.apple.com/es-cl/102568",
	checkedOn,
};
const appleRecovery = {
	authority: "Apple",
	title: "Qué hacer si crees que tu cuenta de Apple está en riesgo",
	url: "https://support.apple.com/es-cl/102560",
	checkedOn,
};
const googleRecovery = {
	authority: "Google",
	title: "Cómo proteger una Cuenta de Google hackeada o vulnerada",
	url: "https://support.google.com/accounts/answer/6294825?hl=es-419",
	checkedOn,
};

export default {
	title: "Primeros pasos ante una filtración",
	path: "/guias/que-hacer-ante-una-filtracion/",
	scope:
		"Qué hacer ante un aviso de filtración o un enlace sospechoso. Si entregaste datos de pago o un código para autorizar una compra, avisa primero al emisor.",
	situations: [
		{
			id: "aviso-de-filtracion",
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
			id: "enlace-sospechoso",
			title: "Abrí un enlace sospechoso",
			steps: [
				{
					action: "Cierra la pestaña sin interactuar con la página.",
					appliesTo:
						"Si solo hiciste clic, sin descargar archivos, instalar nada, dar permisos ni entregar datos o códigos.",
					primarySources: [
						{
							...apple,
							section:
								"Si en el navegador web aparecen ventanas emergentes molestas",
						},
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
					appliesTo:
						"Si abriste el enlace en un computador con antivirus, aunque no hayas descargado nada.",
					primarySources: [scan],
				},
			],
		},
		{
			id: "archivo-descargado",
			title: "Descargué un archivo sospechoso, pero no lo abrí",
			steps: [
				{
					action: "No abras el archivo sospechoso.",
					appliesTo:
						"Si se descargó un archivo que no esperabas, incluso un documento o un PDF.",
					primarySources: [
						{
							authority: "Apple",
							title: "Descargar elementos de la web usando Safari en la Mac",
							url: "https://support.apple.com/es-mx/guide/safari/sfri40598/mac",
							section:
								"Aviso «Importante» sobre descargas que contienen software",
							checkedOn,
						},
						{
							...malwareTypes,
							section: "Common types of malware: Trojans",
						},
					],
				},
			],
		},
		{
			id: "archivo-abierto",
			title:
				"Abrí un archivo sospechoso, ejecuté un programa o instalé una aplicación",
			steps: [
				{
					action: "Desconecta de internet el dispositivo afectado.",
					appliesTo: "Si sospechas que el dispositivo se infectó.",
					primarySources: [
						{ ...malware, section: "Disconnect the device from the internet" },
					],
				},
				{
					action:
						"Cambia las claves de tus cuentas desde otro dispositivo de confianza.",
					appliesTo:
						"Si sospechas que tus claves quedaron expuestas. Algunos programas espía registran lo que escribes.",
					primarySources: [
						password,
						{ ...malwareTypes, section: "Spyware and adware" },
					],
				},
				{
					action: "Ejecuta un análisis completo con tu antivirus.",
					appliesTo:
						"Si usas un computador con antivirus. Un análisis sin alertas no descarta una infección.",
					primarySources: [scan, { ...malware, section: "What is malware?" }],
				},
				{
					action:
						"Sigue las indicaciones del antivirus para eliminar la amenaza.",
					appliesTo: "Si el análisis detectó un programa malicioso.",
					primarySources: [scan],
				},
				{
					action: "Pide ayuda a un servicio técnico de confianza.",
					appliesTo:
						"Si el antivirus no pudo eliminar la amenaza o aún sospechas que el dispositivo está infectado.",
					primarySources: [
						{
							authority: scan.authority,
							title: "How to recover an infected device",
							url: "https://www.ncsc.gov.uk/guidance/hacked-device-action-to-take",
							section:
								"2. Try and fix the infection: If you are using a PC or laptop",
							checkedOn,
						},
						{ ...malware, section: "After the device is cleaned" },
					],
				},
			],
		},
		{
			id: "permisos-y-extensiones",
			title: "Instalé una extensión o di permisos a una aplicación",
			steps: [
				{
					action:
						"Desactiva la extensión en Más > Extensiones > Administrar extensiones.",
					appliesTo:
						"Si instalaste una extensión sospechosa en Chrome en tu computador.",
					primarySources: [
						{
							authority: "Google Chrome",
							title: "Cómo instalar y administrar extensiones",
							url: "https://support.google.com/chrome/answer/2664769?hl=es-419",
							section: "Cómo administrar tus extensiones: activar o desactivar",
							checkedOn,
						},
					],
				},
				{
					action:
						"En las aplicaciones vinculadas a tu Cuenta de Google, elige «Ver detalles», «Quitar acceso» y «Confirmar».",
					appliesTo:
						"Si autorizaste a una aplicación sospechosa a acceder a datos de esa cuenta.",
					primarySources: [
						{
							authority: "Google",
							title:
								"Administra las vinculaciones entre tu Cuenta de Google y otros desarrolladores",
							url: "https://support.google.com/accounts/answer/13533235?hl=es-419",
							section:
								"Cómo compartir el acceso a tu Cuenta de Google con una app de un desarrollador que no sea de Google",
							checkedOn,
						},
					],
				},
			],
		},
		{
			id: "datos-de-pago",
			title: "Entregué datos o un código de pago",
			steps: [
				{
					action:
						"Avisa de inmediato al emisor de tu tarjeta o a la entidad que administra tu cuenta. Usa el teléfono de emergencias de su sitio oficial.",
					appliesTo:
						"Si entregaste datos bancarios, datos de una tarjeta (incluso de prepago) o un código para autorizar un pago.",
					primarySources: [
						payments,
						banking,
						{
							authority: "Agencia Nacional de Ciberseguridad",
							title:
								"Ciberconsejos | El fraude de la cuenta bancaria bloqueada",
							url: "https://www.anci.gob.cl/ciberconsejos/ciberconsejos-el-fraude-de-la-cuenta-bancaria-bloqueada/",
							section:
								"Código de verificación, solicitudes de autenticación y teléfono de emergencias",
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
			id: "codigo-apple",
			title: "Compartí un código de inicio de sesión de Apple",
			steps: [
				{
					action: "Cambia de inmediato la contraseña de tu cuenta de Apple.",
					appliesTo:
						"Si entregaste el código de autenticación de dos factores de Apple y aún puedes entrar.",
					primarySources: [
						{
							...apple,
							section:
								"Cuenta de Apple en riesgo y protección de los códigos de verificación",
						},
						{
							...appleRecovery,
							section: "Obtén el control de tu cuenta de Apple",
						},
					],
				},
				{
					action:
						"Escribe iforgot.apple.com en el navegador para iniciar la recuperación de tu cuenta de Apple.",
					appliesTo:
						"Si ya no puedes iniciar sesión o no puedes restablecer la contraseña.",
					primarySources: [
						{
							...appleRecovery,
							section:
								"Si no puedes restablecer la contraseña de tu cuenta de Apple o iniciar sesión",
						},
					],
				},
			],
		},
		{
			id: "codigo-google",
			title: "Compartí un código de inicio de sesión de Google",
			steps: [
				{
					action: "Cambia de inmediato la contraseña de tu Cuenta de Google.",
					appliesTo:
						"Si aún puedes entrar, aunque solo hayas entregado el código.",
					primarySources: [
						{
							...googleRecovery,
							section: "Cómo descubrir si hackearon tu Cuenta de Google",
						},
					],
				},
				{
					action:
						"Inicia la recuperación desde «Si no puedes acceder» en la ayuda de Google.",
					appliesTo: "Si perdiste el acceso a tu cuenta.",
					primarySources: [
						{ ...googleRecovery, section: "Paso 1: Si no puedes acceder" },
					],
				},
				{
					action:
						"Revisa «Tus dispositivos» en tu Cuenta de Google y sigue las indicaciones si ves uno que no reconoces.",
					appliesTo: "Después de cambiar la clave o recuperar el acceso.",
					primarySources: [
						{
							...googleRecovery,
							section: "Cómo revisar los dispositivos que usan tu cuenta",
						},
					],
				},
			],
		},
		{
			id: "clave-compartida",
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
