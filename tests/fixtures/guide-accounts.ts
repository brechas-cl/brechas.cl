import type { Guide } from "../../src/domain/guides.ts";

const checkedOn = "2026-12-29";

const googleAccount = {
	authority: "Google",
	title: "Cómo proteger una Cuenta de Google hackeada o vulnerada",
	url: "https://support.google.com/accounts/answer/6294825?hl=es-419",
	checkedOn,
};

const googleDevices = {
	authority: "Google",
	title: "Cómo ver los dispositivos que tienen acceso a la cuenta",
	url: "https://support.google.com/accounts/answer/3067630?hl=es-419",
	checkedOn,
};

const googleVerification = {
	authority: "Google",
	title: "Cómo activar la Verificación en 2 pasos",
	url: "https://support.google.com/accounts/answer/185839?hl=es-419",
	checkedOn,
};

const googleRecovery = {
	...googleAccount,
	section:
		"Cambios desconocidos en opciones importantes de la configuración de seguridad",
};

const claveUnicaFaq = {
	authority: "ClaveÚnica",
	title: "Portal ciudadano ClaveÚnica - Preguntas frecuentes",
	checkedOn,
};

const googleApps = {
	authority: "Google",
	title:
		"Administra las vinculaciones entre tu Cuenta de Google y otros desarrolladores",
	url: "https://support.google.com/accounts/answer/13533235?hl=es-419",
	section:
		"Cómo compartir el acceso a tu Cuenta de Google con una app de un desarrollador que no sea de Google",
	checkedOn,
};

export default {
	title: "Recuperar y proteger mis cuentas",
	path: "/guias/recuperar-proteger-cuentas/",
	scope:
		"Si usas Gmail para recuperar otras cuentas, protege primero ese correo.",
	situations: [
		{
			id: "actividad-en-google",
			title:
				"Compartí un código de inicio de sesión de Google o veo actividad extraña en Gmail",
			steps: [
				{
					action:
						"Cambia tu clave en tu Cuenta de Google, en «Seguridad y acceso», opción «Contraseña».",
					appliesTo:
						"Si aún puedes entrar, incluso si solo compartiste el código.",
					primarySources: [
						{
							...googleVerification,
							section: "Cómo usar otros métodos de verificación",
						},
						{
							...googleAccount,
							section: "Cómo descubrir si hackearon tu Cuenta de Google",
						},
						{
							authority: "Google",
							title: "Cómo cambiar o restablecer tu contraseña",
							url: "https://support.google.com/accounts/answer/41078?hl=es-419",
							section: "¿Cómo cambio la contraseña de mi Cuenta de Google?",
							checkedOn,
						},
					],
				},
				{
					action:
						"Revisa las sesiones abiertas en «Seguridad y acceso», en «Administrar todos los dispositivos».",
					appliesTo: "Incluso si ya cambiaste la clave.",
					primarySources: [
						{ ...googleDevices, section: "Cómo revisar los dispositivos" },
					],
				},
				{
					action: "Cierra cada sesión que no reconozcas con «Salir».",
					appliesTo: "Un mismo dispositivo puede mostrar varias sesiones.",
					primarySources: [
						{
							...googleDevices,
							section:
								"Cómo salir de tu cuenta en un dispositivo que ya no usas",
						},
					],
				},
			],
		},
		{
			id: "recuperar-gmail",
			title: "Ya no puedo entrar a Gmail",
			steps: [
				{
					action:
						"Inicia la recuperación desde «Si no puedes acceder» en la ayuda de Google.",
					appliesTo:
						"También si alguien cambió tu clave o tu teléfono de recuperación.",
					primarySources: [
						{ ...googleAccount, section: "Paso 1: Si no puedes acceder" },
					],
				},
			],
		},
		{
			id: "proteger-google",
			title: "Tengo acceso a mi Cuenta de Google y quiero protegerla",
			steps: [
				{
					action:
						"Comprueba que el correo y el teléfono de recuperación sean tuyos.",
					appliesTo: "También si acabas de recuperar tu Cuenta de Google.",
					primarySources: [googleRecovery],
				},
				{
					action:
						"Corrige el correo o el teléfono de recuperación en tu Cuenta de Google.",
					appliesTo: "Si encuentras cambios que no hiciste.",
					primarySources: [googleRecovery],
				},
				{
					action:
						"Revisa el reenvío automático y los filtros en la configuración de Gmail.",
					appliesTo: "También si acabas de recuperar el acceso a Gmail.",
					primarySources: [
						{ ...googleAccount, section: "Configuración de Gmail" },
					],
				},
				{
					action: "Elimina las reglas de reenvío y los filtros que no creaste.",
					appliesTo: "Si encuentras cambios que no reconoces en Gmail.",
					primarySources: [
						{
							...googleAccount,
							section: "Cómo proteger los otros productos de Google que usas",
						},
					],
				},
				{
					action: "Revisa los permisos de cada aplicación en «Ver detalles».",
					appliesTo:
						"En las aplicaciones vinculadas, bajo «Acceso a tu Cuenta de Google».",
					primarySources: [googleApps],
				},
				{
					action: "Revoca los permisos con «Quitar acceso» y «Confirmar».",
					appliesTo: "Si no reconoces la aplicación o sus permisos.",
					primarySources: [googleApps],
				},
				{
					action:
						"Cambia la clave en cada sitio o aplicación donde usabas la misma que en Google.",
					appliesTo: "Si otra persona pudo acceder a tu cuenta.",
					primarySources: [
						{
							...googleAccount,
							section: "Cómo descubrir si hackearon tu Cuenta de Google",
						},
					],
				},
				{
					action: "Activa la verificación en dos pasos en tu Cuenta de Google.",
					appliesTo:
						"Para confirmar el acceso con algo más que tu clave, como tu teléfono.",
					primarySources: [
						{
							...googleVerification,
							section: "Cómo permitir la Verificación en 2 pasos",
						},
					],
				},
			],
		},
		{
			id: "proteger-claveunica",
			title: "Sospecho que alguien obtuvo mi contraseña de ClaveÚnica",
			steps: [
				{
					action:
						"Escribe claveunica.gob.cl en el navegador para ir al portal oficial.",
					appliesTo: "Si todavía puedes entrar a tu cuenta.",
					primarySources: [
						{
							authority: "Ministerio de Desarrollo Social y Familia",
							title: "Ventanilla Única Social - Centro de ayuda",
							url: "https://www.ventanillaunicasocial.gob.cl/centro-de-ayuda/tema/vu",
							section: "¿Qué es la ClaveÚnica y cómo la obtengo?",
							checkedOn,
						},
					],
				},
				{
					action:
						"Cambia tu contraseña en «Mi perfil», opción «Contraseña ClaveÚnica».",
					appliesTo: "Si puedes iniciar sesión en el portal.",
					primarySources: [
						{
							...claveUnicaFaq,
							url: "https://www.claveunica.gob.cl/preguntas-frecuentes#faq-9",
							section:
								"¿Puedo cambiar mi contraseña de ClaveÚnica? ¿Cómo lo hago?",
						},
					],
				},
				{
					action: "Revisa los accesos y cambios en «Mi actividad».",
					appliesTo: "Cuando tengas acceso a tu cuenta.",
					primarySources: [
						{
							...claveUnicaFaq,
							url: "https://www.claveunica.gob.cl/preguntas-frecuentes#faq-13",
							section:
								"¿Dónde puedo ver el historial de accesos y cambios realizados de ClaveÚnica?",
						},
					],
				},
			],
		},
		{
			id: "recuperar-claveunica",
			title: "Olvidé mi ClaveÚnica y tengo acceso al correo registrado",
			steps: [
				{
					action:
						"Solicita un código de recuperación en claveunica.gob.cl/recuperar.",
					appliesTo: "Si puedes revisar el correo registrado en ClaveÚnica.",
					primarySources: [
						{
							authority: "ClaveÚnica",
							title: "Recuperar ClaveÚnica",
							url: "https://claveunica.gob.cl/recuperar",
							section: "Recuperación de contraseña",
							checkedOn,
						},
						{
							...claveUnicaFaq,
							url: "https://www.claveunica.gob.cl/preguntas-frecuentes#faq-7",
							section: "Olvidé mi contraseña, ¿cómo puedo recuperarla?",
						},
					],
				},
			],
		},
		{
			id: "claveunica-sin-correo",
			title: "Perdí el acceso a ClaveÚnica y al correo registrado",
			steps: [
				{
					action: "Solicita un nuevo código de activación al Registro Civil.",
					appliesTo: "Si ya no puedes revisar el correo registrado.",
					primarySources: [
						{
							...claveUnicaFaq,
							url: "https://www.claveunica.gob.cl/preguntas-frecuentes#faq-8",
							section:
								"No puedo acceder a mi correo, ¿cómo recupero mi contraseña de ClaveÚnica?",
						},
					],
				},
			],
		},
	],
	relatedPaths: [
		"/guias/que-hacer-ante-una-filtracion/",
		"/guias/fraude-financiero/",
	],
} satisfies Pick<
	Guide,
	"title" | "path" | "scope" | "situations" | "relatedPaths"
>;
