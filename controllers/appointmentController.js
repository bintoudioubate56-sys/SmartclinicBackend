import pool from '../config/database.js'

// ── TOUS LES RENDEZ-VOUS ──
export const getAllAppointments = async (req, res) => {
  try {
    const [appointments] = await pool.execute(`
      SELECT a.*,
        u1.nom AS patient_nom, u1.prenom AS patient_prenom,
        u2.nom AS doctor_nom, u2.prenom AS doctor_prenom
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u1 ON p.user_id = u1.id
      JOIN users u2 ON a.doctor_id = u2.id
      ORDER BY a.date_rdv DESC, a.heure DESC
    `)
    res.status(200).json({ appointments })
  } catch (err) {
    console.error('Erreur getAllAppointments :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── RENDEZ-VOUS PAR ID ──
export const getAppointmentById = async (req, res) => {
  try {
    const [appointments] = await pool.execute(`
      SELECT a.*,
        u1.nom AS patient_nom, u1.prenom AS patient_prenom,
        u2.nom AS doctor_nom, u2.prenom AS doctor_prenom
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u1 ON p.user_id = u1.id
      JOIN users u2 ON a.doctor_id = u2.id
      WHERE a.id = ?
    `, [req.params.id])

    if (appointments.length === 0) {
      return res.status(404).json({ message: 'Rendez-vous introuvable.' })
    }
    res.status(200).json({ appointment: appointments[0] })
  } catch (err) {
    console.error('Erreur getAppointmentById :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── RENDEZ-VOUS PAR MÉDECIN ──
export const getAppointmentsByDoctor = async (req, res) => {
  try {
    const [appointments] = await pool.execute(`
      SELECT a.*,
        u1.nom AS patient_nom, u1.prenom AS patient_prenom
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u1 ON p.user_id = u1.id
      WHERE a.doctor_id = ?
      ORDER BY a.date_rdv ASC, a.heure ASC
    `, [req.params.doctorId])
    res.status(200).json({ appointments })
  } catch (err) {
    console.error('Erreur getAppointmentsByDoctor :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── CRÉER UN RENDEZ-VOUS ──
export const createAppointment = async (req, res) => {
  try {
    const { patient_id, doctor_id, date_rdv, heure, motif } = req.body

    const [result] = await pool.execute(`
      INSERT INTO appointments (patient_id, doctor_id, date_rdv, heure, motif, statut)
      VALUES (?, ?, ?, ?, ?, 'pending')
    `, [patient_id, doctor_id, date_rdv, heure, motif])

    res.status(201).json({
      message: 'Rendez-vous créé avec succès.',
      appointmentId: result.insertId
    })
  } catch (err) {
    console.error('Erreur createAppointment :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── MODIFIER STATUT ──
export const updateAppointment = async (req, res) => {
  try {
    const { statut, motif, date_rdv, heure } = req.body

    // Construire la requête dynamiquement
    const fields = []
    const values = []

    if (statut !== undefined) { fields.push('statut = ?'); values.push(statut) }
    if (motif !== undefined) { fields.push('motif = ?'); values.push(motif) }
    if (date_rdv !== undefined) { fields.push('date_rdv = ?'); values.push(date_rdv) }
    if (heure !== undefined) { fields.push('heure = ?'); values.push(heure) }

    if (fields.length === 0) {
      return res.status(400).json({ message: 'Aucun champ à mettre à jour.' })
    }

    values.push(req.params.id)

    await pool.execute(
      `UPDATE appointments SET ${fields.join(', ')} WHERE id = ?`,
      values
    )

    res.status(200).json({ message: 'Rendez-vous mis à jour.' })
  } catch (err) {
    console.error('Erreur updateAppointment :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── SUPPRIMER ──
export const deleteAppointment = async (req, res) => {
  try {
    await pool.execute('DELETE FROM appointments WHERE id = ?', [req.params.id])
    res.status(200).json({ message: 'Rendez-vous supprimé.' })
  } catch (err) {
    console.error('Erreur deleteAppointment :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}