import express from 'express'
import pool from '../config/database.js'
import { verifyToken, requireRole } from '../middleware/auth.js'

const router = express.Router()

// Générer un numéro unique
const genNumero = () => {
  const date = new Date()
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const rand = Math.floor(Math.random() * 9000) + 1000
  return `ORD-${y}${m}${d}-${rand}`
}

// Créer une ordonnance
router.post('/', verifyToken, requireRole('doctor'), async (req, res) => {
  try {
    const { consultation_id, patient_id, diagnostic, medicaments, instructions } = req.body
    const numero = genNumero()
    const [result] = await pool.execute(`
      INSERT INTO ordonnances (consultation_id, patient_id, doctor_id, numero, diagnostic, medicaments, instructions)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [consultation_id, patient_id, req.user.id, numero, diagnostic, JSON.stringify(medicaments), instructions])
    res.status(201).json({ message: 'Ordonnance créée.', id: result.insertId, numero })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

// Récupérer toutes les ordonnances
router.get('/', verifyToken, requireRole('doctor', 'admin'), async (req, res) => {
  try {
    const { role, clinique_id, id: user_id } = req.user

    let whereClause = ''
    let params = []

    if (role === 'admin') {
      whereClause = 'WHERE u2.clinique_id = ?'
      params = [clinique_id]
    } else if (role === 'doctor') {
      whereClause = 'WHERE o.doctor_id = ?'
      params = [user_id]
    }

    const [rows] = await pool.execute(`
      SELECT o.*,
        u1.nom AS patient_nom, u1.prenom AS patient_prenom,
        u2.nom AS doctor_nom, u2.prenom AS doctor_prenom
      FROM ordonnances o
      JOIN patients p ON o.patient_id = p.id
      JOIN users u1 ON p.user_id = u1.id
      JOIN users u2 ON o.doctor_id = u2.id
      ${whereClause}
      ORDER BY o.created_at DESC
    `, params)

    res.json({ ordonnances: rows })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

export default router