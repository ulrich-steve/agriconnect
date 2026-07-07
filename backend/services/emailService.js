// services/emailService.js
const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    // Vérifier si les variables d'environnement sont configurées
    this.isConfigured = !!(process.env.EMAIL_USER && process.env.EMAIL_PASSWORD);
    
    if (this.isConfigured) {
      console.log('📧 Configuration EmailService...');
      console.log(`   - EMAIL_USER: ${process.env.EMAIL_USER}`);
      console.log(`   - EMAIL_HOST: ${process.env.EMAIL_HOST || 'smtp.gmail.com'}`);
      console.log(`   - EMAIL_PORT: ${parseInt(process.env.EMAIL_PORT) || 587}`);
      
      this.transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT) || 587,
        secure: process.env.EMAIL_SECURE === 'true' || false,
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD
        },
        tls: {
          rejectUnauthorized: false
        },
        // Ajout pour améliorer la délivrabilité
        requireTLS: true,
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 5000,
      });

      // Vérifier la connexion au démarrage
      this.verifyConnection();
      
      console.log('✅ EmailService initialisé avec succès');
    } else {
      console.warn('⚠️ EmailService non configuré - variables d\'environnement manquantes');
      console.warn('   Configurez EMAIL_USER et EMAIL_PASSWORD dans .env');
    }
  }

  // Vérifier la connexion SMTP
  async verifyConnection() {
    try {
      await this.transporter.verify();
      console.log('✅ Connexion SMTP vérifiée avec succès');
    } catch (error) {
      console.error('❌ Erreur de connexion SMTP:', error.message);
    }
  }

  async sendResetPasswordEmail(email, resetLink, name = '') {
    // Si non configuré, utiliser Firebase
    if (!this.isConfigured) {
      console.log('📧 EmailService non configuré - Firebase enverra l\'email');
      throw new Error('Email service not configured');
    }

    try {
      console.log(`📧 Préparation de l'email pour: ${email}`);
      console.log(`🔗 Lien de réinitialisation: ${resetLink.substring(0, 50)}...`);

      const mailOptions = {
        from: process.env.EMAIL_FROM || '"AgriApp" <noreply@agriapp.com>',
        to: email,
        subject: '🔑 Réinitialisation de votre mot de passe AgriApp',
        // Version HTML riche
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
              body { font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px; }
              .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 10px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
              .header { text-align: center; padding-bottom: 20px; border-bottom: 2px solid #166534; }
              .logo { font-size: 28px; font-weight: bold; color: #166534; }
              .content { padding: 20px 0; line-height: 1.6; }
              .button { display: inline-block; background: linear-gradient(135deg, #166534, #15803D); color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
              .footer { text-align: center; color: #666; font-size: 12px; border-top: 1px solid #eee; padding-top: 20px; }
              .warning { color: #dc2626; font-size: 14px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <div class="logo">🌱 AgriApp</div>
                <p style="color: #666;">Gestion agricole intelligente</p>
              </div>
              <div class="content">
                <h2>Bonjour ${name || 'utilisateur'} !</h2>
                <p>Nous avons reçu une demande de réinitialisation de votre mot de passe pour votre compte AgriApp.</p>
                <p>Cliquez sur le bouton ci-dessous pour réinitialiser votre mot de passe :</p>
                <div style="text-align: center;">
                  <a href="${resetLink}" class="button">Réinitialiser mon mot de passe</a>
                </div>
                <p><strong>⚠️ Ce lien expire dans 1 heure.</strong></p>
                <p style="color: #666; font-size: 14px;">Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet email.</p>
                <p class="warning">🔒 Pour des raisons de sécurité, ne partagez jamais ce lien.</p>
              </div>
              <div class="footer">
                <p>© 2026 AgriApp - Tous droits réservés</p>
                <p>Cet email a été envoyé automatiquement, merci de ne pas y répondre.</p>
              </div>
            </div>
          </body>
          </html>
        `,
        // Version texte pour les clients qui ne supportent pas HTML
        text: `
          Bonjour ${name || 'utilisateur'},

          Nous avons reçu une demande de réinitialisation de votre mot de passe pour votre compte AgriApp.

          Cliquez sur le lien ci-dessous pour réinitialiser votre mot de passe :
          ${resetLink}

          ⚠️ Ce lien expire dans 1 heure.

          Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet email.

          🔒 Pour des raisons de sécurité, ne partagez jamais ce lien.

          ---
          © 2026 AgriApp - Tous droits réservés
          Cet email a été envoyé automatiquement, merci de ne pas y répondre.
        `
      };

      // Envoyer l'email
      const info = await this.transporter.sendMail(mailOptions);
      
      console.log('✅ Email envoyé avec succès');
      console.log(`   - Message ID: ${info.messageId}`);
      console.log(`   - Réponse SMTP: ${info.response}`);
      console.log(`   - Accepté par: ${info.accepted.join(', ')}`);
      console.log(`   - Rejeté par: ${info.rejected.join(', ') || 'aucun'}`);
      
      return { 
        success: true, 
        messageId: info.messageId,
        accepted: info.accepted,
        rejected: info.rejected
      };
      
    } catch (error) {
      console.error('❌ Erreur lors de l\'envoi de l\'email:');
      console.error(`   - Message: ${error.message}`);
      console.error(`   - Code: ${error.code || 'N/A'}`);
      console.error(`   - Command: ${error.command || 'N/A'}`);
      console.error(`   - Response: ${error.response || 'N/A'}`);
      
      // Si l'erreur est liée à l'authentification, donner un message clair
      if (error.code === 'EAUTH' || error.responseCode === 535) {
        console.error('   💡 Vérifiez votre email et mot de passe dans .env');
        console.error('   💡 Utilisez un mot de passe d\'application Gmail');
      }
      
      throw error;
    }
  }

  async sendWelcomeEmail(email, name = '') {
    if (!this.isConfigured) {
      console.log('📧 EmailService non configuré - impossible d\'envoyer l\'email de bienvenue');
      throw new Error('Email service not configured');
    }

    try {
      console.log(`📧 Envoi de l'email de bienvenue pour: ${email}`);

      const mailOptions = {
        from: process.env.EMAIL_FROM || '"AgriApp" <noreply@agriapp.com>',
        to: email,
        subject: '🌱 Bienvenue sur AgriApp !',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
              body { font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px; }
              .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 10px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
              .header { text-align: center; padding-bottom: 20px; border-bottom: 2px solid #166534; }
              .logo { font-size: 28px; font-weight: bold; color: #166534; }
              .content { padding: 20px 0; line-height: 1.6; }
              .footer { text-align: center; color: #666; font-size: 12px; border-top: 1px solid #eee; padding-top: 20px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <div class="logo">🌱 AgriApp</div>
                <p style="color: #666;">Gestion agricole intelligente</p>
              </div>
              <div class="content">
                <h2>Bienvenue ${name || 'utilisateur'} !</h2>
                <p>Votre compte AgriApp a été créé avec succès.</p>
                <p>Vous pouvez maintenant :</p>
                <ul>
                  <li>🌾 Gérer vos parcelles agricoles</li>
                  <li>🌿 Suivre la nutrition de vos plantes</li>
                  <li>🤖 Obtenir des conseils personnalisés</li>
                  <li>🔬 Analyser la qualité de votre sol</li>
                </ul>
                <p>Nous sommes ravis de vous compter parmi nos utilisateurs.</p>
                <p>L'équipe AgriApp</p>
              </div>
              <div class="footer">
                <p>© 2026 AgriApp - Tous droits réservés</p>
              </div>
            </div>
          </body>
          </html>
        `,
        text: `
          Bienvenue ${name || 'utilisateur'} !

          Votre compte AgriApp a été créé avec succès.

          Vous pouvez maintenant :
          - Gérer vos parcelles agricoles
          - Suivre la nutrition de vos plantes
          - Obtenir des conseils personnalisés
          - Analyser la qualité de votre sol

          Nous sommes ravis de vous compter parmi nos utilisateurs.

          L'équipe AgriApp

          ---
          © 2026 AgriApp - Tous droits réservés
        `
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log('✅ Email de bienvenue envoyé avec succès:', info.messageId);
      return { success: true, messageId: info.messageId };
      
    } catch (error) {
      console.error('❌ Erreur lors de l\'envoi de l\'email de bienvenue:', error);
      throw error;
    }
  }
}

module.exports = new EmailService();