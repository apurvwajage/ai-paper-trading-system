require("dotenv").config();

function getAuthURL(){
    const baseURL = "https://api.upstox.com/v2/login/authorization/dialog";
    const params = new URLSearchParams({
    client_id: process.env.UPSTOX_API_KEY,
    redirect_uri: process.env.UPSTOX_REDIRECT_URI,
    response_type: "code",
    scope: "market full", // adjust scope if needed
  });

  return `${baseURL}${params.toString()}`;
}

module.exports = { getAuthURL };