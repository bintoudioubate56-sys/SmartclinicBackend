import bcrypt from 'bcrypt'
import pool from '../config/database.js'

// ── TOUS LES UTILISATEURS (filtrés par clinique) ──
export const getAllUsers = async (req, res) => {
  try {
    const isAdmin = req.user.role === 'admin'
    const roleFilter = req.query.role
    const cliniqueFilter = isAdmin ? req.user.clinique_id : req.query.clinique_id

    let query = 'SELECT id, nom, prenom, email, role, clinique_id, created_at FROM users'
    const params = []
    const conditions = []

    if (cliniqueFilter) {
      conditions.push('clinique_id = ?')
      params.push(cliniqueFilter)
    }
    if (roleFilter) {
      conditions.push('role = ?')
      params.push(roleFilter)
    }
    if (conditions.length > 0) query += ' WHERE ' + conditions.join(' AND ')
    query += ' ORDER BY created_at DESC'

    const [users] = await pool.execute(query, params)
    res.status(200).json({ users })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── UN UTILISATEUR PAR ID ──
export const getUserById = async (req, res) => {
  try {
    const [users] = await pool.execute(
      'SELECT id, nom, prenom, email, role, clinique_id, created_at FROM users WHERE id = ?',
      [req.params.id]
    )
    if (users.length === 0) {
      return res.status(404).json({ message: 'Utilisateur introuvable.' })
    }
    res.status(200).json({ user: users[0] })
  } catch (err) {
    console.error('Erreur getUserById :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── CRÉER UN UTILISATEUR (admin crée personnel de sa clinique) ──
export const createUser = async (req, res) => {
  try {
    const { nom, prenom, email, password, role } = req.body
    
    // Récupérer clinique_id depuis le token OU forcer 1 si undefined
    const clinique_id = req.user.clinique_id || 1

    const [existing] = await pool.execute(
      'SELECT id FROM users WHERE email = ?', [email]
    )
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Cet email est déjà utilisé.' })
    }

    const hashedPassword = await bcrypt.hash(password, 12)

    const [result] = await pool.execute(
      'INSERT INTO users (nom, prenom, email, password, role, clinique_id) VALUES (?, ?, ?, ?, ?, ?)',
      [nom, prenom, email, hashedPassword, role, clinique_id]
    )

    res.status(201).json({
      message: 'Utilisateur créé.',
      user: { id: result.insertId, nom, prenom, email, role, clinique_id }
    })
  } catch (err) {
    console.error('Erreur createUser :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── MODIFIER UN UTILISATEUR ──
export const updateUser = async (req, res) => {
  try {
    const { nom, prenom, email, role, password } = req.body

    if (password && password.length >= 6) {
      const hashedPassword = await bcrypt.hash(password, 12)
      await pool.execute(
        'UPDATE users SET nom = ?, prenom = ?, email = ?, role = ?, password = ? WHERE id = ?',
        [nom, prenom, email, role, hashedPassword, req.params.id]
      )
    } else {
      await pool.execute(
        'UPDATE users SET nom = ?, prenom = ?, email = ?, role = ? WHERE id = ?',
        [nom, prenom, email, role, req.params.id]
      )
    }
    res.status(200).json({ message: 'Utilisateur mis à jour.' })
  } catch (err) {
    console.error('Erreur updateUser :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── SUPPRIMER UN UTILISATEUR ──
export const deleteUser = async (req, res) => {
  try {
    await pool.execute('DELETE FROM users WHERE id = ?', [req.params.id])
    res.status(200).json({ message: 'Utilisateur supprimé.' })
  } catch (err) {
    console.error('Erreur deleteUser :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}