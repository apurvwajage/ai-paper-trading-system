const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true},
  email: { type: String, unique: true },
  phone: { type: String, unique: true },
  email:  { type: String, required: true, unique: true },
  password: { type: String, required: true },
  created_at: { type: Date, default: Date.now },
  balance: {type: Number, default: 0}
});

module.exports = mongoose.model("User", userSchema);