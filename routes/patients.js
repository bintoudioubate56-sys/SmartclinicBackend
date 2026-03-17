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