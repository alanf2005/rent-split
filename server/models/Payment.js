import mongoose from 'mongoose';

// A "settle up": `from` paid `to` some amount outside the app (Venmo, cash, ...).
// status: 'pending'   -> the payer recorded it; waiting for `to` to confirm they got it
//         'confirmed' -> counts toward balances
//         'declined'  -> `to` says they never got it; doesn't count
const paymentSchema = new mongoose.Schema(
  {
    householdId: { type: mongoose.Schema.Types.ObjectId, ref: 'Household', required: true, index: true },
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    to: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 1 }, // cents
    note: { type: String, default: '', trim: true, maxlength: 100 },
    status: { type: String, enum: ['pending', 'confirmed', 'declined'], default: 'pending' },
    respondedAt: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

paymentSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Payment', paymentSchema);
