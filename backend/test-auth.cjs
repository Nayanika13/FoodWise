const API = "http://localhost:5000/api/auth";

async function testAuth() {
  const email = "sunfeast.test@example.com";
  const password = "FoodWiseTest2026!";

  const registration = await fetch(`${API}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      institutionName: "Sunfeast Test Store",
      role: "Retailer",
      institutionType: "Supermarket",
      contactName: "Store Manager",
      contactPhone: "9999999999",
      address: "Test Market, Sector 1",
      email,
      password
    })
  });

  console.log(
    "Registration:",
    registration.status,
    await registration.json()
  );

  const login = await fetch(`${API}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password,
      role: "Retailer"
    })
  });

  const result = await login.json();

  console.log("Login status:", login.status);
  console.log("Institution:", result.institution);
  console.log("Token received:", Boolean(result.token));
}

testAuth().catch((error) => {
  console.error("Test failed:", error.message);
});