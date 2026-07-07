const express = require('express');
const UserController = require('../controllers/userController');
const authMiddleware = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();
const userController = new UserController();

// ============================================
// CONFIGURATION MULTER POUR L'UPLOAD DE PHOTOS
// ============================================

// Créer le dossier uploads s'il n'existe pas
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configuration du stockage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `profile-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

// Filtre pour accepter uniquement les images
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Format de fichier non supporté. Utilisez JPG, PNG ou GIF.'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB max
  },
  fileFilter: fileFilter
});

// ============================================
// ROUTES PUBLIQUES (Sans authentification)
// ============================================

// Inscription
router.post('/register', (req, res) => userController.register(req, res));

// Connexion
router.post('/login', (req, res) => userController.login(req, res));

// Mot de passe oublié - Envoyer un email de réinitialisation
router.post('/forgot-password', (req, res) => userController.forgotPassword(req, res));

// Réinitialiser le mot de passe (après avoir cliqué sur le lien)
router.post('/reset-password', (req, res) => userController.resetPassword(req, res));

// Vérifier si l'email existe
router.post('/check-email', (req, res) => userController.checkEmail(req, res));

// ============================================
// ROUTES PROTÉGÉES (Nécessitent authentification)
// ============================================

// Récupérer le profil utilisateur
router.get('/profile', authMiddleware, (req, res) => userController.getProfile(req, res));

// Mettre à jour le profil utilisateur
router.put('/profile', authMiddleware, (req, res) => userController.updateProfile(req, res));

// Changer le mot de passe (connecté)
router.post('/change-password', authMiddleware, (req, res) => userController.changePassword(req, res));

// Supprimer le compte (connecté)
router.delete('/account', authMiddleware, (req, res) => userController.deleteAccount(req, res));

// ============================================
// ROUTES PHOTO DE PROFIL
// ============================================

// Upload de photo de profil
router.post('/upload-photo', authMiddleware, upload.single('photo'), async (req, res) => {
  try {
    const uid = req.user.uid;
    const db = require('../config/firebase').db;
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Aucune photo sélectionnée'
      });
    }

    console.log('📸 Upload de photo pour:', uid);
    console.log('📦 Fichier:', req.file);

    if (!db) {
      throw new Error('Firestore non initialisé');
    }

    const photoUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;

    const userRef = db.collection('users').doc(uid);
    await userRef.update({
      photo: photoUrl,
      updatedAt: new Date().toISOString()
    });

    try {
      await require('../config/firebase').auth.updateUser(uid, {
        photoURL: photoUrl
      });
    } catch (authError) {
      console.warn('⚠️ Impossible de mettre à jour la photo dans Auth');
    }

    console.log('✅ Photo mise à jour avec succès');

    res.status(200).json({
      success: true,
      message: 'Photo mise à jour avec succès',
      data: { photoUrl }
    });

  } catch (error) {
    console.error('❌ Erreur upload photo:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de l\'upload de la photo'
    });
  }
});

// Supprimer la photo de profil
router.delete('/photo', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const db = require('../config/firebase').db;
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }

    const userRef = db.collection('users').doc(uid);
    await userRef.update({
      photo: null,
      updatedAt: new Date().toISOString()
    });

    try {
      await require('../config/firebase').auth.updateUser(uid, {
        photoURL: null
      });
    } catch (authError) {
      console.warn('⚠️ Impossible de supprimer la photo dans Auth');
    }

    console.log('🗑️ Photo supprimée pour:', uid);

    res.status(200).json({
      success: true,
      message: 'Photo supprimée avec succès'
    });

  } catch (error) {
    console.error('❌ Erreur suppression photo:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la suppression de la photo'
    });
  }
});

// ============================================
// ROUTES STATISTIQUES
// ============================================

// Récupérer les statistiques de l'utilisateur
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const db = require('../config/firebase').db;
    
    console.log('📊 Récupération des statistiques pour:', uid);
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    let stats = {
      parcelles: 0,
      cultures: 0,
      activites: 0,
      recoltes: '0t',
      successRate: 0,
      productivity: 0
    };
    
    if (userDoc.exists) {
      const userData = userDoc.data();
      
      const parcelles = userData.parcelles || [];
      stats.parcelles = parcelles.length;
      
      const activites = userData.activites || [];
      stats.activites = activites.length;
      
      const culturesUniques = new Set();
      parcelles.forEach(p => {
        if (p.culture && p.culture !== 'Non spécifié') {
          culturesUniques.add(p.culture);
        }
      });
      stats.cultures = culturesUniques.size > 0 ? culturesUniques.size : parcelles.length;
      
      stats.recoltes = userData.recoltes || '0t';
      stats.successRate = userData.successRate || 0;
      stats.productivity = userData.productivity || 0;
    }
    
    console.log('✅ Statistiques envoyées:', stats);
    
    res.status(200).json({
      success: true,
      data: stats
    });
    
  } catch (error) {
    console.error('❌ Erreur stats:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors du chargement des statistiques'
    });
  }
});

// ============================================
// ROUTES DOCUMENTS
// ============================================

// Récupérer les documents
router.get('/documents', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const db = require('../config/firebase').db;
    
    console.log('📄 Récupération des documents pour:', uid);
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    let documents = [];
    if (userDoc.exists) {
      const userData = userDoc.data();
      documents = userData.documents || [];
    }
    
    console.log('✅ Documents envoyés:', documents.length);
    
    res.status(200).json({
      success: true,
      data: documents
    });
    
  } catch (error) {
    console.error('❌ Erreur documents:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors du chargement des documents'
    });
  }
});

// Ajouter un document
router.post('/documents', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const { name, type, date } = req.body;
    const db = require('../config/firebase').db;
    
    console.log('📄 Ajout d\'un document pour:', uid);
    console.log('📦 Données:', { name, type, date });
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const newDocument = {
      id: Date.now().toString(),
      name: name || 'Document sans nom',
      type: type || 'autre',
      date: date || new Date().toISOString().split('T')[0],
      icon: 'document-text',
      createdAt: new Date().toISOString()
    };
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    let documents = [];
    if (userDoc.exists) {
      const userData = userDoc.data();
      documents = userData.documents || [];
    }
    
    documents.unshift(newDocument);
    await userRef.update({ documents });
    
    console.log('✅ Document ajouté avec succès');
    
    res.status(200).json({
      success: true,
      data: newDocument,
      message: 'Document ajouté avec succès'
    });
    
  } catch (error) {
    console.error('❌ Erreur:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de l\'ajout du document'
    });
  }
});

// Supprimer un document
router.delete('/documents/:id', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const docId = req.params.id;
    const db = require('../config/firebase').db;
    
    console.log('🗑️ Suppression du document:', docId, 'pour:', uid);
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    if (!userDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }
    
    const userData = userDoc.data();
    let documents = userData.documents || [];
    const removedDoc = documents.find(doc => doc.id === docId);
    documents = documents.filter(doc => doc.id !== docId);
    
    await userRef.update({ documents });
    
    console.log('✅ Document supprimé avec succès');
    
    res.status(200).json({
      success: true,
      data: removedDoc,
      message: 'Document supprimé avec succès'
    });
    
  } catch (error) {
    console.error('❌ Erreur:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la suppression'
    });
  }
});

// ============================================
// ROUTES FAQ / AIDE
// ============================================

// Récupérer les FAQs
router.get('/faqs', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const db = require('../config/firebase').db;
    
    console.log('❓ Récupération des FAQs pour:', uid);
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    let faqs = [];
    
    const defaultFaqs = [
      { 
        id: '1', 
        question: 'Comment créer une parcelle ?', 
        answer: 'Allez dans "Mes parcelles" puis cliquez sur le bouton "+" pour ajouter une nouvelle parcelle.',
        category: 'general'
      },
      { 
        id: '2', 
        question: 'Comment analyser mon sol ?', 
        answer: 'Rendez-vous dans l\'onglet "Explore" et sélectionnez "Analyse sol" pour voir les résultats.',
        category: 'explore'
      },
      { 
        id: '3', 
        question: 'Comment contacter le support ?', 
        answer: 'Vous pouvez nous contacter via l\'email support@agriapp.com ou au téléphone.',
        category: 'contact'
      },
      { 
        id: '4', 
        question: 'Comment fonctionne le conseil IA ?', 
        answer: 'L\'IA analyse vos données et vous propose des recommandations personnalisées.',
        category: 'ai'
      },
    ];
    
    if (userDoc.exists) {
      const userData = userDoc.data();
      faqs = userData.faqs || defaultFaqs;
    } else {
      faqs = defaultFaqs;
    }
    
    console.log('✅ FAQs envoyées:', faqs.length);
    
    res.status(200).json({
      success: true,
      data: faqs
    });
    
  } catch (error) {
    console.error('❌ Erreur FAQs:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors du chargement des FAQs'
    });
  }
});

// Envoyer un message de support
router.post('/support', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const { message, type } = req.body;
    const db = require('../config/firebase').db;
    
    console.log('📩 Message de support de:', uid);
    console.log('📦 Type:', type);
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const supportMessage = {
      id: Date.now().toString(),
      uid: uid,
      message: message || 'Message de support',
      type: type || 'general',
      createdAt: new Date().toISOString(),
      status: 'pending'
    };
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    let supportMessages = [];
    if (userDoc.exists) {
      const userData = userDoc.data();
      supportMessages = userData.supportMessages || [];
    }
    
    supportMessages.unshift(supportMessage);
    await userRef.update({ supportMessages });
    
    console.log('✅ Message de support envoyé');
    
    res.status(200).json({
      success: true,
      data: supportMessage,
      message: 'Message envoyé avec succès'
    });
    
  } catch (error) {
    console.error('❌ Erreur:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de l\'envoi du message'
    });
  }
});

// ============================================
// ROUTES PARCELLES
// ============================================

// Récupérer toutes les parcelles de l'utilisateur
router.get('/parcelles', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const db = require('../config/firebase').db;
    
    console.log('🌾 Récupération des parcelles pour:', uid);
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    let parcelles = [];
    if (userDoc.exists) {
      const userData = userDoc.data();
      parcelles = userData.parcelles || [];
    }
    
    console.log('✅ Parcelles envoyées:', parcelles.length);
    
    res.status(200).json({
      success: true,
      data: parcelles
    });
    
  } catch (error) {
    console.error('❌ Erreur parcelles:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors du chargement des parcelles'
    });
  }
});

// Ajouter une parcelle
router.post('/parcelles', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const { name, surface, culture, location, status } = req.body;
    const db = require('../config/firebase').db;
    
    console.log('🌾 Ajout d\'une parcelle pour:', uid);
    console.log('📦 Données:', { name, surface, culture, location, status });
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    if (!name || !surface) {
      return res.status(400).json({
        success: false,
        message: 'Le nom et la surface sont requis'
      });
    }
    
    const newParcelle = {
      id: Date.now().toString(),
      name: name,
      surface: surface,
      culture: culture || 'Non spécifié',
      location: location || 'Non spécifié',
      status: status || 'actif',
      createdAt: new Date().toISOString()
    };
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    let parcelles = [];
    if (userDoc.exists) {
      const userData = userDoc.data();
      parcelles = userData.parcelles || [];
    }
    
    parcelles.unshift(newParcelle);
    await userRef.update({ parcelles });
    
    console.log('✅ Parcelle ajoutée avec succès');
    
    res.status(200).json({
      success: true,
      data: newParcelle,
      message: 'Parcelle ajoutée avec succès'
    });
    
  } catch (error) {
    console.error('❌ Erreur:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de l\'ajout de la parcelle'
    });
  }
});

// Mettre à jour une parcelle
router.put('/parcelles/:id', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const parcelleId = req.params.id;
    const { name, surface, culture, location, status } = req.body;
    const db = require('../config/firebase').db;
    
    console.log('✏️ Mise à jour de la parcelle:', parcelleId, 'pour:', uid);
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    if (!userDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }
    
    const userData = userDoc.data();
    let parcelles = userData.parcelles || [];
    const index = parcelles.findIndex(p => p.id === parcelleId);
    
    if (index === -1) {
      return res.status(404).json({
        success: false,
        message: 'Parcelle non trouvée'
      });
    }
    
    parcelles[index] = {
      ...parcelles[index],
      name: name || parcelles[index].name,
      surface: surface || parcelles[index].surface,
      culture: culture || parcelles[index].culture,
      location: location || parcelles[index].location,
      status: status || parcelles[index].status,
      updatedAt: new Date().toISOString()
    };
    
    await userRef.update({ parcelles });
    
    console.log('✅ Parcelle mise à jour avec succès');
    
    res.status(200).json({
      success: true,
      data: parcelles[index],
      message: 'Parcelle mise à jour avec succès'
    });
    
  } catch (error) {
    console.error('❌ Erreur:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la mise à jour'
    });
  }
});

// Supprimer une parcelle
router.delete('/parcelles/:id', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const parcelleId = req.params.id;
    const db = require('../config/firebase').db;
    
    console.log('🗑️ Suppression de la parcelle:', parcelleId, 'pour:', uid);
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    if (!userDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }
    
    const userData = userDoc.data();
    let parcelles = userData.parcelles || [];
    const removedParcelle = parcelles.find(p => p.id === parcelleId);
    parcelles = parcelles.filter(p => p.id !== parcelleId);
    
    await userRef.update({ parcelles });
    
    console.log('✅ Parcelle supprimée avec succès');
    
    res.status(200).json({
      success: true,
      data: removedParcelle,
      message: 'Parcelle supprimée avec succès'
    });
    
  } catch (error) {
    console.error('❌ Erreur:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la suppression'
    });
  }
});

// ============================================
// ROUTES ACTIVITÉS
// ============================================

// Récupérer toutes les activités de l'utilisateur
router.get('/activites', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const db = require('../config/firebase').db;
    
    console.log('📋 Récupération des activités pour:', uid);
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    let activites = [];
    if (userDoc.exists) {
      const userData = userDoc.data();
      activites = userData.activites || [];
    }
    
    console.log('✅ Activités envoyées:', activites.length);
    
    res.status(200).json({
      success: true,
      data: activites
    });
    
  } catch (error) {
    console.error('❌ Erreur activités:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors du chargement des activités'
    });
  }
});

// Ajouter une activité
router.post('/activites', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const { title, type, date, status, description, duration, quantity, unit } = req.body;
    const db = require('../config/firebase').db;
    
    console.log('📋 Ajout d\'une activité pour:', uid);
    console.log('📦 Données:', { title, type, date, status, description, duration, quantity, unit });
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    if (!title || !date) {
      return res.status(400).json({
        success: false,
        message: 'Le titre et la date sont requis'
      });
    }
    
    const newActivite = {
      id: Date.now().toString(),
      title: title,
      type: type || 'autre',
      date: date,
      status: status || 'Planifié',
      description: description || '',
      duration: duration || '60',
      quantity: quantity || '0',
      unit: unit || '',
      createdAt: new Date().toISOString()
    };
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    let activites = [];
    if (userDoc.exists) {
      const userData = userDoc.data();
      activites = userData.activites || [];
    }
    
    activites.unshift(newActivite);
    await userRef.update({ activites });
    
    console.log('✅ Activité ajoutée avec succès');
    
    res.status(200).json({
      success: true,
      data: newActivite,
      message: 'Activité ajoutée avec succès'
    });
    
  } catch (error) {
    console.error('❌ Erreur:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de l\'ajout de l\'activité'
    });
  }
});

// Mettre à jour une activité
router.put('/activites/:id', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const activiteId = req.params.id;
    const { title, type, date, status, description, duration, quantity, unit } = req.body;
    const db = require('../config/firebase').db;
    
    console.log('✏️ Mise à jour de l\'activité:', activiteId, 'pour:', uid);
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    if (!userDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }
    
    const userData = userDoc.data();
    let activites = userData.activites || [];
    const index = activites.findIndex(a => a.id === activiteId);
    
    if (index === -1) {
      return res.status(404).json({
        success: false,
        message: 'Activité non trouvée'
      });
    }
    
    activites[index] = {
      ...activites[index],
      title: title || activites[index].title,
      type: type || activites[index].type,
      date: date || activites[index].date,
      status: status || activites[index].status,
      description: description !== undefined ? description : activites[index].description,
      duration: duration || activites[index].duration,
      quantity: quantity || activites[index].quantity,
      unit: unit || activites[index].unit,
      updatedAt: new Date().toISOString()
    };
    
    await userRef.update({ activites });
    
    console.log('✅ Activité mise à jour avec succès');
    
    res.status(200).json({
      success: true,
      data: activites[index],
      message: 'Activité mise à jour avec succès'
    });
    
  } catch (error) {
    console.error('❌ Erreur:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la mise à jour'
    });
  }
});

// Supprimer une activité
router.delete('/activites/:id', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const activiteId = req.params.id;
    const db = require('../config/firebase').db;
    
    console.log('🗑️ Suppression de l\'activité:', activiteId, 'pour:', uid);
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    if (!userDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }
    
    const userData = userDoc.data();
    let activites = userData.activites || [];
    const removedActivite = activites.find(a => a.id === activiteId);
    activites = activites.filter(a => a.id !== activiteId);
    
    await userRef.update({ activites });
    
    console.log('✅ Activité supprimée avec succès');
    
    res.status(200).json({
      success: true,
      data: removedActivite,
      message: 'Activité supprimée avec succès'
    });
    
  } catch (error) {
    console.error('❌ Erreur:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la suppression'
    });
  }
});

// ============================================
// ROUTES CONSEILS
// ============================================

// Récupérer tous les conseils
router.get('/conseils', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const db = require('../config/firebase').db;
    
    console.log('💡 Récupération des conseils pour:', uid);
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    let conseils = [];
    let historiqueCultures = [];
    
    if (userDoc.exists) {
      const userData = userDoc.data();
      historiqueCultures = userData.historiqueCultures || [];
    }
    
    if (historiqueCultures.length > 0) {
      const derniereCulture = historiqueCultures[0];
      if (derniereCulture.conseils && derniereCulture.conseils.length > 0) {
        conseils = derniereCulture.conseils.map((conseil, index) => ({
          id: (index + 1).toString(),
          title: conseil,
          description: conseil,
          icon: 'bulb',
          category: 'culture',
          details: conseil,
          source: 'AgriApp'
        }));
      }
    }
    
    if (conseils.length === 0) {
      conseils = [
        { 
          id: '1', 
          title: 'Optimisation de l\'irrigation', 
          description: 'Utilisez un système d\'irrigation goutte à goutte pour économiser 30% d\'eau.',
          icon: 'water',
          category: 'irrigation',
          details: 'L\'irrigation goutte à goutte permet une économie d\'eau de 30 à 50% tout en assurant une distribution précise de l\'eau aux racines des plantes.',
          source: 'FAO'
        },
        { 
          id: '2', 
          title: 'Rotation des cultures', 
          description: 'Alternez les cultures pour maintenir la fertilité du sol et réduire les maladies.',
          icon: 'repeat',
          category: 'culture',
          details: 'La rotation des cultures permet de maintenir la fertilité du sol, de réduire les maladies et d\'optimiser les rendements sur le long terme.',
          source: 'INRA'
        },
        { 
          id: '3', 
          title: 'Analyse du sol', 
          description: 'Faites analyser votre sol chaque année pour adapter vos apports en nutriments.',
          icon: 'flask',
          category: 'sol',
          details: 'Une analyse de sol annuelle permet d\'adapter précisément les apports en nutriments et d\'optimiser la production agricole.',
          source: 'IRAD'
        },
      ];
    }
    
    console.log('✅ Conseils envoyés:', conseils.length);
    
    res.status(200).json({
      success: true,
      data: conseils
    });
    
  } catch (error) {
    console.error('❌ Erreur conseils:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors du chargement des conseils'
    });
  }
});

// ============================================
// ROUTES CULTURE
// ============================================

// Récupérer les données de culture
router.get('/culture', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const db = require('../config/firebase').db;
    
    console.log('🌾 Récupération des données de culture pour:', uid);
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    let cultureData = null;
    let historique = [];
    
    if (userDoc.exists) {
      const userData = userDoc.data();
      cultureData = userData.cultureActuelle || null;
      historique = userData.historiqueCultures || [];
    }
    
    if (!cultureData && historique.length > 0) {
      const derniere = historique[0];
      cultureData = {
        variete: derniere.variete,
        parcelle: derniere.parcelle,
        datePlantation: derniere.dateDebut,
        age: 48,
        stade: derniere.stade || 'Montaison',
        sante: derniere.sante || '85%',
        prochaineRecolte: derniere.dateFin,
        conseils: derniere.conseils || []
      };
    }
    
    console.log('✅ Données de culture envoyées');
    
    res.status(200).json({
      success: true,
      data: cultureData,
      historique: historique
    });
    
  } catch (error) {
    console.error('❌ Erreur culture:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors du chargement des données de culture'
    });
  }
});

// Mettre à jour les données de culture actuelle
router.put('/culture', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const { variete, parcelle, datePlantation, age, stade, sante, prochaineRecolte, conseils } = req.body;
    const db = require('../config/firebase').db;
    
    console.log('✏️ Mise à jour des données de culture pour:', uid);
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    let cultureData = {
      variete: variete || 'Maïs hybride DK 777',
      parcelle: parcelle || 'Parcelle Nord',
      datePlantation: datePlantation || new Date().toISOString().split('T')[0],
      age: age || 48,
      stade: stade || 'Montaison',
      sante: sante || '85%',
      prochaineRecolte: prochaineRecolte || '30/09/2024',
      conseils: conseils || [],
      updatedAt: new Date().toISOString()
    };
    
    if (userDoc.exists) {
      await userRef.update({ cultureActuelle: cultureData });
    } else {
      await userRef.set({ cultureActuelle: cultureData });
    }
    
    console.log('✅ Culture mise à jour avec succès');
    
    res.status(200).json({
      success: true,
      data: cultureData,
      message: 'Culture mise à jour avec succès'
    });
    
  } catch (error) {
    console.error('❌ Erreur:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la mise à jour de la culture'
    });
  }
});

// Ajouter une culture à l'historique avec conseils générés
router.post('/culture/historique', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const { variete, parcelle, dateDebut, dateFin, rendement, statut, stade, sante, conseils } = req.body;
    const db = require('../config/firebase').db;
    
    console.log('📋 Ajout à l\'historique des cultures pour:', uid);
    console.log('📦 Données:', { variete, parcelle, dateDebut, dateFin, statut, conseils: conseils?.length });
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    if (!variete || !parcelle) {
      return res.status(400).json({
        success: false,
        message: 'La variété et la parcelle sont requises'
      });
    }
    
    const newHistorique = {
      id: Date.now().toString(),
      variete: variete,
      parcelle: parcelle,
      dateDebut: dateDebut || new Date().toISOString().split('T')[0],
      dateFin: dateFin || new Date().toISOString().split('T')[0],
      rendement: rendement || '0 tonnes/ha',
      statut: statut || 'Planifiée',
      stade: stade || 'Semis',
      sante: sante || '100%',
      conseils: conseils || [],
      notes: `Stade: ${stade || 'Semis'} | Santé: ${sante || '100%'}`,
      createdAt: new Date().toISOString()
    };
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    let historique = [];
    if (userDoc.exists) {
      const userData = userDoc.data();
      historique = userData.historiqueCultures || [];
    }
    
    historique.unshift(newHistorique);
    await userRef.update({ historiqueCultures: historique });
    
    console.log('✅ Culture ajoutée à l\'historique avec conseils');
    
    res.status(200).json({
      success: true,
      data: newHistorique,
      message: 'Culture ajoutée à l\'historique avec succès'
    });
    
  } catch (error) {
    console.error('❌ Erreur:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de l\'ajout à l\'historique'
    });
  }
});

// Supprimer une culture de l'historique
router.delete('/culture/historique/:id', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const historiqueId = req.params.id;
    const db = require('../config/firebase').db;
    
    console.log('🗑️ Suppression de l\'historique culture:', historiqueId, 'pour:', uid);
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    if (!userDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }
    
    const userData = userDoc.data();
    let historique = userData.historiqueCultures || [];
    const removedItem = historique.find(h => h.id === historiqueId);
    historique = historique.filter(h => h.id !== historiqueId);
    
    await userRef.update({ historiqueCultures: historique });
    
    console.log('✅ Culture supprimée de l\'historique');
    
    res.status(200).json({
      success: true,
      data: removedItem,
      message: 'Culture supprimée de l\'historique avec succès'
    });
    
  } catch (error) {
    console.error('❌ Erreur:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la suppression'
    });
  }
});

// ============================================
// ROUTES SOL - EXPLORE
// ============================================

// Récupérer les données du sol
router.get('/soil-data', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const db = require('../config/firebase').db;
    
    console.log('🌱 Récupération des données du sol pour:', uid);
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();
    
    let soilData = {
      ph: 6.5,
      nitrogen: 'Moyen',
      phosphorus: 'Élevé',
      potassium: 'Moyen',
      organicMatter: '3.5%',
      moisture: '65%',
      lastUpdated: new Date().toISOString()
    };
    
    if (userDoc.exists) {
      const userData = userDoc.data();
      if (userData.soilData) {
        soilData = { ...soilData, ...userData.soilData };
      }
    }
    
    console.log('✅ Données du sol envoyées');
    
    res.status(200).json({
      success: true,
      data: soilData
    });
    
  } catch (error) {
    console.error('❌ Erreur soil-data:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors du chargement des données du sol'
    });
  }
});

// Mettre à jour les données du sol
router.put('/soil-data', authMiddleware, async (req, res) => {
  try {
    const uid = req.user.uid;
    const { ph, nitrogen, phosphorus, potassium, organicMatter, moisture } = req.body;
    const db = require('../config/firebase').db;
    
    console.log('✏️ Mise à jour des données du sol pour:', uid);
    
    if (!db) {
      throw new Error('Firestore non initialisé');
    }
    
    const soilData = {
      ph: ph || 6.5,
      nitrogen: nitrogen || 'Moyen',
      phosphorus: phosphorus || 'Élevé',
      potassium: potassium || 'Moyen',
      organicMatter: organicMatter || '3.5%',
      moisture: moisture || '65%',
      lastUpdated: new Date().toISOString()
    };
    
    const userRef = db.collection('users').doc(uid);
    await userRef.update({ soilData });
    
    console.log('✅ Données du sol mises à jour');
    
    res.status(200).json({
      success: true,
      data: soilData,
      message: 'Données du sol mises à jour avec succès'
    });
    
  } catch (error) {
    console.error('❌ Erreur:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Erreur lors de la mise à jour des données du sol'
    });
  }
});

// ============================================
// SERVEUR DE FICHIERS STATIQUES (pour les photos)
// ============================================

// Servir les fichiers uploadés
router.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ============================================
// ROUTE DE TEST
// ============================================

router.get('/test', (req, res) => {
  res.json({
    success: true,
    message: 'API utilisateur fonctionne !',
    timestamp: new Date().toISOString(),
    endpoints: {
      public: [
        'POST /register',
        'POST /login',
        'POST /forgot-password',
        'POST /reset-password',
        'POST /check-email'
      ],
      protected: [
        'GET /profile',
        'PUT /profile',
        'POST /change-password',
        'DELETE /account',
        'POST /upload-photo',
        'DELETE /photo',
        'GET /stats',
        'GET /documents',
        'POST /documents',
        'DELETE /documents/:id',
        'GET /faqs',
        'POST /support',
        'GET /parcelles',
        'POST /parcelles',
        'PUT /parcelles/:id',
        'DELETE /parcelles/:id',
        'GET /activites',
        'POST /activites',
        'PUT /activites/:id',
        'DELETE /activites/:id',
        'GET /conseils',
        'GET /culture',
        'PUT /culture',
        'POST /culture/historique',
        'DELETE /culture/historique/:id',
        'GET /soil-data',
        'PUT /soil-data'
      ]
    }
  });
});

module.exports = router;