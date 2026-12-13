import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import morgan from 'morgan'
import cookieParser from 'cookie-parser'
import { env } from './config/env.js'
import { corsOptions } from './config/corsOptions.js'
import sanitize from './middleware/sanitize.middleware.js'
import notFound from './middleware/notFound.middleware.js'
import errorHandler from './middleware/error.middleware.js'
import routes from './routes/index.js'

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', env.TRUST_PROXY) // needed for correct client IPs (rate limiting) behind a proxy

app.use(helmet())
app.use(cors(corsOptions))
// morgan logs method, URL and status only: never bodies, cookies or Authorization headers.
if (env.NODE_ENV !== 'test') app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'))
app.use(express.json({ limit: '64kb' }))
app.use(cookieParser())
app.use(sanitize)

app.use('/api/v1', routes)
app.use(notFound)
app.use(errorHandler)
export default app
