import 'dotenv/config'
import { connectDatabase, Category, Quiz, User } from './models.js'
import bcrypt from 'bcryptjs'
import { categories as catalogCategories, quizzes as catalogQuizzes } from './catalog.js'

const seedData = [
  { name: 'Programming', slug: 'programming', description: 'Languages, logic, and the craft of building software.', icon: 'code' },
  { name: 'Cybersecurity', slug: 'cybersecurity', description: 'Explore the principles behind safer digital systems.', icon: 'shield' },
  { name: 'Science', slug: 'science', description: 'Big ideas from the natural and physical sciences.', icon: 'atom' },
  { name: 'General Knowledge', slug: 'general-knowledge', description: 'A little bit of everything worth knowing.', icon: 'globe' },
]

await connectDatabase()
for (const data of seedData) await Category.updateOne({ slug: data.slug }, { $setOnInsert: data }, { upsert: true })
for (const data of catalogCategories) await Category.updateOne({ slug: data.slug }, { $setOnInsert: data }, { upsert: true })

const categories = await Category.find({ slug: { $in: catalogCategories.map((entry) => entry.slug) } })
const samples = [
  { category: 'programming', title: 'JavaScript: The Essentials', description: 'Test your understanding of the language that powers the web.', difficulty: 'Easy', durationInMinutes: 5, questions: [{ questionId: 'js-1', questionText: 'Which keyword declares a block-scoped variable that can be reassigned?', options: [{ optionId: 'a', text: 'const' }, { optionId: 'b', text: 'let' }, { optionId: 'c', text: 'static' }, { optionId: 'd', text: 'define' }], correctOptionId: 'b', explanation: 'let declares a block-scoped variable that can be reassigned.', points: 10, order: 0 }, { questionId: 'js-2', questionText: 'What does Array.prototype.map() return?', options: [{ optionId: 'a', text: 'A new transformed array' }, { optionId: 'b', text: 'The original array' }, { optionId: 'c', text: 'A number' }, { optionId: 'd', text: 'A boolean' }], correctOptionId: 'a', explanation: 'map creates a new array from the return value of its callback for each element.', points: 10, order: 1 }, { questionId: 'js-3', questionText: 'Which value represents an explicitly empty value?', options: [{ optionId: 'a', text: '0' }, { optionId: 'b', text: 'false' }, { optionId: 'c', text: 'null' }, { optionId: 'd', text: 'NaN' }], correctOptionId: 'c', explanation: 'null is an intentional absence of a value.', points: 10, order: 2 }] },
  { category: 'cybersecurity', title: 'Security Fundamentals', description: 'Build confidence with core concepts in digital security.', difficulty: 'Medium', durationInMinutes: 6, questions: [{ questionId: 'sec-1', questionText: 'What is the primary purpose of multi-factor authentication?', options: [{ optionId: 'a', text: 'Make passwords shorter' }, { optionId: 'b', text: 'Add an independent verification factor' }, { optionId: 'c', text: 'Encrypt the browser' }, { optionId: 'd', text: 'Hide the username' }], correctOptionId: 'b', explanation: 'MFA requires another independent proof of identity beyond a password.', points: 10, order: 0 }, { questionId: 'sec-2', questionText: 'Which connection protocol protects data in transit on the web?', options: [{ optionId: 'a', text: 'FTP' }, { optionId: 'b', text: 'HTTP' }, { optionId: 'c', text: 'HTTPS' }, { optionId: 'd', text: 'DNS' }], correctOptionId: 'c', explanation: 'HTTPS uses TLS to protect web traffic in transit.', points: 10, order: 1 }] },
  { category: 'science', title: 'Curious About Space', description: 'A short tour through our solar system and beyond.', difficulty: 'Easy', durationInMinutes: 5, questions: [{ questionId: 'sp-1', questionText: 'Which planet has the most prominent ring system?', options: [{ optionId: 'a', text: 'Mars' }, { optionId: 'b', text: 'Saturn' }, { optionId: 'c', text: 'Venus' }, { optionId: 'd', text: 'Mercury' }], correctOptionId: 'b', explanation: 'Saturn is known for its extensive and bright ring system.', points: 10, order: 0 }, { questionId: 'sp-2', questionText: 'What is the closest star to Earth?', options: [{ optionId: 'a', text: 'Sirius' }, { optionId: 'b', text: 'Proxima Centauri' }, { optionId: 'c', text: 'The Sun' }, { optionId: 'd', text: 'Vega' }], correctOptionId: 'c', explanation: 'The Sun is our nearest star.', points: 10, order: 1 }] },
]

for (const sample of samples) {
  const category = categories.find((entry) => entry.slug === sample.category)
  if (!category) continue
  await Quiz.updateOne({ title: sample.title }, { $setOnInsert: { ...sample, category: category._id, isPublished: true, passingScore: 60 } }, { upsert: true })
}

for (const sample of catalogQuizzes) {
  const category = categories.find((entry) => entry.slug === sample.category)
  if (!category) continue
  const { category: _categorySlug, ...quiz } = sample
  await Quiz.updateOne({ title: quiz.title }, { $set: { ...quiz, category: category._id } }, { upsert: true })
}

const adminEmail = process.env.SEED_ADMIN_EMAIL
const adminPassword = process.env.SEED_ADMIN_PASSWORD
if (adminEmail && adminPassword) {
  await User.updateOne({ email: adminEmail.toLowerCase() }, { $setOnInsert: { email: adminEmail.toLowerCase(), username: 'admin', passwordHash: await bcrypt.hash(adminPassword, 12), role: 'admin' } }, { upsert: true })
  console.log(`Created admin account for ${adminEmail} if it did not already exist.`)
}
console.log('Seed complete. Catalog quizzes were refreshed; unrelated records were left untouched.')
process.exit(0)