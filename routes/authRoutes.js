const express = require("express");
const router = express.Router();
const auth = require("../controllers/authController");

router.get("/", (req, res) => {
    res.render("home");
});

router.get("/register", (req, res) => {
    res.render("auth/register", {
        error: req.flash("error"),
        success: req.flash("success")
    });
});

router.post("/register", auth.register)

router.get("/login", (req, res) => {
    res.render("auth/login", {
        success: req.flash("success"),
        error: req.flash("error")
    });
});

router.post("/login", auth.login);


//Upstox Auth



module.exports = router;