const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Charger les variables d'environnement
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Configuration CORS complète
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
  credentials: true,
  optionsSuccessStatus: 200
}));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging détaillé
app.use((req, res, next) => {
  console.log('='.repeat(60));
  console.log(`📨 ${req.method} ${req.path}`);
  console.log('📦 Body:', req.body);
  console.log('='.repeat(60));
  next();
});

// Import des routes
const userRoutes = require('./routes/userRoutes');

// Routes
app.use('/api/users', userRoutes);

// Route de test
app.get('/api/test', (req, res) => {
  res.json({ 
    message: '🚀 API fonctionne !',
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
    endpoints: {
      register: 'POST /api/users/register',
      login: 'POST /api/users/login',
      forgotPassword: 'POST /api/users/forgot-password',
      resetPassword: 'POST /api/users/reset-password',
      profile: 'GET /api/users/profile (authentifié)',
      updateProfile: 'PUT /api/users/profile (authentifié)',
      changePassword: 'POST /api/users/change-password (authentifié)',
      deleteAccount: 'DELETE /api/users/account (authentifié)'
    }
  });
});

// Middleware d'erreur global
app.use((err, req, res, next) => {
  console.error('❌ Erreur globale:', err);
  console.error('Stack:', err.stack);
  res.status(500).json({
    success: false,
    message: err.message || 'Erreur interne du serveur',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

// Démarrer le serveur sur toutes les interfaces
app.listen(PORT, '0.0.0.0', () => {
  console.log('='.repeat(50));
  console.log('🌱 AgriApp Backend - Mode Test');
  console.log('='.repeat(50));
  console.log(`🚀 Serveur démarré sur: http://0.0.0.0:${PORT}`);
  console.log(`📊 Mode: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔧 Testez l'API: http://localhost:${PORT}/api/test`);
  console.log('='.repeat(50));
  console.log('📋 Endpoints disponibles:');
  console.log('  POST   /api/users/register');
  console.log('  POST   /api/users/login');
  console.log('  POST   /api/users/forgot-password');
  console.log('  POST   /api/users/reset-password');
  console.log('  POST   /api/users/check-email');
  console.log('  GET    /api/users/profile (🔒)');
  console.log('  PUT    /api/users/profile (🔒)');
  console.log('  POST   /api/users/change-password (🔒)');
  console.log('  DELETE /api/users/account (🔒)');
  console.log('='.repeat(50));
});