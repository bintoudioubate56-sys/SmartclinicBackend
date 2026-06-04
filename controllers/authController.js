import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import pool from '../config/database.js'
import { sendMail } from '../utils/mailer.js'

// ── GÉNÉRATION CODE OTP 6 CHIFFRES ──
const generateOTP = () => String(Math.floor(100000 + Math.random() * 900000))

// ── EMAIL OTP ──
const sendOTPEmail = async (user, code) => {
  await sendMail({
    to: user.email,
    subject: 'SmartClinic - Verification de votre compte',
    html: `
      <!DOCTYPE html>
      <html><head><meta charset="utf-8"></head>
      <body style="margin:0;padding:0;background:#F1F5F9;font-family:Inter,Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
          <tr><td align="center">
            <table width="520" cellpadding="0" cellspacing="0" style="background:white;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(10,37,64,0.08);">
              <tr>
                <td style="background:linear-gradient(135deg,#0A2540,#1352A0);padding:28px 40px;">
                  <table width="100%" cellpadding="0" cellspacing="0"><tr>
                    <td><span style="font-size:20px;font-weight:900;color:white;">SmartClinic</span><br>
                      <span style="font-size:11px;color:rgba(255,255,255,0.5);">Verification de votre compte</span></td>
                    <td align="right"><span style="background:#00C48C;color:white;font-size:11px;font-weight:700;padding:5px 12px;border-radius:20px;">Nouveau compte</span></td>
                  </tr></table>
                </td>
              </tr>
              <tr>
                <td style="padding:36px 40px;">
                  <p style="font-size:15px;color:#0A2540;font-weight:700;margin:0 0 6px;">Bonjour ${user.prenom} ${user.nom},</p>
                  <p style="font-size:13px;color:#64748B;margin:0 0 28px;line-height:1.6;">Bienvenue sur SmartClinic ! Voici votre code de verification pour activer votre compte.</p>
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr><td align="center" style="padding:0 0 28px;">
                      <div style="display:inline-block;background:#E8F1FD;border:2px solid #B5D4F4;border-radius:16px;padding:20px 40px;">
                        <p style="margin:0 0 4px;font-size:11px;font-weight:700;color:#64748B;letter-spacing:2px;text-transform:uppercase;">Code de verification</p>
                        <p style="margin:0;font-size:42px;font-weight:900;color:#1352A0;letter-spacing:10px;">${code}</p>
                      </div>
                    </td></tr>
                  </table>
                  <div style="background:#FFF4E5;border:1px solid #FED7AA;border-radius:10px;padding:14px 18px;margin-bottom:20px;">
                    <p style="margin:0;font-size:12px;color:#92400E;line-height:1.5;">
                      <strong>Ce code expire dans 10 minutes.</strong><br>
                      Si vous n'avez pas cree ce compte, ignorez cet email.
                    </p>
                  </div>
                  <p style="font-size:12px;color:#94A3B8;margin:0;">Ne partagez jamais ce code avec quelqu'un.</p>
                </td>
              </tr>
              <tr>
                <td style="background:#F8FAFC;padding:16px 40px;border-top:1px solid #F1F5F9;">
                  <p style="margin:0;font-size:11px;color:#94A3B8;text-align:center;">SmartClinic &copy; 2026 - Conakry, Guinee</p>
                </td>
              </tr>
            </table>
          </td></tr>
        </table>
      </body></html>
    `
  })
}

// ── INSCRIPTION PATIENT ──
export const register = async (req, res) => {
  try {
    const { nom, prenom, email, password, role, clinique_id } = req.body

    const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email])
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Cet email est deja utilise.' })
    }

    const hashedPassword = await bcrypt.hash(password, 12)
    const [result] = await pool.execute(
      'INSERT INTO users (nom, prenom, email, password, role, clinique_id) VALUES (?, ?, ?, ?, ?, ?)',
      [nom, prenom, email, hashedPassword, role || 'patient', clinique_id || 1]
    )

    // Créer dossier patient si rôle patient
    if ((role || 'patient') === 'patient') {
      const [patientResult] = await pool.execute(
        'INSERT INTO patients (user_id, clinique_id) VALUES (?, ?)',
        [result.insertId, clinique_id || 1]
      )
      const numeroDossier = 'SC-' + String(patientResult.insertId).padStart(5, '0')
      await pool.execute('UPDATE patients SET numero_dossier = ? WHERE id = ?', [numeroDossier, patientResult.insertId])
    }

    // ── 2FA à l'inscription pour tous les rôles ──
    await pool.execute('DELETE FROM otp_codes WHERE user_id = ?', [result.insertId])
    const code = generateOTP()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ')
    await pool.execute(
      'INSERT INTO otp_codes (user_id, code, expires_at) VALUES (?, ?, ?)',
      [result.insertId, code, expiresAt]
    )

    await sendOTPEmail({ nom, prenom, email }, code)

    return res.status(201).json({
      requires2FA: true,
      userId: result.insertId,
      email,
      message: 'Compte cree. Veuillez verifier votre email pour activer votre compte.'
    })
  } catch (err) {
    console.error('Erreur register :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── CONNEXION — plus de 2FA ──
export const login = async (req, res) => {
  try {
    const { email, password } = req.body

    const [users] = await pool.execute(
      `SELECT u.*, c.nom AS clinique_nom 
       FROM users u LEFT JOIN cliniques c ON u.clinique_id = c.id 
       WHERE u.email = ?`,
      [email]
    )
    if (users.length === 0) return res.status(401).json({ message: 'Email ou mot de passe incorrect.' })

    const user = users[0]
    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch) return res.status(401).json({ message: 'Email ou mot de passe incorrect.' })

    // Connexion directe pour tous les rôles
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, clinique_id: user.clinique_id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE }
    )

    res.status(200).json({
      requires2FA: false,
      message: 'Connexion reussie.',
      token,
      user: {
        id: user.id, nom: user.nom, prenom: user.prenom,
        email: user.email, role: user.role,
        clinique_id: user.clinique_id, clinique_nom: user.clinique_nom
      }
    })
  } catch (err) {
    console.error('Erreur login :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── VÉRIFICATION OTP (inscription) ──
export const verifyOTP = async (req, res) => {
  try {
    const { userId, code } = req.body

    if (!userId || !code) return res.status(400).json({ message: 'Donnees manquantes.' })

    const [otps] = await pool.execute(
      'SELECT * FROM otp_codes WHERE user_id = ? AND code = ?',
      [userId, code]
    )
    if (otps.length === 0) return res.status(400).json({ message: 'Code incorrect.' })

    if (new Date() > new Date(otps[0].expires_at)) {
      await pool.execute('DELETE FROM otp_codes WHERE user_id = ?', [userId])
      return res.status(400).json({ message: 'Code expire. Veuillez vous reinscrire.' })
    }

    const [users] = await pool.execute(
      `SELECT u.*, c.nom AS clinique_nom 
       FROM users u LEFT JOIN cliniques c ON u.clinique_id = c.id 
       WHERE u.id = ?`,
      [userId]
    )
    if (users.length === 0) return res.status(404).json({ message: 'Utilisateur introuvable.' })

    const user = users[0]
    await pool.execute('DELETE FROM otp_codes WHERE user_id = ?', [userId])

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, clinique_id: user.clinique_id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE }
    )

    res.status(200).json({
      message: 'Compte verifie avec succes.',
      token,
      user: {
        id: user.id, nom: user.nom, prenom: user.prenom,
        email: user.email, role: user.role,
        clinique_id: user.clinique_id, clinique_nom: user.clinique_nom
      }
    })
  } catch (err) {
    console.error('Erreur verifyOTP :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── RENVOYER OTP ──
export const resendOTP = async (req, res) => {
  try {
    const { userId } = req.body

    const [users] = await pool.execute('SELECT id, nom, prenom, email FROM users WHERE id = ?', [userId])
    if (users.length === 0) return res.status(404).json({ message: 'Utilisateur introuvable.' })

    const user = users[0]
    await pool.execute('DELETE FROM otp_codes WHERE user_id = ?', [userId])

    const code = generateOTP()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ')
    await pool.execute('INSERT INTO otp_codes (user_id, code, expires_at) VALUES (?, ?, ?)', [userId, code, expiresAt])

    await sendOTPEmail(user, code)

    res.status(200).json({ message: 'Nouveau code envoye.' })
  } catch (err) {
    console.error('Erreur resendOTP :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── PROFIL CONNECTÉ ──
export const getMe = async (req, res) => {
  try {
    const [users] = await pool.execute(
      `SELECT u.id, u.nom, u.prenom, u.email, u.role, u.clinique_id, u.created_at, c.nom AS clinique_nom
       FROM users u LEFT JOIN cliniques c ON u.clinique_id = c.id WHERE u.id = ?`,
      [req.user.id]
    )
    if (users.length === 0) return res.status(404).json({ message: 'Utilisateur introuvable.' })
    res.status(200).json({ user: users[0] })
  } catch (err) {
    console.error('Erreur getMe :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── INSCRIPTION CLINIQUE ──
export const registerClinic = async (req, res) => {
  try {
    const { nom, prenom, email, password, clinique_nom, clinique_adresse, clinique_telephone } = req.body

    const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email])
    if (existing.length > 0) return res.status(400).json({ message: 'Cet email est deja utilise.' })

    const [cliniqueResult] = await pool.execute(
      'INSERT INTO cliniques (nom, adresse, telephone, ville) VALUES (?, ?, ?, ?)',
      [clinique_nom || null, clinique_adresse || null, clinique_telephone || null, 'Conakry']
    )
    const clinique_id = cliniqueResult.insertId

    const hashedPassword = await bcrypt.hash(password, 12)
    const [userResult] = await pool.execute(
      'INSERT INTO users (nom, prenom, email, password, role, clinique_id) VALUES (?, ?, ?, ?, ?, ?)',
      [nom, prenom, email, hashedPassword, 'admin', clinique_id]
    )

    // ── 2FA à l'inscription pour l'admin aussi ──
    await pool.execute('DELETE FROM otp_codes WHERE user_id = ?', [userResult.insertId])
    const code = generateOTP()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ')
    await pool.execute(
      'INSERT INTO otp_codes (user_id, code, expires_at) VALUES (?, ?, ?)',
      [userResult.insertId, code, expiresAt]
    )

    await sendOTPEmail({ nom, prenom, email }, code)

    return res.status(201).json({
      requires2FA: true,
      userId: userResult.insertId,
      email,
      message: 'Clinique creee. Veuillez verifier votre email pour activer votre compte.'
    })
  } catch (err) {
    console.error('Erreur registerClinic :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── MOT DE PASSE OUBLIÉ ──
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body
    const [users] = await pool.execute('SELECT id, nom, prenom, email FROM users WHERE email = ?', [email])

    if (users.length === 0) {
      return res.status(200).json({ message: 'Si cet email existe, un lien de reinitialisation a ete envoye.' })
    }

    const user = users[0]
    await pool.execute('DELETE FROM password_resets WHERE email = ?', [email])

    const token = crypto.randomBytes(32).toString('hex')
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ')
    await pool.execute('INSERT INTO password_resets (email, token, expires_at) VALUES (?, ?, ?)', [email, token, expiresAt])

    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}&email=${encodeURIComponent(email)}`

    await sendMail({
      to: email,
      subject: 'SmartClinic - Reinitialisation de votre mot de passe',
      html: `
        <!DOCTYPE html><html><head><meta charset="utf-8"></head>
        <body style="margin:0;padding:0;background:#F1F5F9;font-family:Inter,Arial,sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;">
            <tr><td align="center">
              <table width="560" cellpadding="0" cellspacing="0" style="background:white;border-radius:16px;overflow:hidden;">
                <tr><td style="background:linear-gradient(135deg,#0A2540,#1352A0);padding:32px 40px;">
                  <span style="font-size:22px;font-weight:900;color:white;">SmartClinic</span>
                </td></tr>
                <tr><td style="padding:40px;">
                  <p style="font-size:16px;color:#0A2540;font-weight:700;margin:0 0 8px;">Bonjour ${user.prenom} ${user.nom},</p>
                  <p style="font-size:14px;color:#64748B;margin:0 0 24px;">Cliquez sur le bouton ci-dessous pour reinitialiser votre mot de passe.</p>
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr><td align="center" style="padding:8px 0 32px;">
                      <a href="${resetUrl}" style="display:inline-block;background:linear-gradient(135deg,#1352A0,#2E7EE8);color:white;font-size:15px;font-weight:700;padding:16px 40px;border-radius:12px;text-decoration:none;">
                        Reinitialiser mon mot de passe
                      </a>
                    </td></tr>
                  </table>
                  <div style="background:#FFF4E5;border:1px solid #FED7AA;border-radius:10px;padding:16px 20px;">
                    <p style="margin:0;font-size:13px;color:#92400E;"><strong>Ce lien expire dans 1 heure.</strong></p>
                  </div>
                </td></tr>
                <tr><td style="background:#F8FAFC;padding:20px 40px;border-top:1px solid #F1F5F9;">
                  <p style="margin:0;font-size:12px;color:#94A3B8;text-align:center;">SmartClinic &copy; 2026 - Conakry, Guinee</p>
                </td></tr>
              </table>
            </td></tr>
          </table>
        </body></html>
      `
    })

    res.status(200).json({ message: 'Si cet email existe, un lien de reinitialisation a ete envoye.' })
  } catch (err) {
    console.error('Erreur forgotPassword :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── RÉINITIALISATION MOT DE PASSE ──
export const resetPassword = async (req, res) => {
  try {
    const { email, token, password } = req.body

    if (!email || !token || !password) return res.status(400).json({ message: 'Donnees manquantes.' })
    if (password.length < 6) return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 6 caracteres.' })

    const [resets] = await pool.execute('SELECT * FROM password_resets WHERE email = ? AND token = ?', [email, token])
    if (resets.length === 0) return res.status(400).json({ message: 'Lien invalide ou deja utilise.' })

    if (new Date() > new Date(resets[0].expires_at)) {
      await pool.execute('DELETE FROM password_resets WHERE email = ?', [email])
      return res.status(400).json({ message: 'Ce lien a expire. Veuillez faire une nouvelle demande.' })
    }

    const hashedPassword = await bcrypt.hash(password, 12)
    await pool.execute('UPDATE users SET password = ? WHERE email = ?', [hashedPassword, email])
    await pool.execute('DELETE FROM password_resets WHERE email = ?', [email])

    res.status(200).json({ message: 'Mot de passe reinitialise avec succes.' })
  } catch (err) {
    console.error('Erreur resetPassword :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}