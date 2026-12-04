import multer from "multer";
const storage = multer.memoryStorage();

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req, file, cb) => {
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Invalid file type. Only JPEG, PNG, and WEBP are allowed."));
        }
    }
});

export const uploadSingleFile = (req, res, next) => {
    upload.single("file")(req, res, (error) => {
        if (error instanceof multer.MulterError) {
            return res.status(400).json({ message: error.code === "LIMIT_FILE_SIZE" ? "File too large. Maximum size allowed is 5MB." : error.message });
        }
        if (error) {
            return res.status(400).json({ message: error.message });
        }
        next();
    });
};


