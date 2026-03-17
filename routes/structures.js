import express from 'express'
import pool from '../config/database.js'
import { verifyToken } from '../middleware/auth.js'

const router = express.Router()

router.get('/', verifyToken, async (req, res) => {
  try {
    const { type, statut, quartier } = req.query
    let query = 'SELECT * FROM structures WHERE 1=1'
    const params = []

    if (type) { query += ' AND type = ?'; params.push(type) }
    if (statut) { query += ' AND statut = ?'; params.push(statut) }
    if (quartier) { query += ' AND quartier LIKE ?'; params.push(`%${quartier}%`) }

    query += ' ORDER BY statut ASC, nom ASC'

    const [rows] = await pool.execute(query, params)
    res.json({ structures: rows })
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' })
  }
})

export default router