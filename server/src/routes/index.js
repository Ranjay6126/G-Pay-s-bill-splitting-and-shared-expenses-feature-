import { Router } from 'express'
import usersRouter from './users.js'
import groupsRouter from './groups.js'
import expensesRouter from './expenses.js'
import settlementsRouter from './settlements.js'

const router = Router()

router.use(usersRouter)
router.use(groupsRouter)
router.use(expensesRouter)
router.use(settlementsRouter)

export default router
