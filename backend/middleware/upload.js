const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const { AppError } = require("./errorHandler");

const avatarDir = path.resolve(__dirname, "../uploads/avatars");
fs.mkdirSync(avatarDir, { recursive: true });

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const MIME_EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, avatarDir);
  },
  filename: (req, file, cb) => {
    const ext = MIME_EXTENSIONS[file.mimetype] || ".png";
    const random = crypto.randomBytes(10).toString("hex");
    const userId = req.user?._id?.toString() || "user";
    cb(null, `${userId}-${Date.now()}-${random}${ext}`);
  },
});

const uploadAvatar = multer({
  storage,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new AppError("Only JPEG, PNG, WebP, or GIF images are allowed", 400)
      );
    }
    cb(null, true);
  },
});

module.exports = { uploadAvatar, avatarDir };
