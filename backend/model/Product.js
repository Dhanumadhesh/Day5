import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    price: {
        type: Number,
        required: true,
        min: 0
    },
    category: {
        type: String,
        trim: true,
        default: ""
    },
    stock: {
        type: Number,
        required: true,
        min: 0
    },
    availability: {
        type: String,
        enum: ["Available", "Out of Stock"],
        default: "Available"
    }
}, {
    timestamps: true
});

const Product = mongoose.model("Product", productSchema);

export default Product;
