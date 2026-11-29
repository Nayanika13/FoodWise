const readline = require("node:readline/promises");
const { stdin, stdout } = require("node:process");

async function testMealRecords() {
  const rl = readline.createInterface({
    input: stdin,
    output: stdout,
  });

  try {
    const email = await rl.question("Provider email: ");
    const password = await rl.question("Provider password: ");

    const loginRes = await fetch("http://localhost:5000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        role: "Provider",
      }),
    });

    const login = await loginRes.json();
    console.log("Login status:", loginRes.status);

    if (!loginRes.ok || !login.token) {
      console.log("Login failed:", login.message);
      return;
    }

    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${login.token}`,
    };

    const createRes = await fetch(
      "http://localhost:5000/api/meal-records",
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          mealDate: new Date().toISOString(),
          mealType: "Lunch",
          headcount: 50,
          preparedQuantity: 25,
          consumedQuantity: 20,
          unit: "kg",
        }),
      }
    );

    const created = await createRes.json();
    console.log("Create status:", createRes.status);
    console.log("Remaining quantity:", created.remainingQuantity);

    if (!createRes.ok) {
      console.log("Create failed:", created.message);
      return;
    }

    const listRes = await fetch(
      "http://localhost:5000/api/meal-records",
      { headers }
    );

    const records = await listRes.json();
    console.log("List status:", listRes.status);
    console.log(
      "Records found:",
      Array.isArray(records) ? records.length : records.message
    );
  } catch (error) {
    console.error("Test error:", error.message);
  } finally {
    rl.close();
  }
}

testMealRecords();