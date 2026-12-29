import mongoose from 'mongoose'
import { EVENT_CATEGORIES, EVENT_STATUSES } from '../constants/enums.js'

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const ref = { type: mongoose.Schema.Types.ObjectId, ref: 'User' }

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
  slug: { type: String, required: true, unique: true, lowercase: true },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 10000 },
  shortDescription: { type: String, trim: true, maxlength: 300 },
  bannerImage: { type: String, trim: true },
  category: { type: String, required: true, enum: EVENT_CATEGORIES },
  date: { type: Date, required: true },
  startTime: { type: String, required: true, match: [TIME, 'startTime must be HH:mm'] },
  endTime: {
    type: String, match: [TIME, 'endTime must be HH:mm'],
    validate: { validator(v) { return !v || !this.startTime || v > this.startTime }, message: 'endTime must be after startTime' }
  },
  venue: { type: String, required: true, trim: true, maxlength: 200 },
  registrationLink: { type: String, trim: true },
  registrationDeadline: {
    type: Date,
    validate: {
      validator(v) {
        if (!v || !this.date || !this.startTime) return true

        const date = new Date(this.date)
        const [hours, minutes] = this.startTime.split(':').map(Number)

        const eventStartAt = new Date(
          Date.UTC(
            date.getUTCFullYear(),
            date.getUTCMonth(),
            date.getUTCDate(),
            hours,
            minutes
          ) - 330 * 60 * 1000
        )

        return v <= eventStartAt
      },
      message: 'registrationDeadline must not be after the event start time'
    }
  },
  speaker: { type: String, trim: true, maxlength: 120 },
  tags: { type: [{ type: String, trim: true, maxlength: 30 }], validate: [(v) => v.length <= 10, 'Maximum 10 tags'] },
  status: { type: String, enum: EVENT_STATUSES, default: 'draft' },
  createdBy: { ...ref, required: true },
  updatedBy: ref
}, { timestamps: true })

eventSchema.index({ status: 1, date: 1 })
eventSchema.index({ category: 1, date: 1 })
eventSchema.index({ title: 1 })

export default mongoose.model('Event', eventSchema)
