import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import helmet from "helmet";
import cors from "cors";

import adminRoutes from "./routes/adminRoute.js";
import productRoutes from "./routes/productRoute.js";

dotenv.config();
 
const PORT = process.env.PORT || 5001;

const app=express();

app.use(helmet());
app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173"
}));

app.use(express.json());
app.use("/api/admins", adminRoutes);
app.use("/api/products", productRoutes);

app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
});

app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(err.status || 500).json({
        message: err.message || "Internal server error"
    });
});

const startServer= async () =>{
    try{
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB Atlas Connected");

        app.listen(PORT ,() =>{
            console.log(`Server running on http://localhost:${PORT}`);
        });

    } catch(error){
        console.error("MongoDB connection failed:", error.message);

        const servers = error.reason?.servers;
        if (servers instanceof Map) {
            for (const [address, server] of servers) {
                if (server.error?.message) {
                    console.error(`MongoDB connection to ${address} failed: ${server.error.message}`);
                }
            }
        }

        console.error("Check that the Atlas cluster is active, your current IP is allowed, and outbound TLS is not being blocked.");
        process.exit(1);
    }
};

startServer();