const WebSocket = require("ws").WebSocket;
const protobuf = require("protobufjs");
const axios = require("axios");
const EventEmitter = require("events");
const { unwatchFile } = require("fs");
const fs = require("fs");
const path = require("path");




class UpstoxSocket extends EventEmitter{
    constructor(accessToken) {
        super();
        this.accessToken = accessToken;
        this.socket = null;
        this.isConnected = false;
        this.protobufRoot = null;
        this.ltpData = {};
        this.subscribedInstruments = {};

        // Logging setup
        this.logsDir = path.join(__dirname, "logs");
        this.subscriptionFile = path.join(this.logsDir, "subscription.txt");
        this.activityLogFile = path.join(this.logsDir, "activity_log.txt");

        // Ensure log folder exists
        if (!fs.existsSync(this.logsDir)) fs.mkdirSync(this.logsDir);
  }

  // Helper 1: timestamp
  _timestamp() {
    return new Date().toISOString();
  }

  // Helper 2: write current subscriptions to file
    _updateSubscriptionFile() {
    try {
        const instrumentsJSON = JSON.stringify(this.subscribedInstruments, null, 2); // pretty-print with indentation
        fs.writeFileSync(this.subscriptionFile, instrumentsJSON, "utf8"); // overwrites by default
    } catch (err) {
        console.error("Error writing subscription file:", err.message);
    }
    }


  // Helper 3: log actions
  _logActivity(action, instruments, source = "manual") {
    const logLine = `[${this._timestamp()}] ${action.toUpperCase()}: ${instruments.join(", ")} (Source: ${source})\n`;
    fs.appendFileSync(this.activityLogFile, logLine);
  }

  async initProtobuf()  {
    this.protobufRoot = await protobuf.load(__dirname + "/MarketDataFeedV3.proto");
    console.log("Protobuf part initialization complete");
    }

    async getMarketFeedUrl() {
        const url = "https://api.upstox.com/v3/feed/market-data-feed/authorize";
        const headers = {
            'Accept': 'application/json',
            'Authorization': `Bearer ${this.accessToken}`
        };
        const response = await axios.get(url, { headers });
        return response.data.data.authorizedRedirectUri;
    }

    async connect() {
        const wsUrl = await this.getMarketFeedUrl();

        this.socket = new WebSocket(wsUrl);

        this.socket.on("open", () => {
            this.isConnected = true;
            console.log("✅ Upstox WebSocket connected");
        });

        this.socket.on("close", () => {
            this.isConnected = false;
            console.log("❌ Upstox WebSocket disconnected");
        });

        this.socket.on("message", (data) => {
            try{
            const msg = this.decodeProtobuf(data);

            if (!msg || !msg.feeds) return;

            for (const [instrumentKey, feed] of Object.entries(msg.feeds)) {
                const ltp = feed?.ltpc?.ltp;
                const cp = feed?.ltpc?.cp;

                if (ltp !== undefined) {
                // update local cache
                if (!this.ltpData[instrumentKey]) {
                    this.ltpData[instrumentKey] = {};
                }

                this.ltpData[instrumentKey].lastTradedPrice = ltp;
                this.ltpData[instrumentKey].closingPrice = cp;

                // console.log("feed data: ",feed);  Remove later just for debugging


                // notify listeners
                this.emit("liveFeed", {
                    instrumentKey,
                    lastTradedPrice: ltp,
                    closingPrice: cp
                });
                }


                const fullFeed = feed?.fullFeed?.marketFF;
                const ltpc = fullFeed?.ltpc;
                const ohlc = fullFeed?.marketOHLC?.ohlc;
                const volume = fullFeed?.vtt || 0;
                const depth = fullFeed?.marketLevel?.bidAskQuote;
                const oi = fullFeed?.oi || 0;

                if (ohlc || volume || depth) {
                    this.emit("marketFeed", {
                        oi,
                        ltpc,
                        instrumentKey,
                        ohlc,
                        volume,
                        depth,
                    });
                }
            }
        }catch(err){
            console.error("🔥 FULL ERROR OBJECT 🔥");
            console.error(err);           // <-- prints stack trace
            console.error(err.stack);     // <-- exact file + line
        }
        });


        this.socket.on("error", (err) => {
            console.error("⚠️ Socket error:", err.message);
        });
    }

    decodeProtobuf(buffer) {
        if (!this.protobufRoot) return null;
        const FeedResponse = this.protobufRoot.lookupType(
        "com.upstox.marketdatafeederv3udapi.rpc.proto.FeedResponse"
        );
        return FeedResponse.decode(buffer);
    }

    subscribe_ltp(instruments){
        try{
            if(!this.isConnected) return console.log("⚠️ Not connected");

            const newInstruments = [];

            instruments.forEach(instrument => {
                if(!this.subscribedInstruments[instrument]) {
                    this.subscribedInstruments[instrument] = { ltp: 1, full_market: 0 };
                    newInstruments.push(instrument);
                }
                else {
                    this.subscribedInstruments[instrument].ltp++;
                }
            });

            if (newInstruments.length === 0) return console.log("⚠️ Already subscribed");

            const payload = {
                guid: "13syxu852ztodyqncwt0",
                method: "sub",
                data: {
                    mode: "ltpc",
                    instrumentKeys: newInstruments,
                },
            };

            this.socket.send(Buffer.from(JSON.stringify(payload)))

            console.log("Subscribed");
            // 🔹 Log the activity
            this._updateSubscriptionFile();
            this._logActivity("subscribed", newInstruments, "ltp");


        }catch(err) {
            console.error(err.message,"Inside subscribe ltpc function");
        }
    }

    subscribeFullMarket(instruments) {
        try {
            if(!this.isConnected) return console.log("⚠️ Not connected");

            const newInstruments = [];

            instruments.forEach(instrument => {
                if(!this.subscribedInstruments[instrument]) {
                    newInstruments.push(instrument);
                    this.subscribedInstruments[instrument] = { ltp: 0, full_market: 1 };
                }
                else{
                    if(this.subscribedInstruments[instrument].full_market > 0){
                        this.subscribedInstruments[instrument].full_market++;
                    }
                    else{
                        this.subscribedInstruments[instrument].full_market++;
                        //unsubscribe from ltp data
                        const payload = {
                            guid: "some_guid",
                            method: "unsub",
                            data: {
                                mode:"ltpc",
                                instrumentKeys: [instrument],
                            },
                        };

                        this.socket.send(Buffer.from(JSON.stringify(payload)));

                        //add to newinstruments list to subscribe
                        newInstruments.push(instrument);


                    }
                }
            });

            if (newInstruments.length === 0) return console.log("⚠️ Already subscribed");

            const payload = {
                guid: "13syxu852ztodyqncwt0",
                method: "sub",
                data: {
                    mode: "full",
                    instrumentKeys: newInstruments,
                },
            };

            console.log("Doing a full subscription for :", newInstruments);

            this.socket.send(Buffer.from(JSON.stringify(payload)))

            this._updateSubscriptionFile();
            this._logActivity("subscribed", instruments, "full");


            console.log("Subscribed inside subscribe full function");
        }catch(err) {
            console.error(err.message,"Inside subscribe full function");
        }
    }

    unsubscribe_ltp(instruments) {
        try{
            if (!this.isConnected) return console.log("⚠️ Not connected");
        
            //Delete only those who are not subscribed to by anyone at all.
            const unsubscribe = [];

            instruments.forEach(instrument => {
                if(!this.subscribedInstruments[instrument]) {
                    console.error("There is a mismanagement for the instrument: ", instrument,"no record present");
                }
                else {
                    if(this.subscribedInstruments[instrument].ltp == 0){
                        console.error("tried decreasing ltp counter to 0 but it is already 0. Instrument: ", instrument);
                    }
                    else {
                        if(this.subscribedInstruments[instrument].full_market == 0){
                            this.subscribedInstruments[instrument].ltp--;
                            if(this.subscribedInstruments[instrument].ltp == 0) {
                                delete this.subscribedInstruments[instrument];
                                unsubscribe.push(instrument);
                            }
                        }
                        else{
                            this.subscribedInstruments[instrument].ltp--;
                        }
                    }
                }
            });

            if (unsubscribe.length === 0) return console.log("⚠️ Nothing to unsubscribe");
            console.log("Unsubscribing to: ", unsubscribe);

            const payload = {
                guid: "some_guid",
                method: "unsub",
                data: {
                    mode:"ltpc",
                    instrumentKeys: unsubscribe,
                },
            };

            this.socket.send(Buffer.from(JSON.stringify(payload)));

            // 🔹 Log the activity
            this._updateSubscriptionFile();
            this._logActivity("unsubscribed", unsubscribe, "ltp");

        }catch(err) {
            console.error(err.message,"Inside unsubscribe ltpc function");
        }
    }

    unsubscribeFullMarket(instruments) {
        try{
            if (!this.isConnected) return console.log("⚠️ Not connected");
        
            //Delete only those who are not subscribed to by anyone at all.
            const unsubscribe = [];

            instruments.forEach(instrument => {
                if(!this.subscribedInstruments[instrument]) {
                    console.error("There is a mismanagement for the instrument: ", instrument,"no record present");
                }
                else {
                    if(this.subscribedInstruments[instrument].full_market == 0){
                        console.error("tried decreasing ltp counter to 0 but it is already 0. Instrument: ", instrument);
                    }
                    else {
                        if(this.subscribedInstruments[instrument].ltp == 0){
                            this.subscribedInstruments[instrument].full_market--;
                            if(this.subscribedInstruments[instrument].full_market == 0) {
                                delete this.subscribedInstruments[instrument];
                                unsubscribe.push(instrument);
                            }
                        }
                        else{
                            this.subscribedInstruments[instrument].ltp--;
                            if(this.subscribedInstruments[instrument].full_market == 0) {
                                unsubscribe.push(instrument);
                                //Step 2: subscribe to the ltp of this instrument
                                const payload = {
                                    guid: "some_guid",
                                    method: "sub",
                                    data: {
                                        mode:"ltpc",
                                        instrumentKeys: instrument,
                                    },
                                };

                                this.socket.send(Buffer.from(JSON.stringify(payload)));
                            }
                        }
                    }
                }
            });

            if (unsubscribe.length === 0) return console.log("⚠️ Nothing to unsubscribe");
            console.log("Unsubscribing to: ", unsubscribe);

            const payload = {
                guid: "some_guid",
                method: "unsub",
                data: {
                    mode:"full",
                    instrumentKeys: unsubscribe,
                },
            };

            this.socket.send(Buffer.from(JSON.stringify(payload)));

            this._updateSubscriptionFile();
            this._logActivity("unsubscribed", instruments, "full");


        }catch(err) {
            console.error(err.message,"Inside unsubscribe full function");
        }
    }


    unsubscribe(instruments) {
        if (!this.isConnected) return console.log("⚠️ Not connected");
        
        //Delete only those who are not subscribed to by anyone at all.
        const unsubscribe = [];

        instruments.forEach(instrument => {
            //Just keeping in check so that we don't face problems
            if(this.subscribedInstruments[instrument] > 0){
                this.subscribedInstruments[instrument]--;
            }
            else{
                console.log("There is a problem. This instrument was not subscribed to still came up to unsubscribe- ", instrument);
            }
            if(this.subscribedInstruments[instrument] === 0){
                delete this.subscribedInstruments[instrument];
                unsubscribe.push(instrument);
            }
        });

        // const existing = instruments.filter((inst) => this.subscribedInstruments.has(inst));
        if (unsubscribe.length === 0) return console.log("⚠️ Nothing to unsubscribe");
        console.log("Unsubscribing to: ", unsubscribe);

        const payload = {
        guid: "some_guid",
        method: "unsub",
        data: {
            instrumentKeys: unsubscribe,
        },
        };

        this.socket.send(Buffer.from(JSON.stringify(payload)));

        // existing.forEach((i) => this.subscribedInstruments.delete(i));

        console.log("✅ Unsubscribed:", unsubscribe);
    }



    subscribe(instruments) {
        try{
        if (!this.isConnected) return console.log("⚠️ Not connected");

        const newInstruments = [];

        instruments.forEach(instrument => {
            //If element is already subscribed to
            if(this.subscribedInstruments[instrument]) {
                this.subscribedInstruments[instrument]++;
                console.log("Already subscribed to instrument- ", instrument, "with total subscriptions: ", this.subscribedInstruments[instrument]);
            }
            //If the element is not already subscribed to
            else{
                this.subscribedInstruments[instrument] = 1;
                newInstruments.push(instrument);
                console.log("Added new instrument- ", instrument, "with total subscriptions: ", this.subscribedInstruments[instrument]);
            }
        });

        // const newInstruments = instruments.filter((inst) => !this.subscribedInstruments.has(inst));
        if (newInstruments.length === 0) return console.log("⚠️ Already subscribed");
        console.log("newInstruments: ",newInstruments);
        const payload = {
        guid: "13syxu852ztodyqncwt0",
        method: "sub",
        data: {
            mode: "ltpc",
            instrumentKeys: newInstruments,
        },
        };

        this.socket.send(Buffer.from(JSON.stringify(payload)));

        // newInstruments.forEach((i) => this.subscribedInstruments.add(i));

        console.log("✅ Subscribed:", newInstruments);
        }catch(err){
            console.log("Error: ",err.message);
        }
    }

    

    // unsubscribeFullMarket(instruments) {
    //     if (!this.isConnected) return console.log("⚠️ Not connected");
        
    //     //Delete only those who are not subscribed to by anyone at all.
    //     const unsubscribe = [];

    //     instruments.forEach(instrument => {
    //         //Just keeping in check so that we don't face problems
    //         if(this.subscribedInstrumentsFullMarket[instrument] > 0){
    //             this.subscribedInstrumentsFullMarket[instrument]--;
    //         }
    //         else{
    //             console.log("There is a problem. This instrument was not subscribed to still came up to unsubscribe- ", instrument);
    //         }
    //         if(this.subscribedInstrumentsFullMarket[instrument] === 0){
    //             delete this.subscribedInstrumentsFullMarket[instrument];
    //             unsubscribe.push(instrument);
    //         }
    //     });

    //     // const existing = instruments.filter((inst) => this.subscribedInstruments.has(inst));
    //     if (unsubscribe.length === 0) return console.log("⚠️ Nothing to unsubscribe");
    //     console.log("Unsubscribing to: ", unsubscribe);

    //     const payload = {
    //     guid: "some_guid",
    //     method: "unsub",
    //     data: {
    //         mode:"full",
    //         instrumentKeys: unsubscribe,
    //     },
    //     };

    //     this.socket.send(Buffer.from(JSON.stringify(payload)));

    //     // existing.forEach((i) => this.subscribedInstruments.delete(i));

    //     console.log("✅ Unsubscribed:", unsubscribe);
    
}
    

module.exports = UpstoxSocket;