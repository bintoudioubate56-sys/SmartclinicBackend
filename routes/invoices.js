import express from 'express'
import pool from '../config/database.js'
import { verifyToken } from '../middleware/auth.js'

const router = express.Router()

router.get('/', verifyToken, async (req, res) => {
  try {
    const [invoices] = await pool.execute(`
      SELECT i.*,
        u.nom AS patient_nom, u.prenom AS patient_prenom
      FROM invoices i
      JOIN patients p ON i.patient_id = p.id
      JOIN users u ON p.user_id = u.id
      ORDER BY i.created_at DESC
    `)
    res.json({ invoices })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

router.post('/', verifyToken, async (req, res) => {
  try {
    const { patient_id, montant, mode_paiement, statut } = req.body
    const [result] = await pool.execute(`
      INSERT INTO invoices (patient_id, montant, mode_paiement, statut)
      VALUES (?, ?, ?, ?)
    `, [patient_id, montant, mode_paiement, statut || 'pending'])
    res.status(201).json({ message: 'Facture créée.', id: result.insertId })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

router.put('/:id', verifyToken, async (req, res) => {
  try {
    const { statut } = req.body
    await pool.execute('UPDATE invoices SET statut = ? WHERE id = ?', [statut, req.params.id])
    res.json({ message: 'Facture mise à jour.' })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

export default router