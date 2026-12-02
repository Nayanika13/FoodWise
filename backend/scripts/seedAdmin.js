
require("dotenv").config({
  path: require("path").resolve(__dirname, "../.env")
});

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline");
const Institution = require("../models/Institution");

function ask(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function askPassword(question) {
  return new Promise((resolve, reject) => {
    if (
      !process.stdin.isTTY ||
      typeof process.stdin.setRawMode !== "function"
    ) {
      reject(new Error("Run this script in a normal terminal."));
      return;
    }

    const stdin = process.stdin;
    let password = "";

    process.stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();

    function handleInput(data) {
      const char = data.toString("utf8");

      if (char === "\u0003") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", handleInput);
        process.stdout.write("\n");
        reject(new Error("Admin setup cancelled."));
        return;
      }

      if (char === "\r" || char === "\n") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", handleInput);
        process.stdout.write("\n");
        resolve(password);
        return;
      }

      if (char === "\u007f" || char === "\b") {
        password = password.slice(0, -1);
        return;
      }

      if (char >= " " && char !== "\u007f") {
        password += char;
      }
    }

    stdin.on("data", handleInput);
  });
}

async function main() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from backend/.env");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to FoodWise database.\n");

  const institutionName = await ask("Admin institution name: ");
  const institutionType = await ask("Institution type: ");
  const contactName = await ask("Admin contact name: ");
  const contactPhone = await ask("Contact phone: ");
  const address = await ask("Address: ");
  const email = (await ask("Admin email: ")).toLowerCase();

  const password = await askPassword("Admin password (hidden): ");
  const confirmPassword = await askPassword("Confirm password (hidden): ");

  if (
    !institutionName ||
    !institutionType ||
    !contactName ||
    !contactPhone ||
    !address ||
    !email
  ) {
    throw new Error("All account details are required.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Enter a valid email address.");
  }

  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("Password must be at least 8 characters and at most 72 bytes.");
  }

  if (password !== confirmPassword) {
    throw new Error("Passwords do not match.");
  }

  const existingAccount = await Institution.findOne({ email });

  if (existingAccount) {
    throw new Error(
      "An account with this email already exists. No account was changed."
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await Institution.create({
    institutionName,
    role: "Admin",
    institutionType,
    contactName,
    contactPhone,
    address,
    email,
    passwordHash
  });

  console.log("\nAdmin account created successfully.");
  console.log("Email:", email);
  console.log("Role: Admin");
  console.log("Password was securely hashed and was not displayed.");
}

main()
  .catch((error) => {
    console.error("\nAdmin setup failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
