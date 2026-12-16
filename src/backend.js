// Nutri S-Mart: conexión con Firebase (Auth por correo, Firestore y Gemini vía Firebase AI Logic).
import { initializeApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  sendPasswordResetEmail, signOut, setPersistence, browserLocalPersistence, indexedDBLocalPersistence
} from 'firebase/auth';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  doc, getDoc, setDoc, deleteDoc, collection, getDocs
} from 'firebase/firestore';
import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';

const ERR = {
  'auth/invalid-email': 'El correo no es válido.',
  'auth/missing-password': 'Escribe tu contraseña.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/email-already-in-use': 'Ya existe una cuenta con ese correo. Inicia sesión.',
  'auth/invalid-credential': 'Correo o contraseña incorrectos.',
  'auth/wrong-password': 'Correo o contraseña incorrectos.',
  'auth/user-not-found': 'No hay una cuenta con ese correo.',
  'auth/too-many-requests': 'Demasiados intentos. Espera un momento.',
  'auth/network-request-failed': 'Sin conexión a internet.'
};
const msg = e => ERR[e && e.code] || (e && e.message) || 'Error desconocido';

function toB64(blob) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1]);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });
}

window.NSBackend = {
  start(cfg) {
    const app = initializeApp(cfg.firebase);
    const auth = getAuth(app);
    setPersistence(auth, indexedDBLocalPersistence).catch(() => setPersistence(auth, browserLocalPersistence).catch(() => {}));
    let db;
    try { db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
    catch { db = initializeFirestore(app, {}); }
    let uid = null;

    // Rutas de la app -> rutas de Firestore (users/{uid}/data/{x} y users/{uid}/days/{fecha})
    const ref = p => {
      const rest = p.replace(/^local\//, '');
      if (rest.startsWith('lists/days/')) return doc(db, 'users', uid, 'days', rest.slice(11));
      return doc(db, 'users', uid, 'data', rest.replace(/\//g, '_'));
    };
    const store = {
      async get(p) { const s = await getDoc(ref(p)); return s.exists() ? s.data() : null; },
      async set(p, o) { await setDoc(ref(p), o); },
      async del(p) { await deleteDoc(ref(p)); },
      async list() { const q = await getDocs(collection(db, 'users', uid, 'days')); return q.docs.map(d => d.data()); }
    };

    // IA: Gemini a través de Firebase AI Logic (nivel gratuito del Gemini Developer API)
    let model = null, jsonModel = null;
    try {
      const ai = getAI(app, { backend: new GoogleAIBackend() });
      const name = cfg.aiModel || 'gemini-3.5-flash-lite';
      model = getGenerativeModel(ai, { model: name });
      jsonModel = getGenerativeModel(ai, { model: name, generationConfig: { responseMimeType: 'application/json' } });
    } catch (e) { console.warn('IA no disponible', e); }

    const toContents = input => typeof input === 'string'
      ? [{ role: 'user', parts: [{ text: input }] }]
      : input.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
    const aiErr = e => {
      const s = String(e && e.message || e);
      const err = new Error(s);
      if (/quota|429|RESOURCE_EXHAUSTED/i.test(s)) err.code = 'rate_limited';
      else if (/API has not been used|disabled|PERMISSION_DENIED|403/i.test(s)) err.code = 'not_enabled';
      return err;
    };
    let ai = null;
    if (model) {
      ai = async (input, opts = {}) => {
        try {
          const r = await model.generateContentStream({ contents: toContents(input) });
          let text = '';
          for await (const ch of r.stream) { text += ch.text(); opts.onText && opts.onText({ text, delta: ch.text() }); }
          return { text, truncated: false };
        } catch (e) { throw aiErr(e); }
      };
      ai.json = async (prompt, opts = {}) => {
        try {
          const parts = [{ text: prompt }];
          for (const img of opts.images || []) parts.push({ inlineData: { mimeType: img.type || 'image/jpeg', data: await toB64(img) } });
          const r = await jsonModel.generateContent({ contents: [{ role: 'user', parts }] });
          const t = r.response.text().replace(/^```(?:json)?\s*|\s*```$/g, '');
          return JSON.parse(t);
        } catch (e) { throw aiErr(e); }
      };
      ai.limits = async () => ({ images: true });
    }

    return {
      store, ai,
      onUser(cb) { onAuthStateChanged(auth, u => { uid = u ? u.uid : null; cb(u ? { uid: u.uid, email: u.email } : null); }); },
      async signIn(email, pass) { try { await signInWithEmailAndPassword(auth, email, pass); } catch (e) { throw new Error(msg(e)); } },
      async signUp(email, pass) { try { await createUserWithEmailAndPassword(auth, email, pass); } catch (e) { throw new Error(msg(e)); } },
      async reset(email) { try { await sendPasswordResetEmail(auth, email); } catch (e) { throw new Error(msg(e)); } },
      signOut: () => signOut(auth)
    };
  }
};
