import dotenv from 'dotenv'
dotenv.config() // ── DOIT ÊTRE EN PREMIER avant tous les autres imports ──

import express from 'express'
import cors from 'cors'

import authRoutes from './routes/auth.js'
import userRoutes from './routes/users.js'
import patientRoutes from './routes/patients.js'
import appointmentRoutes from './routes/appointments.js'
import medicalRecordRoutes from './routes/medicalRecords.js'
import invoiceRoutes from './routes/invoices.js'
import uploadRoutes from './routes/upload.js'
import ordonnanceRoutes from './routes/ordonnances.js'
import structureRoutes from './routes/structures.js'
import cliniqueRoutes from './routes/cliniques.js'
import disponibilitesRoutes from './routes/disponibilites.js'
import avisRoutes from './routes/avis.js'
const app = express()
const PORT = process.env.PORT || 5000

// ── MIDDLEWARES ──
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// ── FICHIERS STATIQUES ──
app.use('/uploads', express.static('uploads'))

// ── ROUTES ──
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/patients', patientRoutes)
app.use('/api/appointments', appointmentRoutes)
app.use('/api/medical-records', medicalRecordRoutes)
app.use('/api/invoices', invoiceRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/ordonnances', ordonnanceRoutes)
app.use('/api/structures', structureRoutes)
app.use('/api/cliniques', cliniqueRoutes)
app.use('/api/disponibilites', disponibilitesRoutes)
app.use('/api/avis', avisRoutes)

// ── ROUTE TEST ──
app.get('/', (req, res) => {
  res.json({
    message: '🏥 SmartClinic API - Guinée',
    version: '1.0.0',
    status: 'running'
  })
})

// ── 404 ──
app.use((req, res) => {
  res.status(404).json({ message: 'Route introuvable.' })
})

// ── ERREURS GLOBALES ──
app.use((err, req, res, next) => {
  console.error('Erreur globale :', err.stack)
  res.status(500).json({ message: 'Erreur serveur interne.' })
})

// ── DÉMARRAGE ──
app.listen(PORT, () => {
  console.log(`🚀 SmartClinic API démarrée sur http://localhost:${PORT}`)
})