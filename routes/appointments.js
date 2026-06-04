import express from 'express'
import {
  getAllAppointments,
  getAppointmentById,
  getAppointmentsByDoctor,
  getMyAppointments,      // ← ajouter
  createAppointment,
  updateAppointment,
  deleteAppointment
} from '../controllers/appointmentController.js'
import { verifyToken, requireRole } from '../middleware/auth.js'

const router = express.Router()

router.get('/', verifyToken, requireRole('admin', 'doctor', 'receptionist'), getAllAppointments)
router.get('/my', verifyToken, requireRole('patient'), getMyAppointments)
router.get('/:id', verifyToken, getAppointmentById)
router.get('/doctor/:doctorId', verifyToken, requireRole('admin', 'doctor'), getAppointmentsByDoctor)
router.post('/', verifyToken, requireRole('admin', 'receptionist', 'patient'), createAppointment)
router.put('/:id', verifyToken, requireRole('admin', 'doctor', 'receptionist'), updateAppointment)
router.delete('/:id', verifyToken, requireRole('admin'), deleteAppointment)

export default router