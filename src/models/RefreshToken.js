import mongoose from 'mongoose'

// One document per issued refresh token; only the SHA-256 hash is stored.
// All tokens descended from one login share a familyId so a reuse can revoke the whole chain.
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  familyId: { type: String, required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } }, // TTL: Mongo deletes expired rows
  revokedAt: { type: Date, default: null }
}, { timestamps: true })

export default mongoose.model('RefreshToken', schema)
