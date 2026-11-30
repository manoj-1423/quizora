import 'dotenv/config'
import app from './app.js'
import { connectDatabase } from './models.js'

const port = Number(process.env.PORT) || 4000

try {
  await connectDatabase()
  app.listen(port, () => console.log(`Quizora API listening at http://localhost:${port}`))
} catch (error) {
  console.error('Could not connect to MongoDB. Start the MongoDB service and verify MONGODB_URI in server/.env.', error)
  process.exit(1)
}