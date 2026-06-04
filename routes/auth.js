import express from 'express'
import {
  register,
  login,
  getMe,
  registerClinic,
  forgotPassword,
  resetPassword,
  verifyOTP,
  resendOTP
} from '../controllers/authController.js'
import { verifyToken } from '../middleware/auth.js'

const router = express.Router()

router.post('/register', register)
router.post('/login', login)
router.get('/me', verifyToken, getMe)
router.post('/register-clinic', registerClinic)
router.post('/forgot-password', forgotPassword)
router.post('/reset-password', resetPassword)
router.post('/verify-otp', verifyOTP)
router.post('/resend-otp', resendOTP)

export default router