import pool from '../config/database.js'
import { sendMail } from '../utils/mailer.js'

// ── FORMAT DATE dd/mm/yyyy ──
const formatDate = (dateStr) => {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  const day = String(d.getDate()).padStart(2, '0')
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const year = d.getFullYear()
  return `${day}/${month}/${year}`
}

// ── EMAIL CONFIRMATION RDV ──
const sendConfirmationEmail = async ({ to, patientPrenom, patientNom, doctorPrenom, doctorNom, date, heure, motif, clinique }) => {
  await sendMail({
    to, subject: 'SmartClinic - Confirmation de votre rendez-vous',
    html: `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
    <body style="margin:0;padding:0;background:#F1F5F9;font-family:Inter,Arial,sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;"><tr><td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:white;border-radius:16px;overflow:hidden;">
          <tr><td style="background:linear-gradient(135deg,#0A2540,#1352A0);padding:28px 40px;">
            <table width="100%"><tr>
              <td><span style="font-size:20px;font-weight:900;color:white;">SmartClinic</span></td>
              <td align="right"><span style="background:#00C48C;color:white;font-size:11px;font-weight:700;padding:6px 14px;border-radius:20px;">CONFIRME</span></td>
            </tr></table>
          </td></tr>
          <tr><td style="padding:36px 40px;">
            <p style="font-size:16px;color:#0A2540;font-weight:700;margin:0 0 6px;">Bonjour ${patientPrenom} ${patientNom},</p>
            <p style="font-size:14px;color:#64748B;margin:0 0 24px;">Votre rendez-vous a ete confirme.</p>
            <table width="100%" style="background:#F8FAFC;border-radius:12px;margin-bottom:24px;">
              <tr><td style="padding:16px 20px;border-bottom:1px solid #F1F5F9;">
                <table width="100%"><tr>
                  <td><p style="margin:0 0 2px;font-size:10px;color:#94A3B8;text-transform:uppercase;">Date</p>
                    <p style="margin:0;font-size:15px;font-weight:700;color:#0A2540;">${formatDate(date)}</p></td>
                  <td><p style="margin:0 0 2px;font-size:10px;color:#94A3B8;text-transform:uppercase;">Heure</p>
                    <p style="margin:0;font-size:15px;font-weight:700;color:#0A2540;">${heure}</p></td>
                </tr></table>
              </td></tr>
              <tr><td style="padding:16px 20px;border-bottom:1px solid #F1F5F9;">
                <p style="margin:0 0 2px;font-size:10px;color:#94A3B8;text-transform:uppercase;">Medecin</p>
                <p style="margin:0;font-size:15px;font-weight:600;color:#1352A0;">Dr. ${doctorPrenom} ${doctorNom}</p>
              </td></tr>
              <tr><td style="padding:16px 20px;">
                <p style="margin:0 0 2px;font-size:10px;color:#94A3B8;text-transform:uppercase;">Clinique</p>
                <p style="margin:0;font-size:14px;color:#475569;">${clinique || 'SmartClinic'}</p>
              </td></tr>
            </table>
            <div style="background:#E6FAF4;border:1px solid #A7F3D0;border-radius:10px;padding:14px 18px;">
              <p style="margin:0;font-size:12px;color:#047857;">Presentez-vous 10 minutes avant l'heure prevue.</p>
            </div>
          </td></tr>
          <tr><td style="background:#F8FAFC;padding:16px 40px;border-top:1px solid #F1F5F9;">
            <p style="margin:0;font-size:11px;color:#94A3B8;text-align:center;">SmartClinic &copy; 2026 - Conakry, Guinee</p>
          </td></tr>
        </table>
      </td></tr></table>
    </body></html>`
  })
}

// ── EMAIL ANNULATION RDV ──
const sendCancellationEmail = async ({ to, patientPrenom, patientNom, doctorPrenom, doctorNom, date, heure }) => {
  await sendMail({
    to, subject: 'SmartClinic - Annulation de votre rendez-vous',
    html: `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
    <body style="margin:0;padding:0;background:#F1F5F9;font-family:Inter,Arial,sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;"><tr><td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:white;border-radius:16px;overflow:hidden;">
          <tr><td style="background:linear-gradient(135deg,#0A2540,#1352A0);padding:28px 40px;">
            <table width="100%"><tr>
              <td><span style="font-size:20px;font-weight:900;color:white;">SmartClinic</span></td>
              <td align="right"><span style="background:#EF4444;color:white;font-size:11px;font-weight:700;padding:6px 14px;border-radius:20px;">ANNULE</span></td>
            </tr></table>
          </td></tr>
          <tr><td style="padding:36px 40px;">
            <p style="font-size:16px;color:#0A2540;font-weight:700;margin:0 0 6px;">Bonjour ${patientPrenom} ${patientNom},</p>
            <p style="font-size:14px;color:#64748B;margin:0 0 24px;">Votre rendez-vous a ete annule.</p>
            <table width="100%" style="background:#FEF2F2;border:1px solid #FECACA;border-radius:12px;margin-bottom:24px;">
              <tr><td style="padding:16px 20px;border-bottom:1px solid #FECACA;">
                <table width="100%"><tr>
                  <td><p style="margin:0 0 2px;font-size:10px;color:#94A3B8;text-transform:uppercase;">Date</p>
                    <p style="margin:0;font-size:15px;font-weight:700;color:#991B1B;text-decoration:line-through;">${formatDate(date)}</p></td>
                  <td><p style="margin:0 0 2px;font-size:10px;color:#94A3B8;text-transform:uppercase;">Heure</p>
                    <p style="margin:0;font-size:15px;font-weight:700;color:#991B1B;text-decoration:line-through;">${heure}</p></td>
                </tr></table>
              </td></tr>
              <tr><td style="padding:16px 20px;">
                <p style="margin:0 0 2px;font-size:10px;color:#94A3B8;text-transform:uppercase;">Medecin</p>
                <p style="margin:0;font-size:14px;color:#991B1B;">Dr. ${doctorPrenom || '—'} ${doctorNom || ''}</p>
              </td></tr>
            </table>
          </td></tr>
          <tr><td style="background:#F8FAFC;padding:16px 40px;border-top:1px solid #F1F5F9;">
            <p style="margin:0;font-size:11px;color:#94A3B8;text-align:center;">SmartClinic &copy; 2026 - Conakry, Guinee</p>
          </td></tr>
        </table>
      </td></tr></table>
    </body></html>`
  })
}

// ── EMAIL MÉDECIN — NOUVEAU PATIENT ASSIGNÉ ──
const sendDoctorAssignEmail = async ({ to, doctorPrenom, doctorNom, patientPrenom, patientNom, date, heure, motif, urgence }) => {
  const urgenceLabel = { normal: 'Normal', urgent: 'Urgent', tres_urgent: 'Tres urgent' }
  const urgenceColor = { normal: '#00C48C', urgent: '#F5A623', tres_urgent: '#EF4444' }
  await sendMail({
    to, subject: 'SmartClinic - Nouveau patient assigne',
    html: `<!DOCTYPE html><html><head><meta charset="utf-8"></head>
    <body style="margin:0;padding:0;background:#F1F5F9;font-family:Inter,Arial,sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 20px;"><tr><td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:white;border-radius:16px;overflow:hidden;">
          <tr><td style="background:linear-gradient(135deg,#0A2540,#1352A0);padding:28px 40px;">
            <table width="100%"><tr>
              <td><span style="font-size:20px;font-weight:900;color:white;">SmartClinic</span><br>
                <span style="font-size:11px;color:rgba(255,255,255,0.5);">Nouveau patient assigne</span></td>
              <td align="right"><span style="background:${urgenceColor[urgence] || '#00C48C'};color:white;font-size:11px;font-weight:700;padding:6px 14px;border-radius:20px;">${urgenceLabel[urgence] || 'Normal'}</span></td>
            </tr></table>
          </td></tr>
          <tr><td style="padding:36px 40px;">
            <p style="font-size:16px;color:#0A2540;font-weight:700;margin:0 0 6px;">Bonjour Dr. ${doctorPrenom} ${doctorNom},</p>
            <p style="font-size:14px;color:#64748B;margin:0 0 24px;">Un nouveau patient vous a ete assigne.</p>
            <table width="100%" style="background:#F8FAFC;border-radius:12px;margin-bottom:24px;">
              <tr><td style="padding:16px 20px;border-bottom:1px solid #F1F5F9;">
                <p style="margin:0 0 2px;font-size:10px;color:#94A3B8;text-transform:uppercase;">Patient</p>
                <p style="margin:0;font-size:15px;font-weight:700;color:#0A2540;">${patientPrenom} ${patientNom}</p>
              </td></tr>
              <tr><td style="padding:16px 20px;border-bottom:1px solid #F1F5F9;">
                <table width="100%"><tr>
                  <td><p style="margin:0 0 2px;font-size:10px;color:#94A3B8;text-transform:uppercase;">Date</p>
                    <p style="margin:0;font-size:15px;font-weight:700;color:#1352A0;">${formatDate(date)}</p></td>
                  <td><p style="margin:0 0 2px;font-size:10px;color:#94A3B8;text-transform:uppercase;">Heure</p>
                    <p style="margin:0;font-size:15px;font-weight:700;color:#1352A0;">${heure}</p></td>
                </tr></table>
              </td></tr>
              <tr><td style="padding:16px 20px;">
                <p style="margin:0 0 2px;font-size:10px;color:#94A3B8;text-transform:uppercase;">Motif</p>
                <p style="margin:0;font-size:14px;color:#475569;">${motif || '—'}</p>
              </td></tr>
            </table>
          </td></tr>
          <tr><td style="background:#F8FAFC;padding:16px 40px;border-top:1px solid #F1F5F9;">
            <p style="margin:0;font-size:11px;color:#94A3B8;text-align:center;">SmartClinic &copy; 2026 - Conakry, Guinee</p>
          </td></tr>
        </table>
      </td></tr></table>
    </body></html>`
  })
}

// ── TOUS LES RENDEZ-VOUS ──
export const getAllAppointments = async (req, res) => {
  try {
    const { role, clinique_id, id: user_id } = req.user
    let whereClause = ''
    let params = []

    if (role === 'admin' || role === 'receptionist') {
      whereClause = 'WHERE a.clinique_id = ?'
      params = [clinique_id]
    } else if (role === 'doctor') {
      whereClause = 'WHERE a.doctor_id = ?'
      params = [user_id]
    }

    const [appointments] = await pool.execute(`
      SELECT a.*,
        u1.nom AS patient_nom, u1.prenom AS patient_prenom,
        u2.nom AS doctor_nom, u2.prenom AS doctor_prenom,
        u2.specialite AS doctor_specialite
      FROM appointments a
      JOIN patients p ON a.patient_id = p.id
      JOIN users u1 ON p.user_id = u1.id
      LEFT JOIN users u2 ON a.doctor_id = u2.id
      ${whereClause}
      ORDER BY a.date_rdv DESC, a.heure DESC
    `, params)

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
      LEFT JOIN users u2 ON a.doctor_id = u2.id
      WHERE a.id = ?
    `, [req.params.id])

    if (appointments.length === 0) return res.status(404).json({ message: 'Rendez-vous introuvable.' })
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
      SELECT a.*, u1.nom AS patient_nom, u1.prenom AS patient_prenom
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
    const { patient_id, doctor_id, date_rdv, heure, motif, urgence, clinique_id } = req.body

    if (!clinique_id) return res.status(400).json({ message: 'Clinique obligatoire.' })

    const today = new Date(); today.setHours(0, 0, 0, 0)
    const rdvDate = new Date(date_rdv)
    if (rdvDate < today) return res.status(400).json({ message: 'La date doit etre aujourd\'hui ou dans le futur.' })
    if (rdvDate.getDay() === 0) return res.status(400).json({ message: 'Les rendez-vous ne sont pas disponibles le dimanche.' })

    const [hours, minutes] = heure.split(':').map(Number)
    if (hours * 60 + minutes < 480 || hours * 60 + minutes >= 1080) {
      return res.status(400).json({ message: 'Les rendez-vous sont disponibles entre 08h00 et 18h00.' })
    }

    if (doctor_id) {
      const [existing] = await pool.execute(
        `SELECT id FROM appointments WHERE doctor_id = ? AND date_rdv = ? AND heure = ? AND statut NOT IN ('cancelled')`,
        [doctor_id, date_rdv, heure]
      )
      if (existing.length > 0) return res.status(400).json({ message: 'Ce medecin a deja un rendez-vous a cette heure.' })
    }

    const [result] = await pool.execute(`
      INSERT INTO appointments (patient_id, doctor_id, date_rdv, heure, motif, urgence, statut, clinique_id)
      VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)
    `, [patient_id, doctor_id || null, date_rdv, heure, motif || '', urgence || 'normal', clinique_id])

    res.status(201).json({ message: 'Rendez-vous cree avec succes.', appointmentId: result.insertId })
  } catch (err) {
    console.error('Erreur createAppointment :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── MODIFIER / ASSIGNER MÉDECIN ──
export const updateAppointment = async (req, res) => {
  try {
    const { statut, motif, date_rdv, heure, doctor_id } = req.body
    const appointmentId = req.params.id
    const fields = []; const values = []

    if (statut !== undefined)    { fields.push('statut = ?');    values.push(statut) }
    if (motif !== undefined)     { fields.push('motif = ?');     values.push(motif) }
    if (date_rdv !== undefined)  { fields.push('date_rdv = ?');  values.push(date_rdv) }
    if (heure !== undefined)     { fields.push('heure = ?');     values.push(heure) }
    if (doctor_id !== undefined) { fields.push('doctor_id = ?'); values.push(doctor_id) }

    if (fields.length === 0) return res.status(400).json({ message: 'Aucun champ a mettre a jour.' })

    values.push(appointmentId)
    await pool.execute(`UPDATE appointments SET ${fields.join(', ')} WHERE id = ?`, values)

    if (statut === 'cancelled' || statut === 'confirmed') {
      try {
        const [infos] = await pool.execute(`
          SELECT u1.nom AS patient_nom, u1.prenom AS patient_prenom, u1.email AS patient_email,
            u2.nom AS doctor_nom, u2.prenom AS doctor_prenom, u2.email AS doctor_email,
            a.date_rdv, a.heure, a.motif, a.urgence, c.nom AS clinique_nom
          FROM appointments a
          JOIN patients p ON a.patient_id = p.id
          JOIN users u1 ON p.user_id = u1.id
          LEFT JOIN users u2 ON a.doctor_id = u2.id
          LEFT JOIN cliniques c ON a.clinique_id = c.id
          WHERE a.id = ?
        `, [appointmentId])

        if (infos.length > 0) {
          const i = infos[0]
          if (statut === 'cancelled') {
            await sendCancellationEmail({
              to: i.patient_email,
              patientPrenom: i.patient_prenom, patientNom: i.patient_nom,
              doctorPrenom: i.doctor_prenom, doctorNom: i.doctor_nom,
              date: i.date_rdv, heure: i.heure?.slice(0, 5)
            })
          } else if (statut === 'confirmed') {
            await sendConfirmationEmail({
              to: i.patient_email,
              patientPrenom: i.patient_prenom, patientNom: i.patient_nom,
              doctorPrenom: i.doctor_prenom, doctorNom: i.doctor_nom,
              date: i.date_rdv, heure: i.heure?.slice(0, 5),
              motif: i.motif, clinique: i.clinique_nom
            })
            if (i.doctor_email) {
              await sendDoctorAssignEmail({
                to: i.doctor_email,
                doctorPrenom: i.doctor_prenom, doctorNom: i.doctor_nom,
                patientPrenom: i.patient_prenom, patientNom: i.patient_nom,
                date: i.date_rdv, heure: i.heure?.slice(0, 5),
                motif: i.motif, urgence: i.urgence
              })
            }
          }
        }
      } catch (mailErr) {
        console.error('Erreur email :', mailErr.message)
      }
    }

    res.status(200).json({ message: 'Rendez-vous mis a jour.' })
  } catch (err) {
    console.error('Erreur updateAppointment :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── SUPPRIMER ──
export const deleteAppointment = async (req, res) => {
  try {
    await pool.execute('DELETE FROM appointments WHERE id = ?', [req.params.id])
    res.status(200).json({ message: 'Rendez-vous supprime.' })
  } catch (err) {
    console.error('Erreur deleteAppointment :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}

// ── MES RENDEZ-VOUS (patient connecté) ──
export const getMyAppointments = async (req, res) => {
  try {
    const [patients] = await pool.execute('SELECT id FROM patients WHERE user_id = ?', [req.user.id])
    if (patients.length === 0) return res.status(404).json({ message: 'Dossier patient introuvable.' })

    const [appointments] = await pool.execute(`
      SELECT a.*, u2.nom AS doctor_nom, u2.prenom AS doctor_prenom
      FROM appointments a
      LEFT JOIN users u2 ON a.doctor_id = u2.id
      WHERE a.patient_id = ?
      ORDER BY a.date_rdv DESC, a.heure DESC
    `, [patients[0].id])

    res.status(200).json({ appointments, patient_id: patients[0].id })
  } catch (err) {
    console.error('Erreur getMyAppointments :', err)
    res.status(500).json({ message: 'Erreur serveur.' })
  }
}