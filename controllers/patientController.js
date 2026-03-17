import pool from '../config/database.js'

// ── TOUS LES PATIENTS ──
export const getAllPatients = async (req, res) => {
  try {
    const [patients] = await pool.execute(`
      SELECT p.*, u.nom, u.prenom, u.email 
      FROM patients p
      JOIN users u ON p.user_id = u.id
      ORDER BY p.created_at DESC
    `)
    res.status(200).json({ patients })
  } catch (err) {
    console.error('Erreur getAllPatients :', err)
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

// ── CRÉER UN PATIENT ──
export const createPatient = async (req, res) => {
  try {
    const {
      user_id,
      date_naissance,
      telephone,
      adresse,
      groupe_sanguin,
      allergies,
      contact_urgence
    } = req.body

    const [result] = await pool.execute(`
      INSERT INTO patients 
      (user_id, date_naissance, telephone, adresse, groupe_sanguin, allergies, contact_urgence)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      user_id || null,
      date_naissance || null,
      telephone || null,
      adresse || null,
      groupe_sanguin || null,
      allergies || null,
      contact_urgence || null
    ])

    res.status(201).json({
      message: 'Patient créé avec succès.',
      patientId: result.insertId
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
      date_naissance,
      telephone,
      adresse,
      groupe_sanguin,
      allergies,
      contact_urgence
    } = req.body

    await pool.execute(`
      UPDATE patients 
      SET date_naissance = ?, telephone = ?, adresse = ?,
          groupe_sanguin = ?, allergies = ?, contact_urgence = ?
      WHERE id = ?
    `, [date_naissance, telephone, adresse, groupe_sanguin, allergies, contact_urgence, req.params.id])

    res.status(200).json({ message: 'Patient mis à jour.' })
  } catch (err) {
    console.error('Erreur updatePatient :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── SUPPRIMER UN PATIENT ──
export const deletePatient = async (req, res) => {
  try {
    await pool.execute('DELETE FROM patients WHERE id = ?', [req.params.id])
    res.status(200).json({ message: 'Patient supprimé.' })
  } catch (err) {
    console.error('Erreur deletePatient :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}