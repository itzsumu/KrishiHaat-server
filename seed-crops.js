
import "dotenv/config";
import mongoose from "mongoose";

import connectDB from "./config/db.js";
import Crop from "./modules/crops/crop.model.js";

const crops = [
  {
    name: "Banana",
    category: "Fruit",
    season: "Summer",
    description: "Fresh locally harvested bananas.",
  },
  {
    name: "Jackfruit",
    category: "Fruit",
    season: "Summer",
    description: "Fresh seasonal jackfruit from local farms.",
  },
  {
    name: "Tomato",
    category: "Vegetable",
    season: "Winter",
    description: "Fresh and organic farm-grown tomatoes.",
  },
  {
    name: "Potato",
    category: "Vegetable",
    season: "Winter",
    description: "Fresh locally harvested potatoes.",
  },
  {
    name: "Rice",
    category: "Rice & Grain",
    season: "Winter",
    description: "Quality local paddy and rice.",
  },
  {
    name: "Hilsa",
    category: "Fish",
    season: "Rainy Season",
    description: "Fresh Hilsa fish from local fishermen.",
  },
  {
    name: "Honey",
    category: "Honey & Dairy",
    season: "Spring",
    description: "Natural honey collected from local sources.",
  },
];

const seedCrops = async () => {
  try {
    await connectDB();

    for (const crop of crops) {
      await Crop.updateOne(
        { name: crop.name },
        { $setOnInsert: crop },
        { upsert: true }
      );
    }

    console.log("7 seed crops processed successfully!");

    const allCrops = await Crop.find();

    console.log("Total crops in database:", allCrops.length);
    console.log(
      "Crop names:",
      allCrops.map((crop) => crop.name)
    );
  } catch (error) {
    console.error("Crop seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedCrops();
