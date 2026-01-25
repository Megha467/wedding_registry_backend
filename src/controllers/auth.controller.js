const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Couple = require("../models/couple.model");
const Wedding = require("../models/wedding.model");
const Gift = require("../models/gift.model");

exports.signup = async (req, res) => {
  try {
    const { coupleName, email, password, weddingTitle, gifts } = req.body;

    const existing = await Couple.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const couple = await Couple.create({
      coupleName,
      email,
      password: hashedPassword,
    });

    const wedding = await Wedding.create({
      coupleId: couple._id,
      title: weddingTitle,
    });

    const giftDocs = await Gift.insertMany(
      gifts.map((name) => ({
        weddingId: wedding._id,
        name,
      }))
    );

    wedding.gifts = giftDocs.map((g) => g._id);
    await wedding.save();

res.status(201).json({
  success: true,
  message: "Signup successful",
  weddingId: wedding._id,
  user: {
    coupleid: couple._id,
    coupleName: couple.coupleName,
    email: couple.email,
    role: couple.role,
  },
});


  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

//login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const couple = await Couple.findOne({ email });
    if (!couple) {
      return res.status(400).json({
        message: "Email not registered",
      });
    }

    const isMatch = await bcrypt.compare(password, couple.password);
    if (!isMatch) {
      return res.status(400).json({
        message: "Incorrect password",
      });
    }

    const token = jwt.sign(
      { id: couple._id, role: couple.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        coupleId: couple._id,
        coupleName: couple.coupleName,
        email: couple.email,
        role: couple.role,
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};
 
