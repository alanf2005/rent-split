import mongoose from 'mongoose';

// One row every time someone marks a chore done.
// prevIndex / prevDueDate let Undo put the chore back exactly how it was.
const choreLogSchema = new mongoose.Schema(
  {
    householdId: { type: mongoose.Schema.Types.ObjectId, ref: 'Household', required: true, index: true },
    choreId: { type: mongoose.Schema.Types.ObjectId, ref: 'Chore', required: true },
    choreName: { type: String, required: true }, // kept so history still reads well if the chore is deleted
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doneAt: { type: Date, default: Date.now },
    prevIndex: { type: Number, required: true },
    prevDueDate: { type: Date, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('ChoreLog', choreLogSchema);
