import mongoose from 'mongoose';

// A recurring chore that rotates between roommates.
// rotation[currentIndex] is the person whose turn it is right now.
const choreSchema = new mongoose.Schema(
  {
    householdId: { type: mongoose.Schema.Types.ObjectId, ref: 'Household', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    frequency: { type: String, enum: ['daily', 'weekly', 'biweekly', 'monthly'], default: 'weekly' },
    rotation: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    currentIndex: { type: Number, default: 0 },
    dueDate: { type: Date, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.model('Chore', choreSchema);
