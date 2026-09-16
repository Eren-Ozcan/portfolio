// Bridges Instagram's HTTPS-only OAuth redirect back to the local fetch_instagram.py
// listener. Instagram refuses a localhost redirect URI, so it sends the authorization
// code here and this page forwards the query string to the script's local server.
(function () {
  var query = window.location.search;
  var params = new URLSearchParams(query);
  var code = params.get("code");

  if (!code) {
    document.getElementById("status").textContent =
      "No authorization code in this URL. Start the tool again from the terminal.";
    return;
  }

  var local = "http://localhost:8080/" + query;
  var image = new Image();

  image.onload = image.onerror = function () {
    window.location.replace(local);
  };
  image.src = "http://localhost:8080/ping?t=" + Date.now();

  setTimeout(function () {
    document.getElementById("status").textContent =
      "Could not reach the local tool on port 8080.";
    document.getElementById("manual").hidden = false;
    var pre = document.getElementById("code");
    pre.textContent = code;
    pre.hidden = false;
  }, 4000);
})();
