
require("dotenv").config();

const mongoose = require("mongoose");
const readline = require("readline");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

const ask = (question) =>
    new Promise((resolve) => rl.question(question, resolve));

const askPassword = () =>
    new Promise((resolve) => {
        process.stdout.write("Admin password (input hidden): ");

        let password = "";

        const stdin = process.stdin;
        stdin.setRawMode(true);
        stdin.resume();
        stdin.setEncoding("utf8");

        const cleanup = () => {
            stdin.setRawMode(false);
            stdin.pause();
            stdin.removeListener("data", onData);
            process.stdout.write("\n");
        };

        const onData = (key) => {
            if (key === "\u0003") {
                cleanup();
                rl.close();
                process.exit(1);
            }

            if (key === "\r" || key === "\n") {
                cleanup();
                resolve(password);
                return;
            }

            if (key === "\u007f" || key === "\b") {
                password = password.slice(0, -1);
                return;
            }

            password += key;
        };

        stdin.on("data", onData);
    });

const createAdmin = async () => {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error("MONGODB_URI is missing from server/.env");
        }

        await mongoose.connect(process.env.MONGODB_URI);

        const existingAdmin = await User.findOne({ role: "admin" });

        if (existingAdmin) {
            console.log("An administrator account already exists.");
            return;
        }

        const name = (await ask("Admin name: ")).trim();
        const email = (await ask("Admin email: ")).trim().toLowerCase();
        const password = await askPassword();

        if (!name || !email || password.length < 8 || password.length > 72) {
            throw new Error(
                "Name and email are required. Password must be 8–72 characters."
            );
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email) || email.length > 254) {
            throw new Error("Please enter a valid email address.");
        }

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            throw new Error("An account with this email already exists.");
        }

        await User.create({
            name,
            email,
            password,
            role: "admin",
        });

        console.log("Administrator account created successfully.");
    } catch (error) {
        console.error("Admin setup failed:", error.message);
        process.exitCode = 1;
    } finally {
        rl.close();
        await mongoose.disconnect();
    }
};

createAdmin();
