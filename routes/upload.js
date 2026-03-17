import express from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { verifyToken } from '../middleware/auth.js'

const router = express.Router()

// Dossier uploads
const uploadDir = './uploads/photos'
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname)
    cb(null, `patient_${req.user.id}_${Date.now()}${ext}`)
  }
})

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp']
    allowed.includes(file.mimetype) ? cb(null, true) : cb(new Error('Format non supporté'))
  }
})

router.post('/photo', verifyToken, upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Aucun fichier reçu.' })
    const photoUrl = `/uploads/photos/${req.file.filename}`
    res.json({ message: 'Photo uploadée.', url: photoUrl })
  } catch (err) {
    res.status(500).json({ message: 'Erreur upload.' })
  }
})

export default router