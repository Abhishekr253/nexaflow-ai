
require("dotenv").config();

const mongoose = require("mongoose");
const readline = require("readline");
const User = require("../models/User");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

const ask = (question) =>
    new Promise((resolve) => rl.question(question, resolve));

const askPassword = () =>
    new Promise((resolve, reject) => {
        if (!process.stdin.isTTY) {
            return reject(new Error("Run this script in a terminal."));
        }

        process.stdout.write("New admin password (input hidden): ");

        const stdin = process.stdin;
        let password = "";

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
                reject(new Error("Password reset cancelled."));
                return;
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

const resetPassword = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        const email = (await ask("Admin email: ")).trim().toLowerCase();
        const user = await User.findOne({ email, role: "admin" }).select("+password");

        if (!user) {
            throw new Error("Administrator account not found.");
        }

        const password = await askPassword();

        if (password.length < 12 || password.length > 72) {
            throw new Error("Use a password between 12 and 72 characters.");
        }

        user.password = password;
        await user.save();

        console.log("Administrator password updated successfully.");
    } catch (error) {
        console.error("Password reset failed:", error.message);
        process.exitCode = 1;
    } finally {
        rl.close();
        await mongoose.disconnect();
    }
};

resetPassword();
