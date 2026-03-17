import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import pool from '../config/database.js'

// ── INSCRIPTION ──
export const register = async (req, res) => {
  try {
    const { nom, prenom, email, password, role, clinique_id } = req.body

    const [existing] = await pool.execute(
      'SELECT id FROM users WHERE email = ?', [email]
    )
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Cet email est déjà utilisé.' })
    }

    const hashedPassword = await bcrypt.hash(password, 12)

    const [result] = await pool.execute(
      'INSERT INTO users (nom, prenom, email, password, role, clinique_id) VALUES (?, ?, ?, ?, ?, ?)',
      [nom, prenom, email, hashedPassword, role || 'patient', clinique_id || 1]
    )

    const token = jwt.sign(
      { id: result.insertId, email, role: role || 'patient', clinique_id: clinique_id || 1 },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE }
    )

    res.status(201).json({
      message: 'Compte créé avec succès.',
      token,
      user: {
        id: result.insertId,
        nom, prenom, email,
        role: role || 'patient',
        clinique_id: clinique_id || 1,
      }
    })
  } catch (err) {
    console.error('Erreur register :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── CONNEXION ──
export const login = async (req, res) => {
  try {
    const { email, password } = req.body

    const [users] = await pool.execute(
      `SELECT u.*, c.nom AS clinique_nom 
       FROM users u 
       LEFT JOIN cliniques c ON u.clinique_id = c.id 
       WHERE u.email = ?`,
      [email]
    )
    if (users.length === 0) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect.' })
    }

    const user = users[0]

    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect.' })
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, clinique_id: user.clinique_id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE }
    )

    res.status(200).json({
      message: 'Connexion réussie.',
      token,
      user: {
        id: user.id,
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        role: user.role,
        clinique_id: user.clinique_id,
        clinique_nom: user.clinique_nom,
      }
    })
  } catch (err) {
    console.error('Erreur login :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── PROFIL CONNECTÉ ──
export const getMe = async (req, res) => {
  try {
    const [users] = await pool.execute(
      `SELECT u.id, u.nom, u.prenom, u.email, u.role, u.clinique_id, 
              u.created_at, c.nom AS clinique_nom
       FROM users u
       LEFT JOIN cliniques c ON u.clinique_id = c.id
       WHERE u.id = ?`,
      [req.user.id]
    )
    if (users.length === 0) {
      return res.status(404).json({ message: 'Utilisateur introuvable.' })
    }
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

    // Vérifier email
    const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email])
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Cet email est déjà utilisé.' })
    }

    // 1. Créer la clinique
    const [cliniqueResult] = await pool.execute(
      'INSERT INTO cliniques (nom, adresse, telephone, ville) VALUES (?, ?, ?, ?)',
      [clinique_nom || null, clinique_adresse || null, clinique_telephone || null, 'Conakry']
    )
    const clinique_id = cliniqueResult.insertId

    // 2. Créer l'admin lié à cette clinique
    const hashedPassword = await bcrypt.hash(password, 12)
    const [userResult] = await pool.execute(
      'INSERT INTO users (nom, prenom, email, password, role, clinique_id) VALUES (?, ?, ?, ?, ?, ?)',
      [nom, prenom, email, hashedPassword, 'admin', clinique_id]
    )

    // 3. Générer token
    const token = jwt.sign(
      { id: userResult.insertId, email, role: 'admin', clinique_id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE }
    )

    res.status(201).json({
      message: 'Clinique créée avec succès.',
      token,
      user: {
        id: userResult.insertId,
        nom, prenom, email,
        role: 'admin',
        clinique_id,
        clinique_nom,
      }
    })
  } catch (err) {
    console.error('Erreur registerClinic :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}