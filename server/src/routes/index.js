import { Router } from 'express'
import authRouter from './auth.js'
import usersRouter from './users.js'
import groupsRouter from './groups.js'
import expensesRouter from './expenses.js'
import settlementsRouter from './settlements.js'
import messagesRouter from './messages.js'
import { requireAuth } from '../lib/auth.js'

const router = Router()

// Public: signup / login / logout.
router.use(authRouter)

// Everything below needs a valid session token.
router.use(requireAuth)
router.use(usersRouter)
router.use(groupsRouter)
router.use(expensesRouter)
router.use(settlementsRouter)
router.use(messagesRouter)

export default router
