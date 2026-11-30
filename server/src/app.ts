import 'dotenv/config'
import express, { type ErrorRequestHandler, type RequestHandler } from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { Category, Quiz, QuizAttempt, User } from './models.js'

const app = express()
const cookieName = 'quizora_session'
const isProduction = process.env.NODE_ENV === 'production'
const cookieOptions = {
  httpOnly: true,
  sameSite: isProduction ? 'none' as const : 'lax' as const,
  secure: isProduction,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
}
const clientOrigins = new Set([
  process.env.CLIENT_URL,
  'https://quizora-client.vercel.app',
  ...(isProduction ? [] : ['http://localhost:5173']),
].filter((origin): origin is string => Boolean(origin) && (!isProduction || origin !== 'http://localhost:5173')))
const asyncRoute = (handler: (req: express.Request, res: express.Response) => Promise<unknown>): RequestHandler =>
  (req, res, next) => { void handler(req, res).catch(next) }
const fail = (status: number, message: string) => Object.assign(new Error(message), { status })

app.use(helmet())
app.use(cors({
  origin: (origin, callback) => callback(null, !origin || clientOrigins.has(origin)),
  credentials: true,
}))
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())

type SessionRequest = express.Request & { userId?: string; role?: string }
const authenticate: RequestHandler = (req, _res, next) => {
  void (async () => {
    const token = (req as SessionRequest).cookies?.[cookieName]
    if (!token) throw fail(401, 'Please sign in to continue.')
    const secret = process.env.JWT_SECRET
    if (!secret) throw fail(500, 'JWT_SECRET is not configured.')
    let decoded: string | jwt.JwtPayload
    try {
      decoded = jwt.verify(token, secret)
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) throw fail(401, 'Your session has expired. Please sign in again.')
      throw error
    }
    if (typeof decoded === 'string' || typeof decoded.sub !== 'string') {
      throw fail(401, 'Your session has expired. Please sign in again.')
    }
    const user = await User.findById(decoded.sub).select('_id role')
    if (!user) throw fail(401, 'Your session has expired. Please sign in again.')
    ;(req as SessionRequest).userId = user.id
    ;(req as SessionRequest).role = user.role
  })().then(() => next()).catch(next)
}
const adminOnly: RequestHandler = (req, _res, next) => {
  if ((req as SessionRequest).role !== 'admin') return next(fail(403, 'Administrator access required.'))
  next()
}
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false })

app.get('/api/health', (_req, res) => res.json({ ok: true, database: 'connected' }))

app.post('/api/auth/register', authLimiter, asyncRoute(async (req, res) => {
  const input = z.object({ username: z.string().trim().min(3).max(24), email: z.email(), password: z.string().min(8).max(100) }).parse(req.body)
  const secret = process.env.JWT_SECRET
  if (!secret) throw fail(500, 'JWT_SECRET is not configured.')
  const username = input.username.toLowerCase()
  const email = input.email.toLowerCase()
  if (await User.exists({ $or: [{ username }, { email }] })) throw fail(409, 'That username or email is already registered.')
  const user = await User.create({ username, email, passwordHash: await bcrypt.hash(input.password, 12) })
  const token = jwt.sign({ sub: user.id }, secret, { expiresIn: '7d' })
  res.cookie(cookieName, token, cookieOptions).status(201).json({ user: { id: user.id, username: user.username, email: user.email, role: user.role } })
}))

app.post('/api/auth/login', authLimiter, asyncRoute(async (req, res) => {
  const input = z.object({ identity: z.string().min(1), password: z.string().min(1) }).parse(req.body)
  const secret = process.env.JWT_SECRET
  if (!secret) throw fail(500, 'JWT_SECRET is not configured.')
  const identity = input.identity.toLowerCase()
  const user = await User.findOne({ $or: [{ email: identity }, { username: identity }] }).select('+passwordHash')
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) throw fail(401, 'Email, username, or password is incorrect.')
  const token = jwt.sign({ sub: user.id }, secret, { expiresIn: '7d' })
  res.cookie(cookieName, token, cookieOptions).json({ user: { id: user.id, username: user.username, email: user.email, role: user.role } })
}))

app.post('/api/auth/logout', (_req, res) => res.clearCookie(cookieName, { ...cookieOptions, maxAge: undefined }).json({ ok: true }))
app.get('/api/auth/me', authenticate, asyncRoute(async (req, res) => {
  const user = await User.findById((req as SessionRequest).userId).select('username email role createdAt')
  res.json({ user })
}))

app.get('/api/categories', asyncRoute(async (_req, res) => {
  const categories = await Category.find().sort({ name: 1 }).lean()
  const counts = await Quiz.aggregate([{ $match: { isPublished: true } }, { $group: { _id: '$category', count: { $sum: 1 } } }])
  res.json({ categories: categories.map((category) => ({ ...category, quizCount: counts.find((entry) => String(entry._id) === String(category._id))?.count ?? 0 })) })
}))

app.get('/api/quizzes', asyncRoute(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1)
  const limit = Math.min(24, Math.max(1, Number(req.query.limit) || 12))
  const filter: Record<string, unknown> = { isPublished: true }
  if (req.query.category) filter.category = req.query.category
  if (['Easy', 'Medium', 'Hard'].includes(String(req.query.difficulty))) filter.difficulty = req.query.difficulty
  if (req.query.search) filter.title = { $regex: String(req.query.search).slice(0, 80), $options: 'i' }
  const [quizzes, total] = await Promise.all([
    Quiz.find(filter).select('title description category difficulty durationInMinutes passingScore questions').populate('category', 'name slug icon').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Quiz.countDocuments(filter),
  ])
  res.json({ quizzes: quizzes.map((quiz) => ({ ...quiz, questionCount: quiz.questions.length, questions: undefined })), pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
}))

app.post('/api/quizzes/:quizId/start', authenticate, asyncRoute(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.quizId)) throw fail(404, 'Quiz not found.')
  const quiz = await Quiz.findOne({ _id: req.params.quizId, isPublished: true }).select('title description category difficulty durationInMinutes passingScore questions.questionId questions.questionText questions.options questions.order').populate('category', 'name')
  if (!quiz) throw fail(404, 'Quiz not found.')
  const startedAt = new Date()
  const attempt = await QuizAttempt.create({ user: (req as SessionRequest).userId, quiz: quiz._id, expiresAt: new Date(startedAt.getTime() + quiz.durationInMinutes * 60_000) })
  res.status(201).json({ attemptId: attempt.id, startedAt, expiresAt: attempt.expiresAt, quiz: { id: quiz.id, title: quiz.title, durationInMinutes: quiz.durationInMinutes, passingScore: quiz.passingScore, questions: quiz.questions.map((question) => ({ questionId: question.questionId, questionText: question.questionText, options: question.options, order: question.order })).sort((a, b) => a.order - b.order) } })
}))

app.patch('/api/attempts/:attemptId/answers', authenticate, asyncRoute(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.attemptId)) throw fail(404, 'Active quiz attempt not found.')
  const { answers } = z.object({ answers: z.array(z.object({ questionId: z.string(), optionId: z.string() })) }).parse(req.body)
  const attempt = await QuizAttempt.findOne({ _id: req.params.attemptId, user: (req as SessionRequest).userId, status: 'inProgress' })
  if (!attempt) throw fail(404, 'Active quiz attempt not found.')
  if (Date.now() > attempt.expiresAt.getTime()) throw fail(410, 'The time for this quiz has ended.')
  const quiz = await Quiz.findById(attempt.quiz).select('questions.questionId questions.options.optionId')
  if (!quiz) throw fail(404, 'Quiz not found.')
  const validAnswers = answers.filter((answer) => quiz.questions.some((question) => question.questionId === answer.questionId && question.options.some((option) => option.optionId === answer.optionId)))
  attempt.set('answers', validAnswers)
  await attempt.save()
  res.json({ ok: true })
}))

app.post('/api/attempts/:attemptId/submit', authenticate, asyncRoute(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.attemptId)) throw fail(404, 'Quiz attempt not found.')
  const answersSchema = z.object({ answers: z.array(z.object({ questionId: z.string(), optionId: z.string() })) })
  const { answers } = answersSchema.parse(req.body)
  const attempt = await QuizAttempt.findOne({ _id: req.params.attemptId, user: (req as SessionRequest).userId })
  if (!attempt) throw fail(404, 'Quiz attempt not found.')
  if (attempt.status === 'completed') throw fail(409, 'This quiz has already been submitted.')
  const quiz = await Quiz.findById(attempt.quiz).select('title passingScore questions.questionId questions.questionText questions.options questions.correctOptionId questions.explanation questions.points questions.order')
  if (!quiz) throw fail(404, 'Quiz not found.')
  const isExpired = Date.now() > attempt.expiresAt.getTime()
  const acceptedAnswers = isExpired ? attempt.answers.map((answer) => ({ questionId: answer.questionId ?? '', optionId: answer.optionId ?? '' })) : answers
  const received = new Map(acceptedAnswers.map((answer) => [answer.questionId, answer.optionId]))
  const review = quiz.questions.map((question) => {
    const chosenOptionId = received.get(question.questionId) ?? ''
    const correct = chosenOptionId === question.correctOptionId
    return { questionId: question.questionId, questionText: question.questionText, options: question.options, selectedOptionId: chosenOptionId, correctOptionId: question.correctOptionId, correct, explanation: question.explanation, points: correct ? question.points : 0 }
  }).sort((a, b) => quiz.questions.find((q) => q.questionId === a.questionId)!.order - quiz.questions.find((q) => q.questionId === b.questionId)!.order)
  const totalPoints = quiz.questions.reduce((sum, question) => sum + question.points, 0)
  const score = review.reduce((sum, question) => sum + question.points, 0)
  const submittedAt = new Date()
  const elapsed = Math.min(Math.floor((submittedAt.getTime() - attempt.startedAt.getTime()) / 1000), Math.floor((attempt.expiresAt.getTime() - attempt.startedAt.getTime()) / 1000))
  attempt.set('answers', acceptedAnswers.filter((answer) => quiz.questions.some((question) => question.questionId === answer.questionId && question.options.some((option) => option.optionId === answer.optionId))))
  attempt.score = score
  attempt.totalPoints = totalPoints
  attempt.percentage = totalPoints ? Math.round((score / totalPoints) * 100) : 0
  attempt.timeTakenSeconds = Math.max(0, elapsed)
  attempt.status = 'completed'
  attempt.submittedAt = submittedAt
  await attempt.save()
  res.json({ result: { attemptId: attempt.id, quizTitle: quiz.title, score, totalPoints, percentage: attempt.percentage, passed: attempt.percentage >= quiz.passingScore, timeTakenSeconds: attempt.timeTakenSeconds, correctCount: review.filter((item) => item.correct).length, totalQuestions: review.length, review } })
}))

app.get('/api/users/me/stats', authenticate, asyncRoute(async (req, res) => {
  const userId = (req as SessionRequest).userId
  const [attempts, recent] = await Promise.all([
    QuizAttempt.find({ user: userId, status: 'completed' }).select('score totalPoints percentage timeTakenSeconds submittedAt quiz').populate('quiz', 'title difficulty').sort({ submittedAt: -1 }).limit(5).lean(),
    QuizAttempt.aggregate([{ $match: { user: new (await import('mongoose')).default.Types.ObjectId(userId), status: 'completed' } }, { $group: { _id: null, count: { $sum: 1 }, average: { $avg: '$percentage' }, best: { $max: '$percentage' }, points: { $sum: '$score' } } }]),
  ])
  res.json({ stats: recent[0] ?? { count: 0, average: 0, best: 0, points: 0 }, recentAttempts: attempts })
}))

app.get('/api/users/me/attempts', authenticate, asyncRoute(async (req, res) => {
  const attempts = await QuizAttempt.find({ user: (req as SessionRequest).userId, status: 'completed' }).populate('quiz', 'title difficulty').sort({ submittedAt: -1 }).limit(50).lean()
  res.json({ attempts })
}))

app.get('/api/admin/dashboard', authenticate, adminOnly, asyncRoute(async (_req, res) => {
  const [users, quizzes, attempts] = await Promise.all([User.countDocuments(), Quiz.countDocuments(), QuizAttempt.countDocuments({ status: 'completed' })])
  res.json({ users, quizzes, attempts })
}))
app.post('/api/admin/categories', authenticate, adminOnly, asyncRoute(async (req, res) => {
  const input = z.object({ name: z.string().min(2), description: z.string().min(4), icon: z.string().optional() }).parse(req.body)
  const category = await Category.create({ ...input, slug: input.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-') })
  res.status(201).json({ category })
}))
app.post('/api/admin/quizzes', authenticate, adminOnly, asyncRoute(async (req, res) => {
  const question = z.object({ questionId: z.string(), questionText: z.string().min(5), options: z.array(z.object({ optionId: z.string(), text: z.string().min(1) })).min(2), correctOptionId: z.string(), explanation: z.string().optional(), points: z.number().positive().default(10), order: z.number().int().nonnegative() })
  const input = z.object({ title: z.string().min(3), description: z.string().min(10), category: z.string(), difficulty: z.enum(['Easy', 'Medium', 'Hard']), durationInMinutes: z.number().positive().default(10), passingScore: z.number().min(0).max(100).default(70), isPublished: z.boolean().default(false), questions: z.array(question).min(1) }).parse(req.body)
  const quiz = await Quiz.create({ ...input, createdBy: (req as SessionRequest).userId })
  res.status(201).json({ quiz: { id: quiz.id, title: quiz.title } })
}))

app.use((_req, _res, next) => next(fail(404, 'Route not found.')))
const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (error instanceof z.ZodError) return res.status(400).json({ error: error.issues[0]?.message ?? 'Invalid request.' })
  const candidate = error as { status?: number; message?: string; code?: number }
  if (candidate.code === 11000) return res.status(409).json({ error: 'That username or email is already registered.' })
  const status = candidate.status ?? 500
  if (status === 500) console.error(error)
  res.status(status).json({ error: status === 500 ? 'An unexpected server error occurred.' : candidate.message })
}
app.use(errorHandler)

export default app