
    const mongoose = require("mongoose");
    const bcrypt = require("bcryptjs");

    const userSchema = new mongoose.Schema(
        {
            name: {
                type: String,
                required: true,
                trim: true,
                maxlength: 100,
            },

            email: {
                type: String,
                required: true,
                unique: true,
                lowercase: true,
                trim: true,
                maxlength: 254,
            },

            password: {
                type: String,
                required: true,
                select: false,
            },

            role: {
                type: String,
                enum: ["admin", "employee"],
                default: "employee",
                required: true,
            },

            isActive: {
                type: Boolean,
                default: true,
            },

            createdBy: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
                default: null,
            },

            lastLogin: {
                type: Date,
                default: null,
            },
        },
        {
            timestamps: true,
        }
    );

    // Automatically hash passwords before saving
    userSchema.pre("save", async function () {
        if (!this.isModified("password")) return;

        this.password = await bcrypt.hash(this.password, 12);
    });

    // Compare entered password with stored hash
    userSchema.methods.comparePassword = function (candidatePassword) {
        return bcrypt.compare(candidatePassword, this.password);
    };

    module.exports = mongoose.model("User", userSchema);
