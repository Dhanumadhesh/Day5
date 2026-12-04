import express from "express";
import bcrypt from "bcrypt";
import { timingSafeEqual } from "node:crypto";
import User from "../model/User.js";
import jwt from "jsonwebtoken";

const router = express.Router();

router.post("/register", async (req, res) => {
    try {
        const { name, email, password, role = "member", adminCode } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: "Name, email and password are required" });
        }

        if (role !== "member" && role !== "admin") {
            return res.status(400).json({ message: "Role must be member or admin" });
        }

        if (role === "admin") {
            const configuredCode = Buffer.from(process.env.ADMIN_REGISTRATION_CODE || "");
            const submittedCode = Buffer.from(typeof adminCode === "string" ? adminCode : "");
            const isValidCode =
                configuredCode.length > 0 &&
                configuredCode.length === submittedCode.length &&
                timingSafeEqual(configuredCode, submittedCode);

            if (!isValidCode) {
                return res.status(403).json({ message: "A valid admin registration code is required" });
            }
        }

        if (password.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters long" });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const existingUser = await User.findOne({ email: normalizedEmail });

        if (existingUser) {
            return res.status(409).json({ message: "User with this email already exists" });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const user = await User.create({
            name,
            email: normalizedEmail,
            password: hashedPassword,
            role
        });

        return res.status(201).json({
            message: "User registered successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "Email already registered" });
        }

        console.error("Registration failed:", error);
        return res.status(500).json({ message: "Registration failed" });
    }
});

//LOGIN
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        //JWT token 
        const token = jwt.sign(
            { userId: user._id, 
             tokenVersion: user.tokenVersion
             },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || "1h" }
        );

        return res.status(200).json({
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error("Login failed:", error);
        return res.status(500).json({ message: "Login failed" });
    }
});



export default router;