import express from 'express'
import pool from '../config/database.js'
import { verifyToken } from '../middleware/auth.js'

const router = express.Router()

// ── MES CONSULTATIONS (patient connecté) ──
router.get('/my', verifyToken, async (req, res) => {
  try {
    const [patients] = await pool.execute(
      'SELECT id FROM patients WHERE user_id = ?',
      [req.user.id]
    )
    if (patients.length === 0) {
      return res.status(404).json({ message: 'Dossier patient introuvable.' })
    }
    const patient_id = patients[0].id

    const [records] = await pool.execute(`
      SELECT mr.*,
        u2.nom AS doctor_nom, u2.prenom AS doctor_prenom,
        c.nom AS clinique_nom,
        o.medicaments AS ord_medicaments,
        o.instructions AS ord_instructions,
        o.numero AS ord_numero
      FROM medical_records mr
      JOIN users u2 ON mr.doctor_id = u2.id
      LEFT JOIN cliniques c ON u2.clinique_id = c.id
      LEFT JOIN ordonnances o ON o.consultation_id = mr.id
      WHERE mr.patient_id = ?
      ORDER BY mr.date_consultation DESC
    `, [patient_id])

    // Parser le JSON medicaments pour chaque record
    const parsed = records.map(r => ({
      ...r,
      ord_medicaments: r.ord_medicaments
        ? (typeof r.ord_medicaments === 'string'
            ? JSON.parse(r.ord_medicaments)
            : r.ord_medicaments)
        : null
    }))

    res.json({ records: parsed })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

// ── TOUS LES DOSSIERS (doctor / admin / receptionist) avec filtre patient_id optionnel ──
router.get('/', verifyToken, async (req, res) => {
  try {
    const { role, clinique_id, id: user_id } = req.user
    const { patient_id } = req.query

    let conditions = []
    let params = []

    if (role === 'admin' || role === 'receptionist') {
      conditions.push('u2.clinique_id = ?')
      params.push(clinique_id)
    } else if (role === 'doctor') {
      conditions.push('mr.doctor_id = ?')
      params.push(user_id)
    }

    if (patient_id) {
      conditions.push('mr.patient_id = ?')
      params.push(patient_id)
    }

    const whereClause = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : ''

    const [records] = await pool.execute(`
      SELECT mr.*,
        u1.nom AS patient_nom, u1.prenom AS patient_prenom,
        u2.nom AS doctor_nom, u2.prenom AS doctor_prenom
      FROM medical_records mr
      JOIN patients p ON mr.patient_id = p.id
      JOIN users u1 ON p.user_id = u1.id
      JOIN users u2 ON mr.doctor_id = u2.id
      ${whereClause}
      ORDER BY mr.date_consultation DESC
    `, params)

    res.json({ records })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

// ── CRÉER UNE CONSULTATION ──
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