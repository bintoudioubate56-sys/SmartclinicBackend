import express from 'express'
import pool from '../config/database.js'
import { verifyToken, requireRole } from '../middleware/auth.js'

const router = express.Router()

// ── SCORING SPÉCIALITÉ / MOTIF ──
const scoreSpecialite = (specialite, motif) => {
  if (!specialite || !motif) return 0
  const s = specialite.toLowerCase()
  const m = motif.toLowerCase()

  const mapping = {
    'generaliste': ['fievre', 'grippe', 'toux', 'rhume', 'consultation', 'general', 'fatigue', 'douleur', 'mal', 'bilan', 'paludisme', 'anemie'],
    'pediatre': ['enfant', 'bebe', 'pediatr', 'nourrisson', 'vaccination', 'croissance'],
    'cardiologue': ['coeur', 'cardiaque', 'tension', 'pression', 'palpitation', 'essoufflement', 'infarctus'],
    'gynecologue': ['gyneco', 'femme', 'menstruation', 'grossesse', 'enceinte', 'contraception'],
    'dermatologue': ['peau', 'dermat', 'acne', 'eczema', 'allergie', 'eruption', 'bouton'],
    'ophtalmologue': ['oeil', 'vision', 'vue', 'lunettes'],
    'dentiste': ['dent', 'dentaire', 'carie', 'gencive', 'bouche'],
    'neurologue': ['tete', 'migraine', 'neurolog', 'cerveau', 'epilepsie', 'memoire'],
    'gastrologue': ['estomac', 'gastro', 'abdomen', 'abdominal', 'digestion', 'intestin', 'nausee', 'vomissement', 'ventre'],
    'urologue': ['urine', 'renal', 'rein', 'prostate'],
    'orthopediste': ['os', 'fracture', 'arthrose', 'genou', 'hanche', 'dos', 'vertebre'],
  }

  for (const [spec, keywords] of Object.entries(mapping)) {
    if (s.includes(spec)) {
      for (const kw of keywords) {
        if (m.includes(kw)) return 3
      }
      return 1
    }
  }
  return 0
}

// ── MÉDECINS DISPONIBLES sur un créneau ──
router.get('/available', verifyToken, async (req, res) => {
  try {
    const { date, heure, clinique_id, motif } = req.query

    if (!date || !heure || !clinique_id) {
      return res.status(400).json({ message: 'date, heure et clinique_id sont requis.' })
    }

    const [h] = heure.split(':').map(Number)
    const shiftDemande = h >= 17 ? 'nuit' : 'jour'

    const rdvDate = new Date(date)
    const dayOfWeek = rdvDate.getDay() === 0 ? 7 : rdvDate.getDay()

    const [doctors] = await pool.execute(`
      SELECT DISTINCT u.id, u.nom, u.prenom, u.email, u.specialite,
        d.shift, d.heure_debut, d.heure_fin
      FROM users u
      JOIN disponibilites d ON d.doctor_id = u.id
      WHERE u.role = 'doctor'
        AND u.clinique_id = ?
        AND d.jour = ?
        AND d.actif = 1
        AND (d.shift = ? OR d.shift = 'les_deux')
        AND d.heure_debut <= ?
        AND d.heure_fin > ?
        AND u.id NOT IN (
          SELECT COALESCE(a.doctor_id, -1) FROM appointments a
          WHERE a.date_rdv = ? AND a.heure = ?
            AND a.statut NOT IN ('cancelled')
            AND a.doctor_id IS NOT NULL
        )
      ORDER BY u.nom ASC
    `, [clinique_id, dayOfWeek, shiftDemande, heure, heure, date, heure])

    if (doctors.length === 0) {
      const [allDoctors] = await pool.execute(`
        SELECT u.id, u.nom, u.prenom, u.email, u.specialite,
          'jour' AS shift, '08:00:00' AS heure_debut, '17:00:00' AS heure_fin
        FROM users u
        WHERE u.role = 'doctor' AND u.clinique_id = ?
        ORDER BY u.nom ASC
      `, [clinique_id])

      const scored = allDoctors.map(d => ({
        ...d,
        score: scoreSpecialite(d.specialite, motif || ''),
        fallback: true
      })).sort((a, b) => b.score - a.score)

      return res.json({ doctors: scored, fallback: true, shiftDemande })
    }

    const scored = doctors.map(d => ({
      ...d,
      score: scoreSpecialite(d.specialite, motif || ''),
      fallback: false
    })).sort((a, b) => b.score - a.score)

    res.json({ doctors: scored, fallback: false, shiftDemande })
  } catch (err) {
    console.error('Erreur available doctors :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

// ── PLANNING D'UN MÉDECIN ──
router.get('/my', verifyToken, requireRole('doctor'), async (req, res) => {
  try {
    const [dispos] = await pool.execute(
      'SELECT * FROM disponibilites WHERE doctor_id = ? ORDER BY jour, heure_debut',
      [req.user.id]
    )
    res.json({ disponibilites: dispos })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

// ── SAUVEGARDER PLANNING ──
router.post('/my', verifyToken, requireRole('doctor'), async (req, res) => {
  try {
    const { disponibilites } = req.body
    const doctor_id = req.user.id
    const clinique_id = req.user.clinique_id

    await pool.execute('DELETE FROM disponibilites WHERE doctor_id = ?', [doctor_id])

    if (disponibilites && disponibilites.length > 0) {
      for (const d of disponibilites) {
        if (d.actif && d.heure_debut && d.heure_fin) {
          await pool.execute(
            'INSERT INTO disponibilites (doctor_id, jour, heure_debut, heure_fin, actif, shift, clinique_id) VALUES (?, ?, ?, ?, 1, ?, ?)',
            [doctor_id, d.jour, d.heure_debut, d.heure_fin, d.shift || 'jour', clinique_id]
          )
        }
      }
    }

    res.json({ message: 'Planning sauvegarde.' })
  } catch (err) {
    console.error('Erreur save planning :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

export default router