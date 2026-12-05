import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    householdId: { type: mongoose.Schema.Types.ObjectId, ref: 'Household', default: null },
  },
  { timestamps: true }
);

// Never send the password hash to the frontend
userSchema.methods.toPublic = function () {
  return { id: this._id, name: this.name, email: this.email, householdId: this.householdId };
};

export default mongoose.model('User', userSchema);