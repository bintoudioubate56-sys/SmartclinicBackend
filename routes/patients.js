import pool from '../config/database.js'
import express from 'express'
import {
  getAllPatients,
  getPatientById,
  createPatient,
  updatePatient,
  deletePatient
} from '../controllers/patientController.js'
import { verifyToken, requireRole } from '../middleware/auth.js'

const router = express.Router()
// ── PAGE URGENCE PUBLIQUE ──
router.get('/urgence/:dossier', async (req, res) => {
  try {
    const dossier = req.params.dossier // ex: SC-00001
    const id = parseInt(dossier.replace('SC-', ''))

    const [patients] = await pool.execute(
      `SELECT p.*, u.nom, u.prenom, u.email
       FROM patients p
       JOIN users u ON p.user_id = u.id
       WHERE p.id = ?`,
      [id]
    )
    if (patients.length === 0) {
      return res.status(404).json({ message: 'Dossier introuvable.' })
    }
    // Retourne seulement les infos d'urgence — pas les données sensibles
    const p = patients[0]
    res.json({
      nom: p.nom,
      prenom: p.prenom,
      dossier: `SC-${String(p.id).padStart(5, '0')}`,
      groupe_sanguin: p.groupe_sanguin || '—',
      allergies: p.allergies || 'Aucune',
      contact_urgence: p.contact_urgence || '—',
      telephone: p.telephone || '—',
      date_naissance: p.date_naissance || null,
    })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})
router.get('/me', verifyToken, requireRole('patient'), async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM patients WHERE user_id = ?',
      [req.user.id]
    )
    if (rows.length === 0) return res.status(404).json({ message: 'Profil patient introuvable.' })
    res.json({ patient: rows[0] })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})
// Mettre à jour les infos basiques du patient
router.put('/me', verifyToken, requireRole('patient'), async (req, res) => {
  try {
    const { date_naissance, telephone, adresse, groupe_sanguin, allergies, contact_urgence } = req.body
    await pool.execute(
      `UPDATE patients 
       SET date_naissance = ?, telephone = ?, adresse = ?, 
           groupe_sanguin = ?, allergies = ?, contact_urgence = ?
       WHERE user_id = ?`,
      [date_naissance, telephone, adresse, groupe_sanguin, allergies, contact_urgence, req.user.id]
    )
    res.json({ message: 'Profil mis à jour.' })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})
// Mettre à jour la photo
router.put('/me/photo', verifyToken, requireRole('patient'), async (req, res) => {
  try {
    const { photo } = req.body
    await pool.execute(
      'UPDATE patients SET photo = ? WHERE user_id = ?',
      [photo, req.user.id]
    )
    res.json({ message: 'Photo mise à jour.' })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

router.get('/:id', verifyToken, getPatientById)
router.post('/', verifyToken, requireRole('admin', 'receptionist'), createPatient)
router.put('/:id', verifyToken, requireRole('admin', 'receptionist'), updatePatient)
router.delete('/:id', verifyToken, requireRole('admin'), deletePatient)
router.get('/', verifyToken, requireRole('admin', 'doctor', 'receptionist', 'patient'), getAllPatients)
export default router