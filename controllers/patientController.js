import bcrypt from 'bcrypt'
import pool from '../config/database.js'

// ── TOUS LES PATIENTS ──
export const getAllPatients = async (req, res) => {
  try {
    const clinique_id = req.user.clinique_id

    const [patients] = await pool.execute(`
      SELECT p.*, u.nom, u.prenom, u.email
      FROM patients p
      JOIN users u ON p.user_id = u.id
      WHERE p.clinique_id = ?
      ORDER BY p.created_at DESC
    `, [clinique_id])

    res.status(200).json({ patients })
  } catch (err) {
    console.error('Erreur getAllPatients :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── MON PROFIL PATIENT (connecté) ──
export const getMyPatient = async (req, res) => {
  try {
    const [patients] = await pool.execute(`
      SELECT p.*, u.nom, u.prenom, u.email
      FROM patients p
      JOIN users u ON p.user_id = u.id
      WHERE p.user_id = ?
    `, [req.user.id])

    if (patients.length === 0) {
      return res.status(404).json({ message: 'Dossier patient introuvable.' })
    }
    res.status(200).json({ patient: patients[0] })
  } catch (err) {
    console.error('Erreur getMyPatient :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── UN PATIENT PAR ID ──
export const getPatientById = async (req, res) => {
  try {
    const [patients] = await pool.execute(`
      SELECT p.*, u.nom, u.prenom, u.email 
      FROM patients p
      JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `, [req.params.id])

    if (patients.length === 0) {
      return res.status(404).json({ message: 'Patient introuvable.' })
    }
    res.status(200).json({ patient: patients[0] })
  } catch (err) {
    console.error('Erreur getPatientById :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── CRÉER UN PATIENT (par réceptionniste ou admin) ──
export const createPatient = async (req, res) => {
  try {
    const {
      nom, prenom, email,
      date_naissance, telephone, adresse,
      groupe_sanguin, allergies, contact_urgence
    } = req.body

    const clinique_id = req.user.clinique_id

    if (!nom || !prenom) {
      return res.status(400).json({ message: 'Nom et prenom sont obligatoires.' })
    }

    // ── 1. Vérifier si email déjà utilisé ──
    if (email) {
      const [existing] = await pool.execute(
        'SELECT id FROM users WHERE email = ?', [email]
      )
      if (existing.length > 0) {
        return res.status(400).json({ message: 'Cet email est deja utilise.' })
      }
    }

    // ── 2. Générer un email par défaut si non fourni ──
    const finalEmail = email || `patient_${Date.now()}@smartclinic.gn`

    // ── 3. Créer le compte user avec mot de passe temporaire ──
    const tempPassword = Math.random().toString(36).slice(-8) // ex: "k3p9x2mz"
    const hashedPassword = await bcrypt.hash(tempPassword, 12)

    const [userResult] = await pool.execute(
      'INSERT INTO users (nom, prenom, email, password, role, clinique_id) VALUES (?, ?, ?, ?, ?, ?)',
      [nom, prenom, finalEmail, hashedPassword, 'patient', clinique_id]
    )
    const user_id = userResult.insertId

    // ── 4. Créer le dossier patient ──
    const [patientResult] = await pool.execute(`
      INSERT INTO patients
      (user_id, clinique_id, date_naissance, telephone, adresse, groupe_sanguin, allergies, contact_urgence)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      user_id,
      clinique_id,
      date_naissance || null,
      telephone || null,
      adresse || null,
      groupe_sanguin || null,
      allergies || null,
      contact_urgence || null
    ])

    // ── 5. Générer numéro dossier ──
    const numeroDossier = 'SC-' + String(patientResult.insertId).padStart(5, '0')
    await pool.execute(
      'UPDATE patients SET numero_dossier = ? WHERE id = ?',
      [numeroDossier, patientResult.insertId]
    )

    res.status(201).json({
      message: 'Patient cree avec succes.',
      patientId: patientResult.insertId,
      userId: user_id,
      numeroDossier,
      tempPassword, // Affiché une seule fois pour la réceptionniste
    })
  } catch (err) {
    console.error('Erreur createPatient :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── MODIFIER UN PATIENT ──
export const updatePatient = async (req, res) => {
  try {
    const {
      date_naissance, telephone, adresse,
      groupe_sanguin, allergies, contact_urgence
    } = req.body

    await pool.execute(`
      UPDATE patients 
      SET date_naissance = ?, telephone = ?, adresse = ?,
          groupe_sanguin = ?, allergies = ?, contact_urgence = ?
      WHERE id = ?
    `, [date_naissance, telephone, adresse, groupe_sanguin, allergies, contact_urgence, req.params.id])

    res.status(200).json({ message: 'Patient mis a jour.' })
  } catch (err) {
    console.error('Erreur updatePatient :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── MODIFIER MON PROFIL (patient connecté) ──
export const updateMyPatient = async (req, res) => {
  try {
    const {
      date_naissance, telephone, adresse,
      groupe_sanguin, allergies, contact_urgence
    } = req.body

    const [patients] = await pool.execute(
      'SELECT id FROM patients WHERE user_id = ?', [req.user.id]
    )
    if (patients.length === 0) {
      return res.status(404).json({ message: 'Dossier patient introuvable.' })
    }

    await pool.execute(`
      UPDATE patients 
      SET date_naissance = ?, telephone = ?, adresse = ?,
          groupe_sanguin = ?, allergies = ?, contact_urgence = ?
      WHERE user_id = ?
    `, [date_naissance, telephone, adresse, groupe_sanguin, allergies, contact_urgence, req.user.id])

    res.status(200).json({ message: 'Profil mis a jour.' })
  } catch (err) {
    console.error('Erreur updateMyPatient :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── SUPPRIMER UN PATIENT ──
export const deletePatient = async (req, res) => {
  try {
    await pool.execute('DELETE FROM patients WHERE id = ?', [req.params.id])
    res.status(200).json({ message: 'Patient supprime.' })
  } catch (err) {
    console.error('Erreur deletePatient :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}