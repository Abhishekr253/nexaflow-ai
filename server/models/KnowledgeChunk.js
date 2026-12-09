const mongoose = require("mongoose");

const knowledgeChunkSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    document: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "KnowledgeDocument",
      required: true,
      index: true,
    },
    chunkIndex: {
      type: Number,
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    embedding: {
      type: [Number],
      default: [],
      validate: {
        validator: function (value) {
          return value.length === 0 || value.length === 768;
        },
        message: "Embedding must contain exactly 768 dimensions",
      },
    },
  },
  {
    timestamps: true,
  },
);

knowledgeChunkSchema.index({ document: 1, chunkIndex: 1 }, { unique: true });

module.exports = mongoose.model("KnowledgeChunk", knowledgeChunkSchema);
