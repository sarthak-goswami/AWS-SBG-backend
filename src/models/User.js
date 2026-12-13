import mongoose from 'mongoose'
import { ALL_ROLES, ROLES } from '../constants/roles.js'
import { YEARS } from '../constants/enums.js'

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254, match: [/^\S+@\S+\.\S+$/, 'Invalid email address'] },
  password: { type: String, required: true, select: false },
  phone: { type: String, trim: true, match: [/^\+?[0-9]{7,15}$/, 'Invalid phone number'] },
  rollNo: { type: String, required: true, unique: true, trim: true, maxlength: 30 },
  branch: { type: String, required: true, trim: true, maxlength: 60 },
  year: { type: String, required: true, enum: YEARS },
  role: { type: String, enum: ALL_ROLES, default: ROLES.MEMBER },
  isActive: { type: Boolean, default: true },
  tokenVersion: { type: Number, default: 0 } // bumped on password change to kill outstanding access tokens
}, {
  timestamps: true,
  toJSON: { transform: (_doc, ret) => { delete ret.password; delete ret.tokenVersion; delete ret.__v; return ret } }
})

export default mongoose.model('User', userSchema)
