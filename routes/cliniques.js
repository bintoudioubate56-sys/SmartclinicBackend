import express from 'express'
import pool from '../config/database.js'
import { verifyToken, requireRole } from '../middleware/auth.js'

const router = express.Router()

// ── TOUTES LES CLINIQUES (patient peut accéder) ──
router.get('/', verifyToken, async (req, res) => {
  try {
    const [cliniques] = await pool.execute(
      'SELECT id, nom, adresse, telephone, ville FROM cliniques ORDER BY nom ASC'
    )
    res.json({ cliniques })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

// ── MA CLINIQUE (admin seulement) ──
router.get('/me', verifyToken, requireRole('admin'), async (req, res) => {
  try {
    const clinique_id = req.user.clinique_id || 1
    const [rows] = await pool.execute('SELECT * FROM cliniques WHERE id = ?', [clinique_id])
    if (rows.length === 0) return res.status(404).json({ message: 'Clinique introuvable.' })
    res.json({ clinique: rows[0] })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

router.put('/me', verifyToken, requireRole('admin'), async (req, res) => {
  try {
    const clinique_id = req.user.clinique_id || 1
    const { nom, adresse, telephone, email, ville } = req.body
    await pool.execute(
      'UPDATE cliniques SET nom = ?, adresse = ?, telephone = ?, email = ?, ville = ? WHERE id = ?',
      [nom, adresse, telephone, email, ville, clinique_id]
    )
    res.json({ message: 'Clinique mise à jour.' })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

export default router