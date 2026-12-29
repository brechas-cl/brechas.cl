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

export default {
	title: "Recuperar y proteger mis cuentas",
	path: "/guias/recuperar-proteger-cuentas/",
	scope:
		"Si usas Gmail para recuperar otras cuentas, protege primero ese correo.",
	situations: [
		{
			title: "Veo actividad extraña en Gmail y aún puedo entrar",
			steps: [
				{
					action:
						"Cambia tu clave en tu Cuenta de Google, en «Seguridad y acceso», opción «Contraseña».",
					appliesTo: "Si sospechas que alguien más entró a tu correo.",
					primarySources: [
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
					action: "Usa «Salir» en cada sesión que no reconozcas.",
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
			title: "Tengo acceso a mi Cuenta de Google y quiero protegerla",
			steps: [
				{
					action:
						"Corrige el correo o el teléfono de recuperación en tu Cuenta de Google.",
					appliesTo: "Si encuentras cambios que no hiciste.",
					primarySources: [
						{
							...googleAccount,
							section:
								"Cambios desconocidos en opciones importantes de la configuración de seguridad",
						},
					],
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
							...googleAccount,
							section: "Cómo activar la verificación en dos pasos",
						},
					],
				},
			],
		},
		{
			title: "Busco el sitio oficial de ClaveÚnica",
			steps: [
				{
					action:
						"Escribe claveunica.gob.cl en el navegador para ir al portal oficial.",
					appliesTo:
						"Si necesitas ClaveÚnica para acceder a servicios del Estado.",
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
