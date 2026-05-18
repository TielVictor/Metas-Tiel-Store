// ⚠️  Substitua pelos dados do seu projeto Firebase
// Firebase Console → Configurações do projeto → Seus apps → Configuração do SDK

const firebaseConfig = {
  apiKey:            "COLE-AQUI",
  authDomain:        "COLE-AQUI.firebaseapp.com",
  projectId:         "COLE-AQUI",
  storageBucket:     "COLE-AQUI.appspot.com",
  messagingSenderId: "COLE-AQUI",
  appId:             "COLE-AQUI"
};

firebase.initializeApp(firebaseConfig);

const db   = firebase.firestore();
const auth = firebase.auth();
