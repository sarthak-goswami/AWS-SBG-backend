import mongoose from 'mongoose'
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from '../constants/enums.js'

const ref = { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
const contributorSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  rollNo: { type: String, trim: true, maxlength: 30 },
  githubUsername: { type: String, trim: true, maxlength: 39 }
}, { _id: false })

const projectSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
  slug: { type: String, required: true, unique: true, lowercase: true },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 10000 },
  shortDescription: { type: String, trim: true, maxlength: 300 },
  thumbnail: { type: String, trim: true },
  technologies: { type: [{ type: String, trim: true, maxlength: 40 }], validate: [(v) => v.length >= 1 && v.length <= 15, '1 to 15 technologies required'] },
  githubUrl: { type: String, trim: true },
  liveDemoUrl: { type: String, trim: true },
  contributors: { type: [contributorSchema], validate: [(v) => v.length <= 10, 'Maximum 10 contributors'] },
  category: { type: String, required: true, enum: PROJECT_CATEGORIES },
  status: { type: String, enum: PROJECT_STATUSES, default: 'pending' },
  reviewNote: { type: String, trim: true, maxlength: 500 },
  createdBy: { ...ref, required: true },
  updatedBy: ref
}, { timestamps: true })

projectSchema.index({ status: 1, createdAt: -1 })
projectSchema.index({ createdBy: 1 })
projectSchema.index({ technologies: 1 })
projectSchema.index({ category: 1 })

export default mongoose.model('Project', projectSchema)
