// Usage: ADMIN_EMAIL=a@b.com ADMIN_PASSWORD='...' ADMIN_NAME='Name' ADMIN_ROLL_NO=ADMIN01 npm run create-admin
// Optional: ADMIN_ROLE=admin (default super_admin). If the email exists, that user is promoted.
import bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import { env } from '../src/config/env.js'
import { connectDB } from '../src/config/db.js'
import User from '../src/models/User.js'
import { passwordRule } from '../src/validators/auth.validator.js'
import { ADMINS, ROLES } from '../src/constants/roles.js'

const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = 'Administrator', ADMIN_ROLL_NO = 'ADMIN', ADMIN_ROLE = ROLES.SUPER_ADMIN } = process.env
const fail = (m) => { console.error(m); process.exit(1) }

if (!ADMIN_EMAIL || !ADMIN_PASSWORD) fail('ADMIN_EMAIL and ADMIN_PASSWORD are required.')
if (!ADMINS.includes(ADMIN_ROLE)) fail('ADMIN_ROLE must be admin or super_admin.')
const check = passwordRule.safeParse(ADMIN_PASSWORD)
if (!check.success) fail(check.error.issues[0].message)

await connectDB()
const email = ADMIN_EMAIL.trim().toLowerCase()
const existing = await User.findOne({ email })
if (existing) {
  existing.role = ADMIN_ROLE
  await existing.save()
  console.log(`Existing user ${email} promoted to ${ADMIN_ROLE}.`)
} else {
  const password = await bcrypt.hash(ADMIN_PASSWORD, env.BCRYPT_ROUNDS)
  await User.create({ name: ADMIN_NAME, email, password, rollNo: ADMIN_ROLL_NO, branch: 'N/A', year: '4th Year', role: ADMIN_ROLE })
  console.log(`Created ${ADMIN_ROLE} ${email}.`)
}
await mongoose.disconnect()
