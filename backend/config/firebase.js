const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

console.log('🔍 Chargement de la configuration Firebase...');

// Méthode 1: Essayer de charger directement
let serviceAccount = null;
let loaded = false;

// Essayer différentes méthodes de chargement
try {
  // Essayer avec require
  serviceAccount = require('../serviceAccountKey.json');
  console.log('✅ Chargé avec require("../serviceAccountKey.json")');
  loaded = true;
} catch (e1) {
  console.log('❌ Méthode 1 échouée:', e1.message);
}

if (!loaded) {
  try {
    // Essayer avec path.join
    const jsonPath = path.join(__dirname, '..', 'serviceAccountKey.json');
    serviceAccount = require(jsonPath);
    console.log(`✅ Chargé avec path.join: ${jsonPath}`);
    loaded = true;
  } catch (e2) {
    console.log('❌ Méthode 2 échouée:', e2.message);
  }
}

if (!loaded) {
  try {
    // Essayer avec fs.readFileSync
    const jsonPath = path.join(__dirname, '..', 'serviceAccountKey.json');
    const content = fs.readFileSync(jsonPath, 'utf8');
    serviceAccount = JSON.parse(content);
    console.log(`✅ Chargé avec fs.readFileSync: ${jsonPath}`);
    loaded = true;
  } catch (e3) {
    console.log('❌ Méthode 3 échouée:', e3.message);
  }
}

if (!loaded || !serviceAccount) {
  console.error('❌ Impossible de charger serviceAccountKey.json');
  process.exit(1);
}

console.log('✅ Fichier chargé avec succès');
console.log(`📧 Email: ${serviceAccount.client_email}`);
console.log(`📁 Projet: ${serviceAccount.project_id}`);

// Initialisation de Firebase avec la bonne méthode
try {
  // Vérifier si admin est bien importé
  if (!admin || !admin.credential) {
    console.error('❌ admin.credential est undefined');
    console.log('🔧 Réimportation de firebase-admin...');
    // Réimporter firebase-admin
    const adminModule = require('firebase-admin');
    // Utiliser le module réimporté
    const app = adminModule.initializeApp({
      credential: adminModule.credential.cert(serviceAccount),
      databaseURL: `https://${serviceAccount.project_id}.firebaseio.com`
    });
    
    const db = adminModule.firestore();
    const auth = adminModule.auth();
    
    db.settings({
      ignoreUndefinedProperties: true,
    });
    
    console.log('🔥 Firebase initialisé avec succès en mode test');
    console.log(`📁 Projet: ${serviceAccount.project_id}`);
    
    module.exports = { admin: adminModule, db, auth };
  } else {
    // Initialisation normale
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      databaseURL: `https://${serviceAccount.project_id}.firebaseio.com`
    });

    const db = admin.firestore();
    const auth = admin.auth();

    db.settings({
      ignoreUndefinedProperties: true,
    });

    console.log('🔥 Firebase initialisé avec succès en mode test');
    console.log(`📁 Projet: ${serviceAccount.project_id}`);

    module.exports = { admin, db, auth };
  }
} catch (error) {
  console.error('❌ Erreur d\'initialisation Firebase:', error.message);
  console.log('\n💡 Solutions:');
  console.log('1. Vérifiez que firebase-admin est installé: npm install firebase-admin');
  console.log('2. Vérifiez la version de firebase-admin');
  console.log('3. Essayez de réinstaller: npm uninstall firebase-admin && npm install firebase-admin');
  process.exit(1);
}