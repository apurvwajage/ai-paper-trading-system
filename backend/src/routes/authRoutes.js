const express = require("express");
const router = express.Router();
const auth = require("../controllers/authController");

router.get("/", (req, res) => {
    res.json({ message: "Home API Endpoint" });
});

router.post("/register", auth.register)

router.post("/login", auth.login);


//Upstox Auth



module.exports = router;