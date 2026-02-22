

const socket = io();

  socket.on("priceUpdate", (data) => {
    console.log("Price update:", data);

    // Example: update a DOM element by instrumentKey
    const el = document.getElementById(data.instrumentKey);
    if (el) {
      el.innerText = data.lastTradedPrice;
    }
  });