/**
 * Cliente compartido de Firebase (Auth + Firestore) para Atlas.
 * Completá FIREBASE_CONFIG con los datos web de tu proyecto en console.firebase.google.com.
 * Mientras siga con los valores placeholder, la app funciona en modo local sin errores.
 */
(function () {
  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyBCyODBRZmluB0ilXOomDhgyVAPY9nR4PM",
    authDomain: "atlas-9e39c.firebaseapp.com",
    projectId: "atlas-9e39c",
    storageBucket: "atlas-9e39c.firebasestorage.app",
    messagingSenderId: "1053151564291",
    appId: "1:1053151564291:web:b56a824ae0a6518409b436",
    measurementId: "G-S5J084YN98"
  };

  const SDK_VER = "11.0.2";
  let initPromise = null;
  let fbApp = null, fbAuth = null, fbDb = null, fbMod = null;

  function isConfigured() {
    return !!(
      FIREBASE_CONFIG &&
      FIREBASE_CONFIG.apiKey &&
      !FIREBASE_CONFIG.apiKey.startsWith("TU_") &&
      FIREBASE_CONFIG.projectId &&
      !FIREBASE_CONFIG.projectId.startsWith("TU-")
    );
  }

  async function init() {
    if (!isConfigured()) return null;
    if (initPromise) return initPromise;
    initPromise = (async () => {
      const [appM, authM, fsM] = await Promise.all([
        import(`https://www.gstatic.com/firebasejs/${SDK_VER}/firebase-app.js`),
        import(`https://www.gstatic.com/firebasejs/${SDK_VER}/firebase-auth.js`),
        import(`https://www.gstatic.com/firebasejs/${SDK_VER}/firebase-firestore.js`)
      ]);
      fbMod = { ...appM, ...authM, ...fsM };
      fbApp = appM.getApps().length ? appM.getApps()[0] : appM.initializeApp(FIREBASE_CONFIG);
      fbAuth = authM.getAuth(fbApp);
      fbDb = fsM.getFirestore(fbApp);
      return { app: fbApp, auth: fbAuth, db: fbDb };
    })();
    return initPromise;
  }

  async function signIn(email, password) {
    await init();
    const cred = await fbMod.signInWithEmailAndPassword(fbAuth, email, password);
    return cred.user;
  }

  async function signUp(email, password) {
    await init();
    const cred = await fbMod.createUserWithEmailAndPassword(fbAuth, email, password);
    return cred.user;
  }

  async function signOut() {
    if (!fbAuth) return;
    await fbMod.signOut(fbAuth);
  }

  function getUser() {
    return fbAuth ? fbAuth.currentUser : null;
  }

  async function onAuth(cb) {
    const res = await init();
    if (!res) return () => {};
    return fbMod.onAuthStateChanged(fbAuth, cb);
  }

  async function loadModule(moduleName) {
    const res = await init();
    if (!res || !fbAuth.currentUser) return null;
    const ref = fbMod.doc(fbDb, "users", fbAuth.currentUser.uid, "modules", moduleName);
    const snap = await fbMod.getDoc(ref);
    return snap.exists() ? snap.data().payload : null;
  }

  async function saveModule(moduleName, payload) {
    const res = await init();
    if (!res || !fbAuth.currentUser) return false;
    const ref = fbMod.doc(fbDb, "users", fbAuth.currentUser.uid, "modules", moduleName);
    await fbMod.setDoc(ref, { payload, updatedAt: new Date().toISOString() }, { merge: true });
    return true;
  }

  window.AtlasCloud = {
    config: FIREBASE_CONFIG,
    isConfigured,
    init,
    signIn,
    signUp,
    signOut,
    getUser,
    onAuth,
    loadModule,
    saveModule
  };
})();
