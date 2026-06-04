import express from 'express'
import {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
} from '../controllers/userController.js'
import { verifyToken, requireRole } from '../middleware/auth.js'

const router = express.Router()

router.get('/', verifyToken, requireRole('admin', 'receptionist', 'doctor', 'patient'), getAllUsers)
router.put('/:id', verifyToken, updateUser)
router.delete('/:id', verifyToken, requireRole('admin'), deleteUser)
router.post('/', verifyToken, requireRole('admin', 'receptionist'), createUser)
export default router