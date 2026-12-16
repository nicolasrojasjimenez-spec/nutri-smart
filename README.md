# Nutri S-Mart

Diario alimenticio y guía de nutrición deportiva. Registra tus comidas y calcula calorías, macronutrientes y micronutrientes. Te da objetivos personalizados según tu deporte, horas de entrenamiento y meta (ganar músculo, perder grasa, rendimiento…), evalúa cada día y trae un coach con IA.

## Cómo instalarla

| Dispositivo | Cómo |
|---|---|
| **Android** | Descarga `Nutri-S-Mart.apk` de la sección [Releases](../../releases/latest), ábrelo y toca **Instalar**. |
| **iPhone / iPad** | Abre la página de la app en **Safari**, toca **Compartir** y luego **Agregar a inicio**. |
| **Windows / Mac** | Abre la página en Chrome o Edge y toca **Instalar** en la barra de direcciones. |

Cada persona entra con su correo y sus datos se guardan en la nube (Firebase), así que los ve en todos sus dispositivos. También funciona sin internet y se sincroniza al reconectar.

## Cómo está hecha

- `www/` la app (HTML + JS), instalable como PWA y publicada en GitHub Pages.
- `www/config.js` los datos del proyecto de Firebase y el modelo de IA.
- `src/backend.js` la conexión con Firebase: Auth por correo, Firestore y Gemini con Firebase AI Logic. Se compila con `npm run build`.
- `android/` el proyecto Android (Capacitor) que genera el APK.
- `firestore.rules` las reglas de seguridad de la base de datos: cada persona solo ve sus datos.
- `.github/workflows/build.yml` cada cambio en `main` publica la web y un APK nuevo en Releases.

Las recomendaciones se basan en las guías de ISSN, ACSM/AND/DC, IOC (suplementos y REDs) y en los datos de composición de USDA FoodData Central. Es una herramienta educativa y no reemplaza a un nutricionista.
