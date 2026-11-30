import mongoose, { Schema, model } from 'mongoose'

const userSchema = new Schema({
  username: { type: String, required: true, unique: true, trim: true, minlength: 3, maxlength: 24 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
}, { timestamps: true })

const categorySchema = new Schema({
  name: { type: String, required: true, unique: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  icon: { type: String, default: 'sparkles' },
}, { timestamps: true })

const optionSchema = new Schema({ optionId: { type: String, required: true }, text: { type: String, required: true } }, { _id: false })
const questionSchema = new Schema({
  questionId: { type: String, required: true },
  questionText: { type: String, required: true },
  options: { type: [optionSchema], required: true },
  correctOptionId: { type: String, required: true, select: false },
  explanation: { type: String, default: '' },
  points: { type: Number, default: 10 },
  order: { type: Number, required: true },
}, { _id: false })

const quizSchema = new Schema({
  title: { type: String, required: true, index: 'text' },
  description: { type: String, required: true },
  category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], required: true },
  durationInMinutes: { type: Number, default: 10 },
  passingScore: { type: Number, default: 70 },
  isPublished: { type: Boolean, default: false, index: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  questions: { type: [questionSchema], default: [] },
}, { timestamps: true })

const attemptSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  quiz: { type: Schema.Types.ObjectId, ref: 'Quiz', required: true },
  answers: [{ questionId: String, optionId: String }],
  score: { type: Number, default: 0 },
  totalPoints: { type: Number, default: 0 },
  percentage: { type: Number, default: 0 },
  timeTakenSeconds: { type: Number, default: 0 },
  status: { type: String, enum: ['inProgress', 'completed'], default: 'inProgress', index: true },
  startedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
  submittedAt: Date,
}, { timestamps: true })

attemptSchema.index({ user: 1, status: 1, createdAt: -1 })

export const User = model('User', userSchema)
export const Category = model('Category', categorySchema)
export const Quiz = model('Quiz', quizSchema)
export const QuizAttempt = model('QuizAttempt', attemptSchema)
export const connectDatabase = async () => {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error('MONGODB_URI is required')
  await mongoose.connect(uri)
  console.log(`MongoDB connected: ${mongoose.connection.name}`)
}