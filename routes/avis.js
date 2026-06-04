import express from 'express'
import pool from '../config/database.js'
import { verifyToken, requireRole } from '../middleware/auth.js'

const router = express.Router()

// ── AVIS PUBLICS D'UNE CLINIQUE (landing page) ──
router.get('/public/:clinique_id', async (req, res) => {
  try {
    const [avis] = await pool.execute(`
      SELECT a.id, a.note, a.commentaire, a.created_at,
        u.nom AS patient_nom, u.prenom AS patient_prenom
      FROM avis a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u ON p.user_id = u.id
      WHERE a.clinique_id = ?
      ORDER BY a.created_at DESC
      LIMIT 20
    `, [req.params.clinique_id])

    // Stats globales
    const [stats] = await pool.execute(`
      SELECT 
        COUNT(*) AS total,
        AVG(note) AS moyenne,
        SUM(CASE WHEN note = 5 THEN 1 ELSE 0 END) AS cinq,
        SUM(CASE WHEN note = 4 THEN 1 ELSE 0 END) AS quatre,
        SUM(CASE WHEN note = 3 THEN 1 ELSE 0 END) AS trois,
        SUM(CASE WHEN note = 2 THEN 1 ELSE 0 END) AS deux,
        SUM(CASE WHEN note = 1 THEN 1 ELSE 0 END) AS un
      FROM avis WHERE clinique_id = ?
    `, [req.params.clinique_id])

    res.json({ avis, stats: stats[0] })
  } catch (err) {
    console.error('Erreur avis public :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

// ── TOUS LES AVIS DE TOUTES LES CLINIQUES (landing page globale) ──
router.get('/public', async (req, res) => {
  try {
    const [avis] = await pool.execute(`
      SELECT a.id, a.note, a.commentaire, a.created_at,
        u.nom AS patient_nom, u.prenom AS patient_prenom,
        c.nom AS clinique_nom
      FROM avis a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u ON p.user_id = u.id
      JOIN cliniques c ON a.clinique_id = c.id
      ORDER BY a.created_at DESC
      LIMIT 6
    `)

    const [stats] = await pool.execute(`
      SELECT COUNT(*) AS total, AVG(note) AS moyenne FROM avis
    `)

    res.json({ avis, stats: stats[0] })
  } catch (err) {
    console.error('Erreur avis global :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

// ── AVIS DE MA CLINIQUE (admin) ──
router.get('/my-clinique', verifyToken, requireRole('admin'), async (req, res) => {
  try {
    const [avis] = await pool.execute(`
      SELECT a.id, a.note, a.commentaire, a.created_at,
        u.nom AS patient_nom, u.prenom AS patient_prenom
      FROM avis a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u ON p.user_id = u.id
      WHERE a.clinique_id = ?
      ORDER BY a.created_at DESC
    `, [req.user.clinique_id])

    const [stats] = await pool.execute(`
      SELECT COUNT(*) AS total, AVG(note) AS moyenne,
        SUM(CASE WHEN note = 5 THEN 1 ELSE 0 END) AS cinq,
        SUM(CASE WHEN note = 4 THEN 1 ELSE 0 END) AS quatre,
        SUM(CASE WHEN note = 3 THEN 1 ELSE 0 END) AS trois,
        SUM(CASE WHEN note = 2 THEN 1 ELSE 0 END) AS deux,
        SUM(CASE WHEN note = 1 THEN 1 ELSE 0 END) AS un
      FROM avis WHERE clinique_id = ?
    `, [req.user.clinique_id])

    res.json({ avis, stats: stats[0] })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

// ── VÉRIFIER SI LE PATIENT A DÉJÀ LAISSÉ UN AVIS ──
router.get('/my', verifyToken, requireRole('patient'), async (req, res) => {
  try {
    const [patients] = await pool.execute(
      'SELECT id FROM patients WHERE user_id = ?', [req.user.id]
    )
    if (patients.length === 0) return res.json({ avis: [] })

    const [avis] = await pool.execute(
      'SELECT * FROM avis WHERE patient_id = ? ORDER BY created_at DESC',
      [patients[0].id]
    )
    res.json({ avis })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

// ── CRÉER UN AVIS ──
router.post('/', verifyToken, requireRole('patient'), async (req, res) => {
  try {
    const { clinique_id, note, commentaire } = req.body

    if (!clinique_id || !note) {
      return res.status(400).json({ message: 'Clinique et note sont obligatoires.' })
    }
    if (note < 1 || note > 5) {
      return res.status(400).json({ message: 'La note doit etre entre 1 et 5.' })
    }

    const [patients] = await pool.execute(
      'SELECT id FROM patients WHERE user_id = ?', [req.user.id]
    )
    if (patients.length === 0) {
      return res.status(404).json({ message: 'Dossier patient introuvable.' })
    }
    const patient_id = patients[0].id

    // Vérifier si avis déjà laissé pour cette clinique
    const [existing] = await pool.execute(
      'SELECT id FROM avis WHERE patient_id = ? AND clinique_id = ?',
      [patient_id, clinique_id]
    )
    if (existing.length > 0) {
      return res.status(400).json({ message: 'Vous avez deja laisse un avis pour cette clinique.' })
    }

    // Vérifier que le patient a bien eu une consultation dans cette clinique
    const [consultations] = await pool.execute(`
      SELECT a.id FROM appointments a
      WHERE a.patient_id = ? AND a.clinique_id = ? AND a.statut = 'completed'
      LIMIT 1
    `, [patient_id, clinique_id])

    if (consultations.length === 0) {
      return res.status(400).json({ message: 'Vous devez avoir effectue une consultation pour laisser un avis.' })
    }

    await pool.execute(
      'INSERT INTO avis (patient_id, clinique_id, note, commentaire) VALUES (?, ?, ?, ?)',
      [patient_id, clinique_id, note, commentaire || '']
    )

    res.status(201).json({ message: 'Avis enregistre avec succes.' })
  } catch (err) {
    console.error('Erreur create avis :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

// ── SUPPRIMER UN AVIS (admin) ──
router.delete('/:id', verifyToken, requireRole('admin'), async (req, res) => {
  try {
    await pool.execute('DELETE FROM avis WHERE id = ?', [req.params.id])
    res.json({ message: 'Avis supprime.' })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

export default router