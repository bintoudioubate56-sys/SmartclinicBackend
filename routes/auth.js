import express from 'express'
import { register, login, getMe, registerClinic } from '../controllers/authController.js'
import { verifyToken } from '../middleware/auth.js'

const router = express.Router()

router.post('/register', register)
router.post('/login', login)
router.get('/me', verifyToken, getMe)
router.post('/register-clinic', registerClinic)

export default router