/*
========================================
POST - UPLOAD FILE FOR A USER
========================================
*/

// POST request to upload a file for a particular user
// :id is a dynamic route parameter containing the user's MongoDB ID
router.post(

    "/:id/upload",

    // Middleware 1:
    // Validate whether the given ID is a valid MongoDB ObjectId
    // If invalid, the request will not proceed to the next middleware
    validateUserId,


    // Middleware 2:
    // Multer receives the uploaded file from the frontend
    // It processes the file and makes it available in req.file
    // Since memoryStorage() is used, the file is stored as a Buffer
    uploadSingleFile,


    // Middleware 3:
    // Main controller function to upload the file to Cloudinary
    async (req, res, next) => {

        try {

            // STEP 1: Find the user in MongoDB using the ID
            // req.params.id gets the ID from the URL
            const user = await User.findById(req.params.id);


            // Check whether the user exists in the database
            // If no user is found, return a 404 response
            if (!user) {

                return res.status(404).json({
                    message: "User not found"
                });
            }


            // STEP 2: Check whether the frontend actually uploaded a file
            // Multer stores the uploaded file in req.file
            // If no file is received, return a 400 response
            if (!req.file) {

                return res.status(400).json({
                    message: "Please select a file"
                });
            }


            // STEP 3: Identify the type of file being uploaded
            // req.file.mimetype contains the file's MIME type
            // Example:
            // image/png       -> Image
            // image/jpeg      -> Image
            // application/pdf -> PDF
            // application/msword -> Word document

            const resourceType =

                // If the file is an image OR a PDF,
                // Cloudinary resource_type is set to "image"
                req.file.mimetype.startsWith("image/") ||
                req.file.mimetype === "application/pdf"

                    ? "image"

                    // For other file types, use "raw"
                    : "raw";


            // STEP 4: Upload the file to Cloudinary
            // We use Promise because upload_stream() works with a callback
            // Promise allows us to use async/await with this operation
            const result = await new Promise((resolve, reject) => {


                // Cloudinary upload_stream() creates a writable stream
                // The uploaded file will be stored inside this folder
                const uploadStream = cloudinary.uploader.upload_stream(

                    {
                        folder: "mern-app/users",

                        // Specifies whether Cloudinary should treat
                        // the uploaded file as an image or raw file
                        resource_type: resourceType
                    },


                    // Callback function executed after Cloudinary processes
                    // the uploaded file
                    (error, result) => {

                        // If Cloudinary returns an error,
                        // reject the Promise
                        if (error) reject(error);

                        // If upload succeeds,
                        // resolve the Promise with Cloudinary's result
                        else resolve(result);
                    }
                );


                // STEP 5: Convert Buffer into a Readable Stream

                // Multer stores the uploaded file in req.file.buffer
                // Streamifier converts this Buffer into a readable stream
                //
                // createReadStream() creates a readable stream
                // pipe() sends the file data into Cloudinary's upload stream
                //
                // In simple words:
                // Buffer -> Readable Stream -> Cloudinary
                streamifier

                    .createReadStream(req.file.buffer)

                    .pipe(uploadStream);

            });


            // STEP 6: Save Cloudinary details in MongoDB

            // Cloudinary returns a secure URL for the uploaded file
            // Save this URL in the user's document
            user.fileUrl = result.secure_url;


            // Save Cloudinary's unique public ID
            // This ID is useful when updating or deleting the file
            user.filePublicId = result.public_id;


            // Save the original filename uploaded by the user
            user.fileName = req.file.originalname;


            // Save the file's MIME type
            // Example: image/png, application/pdf
            user.fileMimeType = req.file.mimetype;


            // Save the updated user document in MongoDB
            // This updates the user's file details in the database
            await user.save();


            // STEP 7: Send success response to the frontend
            // HTTP status 200 means the request was successful
            res.status(200).json({

                message: "File uploaded successfully",

                // URL to access the uploaded file
                fileUrl: result.secure_url,

                // Unique Cloudinary ID of the uploaded file
                publicId: result.public_id,

                // Return the updated user details
                user: user
            });


        } catch (error) {

            // Forward any error to Express error-handling middleware
            next(error);
        }

    }
);