//app.js

require("dotenv").config();
require("./jobs/scheduler");

const express = require("express");
const path = require("path");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const mongoose = require("./config/db");
const cookieParser = require("cookie-parser");
const session = require("express-session");
const flash = require("connect-flash");
const { Server } = require("socket.io");
const http = require("http");
const upstoxSocketInstance = require("./utils/upstoxSocketInstance");
const startEODCancellationJob = require("./jobs/cancelExpiredOrders");
const convertPositionsToHoldings = require("./jobs/eodHoldingUpdate");

const userRoutes = require("./routes/userRoutes")
const authRoutes = require("./routes/authRoutes");
// const adminRoutes = require("./routes/adminRoutes");
const executionEngine = require("./services/orderExecutionEngine");
(async () => {
  await executionEngine.init();
})();


const app = express();
app.set("view engine","ejs");

const server = http.createServer(app);
const io = new Server(server);

// Attach io to app so controllers can use it
app.set("io", io);

//Middleware
app.use(express.json());
app.use(express.urlencoded({extended: true}));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

// Broadcast Upstox live feed to all connected clients
upstoxSocketInstance.on("liveFeed", (tick) => {
  try{
    io.emit("priceUpdate", tick);
  }catch(err) {
    console.error(err.message);
  }
});

upstoxSocketInstance.on("liveFeed", ({ instrumentKey, lastTradedPrice }) => {
  executionEngine.onPriceTick(instrumentKey, lastTradedPrice);
});

upstoxSocketInstance.on("marketFeed", (tick) => {
  try {
    io.emit("marketUpdate", tick);
  } catch (err) {
    console.error(err.message);
  }
});

io.on("connection", (socket) => {
    console.log("New client connected:", socket.id);

    // Optional: send welcome message
    socket.emit("welcome", "Connected to Upstox live feed!");

    // Optional: handle client subscription for specific stocks
    socket.on("subscribeStock", (symbol) => {
        console.log(`Client ${socket.id} subscribed to ${symbol}`);
        // You can later filter `tick` updates for this symbol only
    });

    socket.on("disconnect", () => {
        console.log("Client disconnected:", socket.id);
    });
});
app.use(session({
    secret: "your_secret_key",
    resave: false,
    saveUninitialized: true
}));

app.use(flash()); 
startEODCancellationJob();
mongoose.connection.once("open", async () => {
  console.log("MongoDB connected");

  await convertPositionsToHoldings();
});

app.use((req, res, next) => {
    res.locals.success_msg = req.flash("Success");
    res.locals.error_msg = req.flash("Failed");
    next();
})

app.use(authRoutes);
app.use(userRoutes);
// app.use(adminRoutes);

app.get("/", (req, res) => {
  res.render("dashboard", {
    title: "Dashboard",
    user: sampleData.user,
    watchlist: sampleData.watchlist,
    portfolio: sampleData.portfolio,
    positions: sampleData.positions,
  })
})

app.get("/portfolio", (req, res) => {
  res.render("portfolio", {
    title: "Portfolio",
    user: sampleData.user,
    portfolio: sampleData.portfolio,
  })
})

app.get("/orders", (req, res) => {
  res.render("orders", {
    title: "Orders",
    user: sampleData.user,
    orders: sampleData.orders,
  })
})

app.get("/positions", (req, res) => {
  res.render("positions", {
    title: "Positions",
    user: sampleData.user,
    positions: sampleData.positions,
  })
})

app.get("/watchlist", (req, res) => {
  res.render("watchlist", {
    title: "Watchlist",
    user: sampleData.user,
    watchlist: sampleData.watchlist,
  })
})

app.get("/settings", (req, res) => {
  res.render("settings", {
    title: "User Settings",
    user: sampleData.user,
  })
})

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});