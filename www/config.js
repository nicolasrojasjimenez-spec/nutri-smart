// Configuración de Nutri S-Mart.
// Pega aquí los datos de tu proyecto de Firebase (Configuración del proyecto > Tus apps > App web).
// Si "apiKey" está vacío, la app funciona en modo local (datos solo en el dispositivo).
window.NS_CONFIG = {
  firebase: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: ""
  },
  // Modelo de Gemini para el coach (Firebase AI Logic, plan gratuito)
  aiModel: "gemini-3.5-flash-lite"
};
