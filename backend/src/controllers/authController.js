const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/user-model");
const { getAuthURL } = require("../utils/upstoxAuth");
const axios = require("axios");
const Holding = require("../models/holding-model");
const Watchlist = require("../models/watchlist-model");

const express = require("express");
const fs = require("fs");
require("dotenv").config();



exports.callback = async (req, res) => {
    const { code } = req.query;

    try {
        const response = await axios.post("https://api.upstox.com/v2/login/authorization/token", {
            code,
            client_id: process.env.UPSTOX_API_KEY,
            client_secret: process.env.UPSTOX_API_SECRET,
            redirect_uri: process.env.UPSTOX_REDIRECT_URI,
            grant_type: "authorization_code"
        });

        const { access_token } = response.data;

        req.session.access_token = access_token;

        res.send(`Access Token recieved: ${access_token}`);
    } catch (err) {
        console.error("Error exchanging code: ", err.response?.data || err.message);
        res.status(500).send("Token exchange failed");
    }
}


// exports.login = (req, res) => {
//     const authUrl = getAuthURL();
//     res.redirect(authURL);
// }

exports.register = async (req, res) => {
    const { name, email, password, phone } = req.body;
    try {
        //First check if user is existing or not.
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ success: false, message: "User already registered" });
        }

        //If not registered start account creation.
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = new User({
            name,
            email,
            password: hashedPassword,
            phone
        });

        await user.save();

        const watchlist = new Watchlist({
            user: user._id,
        })
        await watchlist.save();
        return res.status(201).json({ success: true, message: "User registered successfully!!" });
    } catch (err) {
        if (err.code === 11000 && err.keyPattern?.email) {
            return res.status(400).json({ success: false, message: "Email already registered. Please login." });
        }
        res.status(500).json({ success: false, message: "Error while registering: " + err.message });
    }
};

exports.login = async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ success: false, message: "Incorrect password" });

    const token = jwt.sign(
        { userId: user._id },
        process.env.JWT_SECRET
    );

    res.cookie("token", token, { httpOnly: true });
    return upstoxAuth(req, res);
}

async function upstoxAuth(req, res) {
    try {
        // Load tokens from .env
        let ACCESS_TOKEN = process.env.UPSTOX_ACCESS_TOKEN || null;
        let REFRESH_TOKEN = process.env.UPSTOX_REFRESH_TOKEN || null;
        console.log("Inside auth controller, access token is: ", ACCESS_TOKEN);

        // Upstox API credentials
        const CLIENT_ID = process.env.UPSTOX_API_KEY;
        const CLIENT_SECRET = process.env.UPSTOX_API_SECRET;
        const REDIRECT_URI = process.env.UPSTOX_REDIRECT_URI;

        if (ACCESS_TOKEN) {
            return res.status(200).json({ success: true, redirectUrl: null });
        }

        const loginUrl = `https://api.upstox.com/v2/login/authorization/dialog?client_id=${CLIENT_ID}&response_type=code&redirect_uri=${REDIRECT_URI}`;
        return res.status(200).json({ success: true, redirectUrl: loginUrl });
    } catch (err) {
        console.log(err.message);
        if (!res.headersSent) {
            res.status(500).json({ success: false, message: err.message });
        }
    }

}