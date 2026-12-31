
import mongoose from "mongoose";

const cropSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Crop name is required"],
      unique: true,
      trim: true,
    },

    category: {
      type: String,
      required: [true, "Crop category is required"],
      enum: [
        "Fruit",
        "Vegetable",
        "Rice & Grain",
        "Fish",
        "Honey & Dairy",
        "Spice",
      ],
    },

    image: {
      type: String,
      default: "",
    },

    season: {
      type: String,
      default: "",
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Crop = mongoose.model("Crop", cropSchema);

export default Crop;
