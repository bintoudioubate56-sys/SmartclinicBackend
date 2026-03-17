import express from 'express'
import pool from '../config/database.js'
import { verifyToken } from '../middleware/auth.js'

const router = express.Router()

router.get('/', verifyToken, async (req, res) => {
  try {
    const [records] = await pool.execute(`
      SELECT mr.*,
        u1.nom AS patient_nom, u1.prenom AS patient_prenom,
        u2.nom AS doctor_nom, u2.prenom AS doctor_prenom
      FROM medical_records mr
      JOIN patients p ON mr.patient_id = p.id
      JOIN users u1 ON p.user_id = u1.id
      JOIN users u2 ON mr.doctor_id = u2.id
      ORDER BY mr.date_consultation DESC
    `)
    res.json({ records })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

router.post('/', verifyToken, async (req, res) => {
  try {
    const { patient_id, doctor_id, date_consultation, diagnostic, prescription, notes } = req.body
    const [result] = await pool.execute(`
      INSERT INTO medical_records (patient_id, doctor_id, date_consultation, diagnostic, prescription, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [patient_id, doctor_id, date_consultation, diagnostic, prescription, notes])
    res.status(201).json({ message: 'Consultation créée.', id: result.insertId })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

export default router