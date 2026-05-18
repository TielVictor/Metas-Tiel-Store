// ⚠️  Substitua pelos dados do seu projeto Firebase
// Firebase Console → Configurações do projeto → Seus apps → Configuração do SDK

const firebaseConfig = {
  apiKey:            "AIzaSyA9feZ7qQmUDgrjCAGy84UbGenq4Jq1G2I",
  authDomain:        "metas-tiel-store.firebaseapp.com",
  projectId:         "metas-tiel-store",
  storageBucket:     "metas-tiel-store.firebasestorage.app",
  messagingSenderId: "1074816308924",
  appId:             "1:1074816308924:web:0d020350a35a321dfa22b9",
  measurementId:     "G-3L0SLM81GL"
};

firebase.initializeApp(firebaseConfig);

const db   = firebase.firestore();
const auth = firebase.auth();
